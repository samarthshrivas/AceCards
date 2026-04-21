// Spaced Repetition Scheduler based on SM-2 algorithm
// Used by Anki and other flashcard apps

import type { Card, ReviewResult } from '@/types'

interface ScheduleResult {
  nextReviewAt: string
  intervalDays: number
  easeFactor: number
}

// SM-2 algorithm ratings:
// 0 = Again (complete blackout)
// 1 = Hard (incorrect, but upon seeing answer, remembered)
// 2 = Good (correct with difficulty)
// 3 = Easy (correct with ease)

// Mapping our ratings to SM-2
const RATING_MAP: Record<ReviewResult['rating'], number> = {
  'again': 0,
  'hard': 1,
  'good': 2,
  'easy': 3,
}

const MIN_EASE_FACTOR = 1.3
const DEFAULT_EASE_FACTOR = 2.5
const EASY_BONUS = 1.3
const MAX_INTERVAL = 365

export function calculateNextReview(
  card: Card,
  rating: ReviewResult['rating']
): ScheduleResult {
  const sm2Rating = RATING_MAP[rating]
  
  let { intervalDays, easeFactor } = card
  
  // Calculate new ease factor
  // EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
  const easeDelta = 0.1 - (5 - sm2Rating) * (0.08 + (5 - sm2Rating) * 0.02)
  easeFactor = Math.max(MIN_EASE_FACTOR, easeFactor + easeDelta)
  
  // Calculate new interval
  let newInterval: number
  
  if (sm2Rating < 2) {
    // Failed - reset to 1 day
    newInterval = 1
  } else if (card.reviewCount === 0) {
    // First successful review
    newInterval = sm2Rating === 2 ? 1 : 4
  } else if (card.reviewCount === 1) {
    // Second successful review
    newInterval = sm2Rating === 2 ? 6 : sm2Rating === 3 ? 10 : 3
  } else {
    // Subsequent reviews
    const multiplier = sm2Rating === 2 ? 1 : EASY_BONUS
    newInterval = Math.round(intervalDays * easeFactor * multiplier)
  }
  
  // Cap at max interval
  newInterval = Math.min(newInterval, MAX_INTERVAL)
  
  // Calculate next review date
  const nextReviewAt = new Date()
  nextReviewAt.setDate(nextReviewAt.getDate() + newInterval)
  
  return {
    nextReviewAt: nextReviewAt.toISOString(),
    intervalDays: newInterval,
    easeFactor
  }
}

// Determine difficulty based on performance
export function calculateDifficulty(
  correct: number,
  total: number
): 'easy' | 'medium' | 'hard' {
  const percentage = (correct / total) * 100
  
  if (percentage >= 80) return 'easy'
  if (percentage >= 50) return 'medium'
  return 'hard'
}

// Get initial card values for new cards
export function getInitialCardValues(): {
  difficulty: 'easy' | 'medium' | 'hard'
  nextReviewAt: string
  intervalDays: number
  easeFactor: number
  reviewCount: number
  correctCount: number
  incorrectCount: number
  lastReviewedAt: string | null
} {
  return {
    difficulty: 'medium',
    nextReviewAt: new Date().toISOString(),
    intervalDays: 1,
    easeFactor: DEFAULT_EASE_FACTOR,
    reviewCount: 0,
    correctCount: 0,
    incorrectCount: 0,
    lastReviewedAt: null
  }
}

// Calculate streak from review history
export function calculateStreak(reviewDates: string[]): number {
  if (!reviewDates.length) return 0
  
  // Sort dates in descending order (newest first)
  const sortedDates = [...reviewDates]
    .map(d => new Date(d).toDateString())
    .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())
  
  const uniqueDates = [...new Set(sortedDates)]
  
  let streak = 0
  const today = new Date().toDateString()
  const yesterday = new Date(Date.now() - 86400000).toDateString()
  
  // Check if user studied today or yesterday
  if (uniqueDates[0] !== today && uniqueDates[0] !== yesterday) {
    return 0
  }
  
  // Count consecutive days
  for (let i = 0; i < uniqueDates.length; i++) {
    const expectedDate = new Date()
    expectedDate.setDate(expectedDate.getDate() - i)
    
    if (uniqueDates[i] === expectedDate.toDateString()) {
      streak++
    } else {
      break
    }
  }
  
  return streak
}