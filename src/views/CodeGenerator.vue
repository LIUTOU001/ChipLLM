<template>
  <section class="page">
    <div class="panel">
      <h3>✏️ 代码生成</h3>
      <p>输入自然语言需求，生成可综合 Verilog、testbench 和硬件结构解释。</p>

      <div class="preset-box">
        <label for="template-select">AI 输出模板</label>
        <select id="template-select" v-model="selectedTemplateId">
          <option v-for="template in outputTemplates" :key="template.id" :value="template.id">
            {{ template.name }}
          </option>
        </select>
        <p>{{ currentTemplate.description }}</p>
        <textarea
          v-if="selectedTemplateId === 'custom'"
          v-model="customTemplate"
          class="template-editor"
          placeholder="按你希望的顺序写标题，例如：&#10;## 1. Verilog 代码&#10;## 2. Testbench&#10;## 3. 讲解&#10;## 4. 可综合性检查"
        />
      </div>

      <div class="quick-grid">
        <button v-for="example in generationExamples" :key="example.label" @click="useExample(example)">
          {{ example.label }}
        </button>
      </div>
      <textarea v-model="requirement" placeholder="例如：设计一个支持异步低电平复位的 8 位计数器，en 为 1 时每个时钟上升沿加 1。" />
      <div class="actions">
        <button class="primary" :disabled="loading || !requirement.trim()" @click="generate">生成 Verilog</button>
      </div>
    </div>

    <div class="panel result">
      <div v-if="loading" class="empty">正在生成...</div>
      <ResultViewer v-else :content="output" />
    </div>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue'
import ResultViewer from '../components/ResultViewer.vue'
import { buildGeneratePrompt } from '../services/aiPrompts'
import { generationExamples } from '../services/demoExamples'
import { addHistoryRecord } from '../services/learningHistory'
import { callModel } from '../services/modelClient'

const requirement = ref('')
const output = ref('')
const loading = ref(false)
const selectedTemplateId = ref('codeFirst')

const outputTemplates = [
  {
    id: 'codeFirst',
    name: '代码优先教学模板',
    description: '先给 Verilog 和 testbench，再解释端口、硬件结构和可综合性。',
    template: `## 1. Verilog 设计模块

\`\`\`verilog
// 这里放可综合 Verilog 设计模块
\`\`\`

## 2. Testbench

\`\`\`verilog
// 这里放可运行 testbench
\`\`\`

## 3. 端口说明

| 端口 | 方向 | 位宽 | 功能 |
| --- | --- | --- | ---

## 4. 硬件结构解释

- 寄存器：
- 组合逻辑：
- 时钟/复位：
- 状态机或数据通路：

## 5. 可综合性检查

- 是否使用设计模块中的 #delay：
- 是否使用推荐的时序赋值 <=：
- 是否存在 latch 风险：
- 是否存在多驱动风险：

## 6. 设计假设

- 如果需求没有说明的地方，在这里列出假设；如果没有假设，写"无额外假设"。`
  },
  {
    id: 'reportFirst',
    name: '报告优先模板',
    description: '适合写作业报告，先说明设计目标和设计思路，再给代码。',
    template: `## 1. 设计目标

## 2. 设计思路

## 3. Verilog 设计模块

\`\`\`verilog
// 这里放可综合 Verilog 设计模块
\`\`\`

## 4. Testbench

\`\`\`verilog
// 这里放可运行 testbench
\`\`\`

## 5. 可综合性检查

## 6. 课堂讲解要点`
  },
  {
    id: 'codeOnly',
    name: '只生成代码模板',
    description: '适合快速复制，只输出设计模块、testbench 和少量注意事项。',
    template: `## 1. Verilog 设计模块

\`\`\`verilog
// 这里放可综合 Verilog 设计模块
\`\`\`

## 2. Testbench

\`\`\`verilog
// 这里放可运行 testbench
\`\`\`

## 3. 注意事项

- 只列出最关键的可综合性注意事项。`
  },
  {
    id: 'custom',
    name: '自定义顺序',
    description: '按下面文本框里的标题和顺序输出。',
    template: ''
  }
]

const customTemplate = ref(`## 1. Verilog 代码

\`\`\`verilog
// 这里放可综合 Verilog 设计模块
\`\`\`

## 2. Testbench

\`\`\`verilog
// 这里放可运行 testbench
\`\`\`

## 3. 讲解

## 4. 可综合性检查`)

const currentTemplate = computed(() => {
  return outputTemplates.find(template => template.id === selectedTemplateId.value) || outputTemplates[0]
})

const activeTemplateText = computed(() => {
  if (selectedTemplateId.value === 'custom') return customTemplate.value.trim() || outputTemplates[0].template
  return currentTemplate.value.template
})

function useExample(example) {
  requirement.value = example.requirement
}

function localFallback(text, reason = '') {
  return `${reason ? `## AI 未启用原因\n\n${reason}\n\n` : ''}## Verilog 模块\n\n\`\`\`verilog\nmodule counter8_async_rst_n (\n  input  wire       clk,\n  input  wire       rst_n,\n  input  wire       en,\n  output reg  [7:0] count\n);\n\nalways @(posedge clk or negedge rst_n) begin\n  if (!rst_n)\n    count <= 8'd0;\n  else if (en)\n    count <= count + 8'd1;\nend\n\nendmodule\n\`\`\`\n\n## Testbench\n\n\`\`\`verilog\nmodule tb_counter8_async_rst_n;\n  reg clk;\n  reg rst_n;\n  reg en;\n  wire [7:0] count;\n\n  counter8_async_rst_n dut (.clk(clk), .rst_n(rst_n), .en(en), .count(count));\n\n  initial clk = 1'b0;\n  always #5 clk = ~clk;\n\n  initial begin\n    rst_n = 1'b0;\n    en = 1'b0;\n    #12 rst_n = 1'b1;\n    #10 en = 1'b1;\n    #80 en = 1'b0;\n    #20 $finish;\n  end\nendmodule\n\`\`\`\n\n## 教学解释\n\n该设计会综合为 8 个 D 触发器和一个加 1 组合逻辑。复位信号 rst_n 出现在敏感列表中，因此它是异步低电平复位。时序逻辑使用非阻塞赋值 <=，这是可综合寄存器逻辑的推荐写法。\n\n当前处于本地示例模式。AI 正常工作时，会按你的具体需求生成更贴合的代码。\n\n## 原始需求\n\n${text}`
}

async function generate() {
  loading.value = true
  output.value = ''
  try {
    const result = await callModel(buildGeneratePrompt(requirement.value, activeTemplateText.value, currentTemplate.value.name))
    output.value = result.offline ? localFallback(requirement.value, result.message) : result.content
    addHistoryRecord({
      type: '代码生成',
      input: `${currentTemplate.value.name}：${requirement.value}`,
      output: output.value,
      usedAI: !result.offline
    })
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.preset-box {
  margin: 12px 0;
  padding: 10px 12px;
  border: 1px solid #e5e5e5;
  border-radius: 6px;
  background: #f0f0f3;
  color: #202123;
  font-size: 13px;
  line-height: 1.55;
}

.preset-box label {
  display: block;
  margin-bottom: 6px;
  font-weight: 700;
}

.preset-box select,
.preset-box textarea {
  background: #ffffff;
  color: #202123;
  border: 1px solid #d9d9e3;
}

.preset-box p {
  margin: 8px 0 0;
  color: #6e6e80;
  font-size: 13px;
}

.template-editor {
  min-height: 170px;
  margin-top: 10px;
  font-family: Consolas, "Courier New", monospace;
  font-size: 13px;
}
</style>
