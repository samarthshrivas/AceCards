import { NextRequest, NextResponse } from 'next/server'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { db, supabase } from '@/lib/db'
import { generateFlashcardsFromPDF } from '@/lib/gemini'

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

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const userId = formData.get('userId') as string
    
    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'User not authenticated' },
        { status: 401 }
      )
    }
    
    const file = formData.get('file') as File | null
    const textInput = formData.get('text') as string | null
    
    let sourceType: 'pdf' | 'text' | 'manual' = 'text'
    let content = ''
    let fileName = ''
    
    if (file && file.size > 0) {
      // Handle PDF file
      sourceType = 'pdf'
      fileName = file.name
      
      // Read PDF as buffer
      const arrayBuffer = await file.arrayBuffer()
      const buffer = Buffer.from(arrayBuffer)
      
      // Generate cards directly from PDF using Gemini
      const cards = await generateFlashcardsFromPDF(buffer, 10)
      
      if (!cards || cards.length === 0) {
        return NextResponse.json(
          { success: false, error: 'Failed to generate flashcards from PDF' },
          { status: 500 }
        )
      }
      
      // Generate title from the first card question as a hint
      const title = fileName.replace(/\.pdf$/i, '') || 'PDF Deck'
      const deck = await db.createDeck(userId, title, sourceType)
      
      // Save cards with all metadata
      const cardsToSave = cards.map(card => ({
        deckId: deck.id,
        question: card.question,
        answer: card.answer,
        cardType: card.cardType || 'question',
        difficulty: card.difficulty || 'medium'
      }))
      
      await db.createCards(cardsToSave)
      
      return NextResponse.json({
        success: true,
        deckId: deck.id,
        title: title,
        count: cards.length
      })
    } else if (textInput && textInput.trim()) {
      // Handle text input - this goes to the generate endpoint
      return NextResponse.json({
        success: true,
        text: textInput.trim(),
        needsGeneration: true
      })
    } else {
      return NextResponse.json(
        { success: false, error: 'No file or text provided' },
        { status: 400 }
      )
    }
  } catch (error) {
    console.error('Upload error:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Upload failed' },
      { status: 500 }
    )
  }
}