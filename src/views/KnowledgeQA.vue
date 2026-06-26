<template>
  <section class="knowledge-page">
    <div class="knowledge-tabs">
      <button :class="{ active: activeTab === 'browse' }" @click="switchTab('browse')">📋 浏览资料</button>
      <button :class="{ active: activeTab === 'qa' }" @click="switchTab('qa')">💬 AI 问答</button>
    </div>

    <template v-if="activeTab === 'browse'">
      <section class="page library">
        <div class="panel wide">
          <h3>上传资料到知识库</h3>
          <p>支持 `.txt/.md/.v/.sv/.log/.rpt/.pdf`，上传后会保存在本地，并参与 RAG 检索和问答。</p>
          <FileImportButton label="上传资料文件" accept=".txt,.md,.v,.sv,.vh,.log,.rpt,.pdf" @loaded="uploadKnowledge" />
          <div class="actions">
            <button @click="refreshUploads">刷新资料</button>
            <button class="danger" :disabled="userKnowledge.length === 0" @click="clearUploads">清空上传资料</button>
          </div>
          <div
            :class="['drop-zone', dragging ? 'active' : '']"
            @dragenter.prevent="dragging = true"
            @dragover.prevent="dragging = true"
            @dragleave.prevent="dragging = false"
            @drop.prevent="handleDrop"
          >
            <strong>拖拽资料文件到这里</strong>
            <span>支持文本、代码、日志和 PDF 文件，可一次拖入多个文件。</span>
          </div>
          <div v-if="uploadMessage" class="muted">{{ uploadMessage }}</div>
          <div v-if="userKnowledge.length === 0" class="empty compact-empty">还没有上传资料。</div>
          <div v-else class="upload-list">
            <div
              v-for="item in userKnowledge"
              :key="item.id"
              :class="['upload-item', selectedUpload?.id === item.id ? 'active' : '']"
              @click="previewUpload(item)"
            >
              <div>
                <strong>{{ item.title }}</strong>
                <span>{{ item.category }} · {{ item.filename }} · {{ uploadSizeLabel(item) }}</span>
              </div>
              <button @click.stop="removeUpload(item.id)">删除</button>
            </div>
          </div>
        </div>

        <div class="panel result wide">
          <h3>{{ previewTitle }}</h3>
          <template v-if="selectedUpload">
            <p class="badge">{{ selectedUpload.category }}</p>
            <p class="muted">文件：{{ selectedUpload.filename }} · {{ uploadSizeLabel(selectedUpload) }}</p>
            <p class="muted">关键词：{{ selectedUpload.keywords.join('、') || '未提取' }}</p>
            <div v-if="selectedUpload.meta?.type === 'pdf'" class="pdf-diagnostics">
              <strong>PDF 解析诊断</strong>
              <span>解析方式：{{ selectedUpload.meta.engine || '未知' }}</span>
              <span>页数：{{ selectedUpload.meta.pageCount || 0 }}</span>
              <span>文本项：{{ selectedUpload.meta.textItemCount || 0 }}</span>
              <span>提取字数：{{ selectedUpload.meta.extractedLength || 0 }}</span>
              <span v-if="selectedUpload.meta.ocrPageCount">OCR 页数：{{ selectedUpload.meta.ocrPageCount }}</span>
              <span v-if="selectedUpload.meta.ocrExtractedLength">OCR 字数：{{ selectedUpload.meta.ocrExtractedLength }}</span>
              <span>可读比例：{{ formatRatio(selectedUpload.meta.quality?.readableRatio) }}</span>
              <span v-if="selectedUpload.meta.pdfjsError">PDF.js 错误：{{ selectedUpload.meta.pdfjsError }}</span>
              <span v-if="selectedUpload.meta.ocrError">OCR 错误：{{ selectedUpload.meta.ocrError }}</span>
            </div>
            <div v-if="isUnreadablePdfRecord(selectedUpload)" class="pdf-warning">
              {{ selectedUpload.warning || '这份 PDF 没有可用正文进入知识库。若这是升级 PDF 解析前上传的旧记录，请删除后重新上传；如果重新上传仍失败，说明该 PDF 可能是扫描版、加密/特殊字体编码或图片型文档，需要 OCR 或另存为 txt/md 后再上传。' }}
            </div>
            <pre v-else>{{ selectedUpload.content }}</pre>
          </template>
          <div v-else class="empty">选择一个上传资料查看内容。</div>
        </div>
      </section>
    </template>

    <template v-else>
      <section class="page library-rag">
        <div class="panel wide qa-panel">
          <div class="qa-head">
            <div>
              <h3>资料库问答</h3>
              <p class="muted">像 NotebookLM 一样，先从上传资料和内置资料中检索片段，再基于资料回答。</p>
            </div>
            <button class="ghost" @click="showContext = !showContext">{{ showContext ? '收起上下文' : '查看上下文' }}</button>
          </div>
          <textarea v-model="question" placeholder="例如：ui::addFrame 是什么？有哪些参数？返回值是什么？" />
          <div class="actions">
            <button class="primary" :disabled="loading || !question.trim()" @click="askWithContext">基于资料回答</button>
          </div>
          <div v-if="loading" class="empty">正在检索资料并生成回答...</div>
          <ResultViewer
            v-else-if="answer"
            class="answer-viewer"
            :content="answer"
            title="回答结果"
            empty-text="回答会显示在这里。"
          />
          <div v-else class="empty">输入问题后，系统会自动检索最相关的资料片段并生成回答。</div>
        </div>

        <div class="panel">
          <h3>资料库检索增强</h3>
          <p>用于手动查看命中的资料片段，问答时会自动检索。</p>
          <input v-model="query" placeholder="搜索：latch、multiple drivers、setup violation、FSM..." @keydown.enter="runSearch" />
          <select v-model="category">
            <option v-for="item in categories" :key="item" :value="item">{{ item }}</option>
          </select>
          <div class="actions">
            <button @click="fillQuery('latch')">latch</button>
            <button @click="fillQuery('setup violation')">setup violation</button>
            <button class="primary" @click="runSearch">检索资料</button>
          </div>
          <div class="sample-list">
            <button v-for="item in results" :key="item.id" :class="{ active: selected?.id === item.id }" @click="selected = item">
              <strong>{{ item.title }}</strong>
              <span>{{ item.category }} · score {{ formatScore(item.score) }}{{ item.source ? ` · ${item.source}` : '' }}{{ item.chunkIndex ? ` · 片段 ${item.chunkIndex}/${item.chunkTotal}` : '' }}</span>
            </button>
          </div>
        </div>

        <div class="panel">
          <h3>{{ selected?.title || '资料详情' }}</h3>
          <template v-if="selected">
            <p class="badge">{{ selected.category }}</p>
            <p v-if="selected.source" class="muted">来源：{{ selected.source }} · {{ selected.filename }}</p>
            <p v-if="selected.chunkIndex" class="muted">命中片段：{{ selected.chunkIndex }}/{{ selected.chunkTotal }} · 本次问答会优先引用这段上下文</p>
            <p>{{ selected.content }}</p>
            <p class="muted">关键词：{{ selected.keywords.join('、') }}</p>
          </template>
          <div v-else class="empty">选择一条资料查看详情。</div>
        </div>

        <div v-if="showContext" class="panel wide result context-panel">
          <h3>RAG 上下文</h3>
          <p class="muted">这是系统实际交给模型的资料片段，主要用于检查命中是否准确。</p>
          <pre>{{ ragContext }}</pre>
        </div>
      </section>
    </template>
  </section>
</template>

<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import FileImportButton from '../components/FileImportButton.vue'
import ResultViewer from '../components/ResultViewer.vue'
import { buildRagPrompt } from '../services/aiPrompts'
import {
  addUserKnowledgeFile,
  buildRagContext,
  clearUserKnowledge,
  getCategories,
  getUserKnowledge,
  removeUserKnowledge,
  searchKnowledge
} from '../services/knowledgeBase'
import { addHistoryRecord, shortText } from '../services/learningHistory'
import { callModel } from '../services/modelClient'
import { extractTextFromFile, isReadableExtractedText } from '../services/pdfTextExtractor'

const activeTab = ref('browse')
const browseScrollTop = ref(0)
const qaScrollTop = ref(0)

function switchTab(tab) {
  const page = document.querySelector('.knowledge-page')
  if (page) {
    if (activeTab.value === 'browse') browseScrollTop.value = page.scrollTop
    else if (activeTab.value === 'qa') qaScrollTop.value = page.scrollTop
  }
  activeTab.value = tab
  nextTick(() => {
    const newPage = document.querySelector('.knowledge-page')
    if (newPage) {
      if (tab === 'browse') newPage.scrollTop = browseScrollTop.value
      else if (tab === 'qa') newPage.scrollTop = qaScrollTop.value
    }
  })
}

const userKnowledge = ref(getUserKnowledge())
const selectedUpload = ref(null)
const dragging = ref(false)
const uploadMessage = ref('')
const previewTitle = ref('资料预览')

const categories = ref(getCategories())
const query = ref('')
const category = ref('全部')
const results = ref(searchKnowledge('', '全部'))
const selected = ref(results.value[0] || null)
const question = ref('')
const answer = ref('')
const loading = ref(false)
const showContext = ref(false)

const ragContext = computed(() => buildRagContext(results.value))

function refreshUploads() {
  userKnowledge.value = getUserKnowledge()
  if (selectedUpload.value) {
    selectedUpload.value = userKnowledge.value.find(item => item.id === selectedUpload.value.id) || null
  }
}

function uploadKnowledge(file) {
  const record = addUserKnowledgeFile(file)
  refreshUploads()
  if (record) previewUpload(record)
  uploadMessage.value = file.warning ? `已上传：${file.name}。${file.warning}` : `已上传：${file.name}`
}

async function handleDrop(event) {
  dragging.value = false
  const files = Array.from(event.dataTransfer?.files || [])
  if (files.length === 0) return

  let uploadedCount = 0
  const warnings = []
  for (const file of files) {
    if (!isSupportedFile(file.name)) continue
    const parsed = await extractTextFromFile(file)
    const record = addUserKnowledgeFile(parsed)
    if (record && !selectedUpload.value) previewUpload(record)
    if (parsed.warning) warnings.push(`${file.name}：${parsed.warning}`)
    uploadedCount += 1
  }

  refreshUploads()
  uploadMessage.value = uploadedCount > 0
    ? `已拖拽上传 ${uploadedCount} 个资料文件${warnings.length ? `。${warnings.join('；')}` : ''}`
    : '没有识别到支持的资料文件'
}

function removeUpload(id) {
  removeUserKnowledge(id)
  if (selectedUpload.value?.id === id) {
    selectedUpload.value = null
    previewTitle.value = '资料预览'
  }
  refreshUploads()
}

function clearUploads() {
  clearUserKnowledge()
  selectedUpload.value = null
  previewTitle.value = '资料预览'
  uploadMessage.value = ''
  refreshUploads()
}

function previewUpload(item) {
  selectedUpload.value = item
  previewTitle.value = item.title
}

function isSupportedFile(name) {
  return /\.(txt|md|v|sv|vh|log|rpt|pdf)$/i.test(name)
}

function isUnreadablePdfRecord(item) {
  if (!/\.pdf$/i.test(item.filename || '')) return false
  if (item.meta?.type === 'pdf') return item.meta.readable === false
  if (item.warning && /未能|失败|OCR|文本层/.test(item.warning)) return true
  return !isReadableExtractedText(item.content || '')
}

function uploadSizeLabel(item) {
  if (isUnreadablePdfRecord(item)) return 'PDF 未解析成功'
  return `已提取 ${item.originalLength || item.content.length} 字`
}

function formatRatio(value) {
  if (typeof value !== 'number' || Number.isNaN(value)) return '0%'
  return `${Math.round(value * 100)}%`
}

function fillQuery(value) {
  query.value = value
  runSearch()
}

function runSearch() {
  results.value = searchKnowledge(query.value, category.value)
  selected.value = results.value[0] || null
}

function localAnswer() {
  const cited = results.value.slice(0, 5).map((item, index) => {
    const source = item.filename ? `（${item.filename}${item.chunkIndex ? `，片段 ${item.chunkIndex}/${item.chunkTotal}` : ''}）` : ''
    return `- [资料 ${index + 1}] ${item.title}${source}：${shortText(item.content, 220)}`
  }).join('\n')

  return `## 1. 直接答案

当前未配置 API Key，系统只能基于本地检索片段生成摘要。已为你检索到 ${results.value.length} 条相关资料片段，可以先根据下方依据判断；配置 API Key 后会生成更接近 NotebookLM 的详细解释。

## 2. 依据资料

${cited || '未检索到相关资料。'}

## 3. 详细解释

本地模式不会编造文档细节，只展示最相关片段。若你要追问上传文档里的细节，建议把问题写得更具体，例如加入章节名、器件名、接口名、报错关键字或参数名。

## 4. 操作检查步骤

1. 查看上方"资料详情"是否命中了你上传文件中的正确片段。
2. 如果没有命中，换用文档里的原词、英文参数名或章节标题重新提问。
3. 配置 API Key 后再次点击"基于资料回答"，模型会综合这些片段给出更完整回答。

## 5. 资料不足或建议补充

如果资料片段没有包含目标细节，请上传更完整的 PDF/OCR 文本、相关章节截图转文字、示例代码或 EDA 日志。`
}

async function askWithContext() {
  loading.value = true
  answer.value = ''
  try {
    results.value = searchKnowledge(question.value, category.value)
    selected.value = results.value[0] || null
    const context = buildRagContext(results.value)
    const result = await callModel(buildRagPrompt(question.value, context))
    answer.value = result.offline ? localAnswer() : result.content
    addHistoryRecord({
      type: '知识问答',
      input: question.value,
      output: answer.value,
      usedAI: !result.offline,
      issueCount: results.value.length
    })
  } finally {
    loading.value = false
  }
}

function formatScore(score) {
  if (typeof score !== 'number') return score
  return Number.isInteger(score) ? score : score.toFixed(1)
}

onMounted(() => {
  refreshUploads()
})
</script>

<style scoped>
.knowledge-page {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
}

.knowledge-tabs {
  display: flex;
  gap: 2px;
  padding: 14px 28px 0;
  border-bottom: 1px solid #ececf1;
  background: #ffffff;
  position: sticky;
  top: 0;
  z-index: 5;
}

.knowledge-tabs button {
  padding: 10px 20px;
  font-weight: 500;
  color: #6e6e80;
  background: transparent;
  border: 0;
  border-bottom: 2px solid transparent;
  border-radius: 0;
  cursor: pointer;
  transition: color 120ms ease, border-color 120ms ease;
}

.knowledge-tabs button.active {
  color: #10a37f;
  border-bottom-color: #10a37f;
}

.knowledge-tabs button:hover {
  color: #202123;
}

.qa-panel {
  display: grid;
  gap: 12px;
}

.page.library,
.page.library-rag {
  margin-top: 18px;
  padding-top: 0;
}

.qa-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.qa-head p {
  margin-bottom: 0;
}

.qa-panel textarea {
  min-height: 150px;
}

.answer-viewer {
  border: 1px solid #e5e5e5;
  border-radius: 8px;
  overflow: hidden;
  background: #ffffff;
}

.context-panel pre {
  max-height: 320px;
  overflow: auto;
  padding: 12px;
  border-radius: 8px;
  background: #f7f7f8;
}

.upload-list {
  display: grid;
  gap: 8px;
  margin-top: 12px;
}

.drop-zone {
  display: grid;
  place-items: center;
  gap: 4px;
  min-height: 84px;
  margin-top: 12px;
  border: 1px dashed #e5e5e5;
  border-radius: 8px;
  background: #f7f7f8;
  color: #202123;
  text-align: center;
}

.drop-zone.active {
  border-color: #10a37f;
  background: #e8f5f1;
  color: #0d8f70;
}

.drop-zone span {
  color: #6e6e80;
  font-size: 12px;
}

.compact-empty {
  padding: 16px 0;
}

.upload-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  border: 1px solid #e5e5e5;
  border-radius: 8px;
  background: #f7f7f8;
  cursor: pointer;
}

.upload-item.active,
.upload-item:hover {
  border-color: #10a37f;
  background: #e8f5f1;
}

.upload-item strong,
.upload-item span {
  display: block;
}

.upload-item span {
  margin-top: 3px;
  color: #6e6e80;
  font-size: 12px;
}

.upload-item button {
  padding: 7px 10px;
  border-radius: 7px;
  background: #fee2e2;
  color: #991b1b;
}

.pdf-warning {
  padding: 14px;
  border: 1px solid #fed7aa;
  border-radius: 8px;
  background: #fff7ed;
  color: #9a3412;
  line-height: 1.6;
}

.pdf-diagnostics {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 12px 0;
  padding: 12px;
  border: 1px solid #e5e5e5;
  border-radius: 8px;
  background: #f7f7f8;
  color: #202123;
}

.pdf-diagnostics strong {
  width: 100%;
}

.pdf-diagnostics span {
  padding: 5px 8px;
  border-radius: 6px;
  background: #ececf1;
  font-size: 12px;
}

@media (max-width: 980px) {
  .knowledge-tabs {
    padding: 10px 18px;
    top: 0;
  }
}
</style>
