<template>
  <div class="file-import">
    <input ref="fileInput" type="file" :accept="accept" @change="handleFile" />
    <button type="button" @click="openPicker">{{ label }}</button>
    <span>{{ statusText }}</span>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { extractTextFromFile } from '../services/pdfTextExtractor'

const props = defineProps({
  label: {
    type: String,
    default: '导入文件'
  },
  accept: {
    type: String,
    default: '.txt,.md,.v,.sv,.vh,.log,.rpt,.pdf'
  }
})

const emit = defineEmits(['loaded'])

const fileInput = ref(null)
const filename = ref('')
const error = ref('')
const loading = ref(false)

const statusText = computed(() => {
  if (loading.value) return '正在解析文件，PDF 扫描件会自动 OCR，请稍等...'
  if (error.value) return error.value
  if (filename.value) return `已导入：${filename.value}`
  return '支持文本、代码、日志和 PDF 文件'
})

function openPicker() {
  fileInput.value?.click()
}

async function handleFile(event) {
  const file = event.target.files?.[0]
  if (!file) return

  error.value = ''
  filename.value = ''
  loading.value = true

  try {
    const parsed = await extractTextFromFile(file)
    filename.value = file.name
    if (parsed.warning) error.value = parsed.warning
    emit('loaded', parsed)
  } catch {
    error.value = '读取失败，请换一个文本或 PDF 文件'
  } finally {
    loading.value = false
    event.target.value = ''
  }
}
</script>

<style scoped>
.file-import {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 10px 0;
}

.file-import input {
  display: none;
}

.file-import button {
  padding: 8px 11px;
  border-radius: 7px;
  background: #e8f5f1;
  color: #0d8f70;
  font-size: 13px;
  font-weight: 700;
}

.file-import button:hover {
  background: #dcfce7;
}

.file-import span {
  min-width: 0;
  color: #6e6e80;
  font-size: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

:global(.app[data-theme='dark']) .file-import button {
  background: #26352f;
  color: #8ee0c2;
}

:global(.app[data-theme='dark']) .file-import button:hover {
  background: #31453d;
}

:global(.app[data-theme='dark']) .file-import span {
  color: #b4b4b4;
}
</style>
