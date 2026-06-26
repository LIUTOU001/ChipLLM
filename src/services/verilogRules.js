export function diagnoseVerilog(code) {
  const lines = code.split(/\r?\n/)
  const issues = []
  const declarations = collectDeclarations(lines)

  lines.forEach((line, index) => {
    const lineNo = index + 1
    const trimmed = line.trim()
    const codeOnly = stripLineComment(trimmed)

    if (/#\s*\d+/.test(codeOnly)) {
      issues.push({
        line: lineNo,
        severity: '严重',
        type: '不可综合延时',
        snippet: trimmed,
        reason: '延时控制只用于仿真时间推进，无法直接映射为确定的组合逻辑或触发器。',
        suggestion: '删除 #delay，用时钟边沿、计数器或状态机表达真实硬件时序。'
      })
    }

    if (/^\s*initial\b/.test(codeOnly)) {
      issues.push({
        line: lineNo,
        severity: '中等',
        type: 'initial 初始化风险',
        snippet: trimmed,
        reason: 'initial 在部分 FPGA 初始化场景可用，但通用可综合设计不应依赖它表达复位行为。',
        suggestion: '使用同步或异步复位分支初始化寄存器。'
      })
    }

    if (/\$display|\$monitor|\$finish|\$readmem/.test(codeOnly)) {
      issues.push({
        line: lineNo,
        severity: '严重',
        type: '系统任务不可综合',
        snippet: trimmed,
        reason: '系统任务用于仿真、打印或文件交互，不能综合成硬件电路。',
        suggestion: '将系统任务保留在 testbench 中，不要放入待综合模块。'
      })
    }

    if (/always\s*@\s*\((?!\s*\*\s*\))/.test(codeOnly) && !/\b(posedge|negedge)\b/.test(codeOnly)) {
      issues.push({
        line: lineNo,
        severity: '提示',
        type: '组合逻辑敏感列表不完整风险',
        snippet: trimmed,
        reason: '组合逻辑建议使用 always @(*)，手写敏感列表容易漏信号，导致仿真结果与综合硬件不一致。',
        suggestion: '将组合逻辑 always @(a or b) 改为 always @(*)。'
      })
    }

    if (/[%/]/.test(codeOnly) && !/^\s*\/\//.test(trimmed)) {
      issues.push({
        line: lineNo,
        severity: '提示',
        type: '除法或取模综合代价高',
        snippet: trimmed,
        reason: '除法和取模通常会综合出较复杂的组合逻辑或专用资源，对面积和时序不友好。',
        suggestion: '如果除数是 2 的幂，优先使用移位；复杂除法建议明确说明硬件资源代价。'
      })
    }
  })

  findSequentialBlocking(lines, issues)
  findPossibleLatch(lines, issues)
  findMultipleDrivers(lines, issues)
  findCaseWithoutDefault(lines, issues)
  findDeclarationAssignmentMismatch(lines, issues, declarations)
  findWidthTruncation(lines, issues, declarations)

  return issues
}

function stripLineComment(line) {
  return line.replace(/\/\/.*$/, '')
}

function collectDeclarations(lines) {
  const declarations = new Map()

  lines.forEach((line, index) => {
    const codeOnly = stripLineComment(line)
    const declarationPattern = /\b(input|output|inout|wire|reg|logic)\b\s*(?:(wire|reg|logic)\b\s*)?(\[[^\]]+\])?\s*([a-zA-Z_][\w$]*)/g
    let match

    while ((match = declarationPattern.exec(codeOnly)) !== null) {
      const directionOrKind = match[1]
      const explicitKind = match[2]
      const widthText = match[3] || ''
      const name = match[4]
      const kind = explicitKind || (['wire', 'reg', 'logic'].includes(directionOrKind) ? directionOrKind : 'wire')
      declarations.set(name, {
        kind,
        width: parseWidth(widthText),
        line: index + 1
      })
    }
  })

  return declarations
}

function parseWidth(widthText) {
  const match = widthText.match(/\[\s*(\d+)\s*:\s*(\d+)\s*\]/)
  if (!match) return 1
  return Math.abs(Number(match[1]) - Number(match[2])) + 1
}

function findSequentialBlocking(lines, issues) {
  let inSeqAlways = false
  let startLine = 0

  lines.forEach((line, index) => {
    if (/always\s*@\s*\([^)]*(posedge|negedge)/.test(line)) {
      inSeqAlways = true
      startLine = index + 1
    }

    if (inSeqAlways && /[^<>=!]\s*=\s*[^=]/.test(line)) {
      issues.push({
        line: index + 1,
        severity: '中等',
        type: '时序逻辑阻塞赋值',
        snippet: line.trim(),
        reason: `第 ${startLine} 行开始的时序 always 块中使用阻塞赋值，可能造成仿真顺序与硬件寄存器行为理解偏差。`,
        suggestion: '时序逻辑寄存器赋值优先使用非阻塞赋值 <=。'
      })
    }

    if (inSeqAlways && /^\s*end\b/.test(line)) {
      inSeqAlways = false
    }
  })
}

function findPossibleLatch(lines, issues) {
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (!/always\s*@\s*(\(\s*\*\s*\)|\*)/.test(line)) continue

    const block = []
    for (let j = i; j < lines.length; j++) {
      block.push(lines[j])
      if (j > i && /^\s*end\b/.test(lines[j])) break
    }

    const text = block.join('\n')
    if (/\bif\s*\(/.test(text) && !/\belse\b/.test(text) && !/\bdefault\s*:/.test(text)) {
      issues.push({
        line: i + 1,
        severity: '严重',
        type: '可能推断 latch',
        snippet: line.trim(),
        reason: '组合逻辑中存在 if 分支但没有 else/default 或默认赋值，某些路径下输出会保持旧值。',
        suggestion: '在 always @(*) 开头给输出默认值，或补全所有 else/default 分支。'
      })
    }
  }
}

function findCaseWithoutDefault(lines, issues) {
  for (let i = 0; i < lines.length; i++) {
    if (!/\bcase\s*\(/.test(stripLineComment(lines[i]))) continue

    const block = []
    for (let j = i; j < lines.length; j++) {
      block.push(lines[j])
      if (/\bendcase\b/.test(lines[j])) break
    }

    const text = block.map(stripLineComment).join('\n')
    if (!/\bdefault\s*:/.test(text)) {
      issues.push({
        line: i + 1,
        severity: '中等',
        type: 'case 缺少 default',
        snippet: lines[i].trim(),
        reason: 'case 分支不完整时，组合逻辑可能保持旧值并推断 latch；状态机也可能缺少异常状态恢复路径。',
        suggestion: '为 case 增加 default 分支，并给输出或 next_state 明确赋值。'
      })
    }
  }
}

function findDeclarationAssignmentMismatch(lines, issues, declarations) {
  let inProceduralBlock = false
  let singleStatementBlock = false

  lines.forEach((line, index) => {
    const codeOnly = stripLineComment(line)
    const trimmed = line.trim()

    if (/^\s*(always|initial)\b/.test(codeOnly)) {
      inProceduralBlock = true
      singleStatementBlock = !/\bbegin\b/.test(codeOnly)
    }

    const assignMatch = codeOnly.match(/^\s*assign\s+([a-zA-Z_][\w$]*)\s*=/)
    if (assignMatch) {
      const signal = assignMatch[1]
      const declaration = declarations.get(signal)
      if (declaration?.kind === 'reg') {
        issues.push({
          line: index + 1,
          severity: '严重',
          type: 'assign 驱动 reg 风险',
          snippet: trimmed,
          reason: '连续赋值 assign 通常用于驱动 wire；reg 应在 always/initial 过程块中赋值。',
          suggestion: '将目标声明为 wire，或改用 always @(*) 对 reg 赋值。'
        })
      }
    }

    const proceduralAssign = codeOnly.match(/\b([a-zA-Z_][\w$]*)\s*(<=|=)\s*/)
    if (inProceduralBlock && proceduralAssign) {
      const signal = proceduralAssign[1]
      const declaration = declarations.get(signal)
      if (declaration?.kind === 'wire') {
        issues.push({
          line: index + 1,
          severity: '严重',
          type: '过程块赋值给 wire',
          snippet: trimmed,
          reason: 'wire 不能在 always/initial 过程块中赋值，过程块赋值目标应声明为 reg 或 logic。',
          suggestion: '把该信号声明为 reg/logic，或改用 assign 连续赋值。'
        })
      }
    }

    if (inProceduralBlock && singleStatementBlock && /;/.test(codeOnly)) {
      inProceduralBlock = false
      singleStatementBlock = false
    }

    if (inProceduralBlock && /^\s*end\b/.test(codeOnly)) {
      inProceduralBlock = false
      singleStatementBlock = false
    }
  })
}

function findWidthTruncation(lines, issues, declarations) {
  lines.forEach((line, index) => {
    const codeOnly = stripLineComment(line)
    const match = codeOnly.match(/\b([a-zA-Z_][\w$]*)\s*(?:<=|=)\s*(\w+)'[bdho]([0-9a-fA-F_xzXZ]+)/)
    if (!match) return

    const signal = match[1]
    const literalWidth = Number(match[2])
    if (Number.isNaN(literalWidth)) return
    const declaration = declarations.get(signal)
    if (!declaration || declaration.width >= literalWidth) return

    issues.push({
      line: index + 1,
      severity: '中等',
      type: '位宽截断风险',
      snippet: line.trim(),
      reason: `左侧信号 ${signal} 位宽为 ${declaration.width}，右侧常量位宽为 ${literalWidth}，综合时高位可能被截断。`,
      suggestion: '统一左右两侧位宽，或显式截取需要的低位/高位，避免隐式截断。'
    })
  })
}

function findMultipleDrivers(lines, issues) {
  const drivers = new Map()
  let currentDriver = 'top'
  let blockDepth = 0
  let alwaysCount = 0
  let pendingSingleStmt = false

  lines.forEach((line, index) => {
    const trimmed = line.trim()
    const alwaysMatch = trimmed.match(/^always\b/)
    if (alwaysMatch) {
      alwaysCount += 1
      currentDriver = `always-${alwaysCount}`
      blockDepth = 0
      pendingSingleStmt = !/\bbegin\b/.test(trimmed)
    }

    const assignMatch = trimmed.match(/^assign\s+([a-zA-Z_][\w$]*)\s*=/)
    if (assignMatch) {
      const signal = assignMatch[1]
      if (!drivers.has(signal)) drivers.set(signal, new Set())
      drivers.get(signal).add(`assign-${index + 1}`)
      return
    }

    const match = line.match(/\b([a-zA-Z_][\w$]*)\s*(<=|=)\s*/)
    if (match) {
      const signal = match[1]
      if (!['if', 'case', 'assign'].includes(signal)) {
        if (!drivers.has(signal)) drivers.set(signal, new Set())
        drivers.get(signal).add(currentDriver)
      }
    }

    if (/\bbegin\b/.test(trimmed)) {
      blockDepth += 1
      pendingSingleStmt = false
    }
    if (/\bend\b/.test(trimmed)) {
      blockDepth = Math.max(0, blockDepth - 1)
      if (blockDepth === 0 && currentDriver.startsWith('always-')) {
        currentDriver = 'top'
      }
    }

    if (pendingSingleStmt && /;/.test(trimmed)) {
      currentDriver = 'top'
      pendingSingleStmt = false
    }
  })

  for (const [signal, driverSet] of drivers.entries()) {
    if (driverSet.size > 1) {
      issues.push({
        line: 1,
        severity: '中等',
        type: '潜在多驱动',
        snippet: `${signal} 存在 ${driverSet.size} 个驱动源`,
        reason: '同一信号如果在多个 always 块或多个驱动源中赋值，可能导致综合后的驱动关系不明确。',
        suggestion: '确认该信号只在一个时序块或一个组合块中赋值，必要时合并逻辑。'
      })
    }
  }
}

export function formatIssueSummary(issues) {
  if (issues.length === 0) {
    return '本地规则没有发现典型不可综合模式。仍建议结合综合工具日志进行最终确认。'
  }
  return issues.map((issue, idx) => {
    return `${idx + 1}. 第 ${issue.line} 行 [${issue.severity}] ${issue.type}: ${issue.reason} 建议：${issue.suggestion}`
  }).join('\n')
}
