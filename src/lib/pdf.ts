import fs from 'fs'
import path from 'path'
import { NextRequest } from 'next/server'
import type { UploadResponse } from '@/types'

// Note: In production, you would use a server-side PDF parser
// This is a simplified version that works with the server

export async function parsePDF(buffer: Buffer): Promise<string> {
  try {
    // Try to use pdf-parse if available
    const pdfParse = (await import('pdf-parse')).default
    const data = await pdfParse(buffer)
    return data.text
  } catch (error) {
    console.error('PDF parsing error:', error)
    throw new Error('Failed to parse PDF')
  }
}

export async function extractTextFromFile(
  file: File
): Promise<{ text: string; fileName: string; fileType: string }> {
  const fileName = file.name
  const fileType = fileName.split('.').pop()?.toLowerCase() || ''
  
  if (fileType === 'pdf') {
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    const text = await parsePDF(buffer)
    return { text, fileName, fileType }
  }
  
  // For text files
  if (fileType === 'txt' || fileType === 'md') {
    const text = await file.text()
    return { text, fileName, fileType }
  }
  
  throw new Error(`Unsupported file type: ${fileType}`)
}

export async function parseFormData(formData: FormData): Promise<{
  text: string
  fileName?: string
  sourceType: 'pdf' | 'text' | 'manual'
}> {
  const file = formData.get('file') as File | null
  const text = formData.get('text') as string | null
  
  if (file && file.size > 0) {
    const { text: extractedText, fileName } = await extractTextFromFile(file)
    return {
      text: extractedText,
      fileName,
      sourceType: 'pdf'
    }
  }
  
  if (text && text.trim()) {
    return {
      text: text.trim(),
      sourceType: 'text'
    }
  }
  
  throw new Error('No file or text provided')
}

// Utility to get text from PDF file path (for testing/local development)
export async function getTextFromPdfPath(filePath: string): Promise<string> {
  const buffer = fs.readFileSync(filePath)
  return parsePDF(buffer)
}