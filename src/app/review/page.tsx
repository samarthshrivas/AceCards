'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { Nav, Header } from '@/components/Nav'
import { ReviewCard, ReviewEmpty } from '@/components/ReviewCard'
import { db } from '@/lib/db'
import type { Card } from '@/types'

export default function ReviewPage() {
  const [decks, setDecks] = useState<Array<{id: string, title: string, cardCount: number}>>([])
  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(null)
  const [cards, setCards] = useState<Card[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [completedCount, setCompletedCount] = useState(0)
  const [correctCount, setCorrectCount] = useState(0)
  const [sessionComplete, setSessionComplete] = useState(false)

  useEffect(() => {
    loadDecks()
  }, [])

  const loadDecks = async () => {
    try {
      const user = await db.getUser('demo@acecards.app').catch(() => null)
      if (!user) {
        setLoading(false)
        return
      }
      
      const userDecks = await db.getDecks(user.id)
      
      setDecks((userDecks || []).map(d => ({
        id: d.id,
        title: d.title,
        cardCount: d.cards?.length || 0
      })))
      
      const firstDeckWithCards = (userDecks || []).find(d => d.cards && d.cards.length > 0)
      if (firstDeckWithCards) {
        setSelectedDeckId(firstDeckWithCards.id)
        await loadCards(firstDeckWithCards.id)
      }
    } catch (error) {
      console.error('Failed to load decks:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadCards = async (deckId: string) => {
    try {
      const cardsData = await db.getCards(deckId)
      
      setCards((cardsData || []).map(c => ({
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
    } catch (error) {
      console.error('Failed to load cards:', error)
    }
  }

  const handleDeckSelect = async (deckId: string) => {
    setSelectedDeckId(deckId)
    setCurrentIndex(0)
    setCompletedCount(0)
    setSessionComplete(false)
    await loadCards(deckId)
  }

  const handleFlip = async () => {
    // Flip handled by ReviewCard component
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

  return (
    <main className="min-h-screen pb-24">
      <Header title="Review" showBack />
      
      <div className="max-w-2xl mx-auto px-6 py-8">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
          </div>
        ) : decks.length === 0 ? (
          <ReviewEmpty onReviewAgain={() => {
            setSelectedDeckId(null)
            setCurrentIndex(0)
            setCompletedCount(0)
            setSessionComplete(false)
            loadDecks()
          }} />
        ) : !selectedDeckId ? (
          <div>
            <h2 className="text-lg font-semibold text-text mb-4">Select a deck to review</h2>
            <div className="space-y-3">
              {decks.map(deck => (
                <button
                  key={deck.id}
                  onClick={() => handleDeckSelect(deck.id)}
                  disabled={deck.cardCount === 0}
                  className={`w-full p-4 bg-surface rounded-xl border border-border text-left transition-colors ${
                    deck.cardCount > 0 ? 'hover:border-accent/50 cursor-pointer' : 'opacity-50 cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-text">{deck.title}</p>
                      <p className="text-sm text-textsecondary">{deck.cardCount} cards</p>
                    </div>
                    <span className="text-accent">Review →</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : hasCards && !sessionComplete ? (
          <>
            <button
              onClick={() => setSelectedDeckId(null)}
              className="text-sm text-textsecondary hover:text-text mb-4"
            >
              ← Select different deck
            </button>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6"
            >
              <div className="flex items-center justify-between text-sm text-textsecondary mb-2">
                <span>Card {currentIndex + 1} of {cards.length}</span>
                <span>{completedCount} reviewed</span>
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
          </>
        ) : sessionComplete ? (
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
            <p className="text-textsecondary mb-8">You reviewed {completedCount} cards</p>
            <div className="flex gap-4 justify-center">
              <Link
                href="/dashboard"
                className="px-6 py-3 bg-surface border border-border rounded-xl font-medium hover:bg-surfaceelevated transition-colors"
              >
                Back to Dashboard
              </Link>
              <button
                onClick={() => {
                  setCurrentIndex(0)
                  setCompletedCount(0)
                  setSessionComplete(false)
                }}
                className="px-6 py-3 bg-accent text-white rounded-xl font-medium hover:bg-accent/90 transition-colors"
              >
                Review Again
              </button>
            </div>
          </motion.div>
        ) : (
          <ReviewEmpty />
        )}
      </div>

      <Nav />
    </main>
  )
}