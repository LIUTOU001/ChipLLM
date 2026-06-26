<template>
  <section class="page circuit-page">
    <div class="panel">
      <h3>📊 电路理解</h3>
      <p>粘贴 Verilog 代码，系统会提取端口、寄存器、组合逻辑和状态机线索，帮助理解代码会变成什么硬件。还可一键调用 AI 生成深度解释。</p>
      <div class="quick-grid">
        <button v-for="example in circuitExamples" :key="example.label" @click="useExample(example)">
          {{ example.label }}
        </button>
      </div>
      <FileImportButton label="导入 Verilog 文件" accept=".v,.sv,.vh,.txt" @loaded="code = $event.text" />
      <textarea v-model="code" class="code-input" placeholder="在这里粘贴 Verilog 代码..." />
      <p class="muted">粘贴或导入完整 Verilog 模块后，点击按钮生成结构摘要。需要深度解释可点击「AI 深度解释」。</p>
      <div class="actions">
        <button type="button" class="primary" @click="analyze">
          {{ analyzing ? '正在分析...' : '解释电路结构' }}
        </button>
        <button type="button" :disabled="aiLoading || !code.trim()" @click="deepExplain">
          {{ aiLoading ? '正在生成...' : 'AI 深度解释' }}
        </button>
      </div>
    </div>

    <div class="panel">
      <h3>结构摘要</h3>
      <p v-if="statusText" class="muted">{{ statusText }}</p>
      <div v-if="error" class="empty danger-text">{{ error }}</div>
      <pre v-if="result">{{ result.summary }}</pre>
      <div v-else-if="!error" class="empty">
        {{ hasAnalyzed ? '没有提取到结构信息，请检查输入是否是完整 Verilog 模块。' : '分析结果会显示在这里。' }}
      </div>
    </div>

    <div v-if="result" class="panel wide">
      <h3>硬件结构清单</h3>
      <div class="structure-grid">
        <div>
          <h4>端口</h4>
          <ul>
            <li v-for="port in result.ports" :key="`${port.direction}-${port.name}`">
              {{ port.direction }} {{ port.width }} {{ port.name }}
            </li>
          </ul>
        </div>
        <div>
          <h4>寄存器 / 触发器</h4>
          <ul>
            <li v-for="reg in result.registers" :key="`${reg.name}-${reg.line}`">
              {{ reg.name }}，第 {{ reg.line }} 行，{{ reg.reset ? '含复位线索' : '未识别复位' }}
            </li>
            <li v-if="result.registers.length === 0">未识别</li>
          </ul>
        </div>
        <div>
          <h4>组合逻辑</h4>
          <ul>
            <li v-for="item in result.combinational" :key="`${item.target}-${item.line}`">
              {{ item.target }}，来源：{{ item.source }}
            </li>
            <li v-if="result.combinational.length === 0">未识别</li>
          </ul>
        </div>
        <div>
          <h4>状态机线索</h4>
          <p>{{ result.fsm.reason }}</p>
          <p v-if="result.fsm.states?.length">状态常量：{{ result.fsm.states.join('、') }}</p>
          <p v-if="result.fsm.stateSignals?.length">状态寄存器：{{ result.fsm.stateSignals.join('、') }}</p>
        </div>
      </div>
    </div>

    <div v-if="result" class="panel wide result">
      <h3>Mermaid 结构图</h3>
      <pre>{{ mermaid }}</pre>
    </div>

    <div v-if="aiExplanation" class="panel wide result">
      <h3>AI 深度解释</h3>
      <ResultViewer :content="aiExplanation" />
    </div>
  </section>
</template>

<script setup>
import { ref } from 'vue'
import FileImportButton from '../components/FileImportButton.vue'
import ResultViewer from '../components/ResultViewer.vue'
import { analyzeCircuit, buildMermaid } from '../services/circuitAnalyzer'
import { addHistoryRecord } from '../services/learningHistory'
import { callModel } from '../services/modelClient'
import { buildCircuitExplainPrompt } from '../services/aiPrompts'

const circuitExamples = [
  {
    label: '8 位计数器',
    code: `module counter8_async_rst_n (
  input  wire       clk,
  input  wire       rst_n,
  input  wire       en,
  output reg  [7:0] count
);

always @(posedge clk or negedge rst_n) begin
  if (!rst_n)
    count <= 8'd0;
  else if (en)
    count <= count + 8'd1;
end

endmodule`
  },
  {
    label: '组合 MUX',
    code: `module mux2 (
  input  wire a,
  input  wire b,
  input  wire sel,
  output reg  y
);

always @(*) begin
  if (sel)
    y = b;
  else
    y = a;
end

endmodule`
  },
  {
    label: '简单 FSM',
    code: `module simple_fsm (
  input  wire clk,
  input  wire rst_n,
  input  wire start,
  input  wire done,
  output reg  busy
);

localparam IDLE = 1'b0;
localparam BUSY = 1'b1;

reg state;
reg next_state;

always @(posedge clk or negedge rst_n) begin
  if (!rst_n)
    state <= IDLE;
  else
    state <= next_state;
end

always @(*) begin
  next_state = state;
  busy = 1'b0;
  case (state)
    IDLE: if (start) next_state = BUSY;
    BUSY: begin
      busy = 1'b1;
      if (done) next_state = IDLE;
    end
    default: next_state = IDLE;
  endcase
end

endmodule`
  }
]

const code = ref('')
const result = ref(null)
const mermaid = ref('')
const error = ref('')
const analyzing = ref(false)
const hasAnalyzed = ref(false)
const statusText = ref('')
const aiExplanation = ref('')
const aiLoading = ref(false)

function useExample(example) {
  code.value = example.code
  setTimeout(() => {
    runAnalysis('示例分析')
  }, 0)
}

function analyze() {
  if (!code.value.trim()) {
    result.value = null
    mermaid.value = ''
    hasAnalyzed.value = true
    statusText.value = ''
    error.value = '请先粘贴 Verilog 代码，或点击上方示例。'
    return
  }

  runAnalysis('手动分析')
}

function runAnalysis(source = '自动预分析') {
  if (!code.value.trim()) return
  analyzing.value = true
  error.value = ''
  result.value = null
  mermaid.value = ''
  hasAnalyzed.value = true
  aiExplanation.value = ''

  try {
    const analysis = analyzeCircuit(code.value)
    result.value = analysis
    mermaid.value = buildMermaid(analysis)
    statusText.value = `${source}完成：${new Date().toLocaleTimeString()}`
  } catch (err) {
    error.value = `分析失败：${err.message || '请检查 Verilog 代码格式。'}`
    statusText.value = `${source}失败：${new Date().toLocaleTimeString()}`
  } finally {
    analyzing.value = false
  }
}

async function deepExplain() {
  if (!code.value.trim()) return
  aiLoading.value = true
  aiExplanation.value = ''
  try {
    const modelResult = await callModel(buildCircuitExplainPrompt(code.value))
    aiExplanation.value = modelResult.offline
      ? `## AI 深度解释\n\n当前未配置 API Key，无法生成深度解释。请配置 DeepSeek API Key 后重试。\n\n## 本地分析摘要\n\n${result.value?.summary || '请先点击"解释电路结构"获得本地分析结果。'}`
      : modelResult.content
    addHistoryRecord({
      type: '电路理解',
      input: `电路解释：${code.value.substring(0, 200)}`,
      output: aiExplanation.value,
      usedAI: !modelResult.offline
    })
  } finally {
    aiLoading.value = false
  }
}
</script>

<style scoped>
.danger-text {
  color: #991b1b;
}
</style>
