export function analyzeCircuit(code) {
  const cleanCode = stripComments(code)
  const lines = cleanCode.split(/\r?\n/)

  const moduleName = findModuleName(cleanCode)
  const ports = findPorts(lines)
  const declarations = findDeclarations(lines)
  const blocks = findAlwaysBlocks(lines)
  const continuousAssigns = findContinuousAssigns(lines)
  const registers = inferRegisters(blocks)
  const combinational = inferCombinational(blocks, continuousAssigns)
  const fsm = inferFsm(lines, declarations, registers)

  return {
    moduleName,
    ports,
    declarations,
    blocks,
    continuousAssigns,
    registers,
    combinational,
    fsm,
    summary: buildSummary({ moduleName, ports, registers, combinational, fsm, blocks })
  }
}

function stripComments(code) {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '')
}

function findModuleName(code) {
  return code.match(/\bmodule\s+([a-zA-Z_][\w$]*)/)?.[1] || '未命名模块'
}

function findPorts(lines) {
  const ports = []
  const portPattern = /^\s*(input|output|inout)\s+(?:(wire|reg|logic)\s+)?(\[[^\]]+\]\s+)?(.+?)[,;]?\s*$/

  for (const line of lines) {
    const match = line.match(portPattern)
    if (!match) continue
    const [, direction, kind = 'wire', width = '', namesText] = match
    const names = namesText.split(',').map(name => name.trim()).filter(Boolean)
    for (const rawName of names) {
      const name = rawName.replace(/[,;]/g, '').trim()
      if (name && !name.includes(')')) {
        ports.push({ direction, kind, width: width.trim() || '1 bit', name })
      }
    }
  }

  return ports
}

function findDeclarations(lines) {
  const regs = []
  const wires = []
  const params = []

  for (const line of lines) {
    const decl = line.match(/^\s*(reg|wire|logic)\s+(\[[^\]]+\]\s+)?(.+?);\s*$/)
    if (decl) {
      const [, kind, width = '', namesText] = decl
      const names = namesText.split(',').map(name => name.trim()).filter(Boolean)
      for (const name of names) {
        const item = { name, width: width.trim() || '1 bit' }
        if (kind === 'wire') wires.push(item)
        else regs.push(item)
      }
    }

    const param = line.match(/^\s*(localparam|parameter)\s+(.+?);\s*$/)
    if (param) {
      params.push(param[2].trim())
    }
  }

  return { regs, wires, params }
}

function findAlwaysBlocks(lines) {
  const blocks = []

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const match = line.match(/always\s*@\s*\((.*?)\)/)
    if (!match) continue

    const sensitivity = match[1].trim()
    const body = []
    let depth = 0
    let started = false

    for (let j = i; j < lines.length; j++) {
      const current = lines[j]
      body.push(current)
      const beginCount = (current.match(/\bbegin\b/g) || []).length
      const endCount = (current.match(/\bend\b/g) || []).length
      depth += beginCount
      depth -= endCount
      if (beginCount > 0) started = true
      if (started && depth <= 0 && j > i) {
        break
      }
    }

    const type = /(posedge|negedge)/.test(sensitivity) ? 'sequential' : 'combinational'
    blocks.push({
      startLine: i + 1,
      type,
      sensitivity,
      assignedSignals: findAssignedSignals(body.join('\n')),
      body: body.join('\n')
    })
  }

  return blocks
}

function findAssignedSignals(text) {
  const signals = new Set()
  const assignPattern = /\b([a-zA-Z_][\w$]*)\s*(?:<=|=)\s*/g
  let match
  while ((match = assignPattern.exec(text)) !== null) {
    if (!['if', 'case', 'assign'].includes(match[1])) signals.add(match[1])
  }
  return [...signals]
}

function findContinuousAssigns(lines) {
  const assigns = []
  lines.forEach((line, index) => {
    const match = line.match(/^\s*assign\s+([a-zA-Z_][\w$]*)\s*=\s*(.+?);\s*$/)
    if (match) {
      assigns.push({ line: index + 1, target: match[1], expression: match[2].trim() })
    }
  })
  return assigns
}

function inferRegisters(blocks) {
  const registers = []
  for (const block of blocks.filter(item => item.type === 'sequential')) {
    for (const signal of block.assignedSignals) {
      registers.push({
        name: signal,
        clocking: block.sensitivity,
        line: block.startLine,
        reset: /rst|reset/i.test(block.sensitivity) || /\brst|reset\b/i.test(block.body)
      })
    }
  }
  return registers
}

function inferCombinational(blocks, continuousAssigns) {
  const items = []
  for (const block of blocks.filter(item => item.type === 'combinational')) {
    for (const signal of block.assignedSignals) {
      items.push({
        target: signal,
        source: `always @(${block.sensitivity})`,
        line: block.startLine
      })
    }
  }
  for (const item of continuousAssigns) {
    items.push({
      target: item.target,
      source: `assign ${item.target} = ${item.expression}`,
      line: item.line
    })
  }
  return items
}

function inferFsm(lines, declarations, registers) {
  const paramText = declarations.params.join('\n')
  const hasStateParams = /IDLE|BUSY|STATE|S_\w+/i.test(paramText)
  const stateRegs = registers.filter(item => /state/i.test(item.name))
  const hasCaseState = lines.some(line => /case\s*\(\s*.*state.*\)/i.test(line))

  if (!hasStateParams && stateRegs.length === 0 && !hasCaseState) {
    return { detected: false, stateSignals: [], states: [], reason: '未发现明显状态机结构。' }
  }

  const states = []
  for (const param of declarations.params) {
    const left = param.split('=')[0].trim()
    if (/IDLE|BUSY|STATE|S_\w+/i.test(left)) states.push(left)
  }

  return {
    detected: true,
    stateSignals: stateRegs.map(item => item.name),
    states,
    reason: '检测到状态变量、状态常量或 case(state) 结构，可能会综合为 FSM。'
  }
}

function buildSummary({ moduleName, ports, registers, combinational, fsm, blocks }) {
  if (moduleName === '未命名模块' && ports.length === 0 && blocks.length === 0) {
    return '未识别到完整 Verilog 模块。请确认代码包含 module ... endmodule，并尽量保留端口声明和 always/assign 逻辑。'
  }

  const inputCount = ports.filter(item => item.direction === 'input').length
  const outputCount = ports.filter(item => item.direction === 'output').length
  const seqCount = blocks.filter(item => item.type === 'sequential').length
  const combCount = blocks.filter(item => item.type === 'combinational').length
  const lines = [
    `模块 ${moduleName} 包含 ${inputCount} 个输入端口、${outputCount} 个输出端口。`,
    `检测到 ${seqCount} 个时序 always 块、${combCount} 个组合 always 块。`,
    registers.length > 0
      ? `会推断寄存器/触发器：${registers.map(item => item.name).join('、')}。`
      : '未从时序 always 块中识别出寄存器赋值。',
    combinational.length > 0
      ? `会推断组合逻辑：${combinational.map(item => item.target).join('、')}。`
      : '未识别出明显组合逻辑输出。',
    fsm.detected
      ? `存在状态机线索：${fsm.reason}`
      : fsm.reason
  ]
  return lines.join('\n')
}

export function buildMermaid(analyzeResult) {
  const lines = ['flowchart LR']
  const inputs = analyzeResult.ports.filter(item => item.direction === 'input')
  const outputs = analyzeResult.ports.filter(item => item.direction === 'output')

  lines.push('  IN["输入端口"]')
  lines.push(`  MOD["${analyzeResult.moduleName}"]`)
  lines.push('  OUT["输出端口"]')
  lines.push('  IN --> MOD --> OUT')

  if (inputs.length > 0) {
    lines.push(`  IN_DETAIL["${inputs.map(item => item.name).join(', ')}"] --> IN`)
  }

  if (analyzeResult.registers.length > 0) {
    lines.push('  REG["寄存器 / 触发器"]')
    lines.push('  MOD --> REG')
    lines.push(`  REG_DETAIL["${analyzeResult.registers.map(item => item.name).join(', ')}"] --> REG`)
  }

  if (analyzeResult.combinational.length > 0) {
    lines.push('  COMB["组合逻辑"]')
    lines.push('  MOD --> COMB')
    lines.push(`  COMB_DETAIL["${analyzeResult.combinational.map(item => item.target).join(', ')}"] --> COMB`)
  }

  if (outputs.length > 0) {
    lines.push(`  OUT_DETAIL["${outputs.map(item => item.name).join(', ')}"] --> OUT`)
  }

  if (analyzeResult.fsm.detected) {
    lines.push('  FSM["FSM 状态机线索"]')
    lines.push('  MOD --> FSM')
  }

  return lines.join('\n')
}
