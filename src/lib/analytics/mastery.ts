// Mastery and Analytics Functions
// Calculates learning progress, retention, and mastery levels

import type { Card, MasteryLevel } from '@/types'

/**
 * Calculate mastery level for a single card based on review history
 * @returns 'new' | 'learning' | 'reviewing' | 'mastered'
 */
export function calculateMasteryLevel(card: Card): MasteryLevel {
  if (card.reviewCount === 0) return 'new'
  
  const accuracy = card.correctCount / card.reviewCount
  
  // Mastered: 5+ reviews, 90%+ accuracy, 21+ day interval
  if (card.reviewCount >= 5 && accuracy >= 0.9 && card.intervalDays >= 21) {
    return 'mastered'
  }
  
  // Reviewing: 3+ reviews, 70%+ accuracy
  if (card.reviewCount >= 3 && accuracy >= 0.7) {
    return 'reviewing'
  }
  
  // Learning: has been reviewed but not yet at reviewing level
  return 'learning'
}

/**
 * Calculate mastery percentage for a deck
 * Mastered cards count as 100%, reviewing as 66%, learning as 33%, new as 0%
 */
export function calculateMasteryPercentage(cards: Card[]): number {
  if (cards.length === 0) return 0
  
  const masteryWeights: Record<MasteryLevel, number> = {
    new: 0,
    learning: 0.33,
    reviewing: 0.66,
    mastered: 1
  }
  
  const totalWeight = cards.reduce((sum, card) => {
    const level = calculateMasteryLevel(card)
    return sum + masteryWeights[level]
  }, 0)
  
  return Math.round((totalWeight / cards.length) * 100)
}

/**
 * Calculate retention rate based on review history
 * @returns percentage of cards answered correctly
 */
export function calculateRetentionRate(cards: Card[]): number {
  const totalCorrect = cards.reduce((sum, c) => sum + c.correctCount, 0)
  const totalAttempts = cards.reduce((sum, c) => sum + c.correctCount + c.incorrectCount, 0)
  
  if (totalAttempts === 0) return 0
  return Math.round((totalCorrect / totalAttempts) * 100)
}

/**
 * Get distribution of cards by mastery level
 */
export function getMasteryDistribution(cards: Card[]): Record<MasteryLevel, number> {
  const distribution: Record<MasteryLevel, number> = {
    new: 0,
    learning: 0,
    reviewing: 0,
    mastered: 0
  }
  
  for (const card of cards) {
    const level = calculateMasteryLevel(card)
    distribution[level]++
  }
  
  return distribution
}

/**
 * Calculate average ease factor for a deck
 */
export function calculateAverageEase(cards: Card[]): number {
  if (cards.length === 0) return 2.5
  const total = cards.reduce((sum, c) => sum + c.easeFactor, 0)
  return Math.round((total / cards.length) * 100) / 100
}

/**
 * Calculate review streak in days
 */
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

/**
 * Get cards that need review (due or learning)
 */
export function getCardsNeedingReview(cards: Card[]): Card[] {
  const now = new Date()
  return cards.filter(card => {
    if (card.reviewCount === 0) return true // New cards
    const nextReview = new Date(card.nextReviewAt)
    return nextReview <= now
  })
}

/**
 * Get learning velocity - cards reviewed per day
 */
export function calculateLearningVelocity(
  cards: Card[],
  daysBack: number = 7
): number {
  const now = new Date()
  const cutoff = new Date(now.getTime() - daysBack * 24 * 60 * 60 * 1000)
  
  let totalReviews = 0
  for (const card of cards) {
    if (card.lastReviewedAt) {
      const reviewedAt = new Date(card.lastReviewedAt)
      if (reviewedAt >= cutoff) {
        totalReviews += card.reviewCount
      }
    }
  }
  
  return Math.round(totalReviews / daysBack * 10) / 10
}

/**
 * Predict next review interval based on current ease
 */
export function predictNextInterval(
  easeFactor: number,
  intervalDays: number,
  rating: 'again' | 'hard' | 'good' | 'easy'
): number {
  const multipliers: Record<string, number> = {
    again: 0.5,   // Reset
    hard: 0.8,    // Slightly increase
    good: 1.2,    // Normal increase
    easy: 1.5     // Large increase
  }
  
  return Math.round(intervalDays * (easeFactor / 2.5) * multipliers[rating])
}
