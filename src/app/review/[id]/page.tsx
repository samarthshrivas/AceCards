'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { Nav, Header } from '@/components/Nav'
import { ReviewCard, ReviewEmpty, Celebration } from '@/components/ReviewCard'
import { db } from '@/lib/db'
import type { Card } from '@/types'

export default function DeckReviewPage() {
  const params = useParams()
  const deckId = params.id as string
  const [cards, setCards] = useState<Card[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [completedCount, setCompletedCount] = useState(0)
  const [correctCount, setCorrectCount] = useState(0)
  const [sessionComplete, setSessionComplete] = useState(false)

  useEffect(() => {
    loadDueCards()
  }, [deckId])

  const loadDueCards = async () => {
    try {
      setLoading(true)
      // Use getDueCards to get only cards that are due for review
      const dueCards = await db.getDueCards(deckId, 20)
      setCards((dueCards || []).map(c => ({
        id: c.id,
        deckId: c.deck_id,
        question: c.question,
        answer: c.answer,
        cardType: c.card_type || 'question',
        difficulty: c.difficulty as 'easy' | 'medium' | 'hard',
        nextReviewAt: c.next_review_at,
        intervalDays: c.interval_days,
        easeFactor: c.ease_factor,
        reviewCount: c.review_count,
        correctCount: c.correct_count || 0,
        incorrectCount: c.incorrect_count || 0,
        lastReviewedAt: c.last_reviewed_at || null,
        createdAt: c.created_at
      })))
      setCurrentIndex(0)
      setCompletedCount(0)
      setCorrectCount(0)
      setSessionComplete(false)
    } catch (error) {
      console.error('Failed to load cards:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleFlip = async () => {
    // Just flip - no action needed
  }

  const handleRate = async (rating: 'again' | 'hard' | 'good' | 'easy') => {
    const currentCard = cards[currentIndex]
    if (!currentCard) return

    try {
      await fetch('/api/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cardId: currentCard.id,
          rating,
        }),
      })

      setCompletedCount(prev => prev + 1)
      // Track correct (good/easy) vs incorrect (again/hard)
      if (rating === 'good' || rating === 'easy') {
        setCorrectCount(prev => prev + 1)
      }

      if (currentIndex < cards.length - 1) {
        setCurrentIndex(prev => prev + 1)
      } else {
        setSessionComplete(true)
      }
    } catch (error) {
      console.error('Failed to submit review:', error)
    }
  }

  const currentCard = cards[currentIndex]
  const hasCards = cards.length > 0

  if (loading) {
    return (
      <main className="min-h-screen pb-24">
        <Header title="Review" showBack />
        <div className="flex items-center justify-center py-12">
          <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
        </div>
      </main>
    )
  }

  if (!hasCards) {
    return (
      <main className="min-h-screen pb-24">
        <Header title="Review" showBack />
        <div className="max-w-2xl mx-auto px-6 py-8">
          <ReviewEmpty onReviewAgain={loadDueCards} />
        </div>
        <Nav />
      </main>
    )
  }

  if (sessionComplete) {
    return (
      <main className="min-h-screen pb-24">
        <Header title="Review" showBack />
        <div className="max-w-2xl mx-auto px-6 py-8">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-12"
          >
            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-success/10 flex items-center justify-center">
              <svg className="w-10 h-10 text-success" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-text mb-2">Session Complete!</h2>
            <p className="text-textsecondary mb-4">You reviewed {completedCount} cards</p>
            <div className="flex justify-center gap-6 mb-8">
              <div className="text-center">
                <div className="text-3xl font-bold text-success">{correctCount}</div>
                <div className="text-xs text-textsecondary">Correct</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-error">{completedCount - correctCount}</div>
                <div className="text-xs text-textsecondary">Needs Review</div>
              </div>
            </div>
            <div className="flex gap-4 justify-center">
              <Link
                href="/dashboard"
                className="px-6 py-3 bg-surface border border-border rounded-xl font-medium hover:bg-surfaceelevated transition-colors"
              >
                Back to Dashboard
              </Link>
              <button
                onClick={loadDueCards}
                className="px-6 py-3 bg-accent text-white rounded-xl font-medium hover:bg-accent/90 transition-colors"
              >
                Review Again
              </button>
            </div>
          </motion.div>
        </div>
        <Nav />
      </main>
    )
  }

  return (
    <main className="min-h-screen pb-24">
      <Header title="Review" showBack />
      <div className="max-w-2xl mx-auto px-6 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <div className="flex items-center justify-between text-sm text-textsecondary mb-2">
            <span>Card {currentIndex + 1} of {cards.length}</span>
            <span className="flex gap-3">
              <span className="text-success">✓ {correctCount}</span>
              <span className="text-error">✗ {completedCount - correctCount}</span>
            </span>
          </div>
          <div className="h-1 bg-border rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-accent rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${((currentIndex + 1) / cards.length) * 100}%` }}
            />
          </div>
        </motion.div>

        <AnimatePresence mode="wait">
          <ReviewCard
            key={currentCard.id}
            card={currentCard}
            onFlip={handleFlip}
            onRate={handleRate}
          />
        </AnimatePresence>

        <Celebration show={sessionComplete} count={completedCount} />
      </div>
      <Nav />
    </main>
  )
}