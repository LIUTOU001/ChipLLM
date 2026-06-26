const fs = require('fs')
const path = require('path')
const vm = require('vm')

function loadAnalyzer() {
  const analyzerPath = path.join(__dirname, '..', '..', 'src', 'services', 'circuitAnalyzer.js')
  const source = fs.readFileSync(analyzerPath, 'utf-8')
    .replace(/export\s+function\s+/g, 'function ')
  const context = {}
  vm.createContext(context)
  vm.runInContext(`${source}\nthis.analyzeCircuit = analyzeCircuit;`, context)
  return context.analyzeCircuit
}

const analyzeCircuit = loadAnalyzer()

const counterCode = fs.readFileSync(path.join(__dirname, '..', '..', 'resources', 'samples', 'counter8_good.v'), 'utf-8')
const fsmCode = fs.readFileSync(path.join(__dirname, '..', '..', 'resources', 'samples', 'fsm_simple_good.v'), 'utf-8')

const counter = analyzeCircuit(counterCode)
const fsm = analyzeCircuit(fsmCode)

let failed = 0

function assert(condition, message) {
  if (condition) {
    console.log(`[PASS] ${message}`)
  } else {
    failed += 1
    console.error(`[FAIL] ${message}`)
  }
}

assert(counter.moduleName === 'counter8_async_rst_n', '识别计数器模块名')
assert(counter.ports.some(port => port.name === 'clk' && port.direction === 'input'), '识别输入端口 clk')
assert(counter.registers.some(reg => reg.name === 'count'), '识别 count 寄存器')
assert(Array.isArray(counter.fsm.states), '非 FSM 结果包含空状态列表')
assert(fsm.fsm.detected, '识别 FSM 线索')
assert(fsm.combinational.some(item => item.target === 'next_state'), '识别 FSM 下一状态组合逻辑')

if (failed > 0) process.exit(1)
