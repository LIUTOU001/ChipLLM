<template>
  <div class="result-viewer">
    <div class="result-toolbar">
      <div>
        <strong>{{ title }}</strong>
      </div>
      <button :disabled="!content" @click="copyText(content)">
        {{ copyAllLabel }}
      </button>
    </div>

    <div v-if="!content" class="empty">{{ emptyText }}</div>

    <div v-else class="result-body">
      <template v-for="(block, index) in blocks" :key="index">
        <div v-if="block.type === 'code'" class="code-card">
          <div class="code-toolbar">
            <span>{{ block.lang || 'text' }}</span>
            <button @click="copyCode(block.text, index)">
              {{ copyCodeLabel(index) }}
            </button>
          </div>
          <pre class="code-window"><code v-html="highlightCode(block.text, block.lang)"></code></pre>
        </div>
        <div v-else class="markdown-text" v-html="renderMarkdown(block.text)"></div>
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  content: {
    type: String,
    default: ''
  },
  title: {
    type: String,
    default: '生成结果'
  },
  emptyText: {
    type: String,
    default: '生成结果会显示在这里。'
  }
})

const copiedAll = ref(false)
const copiedCodeIndex = ref(-1)
const copyAllFailed = ref(false)
const failedCodeIndex = ref(-1)

const blocks = computed(() => parseMarkdownBlocks(props.content))
const copyAllLabel = computed(() => {
  if (copiedAll.value) return '已复制'
  if (copyAllFailed.value) return '复制失败'
  return '复制全部'
})

function copyCodeLabel(index) {
  if (copiedCodeIndex.value === index) return '已复制'
  if (failedCodeIndex.value === index) return '复制失败'
  return '复制代码'
}

function parseMarkdownBlocks(text) {
  const result = []
  const fencePattern = /```(\w+)?\n([\s\S]*?)```/g
  let lastIndex = 0
  let match

  while ((match = fencePattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      result.push({ type: 'text', text: text.slice(lastIndex, match.index) })
    }

    result.push({
      type: 'code',
      lang: (match[1] || 'text').toLowerCase(),
      text: match[2].trimEnd()
    })
    lastIndex = fencePattern.lastIndex
  }

  if (lastIndex < text.length) {
    result.push({ type: 'text', text: text.slice(lastIndex) })
  }

  return result.filter(block => block.text.trim())
}

function escapeHtml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

function renderMarkdown(text) {
  const lines = text.trim().split('\n')
  const html = []
  let tableOpen = false

  for (const line of lines) {
    const trimmed = line.trim()

    if (!trimmed) {
      if (tableOpen) {
        html.push('</tbody></table>')
        tableOpen = false
      }
      continue
    }

    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      if (/^\|\s*-/.test(trimmed)) continue
      const cells = trimmed
        .slice(1, -1)
        .split('|')
        .map(cell => `<td>${escapeInline(cell.trim())}</td>`)
        .join('')
      if (!tableOpen) {
        html.push('<table><tbody>')
        tableOpen = true
      }
      html.push(`<tr>${cells}</tr>`)
      continue
    }

    if (tableOpen) {
      html.push('</tbody></table>')
      tableOpen = false
    }

    if (trimmed.startsWith('## ')) {
      html.push(`<h4>${escapeInline(trimmed.slice(3))}</h4>`)
    } else if (trimmed.startsWith('### ')) {
      html.push(`<h5>${escapeInline(trimmed.slice(4))}</h5>`)
    } else if (trimmed.startsWith('- ')) {
      html.push(`<p class="bullet">• ${escapeInline(trimmed.slice(2))}</p>`)
    } else if (/^\d+\.\s/.test(trimmed)) {
      html.push(`<p class="bullet">${escapeInline(trimmed)}</p>`)
    } else {
      html.push(`<p>${escapeInline(trimmed)}</p>`)
    }
  }

  if (tableOpen) html.push('</tbody></table>')
  return html.join('')
}

function escapeInline(value) {
  return escapeHtml(value).replace(/`([^`]+)`/g, '<code>$1</code>')
}

function highlightCode(code, lang) {
  if (!['verilog', 'systemverilog', 'sv'].includes(lang)) return escapeHtml(code)

  return code.split('\n').map(line => {
    const commentIndex = line.indexOf('//')
    if (commentIndex === -1) return highlightVerilogSegment(line)

    const beforeComment = line.slice(0, commentIndex)
    const comment = line.slice(commentIndex)
    return `${highlightVerilogSegment(beforeComment)}<span class="tok-comment">${escapeHtml(comment)}</span>`
  }).join('\n')
}

function highlightVerilogSegment(segment) {
  const tokenPattern = /\b(module|endmodule|input|output|wire|reg|logic|always|assign|begin|end|if|else|case|endcase|default|parameter|localparam|posedge|negedge|initial)\b|\b(\d+'[bdho][0-9a-fA-F_xzXZ]+|\d+)\b|(&&|\|\||<=|>=|==|!=|[+\-*/=<>?:&|~^])/g
  let html = ''
  let lastIndex = 0
  let match

  while ((match = tokenPattern.exec(segment)) !== null) {
    html += escapeHtml(segment.slice(lastIndex, match.index))
    if (match[1]) {
      html += `<span class="tok-keyword">${escapeHtml(match[1])}</span>`
    } else if (match[2]) {
      html += `<span class="tok-number">${escapeHtml(match[2])}</span>`
    } else {
      html += `<span class="tok-operator">${escapeHtml(match[3])}</span>`
    }
    lastIndex = tokenPattern.lastIndex
  }

  html += escapeHtml(segment.slice(lastIndex))
  return html
}

async function copyText(text) {
  const ok = await writeClipboard(text)
  copiedAll.value = ok
  copyAllFailed.value = !ok
  setTimeout(() => {
    copiedAll.value = false
    copyAllFailed.value = false
  }, 1200)
}

async function copyCode(text, index) {
  const ok = await writeClipboard(text)
  copiedCodeIndex.value = ok ? index : -1
  failedCodeIndex.value = ok ? -1 : index
  setTimeout(() => {
    copiedCodeIndex.value = -1
    failedCodeIndex.value = -1
  }, 1200)
}

async function writeClipboard(text) {
  if (window.chipAPI?.writeClipboard) {
    const result = await window.chipAPI.writeClipboard(text)
    return !!result?.success
  }

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Fall through to the legacy selection method.
  }

  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.style.position = 'fixed'
  textarea.style.left = '-9999px'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.focus()
  textarea.select()
  const ok = document.execCommand('copy')
  document.body.removeChild(textarea)
  return ok
}
</script>

<style scoped>
.result-viewer {
  display: flex;
  flex-direction: column;
  min-height: 420px;
  background: #ffffff;
}

.result-toolbar {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  align-items: center;
  padding: 12px 14px;
  border-bottom: 1px solid #e5e5e5;
  background: #ffffff;
}

.result-toolbar strong {
  display: block;
}

.result-toolbar button,
.code-toolbar button {
  padding: 7px 10px;
  border-radius: 6px;
  background: #ececf1;
  color: #202123;
  font-size: 12px;
  white-space: nowrap;
}

.result-toolbar button:hover,
.code-toolbar button:hover {
  background: #dcfce7;
  color: #166534;
}

.result-toolbar button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.result-body {
  display: grid;
  gap: 14px;
  padding-top: 14px;
  padding: 14px;
}

.markdown-text {
  color: #202123;
  line-height: 1.72;
}

.markdown-text :deep(h2),
.markdown-text :deep(h3),
.markdown-text :deep(h4),
.markdown-text :deep(h5) {
  margin: 18px 0 8px;
  color: #202123;
  line-height: 1.35;
}

.markdown-text :deep(h2:first-child),
.markdown-text :deep(h3:first-child),
.markdown-text :deep(h4:first-child) {
  margin-top: 0;
}

.markdown-text :deep(p) {
  margin: 8px 0;
}

.markdown-text :deep(ul),
.markdown-text :deep(ol) {
  margin: 8px 0;
  padding-left: 22px;
}

.markdown-text :deep(li) {
  margin: 5px 0;
}

.markdown-text :deep(code) {
  padding: 2px 5px;
  border-radius: 4px;
  background: #f7f7f8;
  color: #0d8f70;
  font-family: Consolas, "Courier New", monospace;
}

.markdown-text :deep(table) {
  width: 100%;
  border-collapse: collapse;
  margin: 10px 0;
  font-size: 13px;
}

.markdown-text :deep(td) {
  border: 1px solid #e5e5e5;
  padding: 8px;
}

.markdown-text :deep(tr:first-child td) {
  background: #f7f7f8;
  font-weight: 700;
}

.code-card {
  overflow: hidden;
  border: 1px solid #1f2937;
  border-radius: 8px;
  background: #0b1020;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
}

.code-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 10px;
  background: #111827;
  border-bottom: 1px solid #273449;
}

.code-toolbar span {
  color: #93c5fd;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0;
}

.code-window {
  margin: 0;
  padding: 14px;
  overflow: auto;
  color: #dbeafe;
  font-family: Consolas, "Courier New", monospace;
  font-size: 13px;
  line-height: 1.55;
  white-space: pre;
}

.code-window :deep(.tok-keyword) {
  color: #7dd3fc;
  font-weight: 700;
}

.code-window :deep(.tok-number) {
  color: #fbbf24;
}

.code-window :deep(.tok-comment) {
  color: #94a3b8;
}

.code-window :deep(.tok-operator) {
  color: #f472b6;
}

:global(.app[data-theme='dark']) .result-viewer,
:global(.app[data-theme='dark']) .result-toolbar {
  background: #212121 !important;
  color: #ececec !important;
}

:global(.app[data-theme='dark']) .result-toolbar {
  border-bottom-color: #3a3a3a !important;
}

:global(.app[data-theme='dark']) .result-toolbar strong,
:global(.app[data-theme='dark']) .empty {
  color: #ececec !important;
}

:global(.app[data-theme='dark']) .result-toolbar button,
:global(.app[data-theme='dark']) .code-toolbar button {
  background: #2f2f2f !important;
  color: #ececec !important;
}

:global(.app[data-theme='dark']) .result-toolbar button:hover,
:global(.app[data-theme='dark']) .code-toolbar button:hover {
  background: #3a3a3a !important;
  color: #8ee0c2 !important;
}

:global(.app[data-theme='dark']) .result-toolbar button:disabled {
  background: #2a2a2a !important;
  color: #8a8a8a !important;
}

:global(.app[data-theme='dark']) .markdown-text,
:global(.app[data-theme='dark']) .markdown-text :deep(h2),
:global(.app[data-theme='dark']) .markdown-text :deep(h3),
:global(.app[data-theme='dark']) .markdown-text :deep(h4),
:global(.app[data-theme='dark']) .markdown-text :deep(h5) {
  color: #ececec !important;
}

:global(.app[data-theme='dark']) .markdown-text :deep(code) {
  background: #2f2f2f !important;
  color: #8ee0c2 !important;
}

:global(.app[data-theme='dark']) .markdown-text :deep(td) {
  border-color: #3a3a3a !important;
}

:global(.app[data-theme='dark']) .markdown-text :deep(tr:first-child td) {
  background: #2f2f2f !important;
}
</style>
