const STORAGE_KEY = 'chipllm_learning_history'
const MAX_RECORDS = 50

export function addHistoryRecord(record) {
  const records = getHistoryRecords()
  const nextRecord = {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    createdAt: new Date().toISOString(),
    ...record
  }
  const nextRecords = [nextRecord, ...records].slice(0, MAX_RECORDS)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(nextRecords))
  return nextRecord
}

export function getHistoryRecords() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const data = JSON.parse(raw || '[]')
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

export function clearHistoryRecords() {
  localStorage.removeItem(STORAGE_KEY)
}

export function summarizeHistory(records) {
  const byType = countBy(records, item => item.type)
  const issueCounts = new Map()
  let latestScore = null

  for (const record of records) {
    if (typeof record.score === 'number' && latestScore === null) {
      latestScore = record.score
    }
    for (const issue of record.issueTypes || []) {
      issueCounts.set(issue, (issueCounts.get(issue) || 0) + 1)
    }
  }

  const topIssues = [...issueCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, count]) => ({ name, count }))

  return {
    total: records.length,
    byType,
    topIssues,
    latestScore,
    suggestions: buildSuggestions(topIssues, latestScore, records.length)
  }
}

export function shortText(text, max = 120) {
  const normalized = String(text || '').replace(/\s+/g, ' ').trim()
  return normalized.length > max ? `${normalized.slice(0, max)}...` : normalized
}

function countBy(items, mapper) {
  const result = {}
  for (const item of items) {
    const key = mapper(item) || '其他'
    result[key] = (result[key] || 0) + 1
  }
  return result
}

function buildSuggestions(topIssues, latestScore, total) {
  const suggestions = []

  if (total === 0) {
    return ['先完成一次 HDL 生成、诊断或评估，系统会根据记录给出个性化建议。']
  }

  if (latestScore !== null && latestScore < 70) {
    suggestions.push('最近一次代码评分低于 70，建议先修复严重可综合性问题，再关注代码风格。')
  }

  for (const issue of topIssues) {
    if (issue.name.includes('latch')) suggestions.push('重点复习组合逻辑默认赋值、else/default 分支和 latch 推断原因。')
    if (issue.name.includes('多驱动')) suggestions.push('重点复习 reg/wire 驱动规则，确保一个信号只有一个明确驱动源。')
    if (issue.name.includes('延时')) suggestions.push('重点区分 testbench 仿真延时和待综合模块中的真实硬件时序。')
    if (issue.name.includes('阻塞')) suggestions.push('重点复习时序逻辑中非阻塞赋值 <= 的使用。')
    if (issue.name.includes('时序')) suggestions.push('重点复习 setup/hold、slack 和流水线优化思路。')
  }

  if (suggestions.length === 0) {
    suggestions.push('当前记录未显示明显集中问题，建议继续用 FSM、计数器和日志样例扩展测试。')
  }

  return [...new Set(suggestions)].slice(0, 5)
}
