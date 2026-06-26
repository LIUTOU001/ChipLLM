const API_URL = 'https://api.deepseek.com/chat/completions'
const MODEL = 'deepseek-v4-flash'

export async function callModel(messages) {
  if (window.chipAPI) {
    return window.chipAPI.callModel(messages)
  }

  const apiKey = localStorage.getItem('chipllm_api_key') || ''
  if (!apiKey) {
    return {
      offline: true,
      message: '未配置 API Key，当前使用本地示例模式。'
    }
  }

  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 20000)
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: MODEL,
        messages,
        temperature: 0.1,
        max_tokens: 4096,
        stream: false
      }),
      signal: controller.signal
    })
    clearTimeout(timer)

    if (!response.ok) {
      const text = await response.text()
      return {
        offline: true,
        message: `AI 请求失败：${response.status} ${text.slice(0, 180)}`
      }
    }

    const data = await response.json()
    return {
      offline: false,
      content: data.choices?.[0]?.message?.content || ''
    }
  } catch (error) {
    return {
      offline: true,
      message: `浏览器直连 AI 失败：${error.message}。如果是跨域限制，请使用 Electron 桌面窗口运行。`
    }
  }
}
