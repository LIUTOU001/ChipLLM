const fs = require('fs')
const path = require('path')
const vm = require('vm')

const source = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'services', 'knowledgeBase.js'), 'utf-8')
  .replace(/export\s+const\s+/g, 'const ')
  .replace(/export\s+function\s+/g, 'function ')
const pdfSource = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'services', 'pdfTextExtractor.js'), 'utf-8')
  .replace(/export\s+async\s+function\s+/g, 'async function ')
  .replace(/export\s+function\s+/g, 'function ')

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
  Set
}
vm.createContext(context)
vm.runInContext(`${source}\n${pdfSource}\nthis.searchKnowledge = searchKnowledge; this.buildRagContext = buildRagContext; this.addUserKnowledgeFile = addUserKnowledgeFile; this.getUserKnowledge = getUserKnowledge; this.extractPdfText = extractPdfText;`, context)

let failed = 0

function assert(condition, message) {
  if (condition) console.log(`[PASS] ${message}`)
  else {
    failed += 1
    console.error(`[FAIL] ${message}`)
  }
}

const latchResults = context.searchKnowledge('latch')
const timingResults = context.searchKnowledge('setup violation')
const contextText = context.buildRagContext(latchResults)
const uploaded = context.addUserKnowledgeFile({
  name: 'my_counter_note.txt',
  text: 'counter 计数器使用 posedge clk 更新寄存器，en 为 1 时加一。'
})
const uploadedResults = context.searchKnowledge('my_counter_note')
const pdfText = context.extractPdfText('BT (setup violation negative slack pipeline) Tj ET')
context.addUserKnowledgeFile({
  name: 'timing_note.pdf',
  text: pdfText
})
const pdfResults = context.searchKnowledge('pipeline slack')
const longDoc = context.addUserKnowledgeFile({
  name: 'board_manual.txt',
  text: `${'intro '.repeat(1500)}\n容器类组件的生成需要先声明 component generation 配置，然后选择目标 IP 和端口参数。`
})
const longDocResults = context.searchKnowledge('容器类组件 component generation')
const apiDoc = context.addUserKnowledgeFile({
  name: 'ip_compiler_ui.txt',
  text: '5.5.3 容器类组件\nui::addFrame 生成一个框架，常用来包含一组其它组件。参数包括 box、column,c、columnspan,cs、info、name,n、parent,p*、row,r、rowspan,rs、tip。返回值为本对象的名称。'
})
const apiDocResults = context.searchKnowledge('ui::addFrame')

assert(latchResults.some(item => item.title.includes('latch')), '检索 latch 资料')
assert(timingResults.some(item => item.title.includes('Setup')), '检索 setup violation 资料')
assert(contextText.includes('[资料 1]'), '生成 RAG 上下文')
assert(uploaded && context.getUserKnowledge().length >= 1, '保存用户上传资料')
assert(uploadedResults.some(item => item.parentId === uploaded.id || item.id === uploaded.id), '检索用户上传资料')
assert(pdfText.includes('setup violation'), '提取 PDF 文本片段')
assert(pdfResults.some(item => item.filename === 'timing_note.pdf'), '检索 PDF 上传资料')
assert(longDoc && longDocResults.some(item => item.filename === 'board_manual.txt'), '检索长文档靠后片段')
assert(apiDoc && apiDocResults.some(item => item.filename === 'ip_compiler_ui.txt'), '检索双冒号 API 名称')

if (failed > 0) process.exit(1)
