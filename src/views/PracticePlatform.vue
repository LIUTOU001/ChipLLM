<template>
  <section class="page practice-page">
    <div class="panel problem-panel">
      <div class="practice-head">
        <div>
          <h3>📝 练习平台</h3>
          <p>原创题目集，支持本地提交检查、进度记录和模拟波形预览。</p>
        </div>
        <div class="progress-pill">{{ solvedCount }}/{{ practiceProblems.length }} 已通过</div>
      </div>

      <div class="sample-list problem-list">
        <details
          v-for="group in problemGroups"
          :key="group.level"
          class="problem-level"
          :open="group.level === selectedProblem.level"
        >
          <summary>
            <span>
              <strong>{{ group.level }}</strong>
              <small>{{ group.count }} 题</small>
            </span>
            <span class="level-progress">{{ group.passed }}/{{ group.count }}</span>
          </summary>

          <div class="level-categories">
            <section v-for="category in group.categories" :key="category.name" class="problem-category">
              <div class="category-head">
                <span>{{ category.name }}</span>
                <small>{{ category.problems.length }}</small>
              </div>

              <button
                v-for="problem in category.problems"
                :key="problem.id"
                :class="{ active: selectedProblem.id === problem.id }"
                @click="selectProblem(problem)"
              >
                <strong>{{ problem.title }}</strong>
                <span>{{ problem.source }} · {{ progress[problem.id]?.passed ? '已通过' : '未完成' }}</span>
              </button>
            </section>
          </div>
        </details>
      </div>
    </div>

    <div class="panel editor-panel">
      <div class="practice-head">
        <div>
          <h3>{{ selectedProblem.title }}</h3>
          <p>{{ selectedProblem.description }}</p>
        </div>
        <span class="badge">{{ selectedProblem.category }}</span>
      </div>
      <p class="source-note">题目来源：{{ selectedProblem.source }}</p>

      <div class="port-box">
        <strong>目标模块</strong>
        <code>module {{ selectedProblem.moduleName }}({{ selectedProblem.ports }});</code>
      </div>

      <textarea v-model="code" class="practice-editor" spellcheck="false" />

      <div class="actions">
        <button @click="resetCode">重置模板</button>
        <button @click="showSolution = !showSolution">{{ showSolution ? '隐藏答案' : '查看答案' }}</button>
        <button :disabled="simulating" @click="runSimulation">运行真实模拟</button>
        <button class="primary" :disabled="simulating" @click="submitCode">提交检查</button>
      </div>

      <div class="result-panel">
        <h3>提交结果</h3>
        <div v-if="!latestResult" class="empty">提交后会显示检查结果。</div>
        <template v-else>
          <div :class="['score-card', latestResult.passed ? 'pass' : 'fail']">
            <strong>{{ latestResult.passed ? '通过' : '未通过' }}</strong>
            <span>{{ latestResult.score }} 分 · {{ latestResult.message }}</span>
          </div>

          <div v-if="latestResult.syntaxIssues.length" class="issue-list">
            <h4>语法/可综合性提示</h4>
            <p v-for="issue in latestResult.syntaxIssues" :key="issue">- {{ issue }}</p>
          </div>

          <div class="check-list">
            <h4>检查项</h4>
            <div v-for="item in latestResult.checkResults" :key="item.label" class="check-row">
              <span :class="item.pass ? 'ok' : 'bad'">{{ item.pass ? '通过' : '未过' }}</span>
              <p>{{ item.label }}</p>
            </div>
          </div>

          <div v-if="!latestResult.passed" class="hint-box">
            <strong>提示</strong>
            <p>{{ selectedProblem.solutionHint }}</p>
          </div>
        </template>
      </div>

      <div v-if="showSolution" class="solution-box">
        <div class="solution-head">
          <strong>参考答案</strong>
          <div>
            <button @click="fillSolution">填入答案</button>
            <button @click="copySolution">{{ solutionCopied ? '已复制' : '复制答案' }}</button>
          </div>
        </div>
        <pre>{{ selectedProblem.solution }}</pre>
      </div>
    </div>

    <div class="panel wide simulation-panel">
      <div class="practice-head">
        <div>
          <h3>实时模拟预览</h3>
          <p>根据题目内置 testbench 展示参考输入序列和期望输出，用于课堂演示波形变化。</p>
        </div>
        <button class="ghost" :disabled="simulating" @click="runSimulation">刷新模拟</button>
      </div>

      <div v-if="waveSvg" class="wave-svg-wrap" v-html="waveSvg"></div>

      <div v-else class="wave-grid">
        <div v-for="signal in signalNames" :key="signal" class="wave-row">
          <strong>{{ signal }}</strong>
          <div class="wave-cells">
            <span v-for="(row, index) in selectedProblem.waves" :key="`${signal}-${index}`">
              {{ row[signal] }}
            </span>
          </div>
        </div>
      </div>

      <pre>{{ simulationText }}</pre>
    </div>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue'
import {
  buildPracticeTestbench,
  buildSimulation,
  evaluatePractice,
  getPracticeProgress,
  practiceProblems,
  savePracticeResult
} from '../services/hdlPractice'
import { addHistoryRecord } from '../services/learningHistory'
import { buildWaveSvg, parseVcd, simplifyWaveSignals } from '../services/vcdWaveform'

const selectedProblem = ref(practiceProblems[0])
const code = ref(selectedProblem.value.starter)
const latestResult = ref(null)
const simulationText = ref(buildSimulation(selectedProblem.value, false))
const waveSvg = ref('')
const simulating = ref(false)
const showSolution = ref(false)
const solutionCopied = ref(false)
const progress = ref(getPracticeProgress())

const solvedCount = computed(() => Object.values(progress.value).filter(item => item.passed).length)
const signalNames = computed(() => Object.keys(selectedProblem.value.waves[0] || {}))
const problemGroups = computed(() => ['入门', '基础', '进阶'].map(level => {
  const problems = practiceProblems.filter(problem => problem.level === level)
  const categoryNames = [...new Set(problems.map(problem => problem.category))]
  return {
    level,
    count: problems.length,
    passed: problems.filter(problem => progress.value[problem.id]?.passed).length,
    categories: categoryNames.map(name => ({
      name,
      problems: problems.filter(problem => problem.category === name)
    }))
  }
}))

function selectProblem(problem) {
  selectedProblem.value = problem
  code.value = problem.starter
  latestResult.value = null
  simulationText.value = buildSimulation(problem, false)
  waveSvg.value = ''
  showSolution.value = false
}

function resetCode() {
  code.value = selectedProblem.value.starter
  latestResult.value = null
  simulationText.value = buildSimulation(selectedProblem.value, false)
  waveSvg.value = ''
}

function fillSolution() {
  code.value = selectedProblem.value.solution
}

async function copySolution() {
  const text = selectedProblem.value.solution
  if (window.chipAPI?.writeClipboard) {
    await window.chipAPI.writeClipboard(text)
  } else if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text)
  }
  solutionCopied.value = true
  setTimeout(() => {
    solutionCopied.value = false
  }, 1200)
}

async function submitCode() {
  latestResult.value = evaluatePractice(code.value, selectedProblem.value)
  progress.value = savePracticeResult(selectedProblem.value.id, latestResult.value)
  await runIcarusSimulation(latestResult.value)
  addHistoryRecord({
    type: '练习提交',
    input: `${selectedProblem.value.title}\n\n${code.value}`,
    output: `${latestResult.value.message} 评分 ${latestResult.value.score}`,
    usedAI: false,
    score: latestResult.value.score,
    issueCount: latestResult.value.checkResults.filter(item => !item.pass).length + latestResult.value.syntaxIssues.length
  })
}

async function runSimulation() {
  const result = evaluatePractice(code.value, selectedProblem.value)
  latestResult.value = result
  await runIcarusSimulation(result)
}

async function runIcarusSimulation(result) {
  waveSvg.value = ''

  if (!window.chipAPI?.runIverilog) {
    simulationText.value = [
      '当前是浏览器预览环境，不能调用本机 Icarus Verilog。',
      '请在 Electron 桌面应用中运行，或使用下方教学预览结果。',
      '',
      buildSimulation(selectedProblem.value, result.passed)
    ].join('\n')
    return
  }

  simulating.value = true
  try {
    const hdlbitsMode = isHdlBitsProbeCode(code.value)
    const testbench = hdlbitsMode ? '' : buildPracticeTestbench(selectedProblem.value)
    const response = await window.chipAPI.runIverilog({ code: code.value, testbench, hdlbitsMode })

    if (response.missingTool) {
      simulationText.value = `${response.message}\n\n${buildSimulation(selectedProblem.value, result.passed)}`
      return
    }

    const signals = simplifyWaveSignals(parseVcd(response.vcd))
    waveSvg.value = buildWaveSvg(signals)
    simulationText.value = [
      response.success ? 'Status: Simulation completed' : 'Status: Simulation failed',
      hdlbitsMode ? 'Mode: HDLBits probe-compatible simulation' : 'Mode: ChipLLM practice testbench',
      '',
      'Compile messages:',
      response.compileLog || '无编译输出。',
      '',
      'Simulation messages:',
      response.simulationLog || '无仿真输出。'
    ].join('\n')
  } finally {
    simulating.value = false
  }
}

function isHdlBitsProbeCode(value) {
  return /`probe_start\b|`probe\s*\(/.test(value)
}
</script>

<style scoped>
.practice-page {
  grid-template-columns: minmax(300px, 0.55fr) minmax(520px, 1.45fr);
}

.practice-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.practice-head p {
  margin-bottom: 0;
}

.source-note {
  margin: 0;
  color: #6e6e80;
  font-size: 13px;
}

.progress-pill {
  padding: 7px 10px;
  border-radius: 999px;
  background: #e8f5f1;
  color: #0d8f70;
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
}

.problem-list {
  align-content: start;
  grid-auto-rows: max-content;
  height: clamp(360px, calc(100dvh - 330px), 690px);
  margin-top: 14px;
  padding-right: 5px;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
}

.problem-list::-webkit-scrollbar {
  width: 7px;
}

.problem-list::-webkit-scrollbar-track {
  background: transparent;
}

.problem-list::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: rgba(13, 143, 112, 0.28);
}

.problem-list::-webkit-scrollbar-thumb:hover {
  background: rgba(13, 143, 112, 0.46);
}

.problem-level {
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--surface);
}

.problem-level summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
  color: var(--text-strong);
  cursor: pointer;
  list-style: none;
  user-select: none;
}

.problem-level summary::-webkit-details-marker {
  display: none;
}

.problem-level summary::after {
  content: '＋';
  margin-left: auto;
  color: #0d8f70;
  font-size: 16px;
  font-weight: 600;
}

.problem-level[open] summary::after {
  content: '−';
}

.problem-level summary > span:first-child {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.problem-level summary small,
.category-head small {
  color: var(--muted-2);
  font-size: 11px;
  font-weight: 600;
}

.level-progress {
  padding: 3px 7px;
  border-radius: 999px;
  background: var(--panel-hover);
  color: var(--accent);
  font-size: 11px;
  font-weight: 700;
}

.level-categories {
  display: grid;
  gap: 14px;
  padding: 0 10px 10px;
}

.problem-category {
  display: grid;
  gap: 7px;
}

.category-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 4px 1px;
  color: var(--muted);
  font-size: 12px;
  font-weight: 700;
}

.problem-category button {
  width: 100%;
}

:global(.app[data-theme='dark']) .problem-category button {
  border-color: rgba(148, 163, 184, 0.12) !important;
  background: rgba(255, 255, 255, 0.045) !important;
}

:global(.app[data-theme='dark']) .problem-category button:hover {
  border-color: rgba(94, 234, 212, 0.28) !important;
  background: rgba(94, 234, 212, 0.075) !important;
}

:global(.app[data-theme='dark']) .problem-category button.active {
  border-color: rgba(94, 234, 212, 0.42) !important;
  background: rgba(45, 212, 191, 0.12) !important;
  box-shadow: inset 3px 0 0 rgba(94, 234, 212, 0.72);
}

:global(.app[data-theme='dark']) .problem-category button span {
  color: #9aa8ba !important;
}

:global(.app[data-theme='dark']) .problem-category button.active span {
  color: #b9d9d4 !important;
}

.editor-panel {
  display: grid;
  align-content: start;
  gap: 12px;
}

.result-panel {
  margin-top: 4px;
  padding-top: 16px;
  border-top: 1px solid #e5e5e5;
}

.port-box {
  display: grid;
  gap: 7px;
  padding: 12px;
  border: 1px solid #e5e5e5;
  border-radius: 8px;
  background: #f7f7f8;
}

.port-box code {
  color: #0d8f70;
  white-space: normal;
}

.practice-editor {
  min-height: 440px;
  font-family: Consolas, "Courier New", monospace;
}

.solution-box {
  border: 1px solid #e5e5e5;
  border-radius: 8px;
  overflow: hidden;
  background: #f7f7f8;
}

.solution-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  border-bottom: 1px solid #e5e5e5;
}

.solution-head div {
  display: flex;
  gap: 8px;
}

.solution-head button {
  padding: 7px 10px;
  border-radius: 6px;
  background: #ececf1;
}

.solution-box pre {
  padding: 12px;
  background: #0b1020;
  color: #dbeafe;
}

.score-card {
  display: grid;
  gap: 6px;
  padding: 14px;
  border-radius: 8px;
  margin-bottom: 14px;
}

.score-card.pass {
  background: #ecfdf5;
  color: #166534;
}

.score-card.fail {
  background: #fff7ed;
  color: #9a3412;
}

.issue-list,
.check-list,
.hint-box {
  margin-top: 14px;
}

.issue-list h4,
.check-list h4 {
  margin: 0 0 8px;
}

.issue-list p,
.hint-box p {
  margin: 6px 0;
}

.check-row {
  display: flex;
  gap: 10px;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid #ececf1;
}

.check-row p {
  margin: 0;
}

.check-row span {
  flex: 0 0 auto;
  padding: 4px 7px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
}

.check-row .ok {
  background: #dcfce7;
  color: #166534;
}

.check-row .bad {
  background: #fee2e2;
  color: #991b1b;
}

.hint-box {
  padding: 12px;
  border-radius: 8px;
  background: #f7f7f8;
}

.simulation-panel {
  display: grid;
  gap: 14px;
}

.wave-grid {
  display: grid;
  gap: 8px;
}

.wave-svg-wrap {
  overflow: auto;
  padding: 12px;
  border: 1px solid #e5e5e5;
  border-radius: 8px;
  background: #ffffff;
}

.wave-svg-wrap :deep(.wave-svg) {
  min-width: 760px;
  width: 100%;
  height: auto;
}

.wave-svg-wrap :deep(.grid) {
  stroke: #d8dee8;
  stroke-dasharray: 2 3;
}

.wave-svg-wrap :deep(.tick),
.wave-svg-wrap :deep(.label),
.wave-svg-wrap :deep(.bus-text) {
  fill: #4b5563;
  font-family: Consolas, "Courier New", monospace;
  font-size: 12px;
}

.wave-svg-wrap :deep(.wave-line) {
  stroke: #111827;
  stroke-width: 2;
  fill: none;
}

.wave-svg-wrap :deep(.bus) {
  fill: #eff6ff;
  stroke: #2563eb;
}

.wave-row {
  display: grid;
  grid-template-columns: 90px 1fr;
  gap: 10px;
  align-items: center;
}

.wave-cells {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(56px, 1fr);
  gap: 4px;
}

.wave-cells span {
  display: grid;
  place-items: center;
  min-height: 34px;
  border-radius: 6px;
  background: #ececf1;
  font-family: Consolas, "Courier New", monospace;
}

.simulation-panel pre {
  padding: 12px;
  border-radius: 8px;
  background: #0b1020;
  color: #dbeafe;
}

:global(.app[data-theme='dark']) .progress-pill,
:global(.app[data-theme='dark']) .port-box,
:global(.app[data-theme='dark']) .hint-box,
:global(.app[data-theme='dark']) .wave-svg-wrap,
:global(.app[data-theme='dark']) .solution-box {
  border-color: #3a3a3a;
  background: #171717;
  color: #ececec;
}

:global(.app[data-theme='dark']) .solution-head {
  border-bottom-color: #3a3a3a;
}

:global(.app[data-theme='dark']) .result-panel {
  border-top-color: #3a3a3a;
}

:global(.app[data-theme='dark']) .problem-list::-webkit-scrollbar-thumb {
  background: rgba(94, 234, 212, 0.3);
}

@media (max-width: 980px) {
  .problem-list {
    height: min(56dvh, 520px);
    min-height: 340px;
  }
}

:global(.app[data-theme='dark']) .solution-head button {
  background: #2f2f2f;
  color: #ececec;
}

:global(.app[data-theme='dark']) .wave-svg-wrap :deep(.tick),
:global(.app[data-theme='dark']) .wave-svg-wrap :deep(.label),
:global(.app[data-theme='dark']) .wave-svg-wrap :deep(.bus-text) {
  fill: #c5c5c5;
}

:global(.app[data-theme='dark']) .wave-svg-wrap :deep(.wave-line) {
  stroke: #ececec;
}

:global(.app[data-theme='dark']) .wave-svg-wrap :deep(.bus) {
  fill: #123d34;
  stroke: #8ee0c2;
}

:global(.app[data-theme='dark']) .wave-cells span {
  background: #2f2f2f;
  color: #ececec;
}

:global(.app[data-theme='dark']) .check-row {
  border-bottom-color: #3a3a3a;
}

:global(.app[data-theme='dark']) .score-card.pass {
  background: #123d34;
  color: #8ee0c2;
}

:global(.app[data-theme='dark']) .score-card.fail {
  background: #33240f;
  color: #ffd7a3;
}

:global(.app[data-theme='dark']) .check-row .ok {
  background: #123d34;
  color: #8ee0c2;
}

:global(.app[data-theme='dark']) .check-row .bad {
  background: #3d1f24;
  color: #f0a0aa;
}
</style>
