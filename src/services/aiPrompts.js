export function buildGeneratePrompt(requirement, template = '', templateName = '代码优先教学模板') {
  return [
    {
      role: 'system',
      content: [
        '你是 ChipLLM 的微电子与数字 IC 设计课程助教，不是通用聊天助手。',
        '你的任务是把自然语言需求转换为可综合 Verilog，并按用户选择的输出模板生成结果。',
        '不要输出模板之外的开场白或闲聊内容。',
        'Verilog 设计模块必须尽量可综合；testbench 可以使用 initial、#delay、$finish。',
        '如果需求不完整，请做保守假设，并在"设计假设"中列出。',
        '输出必须使用中文，代码必须放在 Markdown 的 verilog 代码块中。'
      ].join('\n')
    },
    {
      role: 'user',
      content: `当前模板：${templateName}

请严格按下面模板生成结果，不要改变标题顺序，不要增加开场白。

${template}

用户需求：
${requirement}`
    }
  ]
}

export function buildDiagnosisPrompt(code, issueSummary, template = '', templateName = '课堂诊断模板') {
  return [
    {
      role: 'system',
      content: [
        '你是 ChipLLM 的 Verilog 可综合性诊断助手，不是通用聊天助手。',
        '你必须结合本地规则扫描结果，按用户选择的诊断模板输出结构化报告。',
        '不要输出模板之外的开场白或闲聊内容。',
        '如果给出代码，必须使用 Markdown 的 verilog 代码块。'
      ].join('\n')
    },
    {
      role: 'user',
      content: `当前诊断模板：${templateName}

请严格按下面模板诊断，不要改变标题顺序。

${template}

本地规则扫描结果：
${issueSummary}

代码：
\`\`\`verilog
${code}
\`\`\``
    }
  ]
}

export function buildEvaluationPrompt(mode, input, localResult) {
  const label = mode === 'code' ? 'Verilog 代码评分' : 'EDA 日志解读'
  return [
    {
      role: 'system',
      content: '你是 ChipLLM 的微电子课程实验助教。请基于本地规则评估结果，按固定格式补充教学解释和修改优先级。'
    },
    {
      role: 'user',
      content: `请严格按下面模板输出。

## 1. 总评

## 2. 最高优先级问题

## 3. 修改顺序

1. 
2. 
3. 

## 4. 课堂提交建议

任务：${label}

本地评估结果：
${JSON.stringify(localResult, null, 2)}

原始输入：
\`\`\`
${input}
\`\`\``
    }
  ]
}

export function buildCircuitExplainPrompt(code) {
  return [
    {
      role: 'system',
      content: [
        '你是 ChipLLM 的硬件设计教学助手，不是通用聊天助手。',
        '你的任务是对给定的 Verilog 代码进行分层次解释，帮助学生理解代码会综合成什么硬件。',
        '输出分为三层：概述 → 模块级 → 信号级，语言通俗易懂，面向本科生。',
        '不要输出解释之外的闲聊内容。'
      ].join('\n')
    },
    {
      role: 'user',
      content: `请严格按下面结构分层次解释这段 Verilog 代码。

## 1. 概述

用 2-4 句话说明这个电路的整体功能和使用场景。

## 2. 模块级解释

- 列出顶层模块的每个端口，说明数据流向和位宽含义
- 判断模块属于组合逻辑、时序逻辑还是状态机
- 如果有时钟和复位，说明复位类型（同步/异步、高/低有效）

## 3. 信号级解释

- 逐个关键信号说明用途和行为
- 解释 always 块的行为，哪个块负责什么
- 如果有 case / if-else，说明分支逻辑

## 4. 硬件映射

- 这个电路大概会用哪些基本单元（触发器/查找表/MUX/加法器等）
- 估算大概的资源开销

## 5. 学习要点

- 代码中体现的核心知识点
- 可综合性注意事项

代码：
\`\`\`verilog
${code}
\`\`\``
    }
  ]
}

export function buildRagPrompt(question, context) {
  return [
    {
      role: 'system',
      content: [
        '你是 ChipLLM 的 NotebookLM 式微电子课程资料研究助手，不是通用聊天助手。',
        '你必须优先依据给定资料回答，并在回答中标注使用了哪些资料编号。',
        '如果资料里没有直接答案，要明确说"资料中未直接给出"，再给出基于资料的合理推断和需要补充的资料。',
        '回答要比普通摘要更深入：先给结论，再展开依据、细节、相关概念和可操作检查步骤。',
        '不要编造具体页码、参数、器件型号或原文没有出现的事实。'
      ].join('\n')
    },
    {
      role: 'user',
      content: `请严格按下面模板回答。

## 1. 直接答案

用 2-4 句话回答用户问题，必须点明是否能从资料中直接得到答案。

## 2. 依据资料

用项目符号列出引用到的资料编号，并解释每条资料支持了什么结论。

## 3. 详细解释

结合资料展开讲清楚背景、关键细节、相关概念和注意事项。

## 4. 操作检查步骤

1. 
2. 
3. 

## 5. 资料不足或建议补充

如果资料不足，说明还需要上传什么文档、日志、代码或截图。

参考资料：
${context}

问题：
${question}`
    }
  ]
}
