const USER_KNOWLEDGE_KEY = 'chipllm_user_knowledge'

export const knowledgeBase = [
  {
    id: 'synth-delay',
    category: '可综合性规则',
    title: '延时控制 #delay 不可综合',
    keywords: ['#10', '#5', 'delay', '延时', '不可综合', '仿真'],
    content: 'Verilog 中的 #10、#5 等延时控制用于仿真时间推进，不能直接映射为真实硬件。待综合模块应使用时钟、计数器或状态机描述时间行为。testbench 中可以使用 #delay 产生激励。'
  },
  {
    id: 'synth-initial',
    category: '可综合性规则',
    title: 'initial 初始化的使用边界',
    keywords: ['initial', '初始化', '复位', 'FPGA', 'ASIC'],
    content: 'initial 常用于 testbench。部分 FPGA 支持寄存器初值，但通用可综合设计，尤其 ASIC 风格设计，应使用显式同步或异步复位。教学场景中建议避免依赖 initial 初始化寄存器。'
  },
  {
    id: 'synth-latch',
    category: '可综合性规则',
    title: '组合逻辑赋值不完整会推断 latch',
    keywords: ['latch', '锁存器', 'always @(*)', 'else', 'default', '组合逻辑'],
    content: '在 always @(*) 组合逻辑中，如果 if/case 没有覆盖所有分支，输出在某些路径下需要保持旧值，综合器会推断 latch。避免方式是在 always 块开头设置默认值，或补全 else/default 分支。'
  },
  {
    id: 'synth-blocking',
    category: '编码规范',
    title: '时序逻辑优先使用非阻塞赋值',
    keywords: ['阻塞赋值', '非阻塞赋值', '=', '<=', 'posedge', '时序逻辑'],
    content: '时序 always 块中描述寄存器行为时，推荐使用非阻塞赋值 <=。阻塞赋值 = 会按语句顺序立即更新，可能导致仿真行为和硬件寄存器并行更新的理解出现偏差。'
  },
  {
    id: 'synth-multidrive',
    category: '可综合性规则',
    title: '同一信号避免多驱动',
    keywords: ['多驱动', 'multiple drivers', 'q', 'always', 'assign'],
    content: '同一 reg 或 wire 如果被多个 always 块、多个 assign 或 assign 与 always 同时驱动，综合器可能无法确定唯一驱动源。应把该信号的赋值合并到一个 always 块或一个连续赋值中。'
  },
  {
    id: 'timing-setup',
    category: '时序分析',
    title: 'Setup violation 与负 slack',
    keywords: ['setup', 'slack', 'VIOLATED', 'timing violation', '建立时间', '时序违例'],
    content: '当综合或实现报告中出现 negative slack 或 setup violation，说明数据路径延迟超过时钟周期要求。常见处理方式包括降低时钟频率、拆分组合逻辑、插入流水线、优化状态机或检查约束。'
  },
  {
    id: 'timing-hold',
    category: '时序分析',
    title: 'Hold violation 的含义',
    keywords: ['hold', '保持时间', '时序违例', '最小延迟'],
    content: 'Hold violation 表示数据在时钟边沿后保持时间不足，常与过短的数据路径或时钟偏斜有关。FPGA 工具通常会自动插入延迟修复，但学生需要理解它不是通过降低频率就能直接解决的问题。'
  },
  {
    id: 'fsm-template',
    category: '代码模板',
    title: 'FSM 推荐三段式写法',
    keywords: ['FSM', '状态机', 'state', 'next_state', 'IDLE', 'BUSY'],
    content: '推荐 FSM 使用状态寄存器、下一状态组合逻辑、输出逻辑的结构。状态寄存器使用时序 always，下一状态组合逻辑使用 always @(*) 并设置默认 next_state，case 分支包含 default。'
  },
  {
    id: 'counter-template',
    category: '代码模板',
    title: '可综合计数器写法',
    keywords: ['counter', '计数器', 'en', 'rst_n', 'posedge'],
    content: '可综合计数器通常在 posedge clk 的 always 块中更新寄存器，复位分支给出确定初值，使能信号控制加一行为。计数器会综合为触发器阵列和加法组合逻辑。'
  },
  {
    id: 'log-latch',
    category: 'EDA 日志',
    title: 'inferring latch 日志解释',
    keywords: ['inferring latch', 'Synth 8-327', 'warning', 'Vivado'],
    content: 'Vivado 报告 inferring latch 时，通常说明组合 always 块中某个输出没有在所有条件路径下赋值。应定位日志中的变量名，检查该变量所在 always @(*) 块。'
  },
  {
    id: 'log-multidriver',
    category: 'EDA 日志',
    title: 'multiple constant drivers 日志解释',
    keywords: ['multiple constant drivers', 'Quartus', 'Error 10028', '多驱动'],
    content: 'Quartus 的 multiple constant drivers 表示某个 net 有多个驱动源。需要搜索该信号名，检查是否在多个 always 块、多个 assign 或模块实例输出中重复驱动。'
  },
  {
    id: 'log-unused',
    category: 'EDA 日志',
    title: 'unused 或 unconnected 信号',
    keywords: ['unused', 'unconnected', '未使用', '未连接'],
    content: 'unused/unconnected 不一定是严重错误，但可能说明端口没有接入预期逻辑，或者内部信号定义后没有使用。实验验收时应确认是否为设计遗漏。'
  }
]

export function searchKnowledge(query, category = '全部') {
  return searchKnowledgeChunks(query, category)
}

export function searchKnowledgeChunks(query, category = '全部', limit = 8) {
  const q = normalizeText(query)
  const terms = extractQueryTerms(query)
  const chunks = getAllKnowledge()
    .filter(item => category === '全部' || item.category === category)
    .flatMap(item => toSearchChunks(item))

  return chunks
    .map(item => ({ ...item, score: scoreChunk(item, terms, q) }))
    .filter(item => !q || item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
}

export function getCategories() {
  return ['全部', ...Array.from(new Set(getAllKnowledge().map(item => item.category)))]
}

export function buildRagContext(items) {
  if (items.length === 0) return '未检索到相关资料。'
  return items.slice(0, 8).map((item, index) => {
    const source = item.filename ? `；文件：${item.filename}` : ''
    const chunk = item.chunkIndex ? `；片段：${item.chunkIndex}/${item.chunkTotal}` : ''
    return `[资料 ${index + 1}] ${item.title}（${item.category}${source}${chunk}）\n${item.content}`
  }).join('\n\n')
}

export function getAllKnowledge() {
  return [...knowledgeBase, ...getUserKnowledge()]
}

export function getUserKnowledge() {
  try {
    const raw = localStorage.getItem(USER_KNOWLEDGE_KEY)
    const data = JSON.parse(raw || '[]')
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

export function addUserKnowledgeFile(file) {
  const title = file.name.replace(/\.[^.]+$/, '')
  const content = String(file.text || '').trim()
  if (!content) return null

  const record = {
    id: `user-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    category: inferCategory(file.name, content),
    title,
    keywords: inferKeywords(file.name, content),
    content: content.slice(0, 12000),
    chunks: chunkContent(content),
    originalLength: content.length,
    source: '用户上传',
    filename: file.name,
    warning: file.warning || '',
    meta: file.meta || null,
    createdAt: new Date().toISOString()
  }

  const next = [record, ...getUserKnowledge()].slice(0, 30)
  localStorage.setItem(USER_KNOWLEDGE_KEY, JSON.stringify(next))
  return record
}

export function removeUserKnowledge(id) {
  const next = getUserKnowledge().filter(item => item.id !== id)
  localStorage.setItem(USER_KNOWLEDGE_KEY, JSON.stringify(next))
}

export function clearUserKnowledge() {
  localStorage.removeItem(USER_KNOWLEDGE_KEY)
}

function inferCategory(filename, content) {
  const text = `${filename}\n${content}`.toLowerCase()
  if (/\bmodule\b|always\s*@|endmodule|assign/.test(text)) return '用户代码资料'
  if (/error|warning|critical|slack|violation|quartus|vivado|yosys/.test(text)) return '用户日志资料'
  return '用户上传资料'
}

function inferKeywords(filename, content) {
  const base = filename
    .replace(/\.[^.]+$/, '')
    .split(/[^a-zA-Z0-9_\u4e00-\u9fa5]+/)
    .filter(Boolean)

  const candidates = [
    'latch',
    'delay',
    'initial',
    'setup',
    'hold',
    'slack',
    'FSM',
    'state',
    'multiple drivers',
    'unconnected',
    'counter',
    'always',
    'assign'
  ]
  const lower = content.toLowerCase()
  const matched = candidates.filter(item => lower.includes(item.toLowerCase()))
  return [...new Set([...base, ...matched])].slice(0, 12)
}

function toSearchChunks(item) {
  const chunks = Array.isArray(item.chunks) && item.chunks.length > 0
    ? item.chunks
    : chunkContent(item.content || '')

  return chunks.map((chunk, index) => ({
    ...item,
    id: `${item.id}::chunk-${index + 1}`,
    parentId: item.id,
    content: chunk,
    chunkIndex: index + 1,
    chunkTotal: chunks.length
  }))
}

function chunkContent(content, size = 1200, overlap = 220) {
  const text = String(content || '').replace(/\r\n/g, '\n').trim()
  if (!text) return []
  if (text.length <= size) return [text]

  const chunks = []
  let start = 0
  while (start < text.length && chunks.length < 80) {
    const end = Math.min(text.length, start + size)
    let cut = end
    const windowText = text.slice(start, end)
    const breakAt = Math.max(
      windowText.lastIndexOf('\n\n'),
      windowText.lastIndexOf('。'),
      windowText.lastIndexOf('. '),
      windowText.lastIndexOf('; ')
    )
    if (breakAt > size * 0.55) cut = start + breakAt + 1
    chunks.push(text.slice(start, cut).trim())
    if (cut >= text.length) break
    start = Math.max(cut - overlap, start + 1)
  }
  return chunks.filter(Boolean)
}

function extractQueryTerms(query) {
  const text = normalizeText(query)
  const symbolTerms = Array.from(String(query || '').matchAll(/[a-zA-Z_][\w]*(?:::[a-zA-Z_][\w]*)+/g))
    .map(match => match[0].toLowerCase())
  const terms = text
    .split(/[^a-z0-9_\u4e00-\u9fa5]+/i)
    .map(item => item.trim())
    .filter(item => item.length >= 2)

  const chinese = Array.from(String(query || '').matchAll(/[\u4e00-\u9fa5]{2,}/g))
    .flatMap(match => splitChineseTerms(match[0]))

  return [...new Set([...symbolTerms, ...terms, ...chinese])].slice(0, 32)
}

function splitChineseTerms(text) {
  const result = []
  for (let size = 2; size <= 4; size += 1) {
    for (let i = 0; i <= text.length - size; i += 1) {
      result.push(text.slice(i, i + size))
    }
  }
  return result
}

function scoreChunk(item, terms, normalizedQuery) {
  if (terms.length === 0) return 1
  const title = normalizeText(item.title)
  const category = normalizeText(item.category)
  const content = normalizeText(item.content)
  const rawContent = normalizeSymbolText(item.content)
  const keywords = normalizeText((item.keywords || []).join(' '))

  let score = 0
  for (const term of terms) {
    const normalizedTerm = normalizeText(term)
    if (!normalizedTerm) continue
    if (title.includes(normalizedTerm)) score += 8
    if (keywords.includes(normalizedTerm)) score += 6
    if (category.includes(normalizedTerm)) score += 2
    const count = countOccurrences(content, normalizedTerm)
    if (count > 0) score += Math.min(8, count * 2)
    if (normalizedTerm.includes('::') && rawContent.includes(normalizedTerm)) score += 35
  }

  if (normalizedQuery && content.includes(normalizedQuery)) score += 20
  if (normalizedQuery && rawContent.includes(normalizeSymbolText(normalizedQuery))) score += 30
  if (item.source === '用户上传') score += 1
  if (item.chunkIndex) score += Math.max(0, 1 - item.chunkIndex * 0.02)
  return score
}

function countOccurrences(text, term) {
  if (!term) return 0
  let count = 0
  let index = text.indexOf(term)
  while (index !== -1 && count < 10) {
    count += 1
    index = text.indexOf(term, index + term.length)
  }
  return count
}

function normalizeText(value) {
  return String(value || '').toLowerCase().replace(/\s+/g, ' ').trim()
}

function normalizeSymbolText(value) {
  return String(value || '').toLowerCase().replace(/\s+/g, '')
}
