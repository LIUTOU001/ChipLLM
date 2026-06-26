const fs = require('fs')
const path = require('path')
const vm = require('vm')

const source = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'services', 'learningHistory.js'), 'utf-8')
  .replace(/export\s+function\s+/g, 'function ')
  .replace(/const STORAGE_KEY = 'chipllm_learning_history'/, "const STORAGE_KEY = 'chipllm_learning_history_test'")

const store = new Map()
const context = {
  localStorage: {
    getItem: key => store.get(key) || null,
    setItem: (key, value) => store.set(key, value),
    removeItem: key => store.delete(key)
  },
  Date,
  Math,
  JSON,
  String,
  Array,
  Set,
  Map
}

vm.createContext(context)
vm.runInContext(`${source}\nthis.addHistoryRecord = addHistoryRecord; this.getHistoryRecords = getHistoryRecords; this.summarizeHistory = summarizeHistory;`, context)

context.addHistoryRecord({
  type: '可综合性诊断',
  input: 'bad latch',
  output: 'found latch',
  usedAI: false,
  issueTypes: ['可能推断 latch']
})
context.addHistoryRecord({
  type: '代码评分',
  input: 'bad delay',
  output: 'score low',
  usedAI: false,
  score: 62,
  issueTypes: ['不可综合延时']
})

const records = context.getHistoryRecords()
const summary = context.summarizeHistory(records)

let failed = 0
function assert(condition, message) {
  if (condition) console.log(`[PASS] ${message}`)
  else {
    failed += 1
    console.error(`[FAIL] ${message}`)
  }
}

assert(records.length === 2, '保存两条学习记录')
assert(summary.latestScore === 62, '识别最近评分')
assert(summary.topIssues.length === 2, '统计高频问题')
assert(summary.suggestions.length > 0, '生成复习建议')

if (failed > 0) process.exit(1)
