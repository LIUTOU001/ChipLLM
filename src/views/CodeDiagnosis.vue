<template>
  <section class="page diagnosis-evaluation-page">
    <div class="panel">
      <h3>🔍 代码诊断</h3>
      <p>可综合性诊断、代码评分和 EDA 日志解读三合一，用于代码修改和课堂验收。</p>

      <div class="mode-switch">
        <button :class="{ active: mode === 'synthesis' }" @click="mode = 'synthesis'">可综合性检查</button>
        <button :class="{ active: mode === 'score' }" @click="mode = 'score'">代码评分</button>
        <button :class="{ active: mode === 'log' }" @click="mode = 'log'">EDA 日志解读</button>
      </div>

      <template v-if="mode === 'synthesis'">
      <div class="diagnosis-preset">
        <label for="diagnosis-template">诊断报告模板</label>
        <select id="diagnosis-template" v-model="selectedTemplateId">
          <option v-for="template in diagnosisTemplates" :key="template.id" :value="template.id">
            {{ template.name }}
          </option>
        </select>
        <p>{{ currentTemplate.description }}</p>
        <textarea
          v-if="selectedTemplateId === 'custom'"
          v-model="customTemplate"
          class="template-editor"
          placeholder="按你希望的诊断逻辑写标题，例如：&#10;## 1. 风险等级&#10;## 2. 问题定位&#10;## 3. 原因解释&#10;## 4. 修正版代码"
        />
      </div>

      <div class="quick-grid">
        <button v-for="example in diagnosisExamples" :key="example.label" @click="useExample(example)">
          {{ example.label }}
        </button>
      </div>
      <FileImportButton label="导入 Verilog 文件" accept=".v,.sv,.vh,.txt" @loaded="code = $event.text" />
      <textarea v-model="code" class="code-input" placeholder="在这里粘贴 Verilog 代码..." />
      <div class="actions">
        <button class="primary" :disabled="loading || !code.trim()" @click="diagnose">开始诊断</button>
      </div>
      </template>

      <template v-else-if="mode === 'score'">
        <div class="quick-grid">
          <button v-for="example in diagnosisExamples" :key="example.label" @click="evaluationInput = example.code">
            {{ example.label }}
          </button>
        </div>
        <FileImportButton label="导入代码文件" accept=".v,.sv,.vh,.txt" @loaded="evaluationInput = $event.text" />
        <textarea v-model="evaluationInput" class="code-input" placeholder="粘贴 Verilog 代码进行评分..." />
        <div class="actions">
          <button class="primary" :disabled="loading || !evaluationInput.trim()" @click="runEvaluation">开始评分</button>
        </div>
      </template>

      <template v-else>
        <div class="quick-grid">
          <button v-for="example in logExamples" :key="example.label" @click="evaluationInput = example.text">
            {{ example.label }}
          </button>
        </div>
        <FileImportButton label="导入日志文件" accept=".log,.rpt,.txt" @loaded="evaluationInput = $event.text" />
        <textarea v-model="evaluationInput" class="code-input" placeholder="粘贴 Vivado / Quartus / Yosys 日志..." />
        <div class="actions">
          <button class="primary" :disabled="loading || !evaluationInput.trim()" @click="runEvaluation">解读日志</button>
        </div>
      </template>
    </div>

    <div v-if="mode === 'synthesis'" class="panel">
      <h3>本地规则结果</h3>
      <div v-if="!hasDiagnosed" class="empty">点击"开始诊断"后，本地规则结果会显示在这里。</div>
      <div v-else-if="issues.length === 0" class="empty">
        本地规则没有发现 #delay、错误 initial、latch、多驱动等典型问题。
      </div>
      <div v-for="issue in issues" :key="`${issue.line}-${issue.type}`" class="issue">
        <div class="issue-head">
          <strong>第 {{ issue.line }} 行 · {{ issue.type }}</strong>
          <span>{{ issue.severity }}</span>
        </div>
        <code>{{ issue.snippet }}</code>
        <p>{{ issue.reason }}</p>
        <p><b>建议：</b>{{ issue.suggestion }}</p>
      </div>
    </div>

    <div v-else class="panel score-panel">
      <h3>总评</h3>
      <div v-if="!evaluationResult" class="empty">评估结果会显示在这里。</div>
      <template v-else>
        <div class="score">{{ evaluationResult.score ?? evaluationResult.total }}</div>
        <p class="score-label">{{ evaluationResult.level || '日志健康度' }}</p>
        <p>{{ evaluationResult.summary }}</p>
      </template>
    </div>

    <div v-if="mode === 'score' && evaluationResult" class="panel wide">
      <h3>评分维度</h3>
      <div class="rubric-grid">
        <div v-for="item in evaluationResult.categories" :key="item.name" class="rubric-item">
          <div class="rubric-head">
            <strong>{{ item.name }}</strong>
            <span>{{ item.score }}/{{ item.weight }}</span>
          </div>
          <p v-if="item.issues.length === 0">未发现明显问题。</p>
          <p v-else>{{ item.issues.map(issue => issue.type).join('、') }}</p>
        </div>
      </div>
    </div>

    <div v-if="mode !== 'synthesis' && evaluationResult" class="panel wide">
      <h3>问题列表与修改建议</h3>
      <div v-if="evaluationFindings.length === 0" class="empty">没有发现内置规则覆盖的问题。</div>
      <div v-for="finding in evaluationFindings" :key="`${finding.type}-${finding.line}-${finding.snippet}`" class="issue">
        <div class="issue-head">
          <strong>第 {{ finding.line }} 行 · {{ finding.type }}</strong>
          <span>{{ finding.severity }}</span>
        </div>
        <code>{{ finding.snippet }}</code>
        <p>{{ finding.reason || finding.explanation }}</p>
        <p><b>建议：</b>{{ finding.suggestion }}</p>
      </div>
    </div>

    <div class="panel result wide">
      <div v-if="loading" class="empty">正在分析...</div>
      <ResultViewer
        v-else
        :title="mode === 'synthesis' ? '教学化诊断报告' : 'AI 补充解释'"
        empty-text="AI 或本地报告会显示在这里。"
        :content="currentReport"
      />
    </div>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue'
import FileImportButton from '../components/FileImportButton.vue'
import ResultViewer from '../components/ResultViewer.vue'
import { buildDiagnosisPrompt, buildEvaluationPrompt } from '../services/aiPrompts'
import { diagnosisExamples } from '../services/demoExamples'
import { evaluateCode, evaluateLog, logExamples } from '../services/evaluationEngine'
import { addHistoryRecord } from '../services/learningHistory'
import { callModel } from '../services/modelClient'
import { diagnoseVerilog, formatIssueSummary } from '../services/verilogRules'

const mode = ref('synthesis')
const code = ref('')
const issues = ref([])
const report = ref('')
const evaluationInput = ref('')
const evaluationResult = ref(null)
const evaluationReport = ref('')
const loading = ref(false)
const selectedTemplateId = ref('classroom')
const hasDiagnosed = ref(false)

const diagnosisTemplates = [
  {
    id: 'classroom',
    name: '课堂诊断模板',
    description: '适合展示给老师看：先给结论，再列问题、讲原因、给修正版代码。',
    template: `## 1. 诊断结论

- 综合风险等级：
- 是否建议直接提交：

## 2. 问题列表

| 位置 | 问题 | 原因 | 是否影响综合 | 修改建议 |
| --- | --- | --- | --- | --- |

## 3. 重点讲解

用本科生能理解的语言解释最严重的问题。

## 4. 修正版代码

\`\`\`verilog
// 如果原代码可以修正，在这里给出修正版；如果信息不足，给出关键修正片段
\`\`\`

## 5. 提交前检查清单

- `
  },
  {
    id: 'engineering',
    name: '工程审查模板',
    description: '更像代码评审：按严重程度、综合风险、修复优先级组织。',
    template: `## 1. 审查摘要

## 2. 风险分级

| 等级 | 问题 | 影响 | 修复优先级 |
| --- | --- | --- | --- |

## 3. 逐项定位

| 行号 | 代码片段 | 问题类型 | 工程影响 |
| --- | --- | --- | --- |

## 4. 推荐修改方案

## 5. 修正版代码

\`\`\`verilog
// 修正版代码或关键片段
\`\`\``
  },
  {
    id: 'fixFirst',
    name: '修复优先模板',
    description: '适合学生快速改代码：先给怎么改，再解释为什么。',
    template: `## 1. 先改哪里

1. 
2. 
3. 

## 2. 修正版代码

\`\`\`verilog
// 修正版代码或关键片段
\`\`\`

## 3. 为什么这样改

## 4. 是否还能综合

## 5. 复习建议`
  },
  {
    id: 'custom',
    name: '自定义模板',
    description: '按下面文本框里的诊断逻辑输出。',
    template: ''
  }
]

const customTemplate = ref(`## 1. 风险等级

## 2. 问题定位

| 位置 | 问题 | 修改建议 |
| --- | --- | --- |

## 3. 原因解释

## 4. 修正版代码

\`\`\`verilog
// 修正版代码或关键片段
\`\`\``)

const currentTemplate = computed(() => {
  return diagnosisTemplates.find(template => template.id === selectedTemplateId.value) || diagnosisTemplates[0]
})

const activeTemplateText = computed(() => {
  if (selectedTemplateId.value === 'custom') return customTemplate.value.trim() || diagnosisTemplates[0].template
  return currentTemplate.value.template
})

const evaluationFindings = computed(() => {
  if (!evaluationResult.value) return []
  if (mode.value === 'score') return evaluationResult.value.issues
  return evaluationResult.value.findings
})

const currentReport = computed(() => {
  return mode.value === 'synthesis' ? report.value : evaluationReport.value
})

function useExample(example) {
  code.value = example.code
}

function localReport(foundIssues) {
  if (foundIssues.length === 0) {
    return `## 1. 诊断结论

- 综合风险等级：低
- 是否建议直接提交：建议再使用 Vivado、Quartus 或 Yosys 综合确认

## 2. 问题列表

| 位置 | 问题 | 原因 | 是否影响综合 | 修改建议 |
| --- | --- | --- | --- | --- |
| 无 | 未发现典型不可综合模式 | 本地规则没有命中 #delay、错误 initial、latch、多驱动等问题 | 否 | 继续检查位宽、约束和工具报告 |

## 3. 提交前检查清单

- 确认综合工具无 latch、multiple drivers、timing violation 等警告。
- 检查复位、位宽和约束文件是否完整。`
  }

  const rows = foundIssues.map(issue => {
    return `| 第 ${issue.line} 行 | ${issue.type} | ${issue.reason} | ${issue.severity} | ${issue.suggestion} |`
  }).join('\n')

  return `## 1. 诊断结论

- 综合风险等级：${foundIssues.some(issue => issue.severity === '严重') ? '高' : '中'}
- 是否建议直接提交：否，建议先修复问题后再综合

## 2. 问题列表

| 位置 | 问题 | 原因 | 是否影响综合 | 修改建议 |
| --- | --- | --- | --- | --- |
${rows}

## 3. 重点讲解

最需要优先处理的是第一个命中的问题。它可能导致代码仿真可运行，但无法稳定映射为真实硬件。

## 4. 提交前检查清单

- 修复上表中的问题。
- 重新运行综合工具。
- 检查是否还有 latch、multiple drivers 或 timing violation。`
}

async function diagnose() {
  loading.value = true
  report.value = ''
  try {
    issues.value = diagnoseVerilog(code.value)
    hasDiagnosed.value = true
    const summary = formatIssueSummary(issues.value)
    const result = await callModel(buildDiagnosisPrompt(code.value, summary, activeTemplateText.value, currentTemplate.value.name))
    report.value = result.offline ? localReport(issues.value) : result.content
    addHistoryRecord({
      type: '代码诊断',
      input: `${currentTemplate.value.name}：${code.value}`,
      output: report.value,
      usedAI: !result.offline,
      issueCount: issues.value.length,
      issueTypes: issues.value.map(issue => issue.type)
    })
  } finally {
    loading.value = false
  }
}

async function runEvaluation() {
  loading.value = true
  evaluationReport.value = ''
  try {
    evaluationResult.value = mode.value === 'score'
      ? evaluateCode(evaluationInput.value)
      : evaluateLog(evaluationInput.value)

    const promptMode = mode.value === 'score' ? 'code' : 'log'
    const modelResult = await callModel(buildEvaluationPrompt(promptMode, evaluationInput.value, evaluationResult.value))
    evaluationReport.value = modelResult.offline ? localEvaluationReport() : modelResult.content
    addHistoryRecord({
      type: mode.value === 'score' ? '代码评分' : 'EDA 日志解读',
      input: evaluationInput.value,
      output: evaluationReport.value || evaluationResult.value.summary,
      usedAI: !modelResult.offline,
      score: evaluationResult.value.score ?? evaluationResult.value.total,
      issueCount: evaluationFindings.value.length,
      issueTypes: evaluationFindings.value.map(item => item.type)
    })
  } finally {
    loading.value = false
  }
}

function localEvaluationReport() {
  if (!evaluationResult.value) return ''
  const findingsText = evaluationFindings.value.length
    ? evaluationFindings.value.map(item => `- 第 ${item.line} 行：${item.type}。${item.reason || item.explanation} 建议：${item.suggestion}`).join('\n')
    : '- 未发现内置规则覆盖的明显问题。'

  return `## 1. 总体结论

- 分数/健康度：${evaluationResult.value.score ?? evaluationResult.value.total}
- 等级：${evaluationResult.value.level || '日志健康度'}
- 摘要：${evaluationResult.value.summary}

## 2. 问题与建议

${findingsText}

## 3. 下一步

- 先处理严重级别最高的问题。
- 修改后重新运行综合或仿真。
- 如果是 EDA 日志，优先定位 error，再处理 warning。`
}
</script>

<style scoped>
.diagnosis-evaluation-page {
  grid-template-columns: minmax(420px, 0.95fr) minmax(380px, 1.05fr);
}

.diagnosis-preset {
  margin: 12px 0;
  padding: 10px 12px;
  border: 1px solid #e5e5e5;
  border-radius: 6px;
  background: #f0f0f3;
}

.diagnosis-preset label {
  display: block;
  margin-bottom: 6px;
  font-weight: 700;
}

.diagnosis-preset select,
.diagnosis-preset textarea {
  background: #ffffff;
  color: #202123;
  border: 1px solid #d9d9e3;
}

.diagnosis-preset p {
  margin: 8px 0 0;
  color: #6e6e80;
  font-size: 13px;
}

.template-editor {
  min-height: 150px;
  margin-top: 10px;
  font-family: Consolas, "Courier New", monospace;
  font-size: 13px;
  background: #ffffff;
  color: #202123;
}
</style>
