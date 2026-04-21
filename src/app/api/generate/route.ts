import { NextRequest, NextResponse } from 'next/server'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { generateFlashcards } from '@/lib/gemini'
import { db } from '@/lib/db'
import type { GeneratedCard } from '@/types'

const GEMINI_API_KEY = process.env.GEMINI_API_KEY!
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY)

async function generateTitle(text: string): Promise<string> {
  const model = genAI.getGenerativeModel({ model: 'gemini-flash-latest' })
  
  const prompt = `Based on this text, create a short descriptive title (max 5 words) for a flashcard deck. Just return the title, nothing else.
  
  Text: ${text.substring(0, 500)}`
  
  const result = await model.generateContent(prompt)
  const title = result.response.text().trim().replace(/^["']|["']$/g, '')
  
  return title || 'Untitled Deck'
}

// Auto-determine optimal card count based on content richness
async function estimateCardCount(text: string): Promise<number> {
  const model = genAI.getGenerativeModel({ model: 'gemini-flash-latest' })
  
  const prompt = `Analyze this text and estimate how many meaningful flashcards can be generated. Consider:
- Number of distinct concepts, definitions, relationships
- Examples and edge cases present
- Length and complexity
  
Respond ONLY with a number between 5-25. No explanation.
  
Text: ${text.substring(0, 1000)}`
  
  const result = await model.generateContent(prompt)
  const count = parseInt(result.response.text().trim(), 10)
  
  return isNaN(count) ? 10 : Math.min(25, Math.max(5, count))
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { text, deckId, userId, title: providedTitle } = body
    
    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'User not authenticated' },
        { status: 401 }
      )
    }
    
    if (!text || text.trim().length < 10) {
      return NextResponse.json(
        { success: false, error: 'Text content is too short' },
        { status: 400 }
      )
    }
    
    // Auto-determine card count based on content
    const cardCount = await estimateCardCount(text)
    
    let targetDeckId = deckId
    
    if (!targetDeckId) {
      // Generate a title from the text
      const title = providedTitle || await generateTitle(text)
      const deck = await db.createDeck(userId, title, 'text')
      targetDeckId = deck.id
    }
    
    const cards = await generateFlashcards(text.trim(), cardCount)
    
    if (!cards || cards.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Failed to generate flashcards' },
        { status: 500 }
      )
    }
    
    const cardsToSave = cards.map((card: GeneratedCard) => ({
      deckId: targetDeckId,
      question: card.question,
      answer: card.answer,
      cardType: card.cardType || 'question',
      difficulty: card.difficulty || 'medium'
    }))
    
    await db.createCards(cardsToSave)
    
    return NextResponse.json({
      success: true,
      cards: cards.map(c => ({
        question: c.question,
        answer: c.answer
      })),
      deckId: targetDeckId,
      count: cards.length
    })
  } catch (error) {
    console.error('Generate error:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Generation failed' },
      { status: 500 }
    )
  }
}