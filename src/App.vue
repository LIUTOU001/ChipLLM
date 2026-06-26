<template>
  <div class="app" :data-theme="resolvedTheme">
    <aside class="sidebar">
      <div class="brand">
        <div class="brand-mark">
          <img :src="brandMark" alt="ChipLLM 标志" />
        </div>
        <div>
          <h1>ChipLLM</h1>
          <p>HDL 教学辅助系统</p>
        </div>
      </div>
      <nav>
        <button v-for="item in navItems" :key="item.key" :class="{ active: activeView === item.key }" @click="activeView = item.key">
          <span>{{ item.icon }}</span>
          {{ item.label }}
        </button>
      </nav>
      <div class="status">
        <span :class="['dot', apiReady ? 'ok' : 'offline']"></span>
        <span>{{ apiReady ? 'AI 已配置' : 'AI 未配置' }}</span>
        <button class="settings-gear" title="设置" @click="settingsOpen = true">⚙</button>
      </div>
    </aside>

    <main>
      <header class="topbar">
        <div>
          <p class="eyebrow">华南理工大学 · 人工智能导论</p>
          <h2>{{ currentTitle }}</h2>
        </div>
      </header>

      <HomePage v-if="activeView === 'home'" @navigate="activeView = $event" />
      <CodeGenerator v-else-if="activeView === 'generator'" />
      <PracticePlatform v-else-if="activeView === 'practice'" />
      <CodeDiagnosis v-else-if="activeView === 'diagnosis'" />
      <CircuitUnderstanding v-else-if="activeView === 'circuit'" />
      <KnowledgeQA v-else-if="activeView === 'knowledge'" />
      <LearningRecord v-else />
    </main>

    <div v-if="settingsOpen" class="settings-overlay" @click.self="settingsOpen = false">
      <div class="settings-popover" role="dialog" aria-modal="true" aria-label="设置">
        <div class="settings-head">
          <div>
            <h3>设置</h3>
            <p>配置 API 登录和界面主题。</p>
          </div>
          <button class="icon-button" title="关闭" @click="settingsOpen = false">×</button>
        </div>

        <section class="settings-section">
          <h4>API 登录</h4>
          <p>配置 DeepSeek API Key 后，生成、诊断和资料库问答会调用模型。</p>
          <input v-model="apiKey" type="password" placeholder="DeepSeek API Key" />
          <div class="actions">
            <button class="primary" @click="saveApiKey">保存 API Key</button>
          </div>
          <p v-if="settingsMessage" class="hint">{{ settingsMessage }}</p>
        </section>

        <section class="settings-section">
          <h4>主题</h4>
          <div class="theme-options">
            <button
              v-for="item in themeOptions"
              :key="item.value"
              :class="{ active: themeMode === item.value }"
              @click="setTheme(item.value)"
            >
              {{ item.label }}
            </button>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watchEffect } from 'vue'
import HomePage from './views/HomePage.vue'
import CodeGenerator from './views/CodeGenerator.vue'
import PracticePlatform from './views/PracticePlatform.vue'
import CodeDiagnosis from './views/CodeDiagnosis.vue'
import CircuitUnderstanding from './views/CircuitUnderstanding.vue'
import KnowledgeQA from './views/KnowledgeQA.vue'
import LearningRecord from './views/LearningRecord.vue'
import brandMark from './assets/electron-mark.png'

const activeView = ref('home')
const apiReady = ref(false)
const settingsOpen = ref(false)
const apiKey = ref('')
const settingsMessage = ref('')
const saved = localStorage.getItem('chipllm_theme')
const themeMode = ref(saved === 'light' ? 'light' : 'dark')
const systemDark = ref(window.matchMedia?.('(prefers-color-scheme: dark)').matches || false)
const mediaQuery = window.matchMedia?.('(prefers-color-scheme: dark)')

const navItems = [
  { key: 'home', label: '首页', icon: 'CL' },
  { key: 'generator', label: '代码生成', icon: 'HDL' },
  { key: 'practice', label: '练习平台', icon: 'SIM' },
  { key: 'diagnosis', label: '代码诊断', icon: 'CHK' },
  { key: 'circuit', label: '电路理解', icon: 'RTL' },
  { key: 'knowledge', label: '知识问答', icon: 'RAG' },
  { key: 'history', label: '学习记录', icon: 'LOG' }
]

const currentTitle = computed(() => {
  if (activeView.value === 'home') return '欢迎使用 ChipLLM'
  if (activeView.value === 'generator') return '自然语言生成 Verilog 代码'
  if (activeView.value === 'diagnosis') return '代码诊断与评估'
  if (activeView.value === 'circuit') return '电路结构理解'
  if (activeView.value === 'practice') return 'HDL 练习与仿真'
  if (activeView.value === 'knowledge') return '知识库问答'
  return '学习记录与建议'
})

const themeOptions = [
  { value: 'light', label: '白色' },
  { value: 'dark', label: '深色' },
  { value: 'system', label: '跟随系统' }
]

const resolvedTheme = computed(() => {
  if (themeMode.value === 'system') return systemDark.value ? 'dark' : 'light'
  return themeMode.value
})

watchEffect(() => {
  document.documentElement.dataset.theme = resolvedTheme.value
  document.documentElement.style.colorScheme = resolvedTheme.value
})

async function checkApiKey() {
  if (!window.chipAPI) {
    const stored = localStorage.getItem('chipllm_api_key') || ''
    apiReady.value = !!stored
    apiKey.value = stored || ''
    return
  }

  const result = await window.chipAPI.getApiKey()
  apiReady.value = !!(result.success && result.data)
  if (result.success) apiKey.value = result.data || ''
}

async function saveApiKey() {
  if (!window.chipAPI) {
    localStorage.setItem('chipllm_api_key', apiKey.value || '')
    settingsMessage.value = '已保存 API Key 到浏览器本地预览环境。'
    await checkApiKey()
    return
  }

  const result = await window.chipAPI.saveApiKey(apiKey.value)
  settingsMessage.value = result.success ? '已保存 API Key。' : '保存失败。'
  await checkApiKey()
}

function setTheme(value) {
  themeMode.value = value
  localStorage.setItem('chipllm_theme', value)
}

function handleSystemThemeChange(event) {
  systemDark.value = event.matches
}

onMounted(() => {
  checkApiKey()
  mediaQuery?.addEventListener?.('change', handleSystemThemeChange)
})

onUnmounted(() => {
  mediaQuery?.removeEventListener?.('change', handleSystemThemeChange)
})
</script>
