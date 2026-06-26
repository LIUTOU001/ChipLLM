const fs = require('fs')
const os = require('os')
const path = require('path')
const { spawnSync } = require('child_process')
const vm = require('vm')

function loadService(filename, exportNames) {
  const source = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'services', filename), 'utf8')
    .replace(/export\s+const\s+/g, 'const ')
    .replace(/export\s+function\s+/g, 'function ')
  const context = { localStorage: { getItem: () => null, setItem: () => {} } }
  vm.createContext(context)
  vm.runInContext(`${source}\n${exportNames.map(name => `this.${name} = ${name};`).join('\n')}`, context)
  return context
}

const practice = loadService('hdlPractice.js', ['practiceProblems', 'buildPracticeTestbench', 'evaluatePractice'])
const waveform = loadService('vcdWaveform.js', ['parseVcd', 'buildWaveSvg', 'simplifyWaveSignals'])

let failed = 0

function check(condition, label) {
  if (condition) {
    console.log(`[PASS] ${label}`)
  } else {
    failed += 1
    console.error(`[FAIL] ${label}`)
  }
}

const counter = practice.practiceProblems.find(problem => problem.id === 'counter4')
const testbench = practice.buildPracticeTestbench(counter)
const clockPulses = (testbench.match(/clk\s*=\s*1'd0\s*;\s*#5;\s*clk\s*=\s*1'd1\s*;/g) || []).length
check(clockPulses === 4, '4 位计数器 testbench 为四个检查点生成四次时钟上升沿')
check(practice.practiceProblems.length === 24, '题库扩充到 24 道题')
check(new Set(practice.practiceProblems.map(problem => problem.id)).size === practice.practiceProblems.length, '题目 ID 保持唯一')
for (const level of ['入门', '基础', '进阶']) {
  check(practice.practiceProblems.filter(problem => problem.level === level).length >= 7, `${level}题目不少于 7 道`)
}
check(
  practice.practiceProblems.every(problem => practice.evaluatePractice(problem.solution, problem).passed),
  '所有参考答案均通过本地结构检查'
)

const projectRoot = path.join(__dirname, '..', '..')
const toolCache = path.join(os.tmpdir(), 'ChipLLM-Icarus-Test')
const toolBin = path.join(toolCache, 'bin')
const toolLib = path.join(toolCache, 'lib')
if (!fs.existsSync(path.join(toolBin, 'libgcc_s_seh-1.dll'))) {
  fs.cpSync(path.join(projectRoot, 'tools', 'bin'), toolBin, { recursive: true, force: true })
  fs.cpSync(path.join(projectRoot, 'tools', 'lib'), toolLib, { recursive: true, force: true })
}
const iverilogPath = path.join(toolBin, 'iverilog.exe')
const vvpPath = path.join(toolBin, 'vvp.exe')
const toolEnv = {
  ...process.env,
  IVERILOG_ROOT: toolCache,
  PATH: `${toolBin}${path.delimiter}${process.env.PATH || ''}`
}
const simulationDir = fs.mkdtempSync(path.join(os.tmpdir(), 'chipllm-practice-'))
let simulationPassed = true

try {
  for (const problem of practice.practiceProblems) {
    const problemDir = path.join(simulationDir, problem.id)
    fs.mkdirSync(problemDir)
    const designPath = path.join(problemDir, 'design.v')
    const testbenchPath = path.join(problemDir, 'tb.v')
    const outputPath = path.join(problemDir, 'sim.out')
    fs.writeFileSync(designPath, problem.solution)
    fs.writeFileSync(testbenchPath, practice.buildPracticeTestbench(problem))

    const compile = spawnSync(iverilogPath, ['-B', path.join(toolLib, 'ivl'), '-g2012', '-o', outputPath, designPath, testbenchPath], {
      cwd: problemDir,
      encoding: 'utf8',
      env: toolEnv
    })
    const run = compile.status === 0
      ? spawnSync(vvpPath, [outputPath], { cwd: problemDir, encoding: 'utf8', env: toolEnv })
      : null

    if (compile.status !== 0 || run?.status !== 0 || !run.stdout.includes('SIM_PASS')) {
      simulationPassed = false
      console.error(`[SIM FAIL] ${problem.id}`)
      console.error(JSON.stringify({
        compileStatus: compile.status,
        compileError: compile.error?.message,
        compileStdout: compile.stdout,
        compileStderr: compile.stderr,
        runStatus: run?.status,
        runError: run?.error?.message,
        runStdout: run?.stdout,
        runStderr: run?.stderr
      }))
    }
  }
} finally {
  fs.rmSync(simulationDir, { recursive: true, force: true })
}

check(simulationPassed, '24 道参考答案均通过 Icarus Verilog 仿真')

const vcd = `$scope module tb $end
$var wire 4 ! count [3:0] $end
$var reg 1 " clk $end
$var integer 32 $ errors $end
$scope module dut $end
$var wire 1 " clk $end
$var reg 4 # count [3:0] $end
$upscope $end
$upscope $end
$enddefinitions $end
#0
0"
b0 !
b0 #
#10
1"
b1 !
b1 #
#20
0"
#30
1"
b10 !
b10 #
#40
`

const signals = waveform.parseVcd(vcd)
const byName = new Map(signals.map(signal => [signal.name, signal]))
check(byName.get('tb.clk')?.points.length === 4, '顶层时钟别名保留全部变化')
check(byName.get('tb.dut.clk')?.points.length === 4, 'DUT 时钟别名保留全部变化')
check(byName.get('tb.count')?.width === 4, '顶层 count 保留 4 位声明')
check(byName.get('tb.dut.count')?.width === 4, 'DUT count 保留 4 位声明')

const svg = waveform.buildWaveSvg(signals)
check(svg.includes('0000') && svg.includes('0001') && svg.includes('0010'), '4 位 count 以补齐位宽的总线值绘制')

const simplifiedSignals = waveform.simplifyWaveSignals(signals)
check(
  simplifiedSignals.map(signal => signal.name).join(',') === 'tb.count,tb.clk',
  'display hides errors and duplicate DUT signals'
)

if (failed > 0) process.exit(1)
