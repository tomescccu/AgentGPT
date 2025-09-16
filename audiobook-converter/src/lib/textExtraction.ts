import mammoth from 'mammoth'
import * as pdfjsLib from 'pdfjs-dist'

// Configure PDF.js worker
if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`
}

export async function extractTextFromFile(file: File): Promise<string> {
  const fileType = file.name.toLowerCase().split('.').pop()

  switch (fileType) {
    case 'txt':
      return extractTextFromTxt(file)
    case 'pdf':
      return extractTextFromPdf(file)
    case 'docx':
      return extractTextFromDocx(file)
    case 'epub':
      return extractTextFromEpub(file)
    default:
      throw new Error(`Unsupported file type: ${fileType}`)
  }
}

async function extractTextFromTxt(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const text = e.target?.result as string
      resolve(text || '')
    }
    reader.onerror = () => reject(new Error('Failed to read TXT file'))
    reader.readAsText(file)
  })
}

async function extractTextFromPdf(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = async (e) => {
      try {
        const arrayBuffer = e.target?.result as ArrayBuffer
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
        let fullText = ''

        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i)
          const textContent = await page.getTextContent()
          const pageText = textContent.items
            .map((item) => 'str' in item ? item.str : '')
            .join(' ')
          fullText += pageText + '\n'
        }

        resolve(fullText.trim())
      } catch {
        reject(new Error('Failed to extract text from PDF'))
      }
    }
    reader.onerror = () => reject(new Error('Failed to read PDF file'))
    reader.readAsArrayBuffer(file)
  })
}

async function extractTextFromDocx(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = async (e) => {
      try {
        const arrayBuffer = e.target?.result as ArrayBuffer
        const result = await mammoth.extractRawText({ arrayBuffer })
        resolve(result.value)
      } catch {
        reject(new Error('Failed to extract text from DOCX'))
      }
    }
    reader.onerror = () => reject(new Error('Failed to read DOCX file'))
    reader.readAsArrayBuffer(file)
  })
}

async function extractTextFromEpub(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = async (e) => {
      try {
        const arrayBuffer = e.target?.result as ArrayBuffer
        
        // For EPUB, we'll use a simple approach to extract text
        // In a production app, you might want to use a dedicated EPUB library
        const uint8Array = new Uint8Array(arrayBuffer)
        const text = new TextDecoder().decode(uint8Array)
        
        // Simple regex to extract text content from HTML-like structures
        const htmlRegex = /<[^>]*>/g
        const cleanText = text
          .replace(htmlRegex, ' ')
          .replace(/\s+/g, ' ')
          .trim()
        
        if (cleanText.length < 100) {
          throw new Error('Could not extract readable text from EPUB')
        }
        
        resolve(cleanText)
      } catch {
        reject(new Error('Failed to extract text from EPUB'))
      }
    }
    reader.onerror = () => reject(new Error('Failed to read EPUB file'))
    reader.readAsArrayBuffer(file)
  })
}