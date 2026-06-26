export function parseVcd(vcdText) {
  if (!vcdText) return []

  const ids = new Map()
  const signals = new Map()
  const lines = vcdText.split(/\r?\n/)
  const scopes = []
  let time = 0
  let inDefinitions = true

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed) continue

    if (trimmed.startsWith('$scope')) {
      const parts = trimmed.split(/\s+/)
      if (parts[2]) scopes.push(parts[2])
      continue
    }

    if (trimmed.startsWith('$upscope')) {
      scopes.pop()
      continue
    }

    if (trimmed.startsWith('$var')) {
      const parts = trimmed.split(/\s+/)
      const width = Number(parts[2] || 1)
      const id = parts[3]
      const rawName = parts[4]
      const name = [...scopes, rawName].filter(Boolean).join('.')
      const aliases = ids.get(id) || []
      aliases.push({ name, width })
      ids.set(id, aliases)
      if (!signals.has(name)) signals.set(name, { name, width, points: [] })
      continue
    }

    if (trimmed === '$enddefinitions $end') {
      inDefinitions = false
      continue
    }

    if (inDefinitions) continue

    if (trimmed.startsWith('#')) {
      time = Number(trimmed.slice(1))
      continue
    }

    if (trimmed[0] === 'b') {
      const [bits, id] = trimmed.slice(1).split(/\s+/)
      addValue(ids, signals, id, time, bits)
      continue
    }

    const scalar = trimmed[0]
    const id = trimmed.slice(1)
    if ('01xz'.includes(scalar)) addValue(ids, signals, id, time, scalar)
  }

  return [...signals.values()].map(signal => ({
    name: signal.name,
    width: signal.width,
    endTime: time,
    points: compactPoints(signal.points)
  }))
}

export function buildWaveSvg(signals) {
  if (!signals.length) return ''

  const width = 900
  const left = 110
  const rowHeight = 44
  const top = 28
  const height = top + signals.length * rowHeight + 34
  const maxTime = Math.max(
    ...signals.flatMap(signal => [signal.endTime || 0, ...signal.points.map(point => point.time)]),
    10
  )
  const scale = (width - left - 24) / maxTime
  const rows = signals.map((signal, index) => drawSignal(signal, index, left, top, rowHeight, scale, maxTime)).join('')
  const grid = Array.from({ length: Math.floor(maxTime / 10) + 1 }, (_, index) => {
    const x = left + index * 10 * scale
    return `<line x1="${x}" y1="12" x2="${x}" y2="${height - 22}" class="grid"/><text x="${x}" y="${height - 8}" class="tick">${index * 10}</text>`
  }).join('')

  return `<svg viewBox="0 0 ${width} ${height}" class="wave-svg" role="img" aria-label="VCD timing waveform">${grid}${rows}</svg>`
}

export function simplifyWaveSignals(signals) {
  const visibleSignals = signals.filter(signal => signal.name.split('.').at(-1) !== 'errors')
  const shallowestByLeafName = new Map()

  for (const signal of visibleSignals) {
    const parts = signal.name.split('.')
    const leafName = parts.at(-1)
    const current = shallowestByLeafName.get(leafName)
    if (!current || parts.length < current.name.split('.').length) {
      shallowestByLeafName.set(leafName, signal)
    }
  }

  return visibleSignals.filter(signal => shallowestByLeafName.get(signal.name.split('.').at(-1)) === signal)
}

function addValue(ids, signals, id, time, value) {
  const aliases = ids.get(id)
  if (!aliases) return
  for (const alias of aliases) {
    signals.get(alias.name)?.points.push({ time, value })
  }
}

function compactPoints(points) {
  const result = []
  for (const point of points) {
    const last = result[result.length - 1]
    if (last && last.time === point.time) {
      last.value = point.value
    } else if (!last || last.value !== point.value) {
      result.push({ ...point })
    }
  }
  return result
}

function drawSignal(signal, index, left, top, rowHeight, scale, maxTime) {
  const y = top + index * rowHeight
  const label = escapeHtml(signal.name)
  const points = ensureEnd(signal.points, maxTime)
  const isVector = signal.width > 1 || points.some(point => String(point.value).length > 1)

  if (isVector) {
    const boxes = points.map((point, idx) => {
      const next = points[idx + 1]
      if (!next) return ''
      const x = left + point.time * scale
      const w = Math.max((next.time - point.time) * scale, 1)
      const value = formatBusValue(point.value, signal.width)
      return `<rect x="${x}" y="${y + 8}" width="${w}" height="24" class="bus"/><text x="${x + 6}" y="${y + 25}" class="bus-text">${escapeHtml(value)}</text>`
    }).join('')
    return `<text x="16" y="${y + 26}" class="label">${label}</text>${boxes}`
  }

  const segments = points.map((point, idx) => {
    const next = points[idx + 1]
    if (!next) return ''
    const x1 = left + point.time * scale
    const x2 = left + next.time * scale
    const yValue = point.value === '1' ? y + 8 : y + 32
    const nextY = next.value === '1' ? y + 8 : y + 32
    return `<line x1="${x1}" y1="${yValue}" x2="${x2}" y2="${yValue}" class="wave-line"/><line x1="${x2}" y1="${yValue}" x2="${x2}" y2="${nextY}" class="wave-line"/>`
  }).join('')

  return `<text x="16" y="${y + 26}" class="label">${label}</text>${segments}`
}

function formatBusValue(value, width = 1) {
  const text = String(value)
  if (width <= 1 || text.length >= width) return text
  const fill = /^[xz]+$/i.test(text) ? text[0] : '0'
  return text.padStart(width, fill)
}

function ensureEnd(points, maxTime) {
  if (!points.length) return [{ time: 0, value: 'x' }, { time: maxTime, value: 'x' }]
  const result = points[0].time === 0 ? [...points] : [{ time: 0, value: points[0].value }, ...points]
  const last = result[result.length - 1]
  if (last.time < maxTime) result.push({ time: maxTime, value: last.value })
  return result
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
