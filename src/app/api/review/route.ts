import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/db'
import { calculateNextReview } from '@/lib/scheduler'
import type { Card, ReviewResult } from '@/types'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { cardId, rating } = body as ReviewResult
    
    console.log('Review request:', { cardId, rating })
    
    if (!cardId || !rating) {
      return NextResponse.json(
        { success: false, error: 'Missing cardId or rating' },
        { status: 400 }
      )
    }
    
    // Get the current card directly
    const { data: card, error: cardError } = await supabase
      .from('cards')
      .select('*')
      .eq('id', cardId)
      .single()
    
    if (cardError || !card) {
      console.error('Card not found:', cardError)
      return NextResponse.json(
        { success: false, error: 'Card not found' },
        { status: 404 }
      )
    }
    
    // Calculate new schedule
    const schedule = calculateNextReview({
      id: card.id,
      deckId: card.deck_id,
      question: card.question,
      answer: card.answer,
      cardType: card.card_type || 'question',
      difficulty: card.difficulty,
      nextReviewAt: card.next_review_at,
      intervalDays: card.interval_days,
      easeFactor: card.ease_factor,
      reviewCount: card.review_count,
      correctCount: card.correct_count || 0,
      incorrectCount: card.incorrect_count || 0,
      lastReviewedAt: card.last_reviewed_at || null,
      createdAt: card.created_at
    }, rating)
    
    // Track correct/incorrect
    const isCorrect = rating !== 'again'
    const newCorrectCount = (card.correct_count || 0) + (isCorrect ? 1 : 0)
    const newIncorrectCount = (card.incorrect_count || 0) + (isCorrect ? 0 : 1)
    
    // Update the card
    const { error: updateError } = await supabase
      .from('cards')
      .update({
        next_review_at: schedule.nextReviewAt,
        interval_days: schedule.intervalDays,
        ease_factor: schedule.easeFactor,
        review_count: card.review_count + 1,
        correct_count: newCorrectCount,
        incorrect_count: newIncorrectCount,
        last_reviewed_at: new Date().toISOString()
      })
      .eq('id', cardId)
    
    if (updateError) {
      console.error('Update error:', updateError)
      return NextResponse.json(
        { success: false, error: 'Failed to update card' },
        { status: 500 }
      )
    }
    
    return NextResponse.json({
      success: true,
      nextReviewAt: schedule.nextReviewAt,
      intervalDays: schedule.intervalDays,
      easeFactor: schedule.easeFactor
    })
  } catch (error) {
    console.error('Review error:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Review failed' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const deckId = searchParams.get('deckId')
    const limit = parseInt(searchParams.get('limit') || '20', 10)
    const includeNew = searchParams.get('includeNew') !== 'false'
    
    if (!deckId) {
      return NextResponse.json(
        { success: false, error: 'Missing deckId' },
        { status: 400 }
      )
    }
    
    const now = new Date().toISOString()
    
    // Get due cards (next_review_at <= now)
    const { data: dueCards, error: dueError } = await supabase
      .from('cards')
      .select('*')
      .eq('deck_id', deckId)
      .lte('next_review_at', now)
      .order('next_review_at', { ascending: true })
      .limit(limit)
    
    if (dueError) {
      console.error('Due cards error:', dueError)
      return NextResponse.json(
        { success: false, error: 'Failed to get due cards' },
        { status: 500 }
      )
    }
    
    let cards = dueCards || []
    
    // Optionally include new cards if not enough due cards
    if (includeNew && cards.length < limit) {
      const remainingSlots = limit - cards.length
      
      const { data: newCards, error: newError } = await supabase
        .from('cards')
        .select('*')
        .eq('deck_id', deckId)
        .eq('review_count', 0)
        .order('created_at', { ascending: true })
        .limit(remainingSlots)
      
      if (!newError && newCards) {
        cards = [...cards, ...newCards]
      }
    }
    
    return NextResponse.json({
      success: true,
      cards: cards,
      count: cards.length,
      dueCount: dueCards?.length || 0
    })
  } catch (error) {
    console.error('Get review error:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to get due cards' },
      { status: 500 }
    )
  }
}