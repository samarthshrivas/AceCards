// Leitner Box System for Spaced Repetition
// Alternative to SM-2 - boxes progressively increase review intervals

import type { Card } from '@/types'

interface LeitnerBox {
  level: number
  reviewInterval: number // days
  description: string
}

const LEITNER_BOXES: LeitnerBox[] = [
  { level: 1, reviewInterval: 1, description: 'Box 1: Review daily' },
  { level: 2, reviewInterval: 3, description: 'Box 2: Review every 3 days' },
  { level: 3, reviewInterval: 7, description: 'Box 3: Review weekly' },
  { level: 4, reviewInterval: 14, description: 'Box 4: Review every 2 weeks' },
  { level: 5, reviewInterval: 30, description: 'Box 5: Review monthly - nearly mastered' }
]

// Get current box level from card
export function getLeitnerLevel(card: Card): number {
  // Derive box level from interval days
  if (card.intervalDays >= 30) return 5
  if (card.intervalDays >= 14) return 4
  if (card.intervalDays >= 7) return 3
  if (card.intervalDays >= 3) return 2
  return 1
}

// Calculate next review after a rating
export function calculateLeitnerNextReview(
  card: Card,
  rating: 'again' | 'hard' | 'good' | 'easy'
): { nextReviewAt: string; intervalDays: number; easeFactor: number } {
  const currentLevel = getLeitnerLevel(card)
  let newLevel = currentLevel
  
  // Move up on correct, down on incorrect
  if (rating === 'again') {
    // Reset to box 1
    newLevel = 1
  } else if (rating === 'hard') {
    // Stay in same box or move down one
    newLevel = Math.max(1, currentLevel - 1)
  } else if (rating === 'good') {
    // Move up one box
    newLevel = Math.min(5, currentLevel + 1)
  } else if (rating === 'easy') {
    // Move up two boxes
    newLevel = Math.min(5, currentLevel + 2)
  }
  
  const box = LEITNER_BOXES[newLevel - 1]
  const nextDate = new Date()
  nextDate.setDate(nextDate.getDate() + box.reviewInterval)
  
  return {
    nextReviewAt: nextDate.toISOString(),
    intervalDays: box.reviewInterval,
    easeFactor: 2.5 // Default, not used in Leitner
  }
}

// Get all boxes for display
export function getLeitnerBoxes(): LeitnerBox[] {
  return LEITNER_BOXES
}

// Get cards grouped by Leitner box
export function groupCardsByBox(cards: Card[]): Record<number, Card[]> {
  const groups: Record<number, Card[]> = {
    1: [],
    2: [],
    3: [],
    4: [],
    5: []
  }
  
  for (const card of cards) {
    const level = getLeitnerLevel(card)
    groups[level].push(card)
  }
  
  return groups
}

// Calculate mastery from Leitner distribution
export function calculateMasteryFromLeitner(cards: Card[]): number {
  // Cards in boxes 4+ are considered mastered
  const mastered = cards.filter(c => getLeitnerLevel(c) >= 4).length
  return cards.length > 0 ? Math.round((mastered / cards.length) * 100) : 0
}

// Priority for review - cards in lower boxes shown first
export function sortByLeitnerPriority(cards: Card[]): Card[] {
  return [...cards].sort((a, b) => {
    return getLeitnerLevel(a) - getLeitnerLevel(b)
  })
}

export { LEITNER_BOXES }