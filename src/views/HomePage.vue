<template>
  <section class="home-page">
    <div class="home-hero">
      <div class="hero-content">
        <p class="hero-eyebrow">SCUT AI COURSE PROJECT</p>
        <h1 class="hero-title">ChipLLM</h1>
        <p class="hero-subtitle">面向微电子教学的 HDL 智能实验台</p>
        <p class="hero-desc">把 Verilog 代码生成、可综合性诊断、真实仿真、波形预览和资料库问答收束到一个清晰的课堂工作台。</p>
        <div class="hero-actions">
          <button @click="$emit('navigate', 'generator')">开始生成 HDL</button>
          <button @click="$emit('navigate', 'practice')">进入练习台</button>
        </div>
      </div>

      <div class="chip-visual">
        <div class="chip-card" role="img" aria-label="ChipLLM 立体芯片场景">
          <div class="chip-plate">
            <img class="chip-base-image" :src="chipBase" alt="发光电路板底座" />
            <div class="signal-tendrils" aria-hidden="true">
              <span></span>
              <span></span>
              <span></span>
              <span></span>
              <span></span>
              <span></span>
              <span></span>
              <span></span>
              <span></span>
            </div>
            <img class="chip-float-image" :src="chipFloat" alt="悬浮在底座中央的发光芯片" />
            <div class="chip-scan-sweep" aria-hidden="true"></div>
          </div>
        </div>
      </div>
    </div>

    <div class="home-cards">
      <h3 class="quick-start-title">快速开始</h3>
      <button class="home-card" @click="$emit('navigate', 'generator')">
        <div class="home-card-body">
          <strong>代码生成</strong>
          <span>自然语言描述需求，生成可综合 Verilog 代码与 Testbench</span>
        </div>
      </button>
      <button class="home-card" @click="$emit('navigate', 'practice')">
        <div class="home-card-body">
          <strong>练习平台</strong>
          <span>24 道分级题目，支持在线提交、仿真运行与波形查看</span>
        </div>
      </button>
      <button class="home-card" @click="$emit('navigate', 'knowledge')">
        <div class="home-card-body">
          <strong>知识问答</strong>
          <span>浏览课程资料或让 AI 基于知识库回答你的问题</span>
        </div>
      </button>
      <button class="home-card" @click="$emit('navigate', 'diagnosis')">
        <div class="home-card-body">
          <strong>代码诊断</strong>
          <span>可综合性检查、代码评分、EDA 日志解读三合一</span>
        </div>
      </button>
    </div>

    <div class="home-bottom">
      <div class="home-tips">
        <h3>使用小技巧</h3>
        <div class="tip-card">
          <Transition name="tip-fade" mode="out-in">
            <p :key="currentTip" class="tip-text">{{ tips[currentTip] }}</p>
          </Transition>
        </div>
        <div class="tip-dots">
          <button
            v-for="(_, idx) in tips"
            :key="idx"
            :class="{ active: currentTip === idx }"
            @click="currentTip = idx"
          />
        </div>
      </div>

      <div class="home-recent">
        <h3>最近记录</h3>
        <div v-if="recentRecords.length === 0" class="home-empty">
          <p>还没有学习记录。</p>
          <p class="hint-text">去<a href="#" @click.prevent="$emit('navigate', 'generator')">代码生成</a>或<a href="#" @click.prevent="$emit('navigate', 'practice')">练习平台</a>开始体验吧。</p>
        </div>
        <div v-for="record in recentRecords" :key="record.id" class="recent-item">
          <div class="recent-head">
            <strong>{{ record.type }}</strong>
            <span>{{ formatTime(record.createdAt) }}</span>
          </div>
          <p>{{ shortText(record.input) }}</p>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import chipBase from '../assets/chip-base-v2.png'
import chipFloat from '../assets/chip-float-v2.png'
import { getHistoryRecords, shortText } from '../services/learningHistory'

defineEmits(['navigate'])

const tips = [
  '输入自然语言即可生成 Verilog 代码，试试「设计一个 4 位全加器」',
  '在练习平台写完代码后，可以点击「运行真实模拟」查看波形',
  '代码诊断支持粘贴 Vivado/Quartus 报错日志，让 AI 帮你解读',
  '上传课程资料到知识问答页面，AI 可以基于资料精准回答',
  '电路理解可以帮助你分析 Verilog 代码会综合成怎样的硬件'
]
const currentTip = ref(0)
let tipTimer = null

const recentRecords = ref([])

function refreshRecords() {
  const all = getHistoryRecords()
  recentRecords.value = all.slice(0, 3)
}

function formatTime(value) {
  return new Date(value).toLocaleString()
}

onMounted(() => {
  refreshRecords()
  tipTimer = setInterval(() => {
    currentTip.value = (currentTip.value + 1) % tips.length
  }, 4000)
})

onUnmounted(() => {
  clearInterval(tipTimer)
})
</script>

<style scoped>
.home-page {
  flex: 1;
  padding: 28px;
  overflow-y: auto;
  display: grid;
  gap: 24px;
  align-content: start;
  background: #ffffff;
}

.home-hero {
  padding: 28px 0 8px;
}

.hero-eyebrow {
  margin: 0 0 6px;
  color: #8e8ea0;
  font-size: 12px;
}

.hero-title {
  margin: 0 0 4px;
  font-size: 32px;
  font-weight: 750;
  letter-spacing: -0.02em;
  color: #202123;
}

.hero-subtitle {
  margin: 0 0 12px;
  font-size: 17px;
  font-weight: 600;
  color: #6e6e80;
}

.hero-desc {
  margin: 0;
  color: #565869;
  line-height: 1.65;
  max-width: 620px;
}

.home-cards {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 14px;
}

.home-card {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 18px;
  border: 1px solid #e5e5e5;
  border-radius: 10px;
  background: #ffffff;
  cursor: pointer;
  text-align: left;
  transition: border-color 160ms ease, box-shadow 160ms ease, transform 160ms ease;
}

.home-card:hover {
  border-color: #10a37f;
  box-shadow: 0 4px 16px rgba(16, 163, 127, 0.08);
  transform: translateY(-1px);
}

.home-card-body {
  display: grid;
  gap: 4px;
}

.home-card-body strong {
  font-size: 17px;
  color: #202123;
  font-weight: 650;
}

.home-card-body span {
  font-size: 15px;
  color: #6e6e80;
  line-height: 1.55;
}

.home-bottom {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  align-items: start;
}

.home-tips h3,
.home-recent h3 {
  margin: 0 0 12px;
  font-size: 16px;
  font-weight: 650;
  color: #202123;
}

.tip-card {
  padding: 16px;
  border: 1px solid #e5e5e5;
  border-radius: 10px;
  background: #f7f7f8;
  min-height: 90px;
  display: flex;
  align-items: center;
}

.tip-text {
  margin: 0;
  color: #353740;
  font-size: 14px;
  line-height: 1.6;
}

.tip-dots {
  display: flex;
  gap: 6px;
  margin-top: 10px;
}

.tip-dots button {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  padding: 0;
  background: #d9d9e3;
  border: 0;
}

.tip-dots button.active {
  background: #10a37f;
}

.home-empty {
  padding: 20px;
  border: 1px solid #e5e5e5;
  border-radius: 10px;
  background: #f7f7f8;
  text-align: center;
}

.home-empty p {
  margin: 4px 0;
  color: #6e6e80;
  font-size: 14px;
}

.hint-text a {
  color: #10a37f;
  text-decoration: none;
}

.hint-text a:hover {
  text-decoration: underline;
}

.recent-item {
  padding: 12px 0;
  border-bottom: 1px solid #ececf1;
  cursor: default;
}

.recent-item:last-child {
  border-bottom: 0;
}

.recent-head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 4px;
}

.recent-head strong {
  font-size: 14px;
  color: #202123;
}

.recent-head span {
  color: #8e8ea0;
  font-size: 12px;
}

.recent-item p {
  margin: 0;
  color: #6e6e80;
  font-size: 13px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 980px) {
  .home-cards,
  .home-bottom {
    grid-template-columns: 1fr;
  }

  .home-page {
    padding: 18px;
  }

  .hero-title {
    font-size: 26px;
  }
}

.home-page {
  position: relative;
  padding: 34px;
  gap: 22px;
  overflow-x: hidden;
  background: transparent;
}

.home-hero {
  position: relative;
  isolation: isolate;
  min-height: 486px;
  display: grid;
  grid-template-columns: minmax(320px, 0.95fr) minmax(340px, 1.05fr);
  align-items: center;
  gap: 28px;
  padding: 48px;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: 28px;
  background:
    radial-gradient(circle at 74% 18%, rgba(94, 234, 212, 0.28), transparent 28%),
    radial-gradient(circle at 12% 86%, rgba(250, 204, 21, 0.12), transparent 34%),
    linear-gradient(135deg, rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0.02));
  box-shadow: var(--shadow-soft);
  animation: heroReveal 680ms cubic-bezier(0.2, 0.9, 0.2, 1) both;
}

.home-hero::before {
  content: "";
  position: absolute;
  inset: 0;
  opacity: 0.34;
  background-image:
    linear-gradient(rgba(148, 163, 184, 0.12) 1px, transparent 1px),
    linear-gradient(90deg, rgba(148, 163, 184, 0.12) 1px, transparent 1px);
  background-size: 42px 42px;
  mask-image: radial-gradient(circle at 60% 40%, black, transparent 72%);
}

.hero-content {
  position: relative;
  z-index: 2;
}

.hero-eyebrow {
  margin: 0 0 12px;
  color: var(--accent-soft);
  font-family: "Cascadia Mono", "JetBrains Mono", Consolas, monospace;
  font-size: 12px;
  letter-spacing: 0.18em;
}

.hero-title {
  margin: -8px 0 18px;
  color: var(--text);
  font-family: "Typewriter Black", "Courier Prime", "Courier New", "Cascadia Mono", Consolas, monospace;
  font-size: clamp(52px, 7vw, 92px);
  font-weight: 900;
  letter-spacing: 0.025em;
  line-height: 0.98;
}

.hero-subtitle {
  margin: 0 0 16px;
  color: var(--text);
  font-family: "Zpix", "Fusion Pixel 12px Monospaced SC", "Pixelify Sans", "Cascadia Mono", Consolas, "Microsoft YaHei", monospace;
  font-size: clamp(20px, 2.1vw, 30px);
  font-weight: 900;
  letter-spacing: 0.04em;
  text-shadow: 0 0 18px rgba(94, 234, 212, 0.18);
}

.hero-desc {
  max-width: 610px;
  color: var(--muted);
  font-size: 15px;
  line-height: 1.8;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 24px;
}

.hero-actions button {
  min-height: 42px;
  padding: 0 16px;
  border-radius: 999px;
  border: 1px solid rgba(94, 234, 212, 0.25);
  background: rgba(94, 234, 212, 0.14);
  color: var(--text);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12);
}

.hero-actions button + button {
  background: rgba(255, 255, 255, 0.06);
  color: var(--muted);
}

.chip-visual {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: 60%;
  z-index: 1;
  min-height: 0;
  perspective: 900px;
  perspective-origin: 50% 42%;
  pointer-events: none;
}

.chip-card {
  position: relative;
  width: 100%;
  height: 100%;
  animation: chipMediaEnter 980ms cubic-bezier(0.16, 1, 0.28, 1) both;
}

.chip-card::before {
  content: "";
  position: absolute;
  inset: 68% 5% 0;
  z-index: 0;
  border-radius: 50%;
  background: radial-gradient(ellipse, rgba(2, 6, 23, 0.58), rgba(2, 6, 23, 0.18) 48%, transparent 72%);
  filter: blur(20px);
  transform: rotateX(62deg) translateZ(-64px);
  opacity: 0;
  animation: chipShadowIn 1000ms cubic-bezier(0.16, 1, 0.28, 1) 120ms both;
}

.chip-card::after {
  content: "";
  position: absolute;
  inset: 8% 7% 9%;
  z-index: 0;
  border-radius: 40px;
  background:
    radial-gradient(circle at 50% 48%, rgba(34, 211, 238, 0.48), transparent 34%),
    radial-gradient(circle at 50% 74%, rgba(56, 189, 248, 0.24), transparent 38%);
  filter: blur(24px);
  transform: translateZ(-18px);
  opacity: 0.76;
  animation: chipAura 3200ms ease-in-out 780ms infinite;
  pointer-events: none;
}

.chip-plate {
  position: absolute;
  inset: 0;
  z-index: 1;
  overflow: hidden;
  border: 0;
  border-radius: 0 34px 34px 0;
  background: #020617;
  box-shadow:
    0 30px 70px rgba(2, 6, 23, 0.36),
    0 0 52px rgba(34, 211, 238, 0.2),
    inset 0 1px 0 rgba(255, 255, 255, 0.14);
  -webkit-mask-image: linear-gradient(90deg, transparent 0%, rgba(0, 0, 0, 0.08) 8%, #000 32%, #000 100%);
  mask-image: linear-gradient(90deg, transparent 0%, rgba(0, 0, 0, 0.08) 8%, #000 32%, #000 100%);
}

.chip-scan-sweep {
  position: absolute;
  top: -32%;
  bottom: -32%;
  left: -36%;
  z-index: 5;
  width: 32%;
  background: linear-gradient(
    90deg,
    transparent 0%,
    rgba(103, 232, 249, 0.08) 20%,
    rgba(255, 255, 255, 0.3) 43%,
    rgba(103, 232, 249, 0.56) 52%,
    rgba(34, 211, 238, 0.18) 72%,
    transparent 100%
  );
  filter: blur(2px);
  mix-blend-mode: screen;
  opacity: 0.7;
  transform: translateX(-120%) skewX(-10deg);
  animation: chipScanSweep 4200ms ease-in-out 900ms infinite;
  pointer-events: none;
}

.chip-plate::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 3;
  background:
    radial-gradient(circle at 54% 38%, rgba(34, 211, 238, 0.28), transparent 20%),
    linear-gradient(180deg, rgba(2, 6, 23, 0) 0%, rgba(2, 6, 23, 0.08) 52%, rgba(2, 6, 23, 0.34) 100%),
    linear-gradient(90deg, rgba(2, 6, 23, 0.32), transparent 26%, transparent 74%, rgba(2, 6, 23, 0.28));
  pointer-events: none;
}

.chip-base-image {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  filter:
    saturate(1.12)
    contrast(1.08)
    brightness(0.92);
  transform: scale(1.02);
}

.signal-tendrils {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  mix-blend-mode: screen;
}

.signal-tendrils span {
  position: absolute;
  bottom: 44%;
  width: 2px;
  height: 24%;
  border-radius: 999px;
  background: linear-gradient(180deg, #d8ffff 0%, #22d3ee 18%, rgba(14, 165, 233, 0.3) 82%, transparent);
  box-shadow:
    0 0 5px rgba(207, 250, 254, 0.95),
    0 0 12px rgba(34, 211, 238, 0.82),
    0 0 22px rgba(14, 165, 233, 0.48);
  transform: scaleY(0.54);
  transform-origin: 50% 100%;
  animation: tendrilPulse 2400ms ease-in-out infinite;
}

.signal-tendrils span::after {
  content: "";
  position: absolute;
  top: -2px;
  left: 50%;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #d8ffff;
  box-shadow: 0 0 8px #67e8f9, 0 0 15px #0ea5e9;
  transform: translateX(-50%);
}

.signal-tendrils span:nth-child(1) { left: 27%; height: 19%; animation-delay: -180ms; }
.signal-tendrils span:nth-child(2) { left: 33%; height: 27%; animation-delay: -1360ms; }
.signal-tendrils span:nth-child(3) { left: 39%; height: 20%; animation-delay: -720ms; }
.signal-tendrils span:nth-child(4) { left: 44%; height: 31%; animation-delay: -1920ms; }
.signal-tendrils span:nth-child(5) { left: 50%; height: 23%; animation-delay: -980ms; }
.signal-tendrils span:nth-child(6) { left: 56%; height: 30%; animation-delay: -260ms; }
.signal-tendrils span:nth-child(7) { left: 62%; height: 21%; animation-delay: -1580ms; }
.signal-tendrils span:nth-child(8) { left: 68%; height: 28%; animation-delay: -540ms; }
.signal-tendrils span:nth-child(9) { left: 74%; height: 18%; animation-delay: -2120ms; }

.chip-float-image {
  position: absolute;
  z-index: 2;
  left: 50%;
  top: 52%;
  width: 54%;
  height: auto;
  display: block;
  filter:
    saturate(1.08)
    contrast(1.06)
    drop-shadow(0 24px 18px rgba(2, 6, 23, 0.72))
    drop-shadow(0 0 26px rgba(34, 211, 238, 0.34));
  transform: translate3d(-50%, -50%, 0);
  transform-origin: 50% 62%;
  backface-visibility: hidden;
  animation: chipFloat 4200ms ease-in-out 1100ms infinite;
}

@keyframes heroReveal {
  from {
    opacity: 0;
    transform: translateY(18px) scale(0.985);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes chipMediaEnter {
  0% {
    opacity: 0;
    transform: translate3d(0, 42px, -80px) scale(0.9);
  }
  62% {
    opacity: 1;
    transform: translate3d(0, -12px, 24px) scale(1.018);
  }
  100% {
    opacity: 1;
    transform: translate3d(0, 0, 0) scale(1);
  }
}

@keyframes chipFloat {
  0%,
  100% {
    transform: translate3d(-50%, -50%, 0);
  }
  50% {
    transform: translate3d(-50%, calc(-50% - 12px), 0);
  }
}

@keyframes tendrilPulse {
  0%,
  100% {
    opacity: 0.58;
    transform: scaleY(0.52);
  }
  46% {
    opacity: 1;
    transform: scaleY(1);
  }
  68% {
    opacity: 0.82;
    transform: scaleY(0.76);
  }
}

@keyframes chipAura {
  0%,
  100% {
    opacity: 0.48;
    transform: translateZ(-18px) scale(0.94);
  }
  50% {
    opacity: 0.82;
    transform: translateZ(-18px) scale(1.06);
  }
}

@keyframes chipShadowIn {
  from {
    opacity: 0;
    transform: rotateX(62deg) translate3d(0, 22px, -64px) scale(0.7);
  }
  to {
    opacity: 1;
    transform: rotateX(62deg) translate3d(0, 0, -64px) scale(1);
  }
}

@keyframes chipScanSweep {
  0%,
  100% {
    opacity: 0.34;
    transform: translateX(-120%) skewX(-10deg);
  }
  46% {
    opacity: 0.78;
    transform: translateX(420%) skewX(-10deg);
  }
  64% {
    opacity: 0.28;
    transform: translateX(480%) skewX(-10deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .home-hero,
  .chip-card,
  .chip-card::before,
  .chip-card::after,
  .chip-plate,
  .chip-scan-sweep,
  .signal-tendrils span,
  .chip-float-image {
    animation: none;
  }
}

.home-cards {
  gap: 14px;
}

.quick-start-title {
  grid-column: 1 / -1;
  justify-self: start;
  margin: 0 0 2px;
  color: var(--text);
  line-height: 1.3;
  text-align: left;
}

.quick-start-title,
.home-tips h3,
.home-recent h3 {
  width: fit-content;
  font-size: 20px;
  font-family: "Zpix", "Fusion Pixel 12px Monospaced SC", "Pixelify Sans", "Cascadia Mono", Consolas, "Microsoft YaHei", monospace;
  font-weight: 900;
  letter-spacing: 0.04em;
}

.quick-start-title,
.home-tips h3 {
  margin-left: 1em;
}

.quick-start-title::after,
.home-tips h3::after,
.home-recent h3::after {
  content: "";
  display: block;
  width: 100%;
  height: 3px;
  margin-top: 7px;
  border-radius: 999px;
  background: #0f5f4a;
}

.home-card {
  min-height: 132px;
  justify-content: center;
  align-items: center;
  gap: 16px;
  padding: 22px 26px;
  border-color: var(--border);
  border-radius: 22px;
  background: var(--panel);
  text-align: center;
  box-shadow: var(--shadow-subtle);
  backdrop-filter: blur(18px);
}

.home-card:hover {
  border-color: rgba(94, 234, 212, 0.46);
  box-shadow: 0 18px 60px rgba(94, 234, 212, 0.12);
  transform: translateY(-2px);
}

.home-card-body {
  justify-items: center;
  gap: 7px;
}

.home-card-body strong {
  font-size: 20px;
  line-height: 1.2;
}

.home-card-body span {
  font-size: 16px;
  line-height: 1.5;
  text-wrap: balance;
}

.home-card-body strong,
.home-tips h3,
.home-recent h3,
.recent-head strong {
  color: var(--text);
}

.home-card-body span,
.tip-text,
.recent-item p,
.home-empty p,
.recent-head span {
  color: var(--muted);
}

.tip-card,
.home-empty {
  border-color: var(--border);
  border-radius: 22px;
  background: var(--panel);
  box-shadow: var(--shadow-subtle);
}

.tip-card {
  min-height: 74px;
  justify-content: center;
  text-align: center;
}

.tip-text {
  width: 100%;
  font-size: 16px;
  line-height: 1.7;
}

.tip-fade-enter-active,
.tip-fade-leave-active {
  transition: opacity 240ms ease, transform 240ms ease;
}

.tip-fade-enter-from {
  opacity: 0;
  transform: translateY(8px);
}

.tip-fade-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

.tip-dots {
  justify-content: center;
  margin-top: 12px;
}

.tip-dots button {
  background: rgba(148, 163, 184, 0.28);
}

.tip-dots button.active {
  background: var(--accent);
  box-shadow: 0 0 18px rgba(94, 234, 212, 0.42);
}

.recent-item {
  border-bottom-color: var(--border);
}

@media (max-width: 980px) {
  .home-hero {
    grid-template-columns: 1fr;
    padding: 28px;
    overflow: hidden;
  }

  .chip-visual {
    position: relative;
    inset: auto;
    width: 100%;
    min-height: 260px;
    pointer-events: auto;
  }

  .chip-card {
    height: 300px;
  }

  .chip-plate {
    border-radius: 24px;
    -webkit-mask-image: none;
    mask-image: none;
  }
}
</style>
