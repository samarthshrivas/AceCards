import { GoogleGenerativeAI } from '@google/generative-ai'
import type { GeneratedCard } from '@/types'
import { getGenerationSystemPrompt, getDistributionInstructions } from './generation-prompts'

const GEMINI_API_KEY = process.env.GEMINI_API_KEY!

const genAI = new GoogleGenerativeAI(GEMINI_API_KEY)
const model = genAI.getGenerativeModel({ model: 'gemini-flash-latest' })

const getBasePrompt = () => {
  const systemPrompt = getGenerationSystemPrompt()
  return systemPrompt
}

// Generate from text with diverse card types
export async function generateFlashcards(
  text: string,
  count: number = 10
): Promise<GeneratedCard[]> {
  // Split text into chunks if too long (max ~15000 chars per request)
  const chunks = chunkText(text, 12000)
  const cardsPerChunk = Math.ceil(count / chunks.length)
  
  const allCards: GeneratedCard[] = []
  
  for (const chunk of chunks) {
    const basePrompt = getBasePrompt()
    const distributionInstructions = getDistributionInstructions(cardsPerChunk)
    
    const prompt = `${basePrompt}
${distributionInstructions}

Generate ${cardsPerChunk} flashcards from the following text:

${chunk}`
    
    const result = await model.generateContent(prompt)
    const response = result.response.text()
    
    // Parse the JSON response
    const cards = parseGeminiResponse(response, cardsPerChunk)
    allCards.push(...cards)
  }
  
  // Limit to requested count
  return allCards.slice(0, count)
}

// Parse Gemini response with card types and difficulty
function parseGeminiResponse(response: string, expectedCount?: number): GeneratedCard[] {
  try {
    const parsed = JSON.parse(response)
    if (parsed.cards && Array.isArray(parsed.cards)) {
      return parsed.cards.map((c: { 
        question: string; 
        answer: string; 
        card_type?: string;
        difficulty?: string;
      }) => ({
        question: c.question,
        answer: c.answer,
        cardType: (c.card_type as GeneratedCard['cardType']) || 'question',
        difficulty: (c.difficulty as 'easy' | 'medium' | 'hard') || 'medium'
      }))
    }
  } catch {
    // Try to extract JSON from response if it's wrapped in markdown
    const jsonMatch = response.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[0])
        if (parsed.cards && Array.isArray(parsed.cards)) {
          return parsed.cards.map((c: { 
            question: string; 
            answer: string; 
            card_type?: string;
            difficulty?: string;
          }) => ({
            question: c.question,
            answer: c.answer,
            cardType: (c.card_type as GeneratedCard['cardType']) || 'question',
            difficulty: (c.difficulty as 'easy' | 'medium' | 'hard') || 'medium'
          }))
        }
      } catch {
        console.error('Failed to parse Gemini response')
      }
    }
  }
  
  return []
}

function chunkText(text: string, maxChunkSize: number): string[] {
  const chunks: string[] = []
  let currentChunk = ''
  
  // Split by paragraphs first
  const paragraphs = text.split(/\n\n+/)
  
  for (const paragraph of paragraphs) {
    if ((currentChunk + paragraph).length > maxChunkSize) {
      if (currentChunk) {
        chunks.push(currentChunk.trim())
      }
      currentChunk = paragraph
    } else {
      currentChunk += '\n\n' + paragraph
    }
  }
  
  if (currentChunk.trim()) {
    chunks.push(currentChunk.trim())
  }
  
  return chunks.length ? chunks : [text]
}

// Generate flashcards from PDF file (via text extraction)
export async function generateFlashcardsFromPDF(
  pdfData: Buffer,
  count: number = 10
): Promise<GeneratedCard[]> {
  // Extract text from PDF first using pdf-parse
  let pdfText: string
  try {
    const pdfParse = (await import('pdf-parse')).default
    const data = await pdfParse(pdfData)
    pdfText = data.text
  } catch (error) {
    console.error('PDF parse error:', error)
    throw new Error('Failed to parse PDF')
  }
  
  if (!pdfText || pdfText.trim().length < 50) {
    throw new Error('PDF has no extractable text')
  }
  
  // Now generate cards from extracted text (same flow as text input)
  return generateFlashcards(pdfText, count)
}

export async function validateFlashcard(
  question: string,
  answer: string
): Promise<{ valid: boolean; reason?: string }> {
  if (!question.trim() || !answer.trim()) {
    return { valid: false, reason: 'Question or answer is empty' }
  }
  
  if (question.length < 10) {
    return { valid: false, reason: 'Question is too short' }
  }
  
  if (answer.length < 10) {
    return { valid: false, reason: 'Answer is too short' }
  }
  
  // Check for basic question patterns
  const questionPatterns = [
    /^what/i,
    /^how/i,
    /^why/i,
    /^when/i,
    /^where/i,
    /^who/i,
    /^define/i,
    /^explain/i,
    /^describe/i,
  ]
  
  const hasQuestionPattern = questionPatterns.some(pattern => pattern.test(question))
  
  if (!hasQuestionPattern) {
    return { 
      valid: false, 
      reason: 'Question should start with What, How, Why, When, Where, Who, Define, Explain, or Describe' 
    }
  }
  
  return { valid: true }
}