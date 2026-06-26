<template>
  <section class="page history-page">
    <div class="panel">
      <h3>📈 学习记录</h3>
      <p>系统会记录生成、诊断、评估和 RAG 问答，用于展示学习轨迹和个性化建议。</p>
      <div class="stats-grid">
        <div>
          <strong>{{ summary.total }}</strong>
          <span>总记录</span>
        </div>
        <div>
          <strong>{{ summary.latestScore ?? '-' }}</strong>
          <span>最近评分</span>
        </div>
      </div>
      <div class="actions">
        <button @click="refresh">刷新</button>
        <button class="danger" @click="clearAll">清空记录</button>
      </div>
    </div>

    <div class="panel">
      <h3>复习建议</h3>
      <ul class="advice-list">
        <li v-for="item in summary.suggestions" :key="item">{{ item }}</li>
      </ul>
      <h3 class="section-gap">高频问题</h3>
      <div v-if="summary.topIssues.length === 0" class="empty">暂无问题统计。</div>
      <div v-for="item in summary.topIssues" :key="item.name" class="issue-chip">
        <span>{{ item.name }}</span>
        <strong>{{ item.count }}</strong>
      </div>
    </div>

    <div class="panel wide">
      <h3>最近操作</h3>
      <div v-if="records.length === 0" class="empty">还没有学习记录。</div>
      <button v-for="record in records" :key="record.id" class="history-item" @click="selectedRecord = record">
        <div class="history-head">
          <strong>{{ record.type }}</strong>
          <span>{{ formatTime(record.createdAt) }}</span>
        </div>
        <p><b>输入：</b>{{ shortText(record.input) }}</p>
        <p><b>输出：</b>{{ shortText(record.output) }}</p>
        <p class="muted">
          {{ record.usedAI ? '使用 AI' : '本地规则' }}
          <span v-if="typeof record.score === 'number'"> · 评分 {{ record.score }}</span>
          <span v-if="typeof record.issueCount === 'number'"> · 问题 {{ record.issueCount }} 个</span>
        </p>
      </button>
    </div>

    <div v-if="selectedRecord" class="record-modal" @click.self="selectedRecord = null">
      <div class="record-dialog">
        <div class="record-dialog-head">
          <div>
            <h3>{{ selectedRecord.type }}</h3>
            <p>{{ formatTime(selectedRecord.createdAt) }}</p>
          </div>
          <button @click="selectedRecord = null">关闭</button>
        </div>

        <div class="record-meta">
          <span>{{ selectedRecord.usedAI ? '使用 AI' : '本地规则' }}</span>
          <span v-if="typeof selectedRecord.score === 'number'">评分 {{ selectedRecord.score }}</span>
          <span v-if="typeof selectedRecord.issueCount === 'number'">问题 {{ selectedRecord.issueCount }} 个</span>
        </div>

        <div v-if="selectedRecord.issueTypes?.length" class="record-tags">
          <span v-for="issue in selectedRecord.issueTypes" :key="issue">{{ issue }}</span>
        </div>

        <h4>完整输入</h4>
        <pre>{{ selectedRecord.input }}</pre>

        <h4>完整输出</h4>
        <pre>{{ selectedRecord.output }}</pre>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { clearHistoryRecords, getHistoryRecords, shortText, summarizeHistory } from '../services/learningHistory'

const records = ref([])
const selectedRecord = ref(null)
const summary = computed(() => summarizeHistory(records.value))

function refresh() {
  records.value = getHistoryRecords()
}

function clearAll() {
  clearHistoryRecords()
  selectedRecord.value = null
  refresh()
}

function formatTime(value) {
  return new Date(value).toLocaleString()
}

onMounted(refresh)
</script>

<style scoped>
.history-item {
  display: block;
  width: 100%;
  border: 0;
  border-bottom: 1px solid #ececf1;
  padding: 14px 0;
  background: transparent;
  text-align: left;
  border-radius: 0;
}

.history-item:hover {
  background: #f7f7f8;
}

.record-modal {
  position: fixed;
  inset: 0;
  z-index: 20;
  display: grid;
  place-items: center;
  padding: 24px;
  background: rgba(15, 23, 42, 0.42);
}

.record-dialog {
  width: min(880px, 92vw);
  max-height: 84vh;
  overflow: auto;
  border-radius: 10px;
  background: #ffffff;
  border: 1px solid #e5e5e5;
  padding: 18px;
  box-shadow: 0 24px 60px rgba(15, 23, 42, 0.24);
}

.record-dialog-head {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: flex-start;
  border-bottom: 1px solid #ececf1;
  padding-bottom: 12px;
}

.record-dialog-head h3,
.record-dialog-head p {
  margin: 0;
}

.record-dialog-head p {
  margin-top: 4px;
  color: #6e6e80;
  font-size: 13px;
}

.record-dialog-head button {
  padding: 8px 12px;
  border-radius: 7px;
  background: #ececf1;
}

.record-meta,
.record-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}

.record-meta span,
.record-tags span {
  padding: 5px 8px;
  border-radius: 999px;
  background: #e8f5f1;
  color: #0d8f70;
  font-size: 12px;
  font-weight: 700;
}

.record-tags span {
  background: #eff6ff;
  color: #1d4ed8;
}

.record-dialog h4 {
  margin: 18px 0 8px;
}

.record-dialog pre {
  max-height: 280px;
  overflow: auto;
  padding: 12px;
  border-radius: 8px;
  background: #0b1020;
  color: #dbeafe;
  white-space: pre-wrap;
}

:global(.app[data-theme='dark']) .history-item {
  border-bottom-color: #3a3a3a;
}

:global(.app[data-theme='dark']) .history-item:hover {
  background: #2f2f2f;
}

:global(.app[data-theme='dark']) .record-dialog {
  background: #212121;
  border-color: #3a3a3a;
}

:global(.app[data-theme='dark']) .record-dialog-head {
  border-bottom-color: #3a3a3a;
}

:global(.app[data-theme='dark']) .record-dialog-head p {
  color: #b4b4b4;
}

:global(.app[data-theme='dark']) .record-dialog-head button {
  background: #2f2f2f;
  color: #ececec;
}

:global(.app[data-theme='dark']) .record-meta span {
  background: #123d34;
  color: #8ee0c2;
}

:global(.app[data-theme='dark']) .record-tags span {
  background: #1e2a45;
  color: #93b8f0;
}
</style>
