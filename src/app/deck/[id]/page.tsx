'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { Nav, Header } from '@/components/Nav'
import { Flashcard, FlashcardCompact } from '@/components/Flashcard'
import { ProgressRing } from '@/components/StatsCard'
import { useAuth } from '@/lib/auth'
import { db } from '@/lib/db'
import type { Deck, Card } from '@/types'

export default function DeckPage() {
  const params = useParams()
  const id = params.id as string
  const { user } = useAuth()
  const [showAddModal, setShowAddModal] = useState(false)
  const [newText, setNewText] = useState('')
  const [adding, setAdding] = useState(false)
  const [deck, setDeck] = useState<Deck | null>(null)
  const [cards, setCards] = useState<Card[]>([])
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadDeck()
  }, [id])

  const loadDeck = async () => {
    try {
      // Fetch deck and cards from database
      const deckData = await db.getDeck(id)
      const cardsData = await db.getCards(id)
      
      // Convert snake_case to camelCase for the UI
      setDeck({
        id: deckData.id,
        userId: deckData.user_id,
        title: deckData.title,
        sourceType: deckData.source_type,
        createdAt: deckData.created_at,
        cardCount: cardsData?.length || 0
      })
      
      // Convert cards from database format
      setCards((cardsData || []).map(c => ({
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
        lastReviewedAt: c.last_reviewed_at || null,
        createdAt: c.created_at
      })))
    } catch (error) {
      console.error('Failed to load deck:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleAddMore = async () => {
    if (!user) return
    
    const text = "Generate 5 more flashcards from general knowledge"
    
    setAdding(true)
    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: text,
          deckId: id,
          userId: user.id,
          count: 5,
        }),
      })
      
      const result = await response.json()
      
      if (result.success) {
        loadDeck()
      } else {
        alert(result.error || 'Failed to add cards')
      }
    } catch (error) {
      console.error('Failed to add cards:', error)
    } finally {
      setAdding(false)
    }
  }

  const selectedCardData = cards.find(c => c.id === selectedCardId)
  const hasCards = cards.length > 0
  // Show percentage reviewed (at least once)
  const masteredPercentage = hasCards 
    ? Math.round((cards.filter(c => c.reviewCount > 0).length / cards.length) * 100)
    : 0
  
  const reviewedCount = cards.filter(c => c.reviewCount > 0).length

  return (
    <main className="min-h-screen pb-24">
      <Header title={deck?.title || 'Deck'} showBack />
      
      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Hero stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="aspect-[4/3] max-w-sm mx-auto bg-surface rounded-2xl border border-border flex items-center justify-center">
            <div className="text-center">
              <ProgressRing progress={masteredPercentage} size={120} strokeWidth={8} />
              <p className="text-sm text-textsecondary mt-4">Reviewed ({reviewedCount}/{cards.length})</p>
            </div>
          </div>
        </motion.div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
          </div>
        ) : hasCards ? (
          <>
            {/* Card display */}
            <div className="mb-8 flex justify-center">
              {selectedCardData && (
                <Flashcard 
                  card={selectedCardData} 
                  onFlip={() => {}} 
                />
              )}
            </div>

            {/* Card list */}
            <div className="space-y-3">
              <h3 className="text-sm text-textsecondary mb-4">All Cards ({cards.length})</h3>
              {cards.map((card) => (
                <motion.div
                  key={card.id}
                  onClick={() => setSelectedCardId(card.id)}
                  className={selectedCardId === card.id ? 'ring-2 ring-accent rounded-xl' : ''}
                >
                  <FlashcardCompact card={card} />
                </motion.div>
              ))}
            </div>
          </>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-12 bg-surface rounded-2xl border border-border"
          >
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-surfaceelevated flex items-center justify-center">
              <svg className="w-8 h-8 text-textsecondary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <h3 className="font-semibold text-text mb-2">No cards yet</h3>
            <p className="text-sm text-textsecondary mb-6">Generate cards from your uploaded content</p>
            <button 
              onClick={() => setShowAddModal(true)}
              className="px-4 py-2 bg-accent text-white rounded-xl font-medium hover:bg-accent/90"
            >
              Generate Cards
            </button>
          </motion.div>
        )}

        {/* Actions - only show if has cards */}
        {hasCards && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex gap-4 mt-8"
          >
            <Link href={`/review/${id}`} className="flex-1">
              <button className="w-full py-3 bg-accent text-white rounded-xl font-medium hover:bg-accent/90 transition-colors">
                Start Review
              </button>
            </Link>
            <button 
              onClick={() => setShowAddModal(true)}
              className="px-4 py-3 bg-surface border border-border rounded-xl font-medium hover:bg-surfaceelevated transition-colors"
            >
              Add More
            </button>
          </motion.div>
        )}

        {/* Add More Modal */}
        <AnimatePresence>
          {showAddModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
              onClick={() => setShowAddModal(false)}
            >
              <motion.div
                initial={{ scale: 0.95 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0.95 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-surface rounded-2xl border border-border p-6 w-full max-w-lg mx-4"
              >
                <h3 className="text-lg font-semibold text-text mb-4">Add More Cards</h3>
                <textarea
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                  placeholder="Paste text to generate more cards from..."
                  className="w-full h-40 px-4 py-3 bg-surfaceelevated rounded-xl border border-border text-sm text-text placeholder:text-textsecondary resize-none focus:outline-none focus:border-accent/50"
                />
                <div className="flex gap-3 mt-4">
                  <button
                    onClick={() => setShowAddModal(false)}
                    className="flex-1 py-3 bg-surface border border-border rounded-xl font-medium hover:bg-surfaceelevated transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAddMore}
                    disabled={adding || !newText.trim()}
                    className="flex-1 py-3 bg-accent text-white rounded-xl font-medium hover:bg-accent/90 transition-colors disabled:opacity-50"
                  >
                    {adding ? 'Adding...' : 'Add Cards'}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <Nav />
    </main>
  )
}