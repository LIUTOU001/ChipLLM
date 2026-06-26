const fs = require('fs')
const path = require('path')
const vm = require('vm')

function loadRules() {
  const rulesPath = path.join(__dirname, '..', '..', 'src', 'services', 'verilogRules.js')
  const source = fs.readFileSync(rulesPath, 'utf-8').replace(/export\s+function\s+/g, 'function ')
  const context = {}
  vm.createContext(context)
  vm.runInContext(`${source}\nthis.diagnoseVerilog = diagnoseVerilog;`, context)
  return context.diagnoseVerilog
}

function loadAnalyzer() {
  const analyzerPath = path.join(__dirname, '..', '..', 'src', 'services', 'circuitAnalyzer.js')
  const source = fs.readFileSync(analyzerPath, 'utf-8').replace(/export\s+function\s+/g, 'function ')
  const context = {}
  vm.createContext(context)
  vm.runInContext(`${source}\nthis.analyzeCircuit = analyzeCircuit;`, context)
  return context.analyzeCircuit
}

function loadEvaluation() {
  let source = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'services', 'evaluationEngine.js'), 'utf-8')
  source = source
    .replace(/import\s+\{ diagnoseVerilog \}\s+from\s+'.\/verilogRules'\n/, '')
    .replace(/import\s+\{ analyzeCircuit \}\s+from\s+'.\/circuitAnalyzer'\n/, '')
    .replace(/export\s+const\s+/g, 'const ')
    .replace(/export\s+function\s+/g, 'function ')
  const context = {
    diagnoseVerilog: loadRules(),
    analyzeCircuit: loadAnalyzer()
  }
  vm.createContext(context)
  vm.runInContext(`${source}\nthis.evaluateCode = evaluateCode; this.evaluateLog = evaluateLog;`, context)
  return { evaluateCode: context.evaluateCode, evaluateLog: context.evaluateLog }
}

const { evaluateCode, evaluateLog } = loadEvaluation()

const badCode = fs.readFileSync(path.join(__dirname, '..', '..', 'resources', 'samples', 'delay_bad.v'), 'utf-8')
const logText = `Slack (VIOLATED) : -0.342ns\nError: multiple constant drivers for net q`

const codeResult = evaluateCode(badCode)
const logResult = evaluateLog(logText)

let failed = 0

function assert(condition, message) {
  if (condition) console.log(`[PASS] ${message}`)
  else {
    failed += 1
    console.error(`[FAIL] ${message}`)
  }
}

assert(codeResult.total < 100, '错误代码评分低于满分')
assert(codeResult.issues.some(issue => issue.type === '不可综合延时'), '代码评分识别 delay')
assert(logResult.findings.some(item => item.type === '时序违例'), '日志识别时序违例')
assert(logResult.findings.some(item => item.type === '多驱动'), '日志识别多驱动')

if (failed > 0) process.exit(1)
