export async function extractTextFromFile(file) {
  if (!isPdf(file.name)) {
    return {
      name: file.name,
      text: await file.text(),
      warning: ''
    }
  }

  const buffer = await file.arrayBuffer()
  const bytes = new Uint8Array(buffer)
  let text = ''
  let engine = 'PDF.js'
  let pdfMeta = {
    type: 'pdf',
    engine,
    pageCount: 0,
    textItemCount: 0,
    extractedLength: 0,
    readable: false,
    pdfjsError: ''
  }

  try {
    const result = await extractPdfTextWithPdfJs(bytes)
    text = result.text
    pdfMeta = { ...pdfMeta, ...result.meta }
  } catch (error) {
    const raw = latin1Decode(bytes)
    text = extractPdfText(raw)
    engine = '轻量解析器'
    pdfMeta = {
      ...pdfMeta,
      engine,
      pdfjsError: error?.message || String(error)
    }
  }

  let quality = measureTextQuality(text)
  let readable = isReadableExtractedText(text)

  if (!readable) {
    try {
      const ocrResult = await extractPdfTextWithOcr(bytes)
      if (isReadableExtractedText(ocrResult.text)) {
        text = ocrResult.text
        engine = 'PDF.js + OCR'
        pdfMeta = { ...pdfMeta, ...ocrResult.meta, engine }
      } else {
        pdfMeta = { ...pdfMeta, ...ocrResult.meta }
      }
    } catch (error) {
      pdfMeta = {
        ...pdfMeta,
        ocrError: error?.message || String(error)
      }
    }
    quality = measureTextQuality(text)
    readable = isReadableExtractedText(text)
  }

  pdfMeta = {
    ...pdfMeta,
    engine,
    extractedLength: text.length,
    readable,
    quality
  }

  return {
    name: file.name,
    text: readable ? text : buildUnreadablePdfMessage(file.name),
    warning: readable
      ? buildSuccessMessage(pdfMeta)
      : buildPdfWarning(pdfMeta),
    meta: pdfMeta
  }
}

export function isPdf(filename) {
  return /\.pdf$/i.test(filename)
}

function latin1Decode(bytes) {
  let result = ''
  const chunkSize = 8192
  for (let i = 0; i < bytes.length; i += chunkSize) {
    result += String.fromCharCode(...bytes.slice(i, i + chunkSize))
  }
  return result
}

async function extractPdfTextWithPdfJs(bytes) {
  const pdfjsLib = await loadPdfJs()

  const loadingTask = pdfjsLib.getDocument({
    data: bytes,
    disableWorker: true,
    disableFontFace: true,
    isEvalSupported: false,
    cMapUrl: '/pdfjs/cmaps/',
    cMapPacked: true,
    standardFontDataUrl: '/pdfjs/standard_fonts/'
  })
  const pdf = await loadingTask.promise
  const pages = []
  let textItemCount = 0

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber)
    const textContent = await page.getTextContent()
    textItemCount += textContent.items.length
    const pageText = textContent.items
      .map(item => item.str || '')
      .filter(Boolean)
      .join(' ')
    if (pageText.trim()) pages.push(`[第 ${pageNumber} 页]\n${pageText}`)
  }

  const pageCount = pdf.numPages
  await pdf.destroy()
  return {
    text: cleanupPdfText(pages.join('\n\n')),
    meta: {
      type: 'pdf',
      engine: 'PDF.js',
      pageCount,
      textItemCount
    }
  }
}

async function extractPdfTextWithOcr(bytes) {
  if (typeof document === 'undefined') {
    throw new Error('OCR 需要浏览器画布环境')
  }

  const pdfjsLib = await loadPdfJs()
  const { createWorker } = await import('tesseract.js')
  const loadingTask = pdfjsLib.getDocument({
    data: bytes.slice(),
    disableWorker: true,
    disableFontFace: true,
    isEvalSupported: false,
    cMapUrl: '/pdfjs/cmaps/',
    cMapPacked: true,
    standardFontDataUrl: '/pdfjs/standard_fonts/'
  })
  const pdf = await loadingTask.promise
  const pageLimit = Math.min(pdf.numPages, 120)
  const worker = await createWorker('chi_sim+eng')
  const pages = []

  try {
    for (let pageNumber = 1; pageNumber <= pageLimit; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber)
      const image = await renderPageToImage(page)
      const result = await worker.recognize(image)
      const pageText = cleanupPdfText(result?.data?.text || '')
      if (pageText) pages.push(`[第 ${pageNumber} 页 OCR]\n${pageText}`)
    }
  } finally {
    await worker.terminate()
    await pdf.destroy()
  }

  const text = cleanupPdfText(pages.join('\n\n'))
  return {
    text,
    meta: {
      type: 'pdf',
      engine: 'PDF.js + OCR',
      pageCount: pdf.numPages,
      ocrPageCount: pageLimit,
      ocrExtractedLength: text.length
    }
  }
}

async function loadPdfJs() {
  const pdfjsLib = await import('../vendor/pdfjs/pdf.min.mjs')
  if (pdfjsLib.GlobalWorkerOptions) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.min.mjs'
  }
  return pdfjsLib
}

async function renderPageToImage(page) {
  const baseViewport = page.getViewport({ scale: 1 })
  const maxSide = 1500
  const scale = Math.max(1, Math.min(1.45, maxSide / Math.max(baseViewport.width, baseViewport.height)))
  const viewport = page.getViewport({ scale })
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d', { alpha: false })
  canvas.width = Math.ceil(viewport.width)
  canvas.height = Math.ceil(viewport.height)
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)

  await page.render({ canvasContext: context, viewport }).promise
  return canvas.toDataURL('image/png')
}

export function extractPdfText(raw) {
  const chunks = []
  const textObjectPattern = /BT([\s\S]*?)ET/g
  let objectMatch

  while ((objectMatch = textObjectPattern.exec(raw)) !== null) {
    const body = objectMatch[1]
    collectLiteralStrings(body, chunks)
    collectHexStrings(body, chunks)
  }

  if (chunks.length === 0) {
    collectLiteralStrings(raw, chunks)
    collectHexStrings(raw, chunks)
  }

  return cleanupPdfText(chunks.join(' '))
}

export function isReadableExtractedText(text) {
  const quality = measureTextQuality(text)
  return quality.visibleLength >= 30 && quality.readableRatio > 0.45 && quality.controlRatio < 0.05
}

export function measureTextQuality(text) {
  const cleaned = String(text || '').trim()
  const visibleChars = cleaned.replace(/\s/g, '')
  if (visibleChars.length === 0) {
    return {
      length: cleaned.length,
      visibleLength: 0,
      readableChars: 0,
      controlChars: 0,
      readableRatio: 0,
      controlRatio: 0
    }
  }

  const readableChars = visibleChars.match(/[a-zA-Z0-9\u4e00-\u9fa5，。；：、（）《》“”！？,.()[\]{}:;+\-*/_=<>#$@%&|]/g) || []
  const controlChars = visibleChars.match(/[\u0000-\u001f\u007f-\u009f]/g) || []
  return {
    length: cleaned.length,
    visibleLength: visibleChars.length,
    readableChars: readableChars.length,
    controlChars: controlChars.length,
    readableRatio: readableChars.length / visibleChars.length,
    controlRatio: controlChars.length / visibleChars.length
  }
}

function buildUnreadablePdfMessage(filename) {
  return [
    `PDF 文件 ${filename} 已上传，但未能提取出可用于检索的有效文本。`,
    '可能原因：',
    '1. PDF 是扫描版图片，需要 OCR。',
    '2. PDF 使用压缩文本流或特殊字体编码，当前轻量解析器无法还原。',
    '3. 文档内容被嵌入为图片或加密对象。',
    '建议：将 PDF 另存为 txt/md，或使用 OCR 工具识别后再上传。'
  ].join('\n')
}

function buildPdfWarning(meta) {
  if (meta.pdfjsError) {
    return `PDF.js 解析失败，已尝试备用轻量解析器，但仍未提取到有效文本。错误：${meta.pdfjsError}`
  }
  if (meta.pageCount > 0 && meta.textItemCount === 0) {
    return 'PDF 已读取页数，但没有检测到文本层，通常说明这是扫描版/图片型 PDF，需要先 OCR。'
  }
  if (meta.extractedLength > 0) {
    return 'PDF 检测到少量文本，但可读比例太低，可能是特殊字体编码、压缩文本流或加密对象。建议另存为 txt/md，或用 OCR 工具识别后上传。'
  }
  return 'PDF 未能提取到有效文本，可能是扫描版、压缩编码或特殊字体。建议先 OCR 或另存为 txt/md 后再上传。'
}

function buildSuccessMessage(meta) {
  if (meta.engine === 'PDF.js + OCR') {
    return `PDF 文本层不可用，已自动 OCR 识别 ${meta.ocrPageCount || 0} 页，提取 ${meta.ocrExtractedLength || meta.extractedLength || 0} 字。页数较多时首次上传会明显变慢。`
  }
  return `PDF 已通过 ${meta.engine || 'PDF.js'} 提取文本。`
}

function collectLiteralStrings(text, chunks) {
  const literalPattern = /\((?:\\.|[^\\)])*\)\s*(?:Tj|'|"|TJ)?/g
  let match
  while ((match = literalPattern.exec(text)) !== null) {
    const value = decodePdfLiteral(match[0].replace(/\)\s*(?:Tj|'|"|TJ)?\s*$/, '').slice(1))
    if (isUsefulText(value)) chunks.push(value)
  }
}

function collectHexStrings(text, chunks) {
  const hexPattern = /<([0-9a-fA-F\s]{4,})>\s*(?:Tj|'|"|TJ)?/g
  let match
  while ((match = hexPattern.exec(text)) !== null) {
    const value = decodePdfHex(match[1])
    if (isUsefulText(value)) chunks.push(value)
  }
}

function decodePdfLiteral(value) {
  return value
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\n')
    .replace(/\\t/g, '\t')
    .replace(/\\\(/g, '(')
    .replace(/\\\)/g, ')')
    .replace(/\\\\/g, '\\')
    .replace(/\\([0-7]{1,3})/g, (_, octal) => String.fromCharCode(parseInt(octal, 8)))
}

function decodePdfHex(value) {
  const hex = value.replace(/\s+/g, '')
  if (hex.length < 4) return ''

  const bytes = []
  for (let i = 0; i < hex.length - 1; i += 2) {
    bytes.push(parseInt(hex.slice(i, i + 2), 16))
  }

  const hasUtf16Marker = bytes[0] === 0xfe && bytes[1] === 0xff
  if (hasUtf16Marker) {
    let result = ''
    for (let i = 2; i < bytes.length - 1; i += 2) {
      result += String.fromCharCode((bytes[i] << 8) + bytes[i + 1])
    }
    return result
  }

  return latin1Decode(bytes)
}

function isUsefulText(value) {
  const cleaned = value.replace(/\s+/g, '')
  if (cleaned.length < 2) return false
  return /[a-zA-Z0-9\u4e00-\u9fa5]/.test(cleaned)
}

function cleanupPdfText(text) {
  return text
    .replace(/\u0000/g, '')
    .replace(/[^\S\r\n]+/g, ' ')
    .replace(/\s+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}
