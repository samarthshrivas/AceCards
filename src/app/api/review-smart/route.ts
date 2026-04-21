import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId } = body
    
    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'User not authenticated' },
        { status: 401 }
      )
    }
    
    // Get all decks for user
    const { data: decks, error: decksError } = await supabase
      .from('decks')
      .select('id')
      .eq('user_id', userId)
    
    if (decksError || !decks) {
      return NextResponse.json(
        { success: false, error: 'Failed to load decks' },
        { status: 500 }
      )
    }
    
    const deckIds = decks.map(d => d.id)
    
    if (deckIds.length === 0) {
      return NextResponse.json({
        success: true,
        cards: [],
        summary: { struggling: 0, learning: 0, easy: 0 }
      })
    }
    
    // Get all cards
    const { data: cards, error: cardsError } = await supabase
      .from('cards')
      .select('*')
      .in('deck_id', deckIds)
    
    if (cardsError || !cards) {
      return NextResponse.json(
        { success: false, error: 'Failed to load cards' },
        { status: 500 }
      )
    }
    
    const now = new Date().toISOString()
    
    // Categorize cards
    const struggling: typeof cards = []  // Cards answered incorrectly more than correctly
    const learning: typeof cards = []  // Cards in learning phase (interval < 21 days)
    const easy: typeof cards = []     // Cards well mastered (interval >= 21 days, high accuracy)
    const due: typeof cards = []     // Cards due for review
    
    for (const card of cards) {
      const correctCount = card.correct_count || 0
      const incorrectCount = card.incorrect_count || 0
      const totalReviews = correctCount + incorrectCount
      const accuracy = totalReviews > 0 ? correctCount / totalReviews : 1
      
      // Struggle: more wrong than right, or hard difficulty
      if (incorrectCount > correctCount || (card.difficulty === 'hard' && totalReviews >= 2 && accuracy < 0.5)) {
        struggling.push(card)
      }
      // Easy wins: mastered with high accuracy
      else if (card.interval_days >= 21 && accuracy >= 0.8) {
        easy.push(card)
      }
      // Learning: started but not mastered
      else if (card.review_count > 0 && card.interval_days < 21) {
        learning.push(card)
      }
      
      // Add to due if scheduled
      if (card.next_review_at && card.next_review_at <= now) {
        due.push(card)
      }
    }
    
    // Build smart review queue: struggling first, then due, then mix in some easy for momentum
    const reviewQueue: typeof cards = []
    
    // Add struggling cards first (max 5)
    reviewQueue.push(...struggling.slice(0, 5))
    
    // Add due cards
    const dueToAdd = due.filter(c => !reviewQueue.includes(c))
    reviewQueue.push(...dueToAdd.slice(0, 10))
    
    // Add learning cards
    const learningToAdd = learning.filter(c => !reviewQueue.includes(c))
    reviewQueue.push(...learningToAdd.slice(0, 10))
    
    // Add some easy cards for morale (max 5)
    const easyToAdd = easy.filter(c => !reviewQueue.includes(c)).slice(0, 5)
    reviewQueue.push(...easyToAdd)
    
    // Limit to 20 cards max
    const finalCards = reviewQueue.slice(0, 20).map(c => ({
      id: c.id,
      deckId: c.deck_id,
      question: c.question,
      answer: c.answer,
      cardType: c.card_type || 'question',
      difficulty: c.difficulty,
      nextReviewAt: c.next_review_at,
      intervalDays: c.interval_days,
      easeFactor: c.ease_factor,
      reviewCount: c.review_count,
      correctCount: c.correct_count || 0,
      incorrectCount: c.incorrect_count || 0,
      lastReviewedAt: c.last_reviewed_at,
      createdAt: c.created_at
    }))
    
    return NextResponse.json({
      success: true,
      cards: finalCards,
      summary: {
        struggling: struggling.length,
        learning: learning.length,
        easy: easy.length,
        due: due.length
      }
    })
  } catch (error) {
    console.error('Smart review error:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to load cards' },
      { status: 500 }
    )
  }
}