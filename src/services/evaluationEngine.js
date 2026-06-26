import { diagnoseVerilog } from './verilogRules'
import { analyzeCircuit } from './circuitAnalyzer'

export const logExamples = [
  {
    label: 'Latch warning',
    text: `[Synth 8-327] inferring latch for variable 'y' in module 'latch_bad'
[Synth 8-3331] design latch_bad has unconnected input b
INFO: synth_design completed`
  },
  {
    label: 'Multiple drivers',
    text: `Error (10028): Can't resolve multiple constant drivers for net "q" at multidrive_bad.v(8)
Error (10029): Constant driver at multidrive_bad.v(12)
Error: Quartus Prime Analysis & Synthesis was unsuccessful`
  },
  {
    label: 'Timing violation',
    text: `Slack (VIOLATED) : -0.342ns
Source: state_reg[0]/Q
Destination: busy_reg/D
Requirement: 10.000ns
Data Path Delay: 10.342ns`
  }
]

const logRules = [
  {
    type: 'Latch 推断',
    severity: '严重',
    pattern: /latch|inferring latch/i,
    explanation: '综合工具推断出锁存器，通常来自组合逻辑分支赋值不完整。',
    suggestion: '检查 always @(*) 中的 if/case 是否覆盖所有路径，添加默认赋值或 else/default 分支。'
  },
  {
    type: '多驱动',
    severity: '严重',
    pattern: /multiple.*driver|multiple constant drivers|can't resolve multiple/i,
    explanation: '同一信号存在多个驱动源，综合器无法确定唯一硬件连接。',
    suggestion: '将该信号的赋值合并到同一个 always 块或一个连续赋值中。'
  },
  {
    type: '时序违例',
    severity: '严重',
    pattern: /slack.*violated|timing violation|setup.*violation/i,
    explanation: '数据路径延迟超过时钟周期要求，可能导致寄存器采样错误。',
    suggestion: '考虑降低时钟频率、拆分组合逻辑、加入流水线或检查约束是否正确。'
  },
  {
    type: '位宽不匹配',
    severity: '中等',
    pattern: /width mismatch|truncat|extend/i,
    explanation: '表达式或端口连接存在位宽差异，可能导致截断或隐式扩展。',
    suggestion: '显式声明位宽，并检查赋值两侧和端口连接宽度。'
  },
  {
    type: '未使用信号',
    severity: '轻微',
    pattern: /unused|unconnected|not used/i,
    explanation: '存在未连接或未使用信号，可能是冗余代码，也可能是遗漏连接。',
    suggestion: '确认该信号是否应该连接到模块端口或内部逻辑。'
  },
  {
    type: '组合环路',
    severity: '严重',
    pattern: /combinational loop|logic loop/i,
    explanation: '组合逻辑中存在反馈环，可能导致不稳定或无法收敛。',
    suggestion: '检查 assign 和 always @(*)，必要时加入寄存器切断反馈路径。'
  }
]

export function evaluateLog(logText) {
  const findings = []
  const lines = logText.split(/\r?\n/)

  lines.forEach((line, index) => {
    for (const rule of logRules) {
      if (rule.pattern.test(line)) {
        findings.push({
          line: index + 1,
          snippet: line.trim(),
          type: rule.type,
          severity: rule.severity,
          explanation: rule.explanation,
          suggestion: rule.suggestion
        })
      }
    }
  })

  return {
    score: scoreFromFindings(findings),
    findings,
    summary: buildLogSummary(findings)
  }
}

export function evaluateCode(code) {
  const issues = diagnoseVerilog(code)
  const circuit = analyzeCircuit(code)
  const categories = [
    scoreCategory('可综合性', 35, issues.filter(issue => ['不可综合延时', '系统任务不可综合', '潜在多驱动'].includes(issue.type))),
    scoreCategory('时序规范', 20, issues.filter(issue => issue.type === '时序逻辑阻塞赋值')),
    scoreCategory('复位设计', 15, missingResetIssues(circuit)),
    scoreCategory('组合逻辑完整性', 15, issues.filter(issue => issue.type === '可能推断 latch')),
    scoreCategory('结构可读性', 15, readabilityIssues(code, circuit))
  ]

  const total = categories.reduce((sum, item) => sum + item.score, 0)
  const level = total >= 85 ? '优秀' : total >= 70 ? '可提交但需复查' : total >= 55 ? '需要修改' : '不建议提交'

  return {
    total,
    level,
    categories,
    issues,
    summary: `综合评分 ${total}/100，结论：${level}。`
  }
}

function scoreCategory(name, weight, relatedIssues) {
  const penalty = relatedIssues.reduce((sum, issue) => {
    if (issue.severity === '严重') return sum + 14
    if (issue.severity === '中等') return sum + 8
    return sum + 4
  }, 0)
  return {
    name,
    weight,
    score: Math.max(0, weight - penalty),
    issues: relatedIssues
  }
}

function missingResetIssues(circuit) {
  return circuit.registers
    .filter(item => !item.reset)
    .map(item => ({
      line: item.line,
      severity: '中等',
      type: '缺少复位线索',
      snippet: item.name,
      reason: '该寄存器所在时序块未识别到复位条件，实验验收中可能被要求补充复位。',
      suggestion: '根据设计需求增加同步或异步复位分支。'
    }))
}

function readabilityIssues(code, circuit) {
  const issues = []
  if (!/\bmodule\b/.test(code) || !/\bendmodule\b/.test(code)) {
    issues.push({
      line: 1,
      severity: '严重',
      type: '模块边界不完整',
      snippet: 'module / endmodule',
      reason: '缺少完整模块边界会导致工具无法解析。',
      suggestion: '补全 module 声明和 endmodule。'
    })
  }
  if (circuit.ports.length === 0) {
    issues.push({
      line: 1,
      severity: '中等',
      type: '端口信息不清晰',
      snippet: 'ports',
      reason: '未识别到明确 input/output 端口，不利于综合和实验接线。',
      suggestion: '使用 input/output 显式声明模块接口。'
    })
  }
  return issues
}

function scoreFromFindings(findings) {
  const penalty = findings.reduce((sum, item) => {
    if (item.severity === '严重') return sum + 20
    if (item.severity === '中等') return sum + 10
    return sum + 4
  }, 0)
  return Math.max(0, 100 - penalty)
}

function buildLogSummary(findings) {
  if (findings.length === 0) {
    return '未在日志中发现内置规则覆盖的典型综合/时序问题。建议继续检查完整报告。'
  }
  const serious = findings.filter(item => item.severity === '严重').length
  return `识别到 ${findings.length} 个问题，其中严重问题 ${serious} 个。优先处理严重项，再复查 warning。`
}
