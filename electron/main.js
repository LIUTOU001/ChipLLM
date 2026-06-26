const { app, BrowserWindow, clipboard, ipcMain } = require('electron')
const { execFile } = require('child_process')
const fs = require('fs')
const path = require('path')
const os = require('os')

let mainWindow
let apiKey = ''
let cachedIcarusTools = null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1320,
    height: 860,
    minWidth: 1080,
    minHeight: 720,
    title: 'ChipLLM',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  const bundledIndex = path.join(__dirname, '..', 'dist', 'index.html')
  if (app.isPackaged || process.env.CHIPLLM_USE_DIST === '1' || (!process.defaultApp && fs.existsSync(bundledIndex))) {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
  } else {
    mainWindow.loadURL('http://localhost:5173')
  }
}

function getSettingsPath() {
  return path.join(app.getPath('userData'), 'settings.json')
}

function loadSettings() {
  try {
    const raw = fs.readFileSync(getSettingsPath(), 'utf-8')
    apiKey = JSON.parse(raw).apiKey || ''
  } catch {
    apiKey = ''
  }
}

function saveSettings() {
  fs.mkdirSync(path.dirname(getSettingsPath()), { recursive: true })
  fs.writeFileSync(getSettingsPath(), JSON.stringify({ apiKey }, null, 2), 'utf-8')
}

app.whenReady().then(() => {
  loadSettings()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

ipcMain.handle('get-api-key', async () => ({ success: true, data: apiKey }))

ipcMain.handle('save-api-key', async (_event, key) => {
  apiKey = key || ''
  saveSettings()
  return { success: true }
})

ipcMain.handle('write-clipboard', async (_event, text) => {
  clipboard.writeText(String(text || ''))
  return { success: true }
})

ipcMain.handle('call-model', async (_event, messages) => {
  if (!apiKey) {
    return {
      offline: true,
      message: '未配置 API Key。当前显示的是本地规则结果，可在设置页接入 DeepSeek 后启用 AI 解释。'
    }
  }

  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 20000)
    const response = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'deepseek-v4-flash',
        messages,
        temperature: 0.1,
        max_tokens: 4096,
        stream: false
      }),
      signal: controller.signal
    })
    clearTimeout(timer)

    if (!response.ok) {
      return { offline: true, message: `AI 请求失败：${response.status}` }
    }

    const data = await response.json()
    return { offline: false, content: data.choices?.[0]?.message?.content || '' }
  } catch (error) {
    return { offline: true, message: `AI 服务暂不可用：${error.message}` }
  }
})

ipcMain.handle('list-samples', async () => {
  const samplesDir = path.join(__dirname, '..', 'resources', 'samples')
  try {
    const files = fs.readdirSync(samplesDir).filter(name => name.endsWith('.v'))
    return { success: true, data: files }
  } catch (error) {
    return { success: false, error: error.message, data: [] }
  }
})

ipcMain.handle('read-sample', async (_event, filename) => {
  const samplesDir = path.join(__dirname, '..', 'resources', 'samples')
  const safeName = path.basename(filename)
  try {
    const content = fs.readFileSync(path.join(samplesDir, safeName), 'utf-8')
    return { success: true, data: content }
  } catch (error) {
    return { success: false, error: error.message, data: '' }
  }
})

ipcMain.handle('run-iverilog', async (_event, payload) => {
  const tools = findIcarusTools()
  if (!tools) {
    return {
      success: false,
      missingTool: true,
      message: [
        '未找到随应用携带的 Icarus Verilog。',
        '请把 Icarus Verilog 放到 tools/iverilog/bin 目录，确保里面有 iverilog.exe 和 vvp.exe。',
        '打包成安装包时也需要把 tools/iverilog 一起打进去。'
      ].join('\n')
    }
  }

  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'chipllm-iverilog-'))
  const designPath = path.join(workDir, 'design.v')
  const testbenchPath = path.join(workDir, 'tb.v')
  const outputPath = path.join(workDir, 'sim.out')
  const vcdPath = path.join(workDir, 'wave.vcd')
  const fallbackVcdPath = path.join(workDir, 'dump.vcd')

  try {
    const designCode = payload?.hdlbitsMode
      ? `${HDLBITS_PROBE_MACROS}\n${String(payload?.code || '')}`
      : String(payload?.code || '')
    const testbenchCode = String(payload?.testbench || '').trim()
    fs.writeFileSync(designPath, designCode, 'utf-8')
    if (testbenchCode) fs.writeFileSync(testbenchPath, testbenchCode, 'utf-8')

    const compileArgs = tools.libDir
      ? ['-B', tools.libDir, '-g2012', '-o', outputPath, designPath]
      : ['-g2012', '-o', outputPath, designPath]
    if (testbenchCode) compileArgs.push(testbenchPath)
    const compile = await execFileSafe(tools.iverilog, compileArgs, workDir)
    if (compile.code !== 0) {
      return {
        success: false,
        stage: 'compile',
        compileLog: compile.output,
        simulationLog: '',
        vcd: ''
      }
    }

    const simulation = await execFileSafe(tools.vvp, [outputPath], workDir)
    const vcd = fs.existsSync(vcdPath)
      ? fs.readFileSync(vcdPath, 'utf-8')
      : fs.existsSync(fallbackVcdPath)
        ? fs.readFileSync(fallbackVcdPath, 'utf-8')
        : ''

    return {
      success: simulation.code === 0,
      stage: 'simulation',
      compileLog: compile.output || 'Icarus Verilog compile completed.',
      simulationLog: simulation.output,
      vcd
    }
  } catch (error) {
    return { success: false, message: error.message, compileLog: '', simulationLog: '', vcd: '' }
  } finally {
    try {
      fs.rmSync(workDir, { recursive: true, force: true })
    } catch {
      // Temporary files can be cleaned by the OS later.
    }
  }
})

function findIcarusTools() {
  if (cachedIcarusTools) return cachedIcarusTools

  const appBase = path.join(__dirname, '..')
  const baseCandidates = app.isPackaged
    ? [process.resourcesPath, appBase]
    : [appBase, process.resourcesPath].filter(Boolean)
  const candidates = [
    ...baseCandidates.map(base => path.join(base, 'tools', 'iverilog', 'bin')),
    ...baseCandidates.map(base => path.join(base, 'tools', 'bin'))
  ]

  for (const root of candidates) {
    const iverilog = path.join(root, process.platform === 'win32' ? 'iverilog.exe' : 'iverilog')
    const vvp = path.join(root, process.platform === 'win32' ? 'vvp.exe' : 'vvp')
    if (fs.existsSync(iverilog) && fs.existsSync(vvp)) {
      const prefix = path.dirname(root)
      const libDir = path.join(prefix, 'lib', 'ivl')
      cachedIcarusTools = prepareIcarusTools({
        prefix,
        iverilog,
        vvp,
        binDir: root,
        libDir: fs.existsSync(libDir) ? libDir : ''
      })
      return cachedIcarusTools
    }
  }

  return null
}

function prepareIcarusTools(tools) {
  if (process.platform !== 'win32' || !hasNonAscii(tools.prefix)) return tools

  const cachePrefix = path.join(os.tmpdir(), 'ChipLLM-Icarus')
  const cacheBin = path.join(cachePrefix, 'bin')
  const cacheLib = path.join(cachePrefix, 'lib')
  const cacheIverilog = path.join(cacheBin, 'iverilog.exe')
  const cacheVvp = path.join(cacheBin, 'vvp.exe')

  if (!fs.existsSync(cacheIverilog) || !fs.existsSync(cacheVvp)) {
    fs.mkdirSync(cachePrefix, { recursive: true })
    copyIfExists(path.join(tools.prefix, 'bin'), cacheBin)
    copyIfExists(path.join(tools.prefix, 'lib'), cacheLib)
    copyIfExists(path.join(tools.prefix, 'include'), path.join(cachePrefix, 'include'))
    copyIfExists(path.join(tools.prefix, 'share'), path.join(cachePrefix, 'share'))
  }

  return {
    prefix: cachePrefix,
    iverilog: cacheIverilog,
    vvp: cacheVvp,
    binDir: cacheBin,
    libDir: fs.existsSync(path.join(cacheLib, 'ivl')) ? path.join(cacheLib, 'ivl') : ''
  }
}

function copyIfExists(source, target) {
  if (!fs.existsSync(source)) return
  fs.cpSync(source, target, { recursive: true, force: true })
}

function hasNonAscii(value) {
  return /[^\x00-\x7F]/.test(value)
}

function execFileSafe(command, args, cwd) {
  return new Promise(resolve => {
    const env = {
      ...process.env,
      IVERILOG_ROOT: path.dirname(path.dirname(command)),
      PATH: `${path.dirname(command)}${path.delimiter}${process.env.PATH || ''}`
    }
    execFile(command, args, { cwd, env, timeout: 10000, windowsHide: true }, (error, stdout, stderr) => {
      resolve({
        code: error?.code || 0,
        output: [stdout, stderr].filter(Boolean).join('\n').trim()
      })
    })
  })
}

const HDLBITS_PROBE_MACROS = `
\`ifndef CHIPLLM_HDLBITS_PROBES
\`define CHIPLLM_HDLBITS_PROBES
\`define probe_start begin $dumpfile("wave.vcd"); $dumpvars(0, top_module); end
\`define probe(signal) initial begin #1; $dumpvars(0, signal); end
\`endif
`
