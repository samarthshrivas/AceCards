'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import clsx from 'clsx'
import type { Card, ReviewResult } from '@/types'

interface ReviewCardProps {
  card: Card
  onFlip?: () => void
  onRate?: (rating: ReviewResult['rating']) => void
  className?: string
}

export function ReviewCard({ card, onFlip, onRate, className }: ReviewCardProps) {
  const [isFlipped, setIsFlipped] = useState(false)

  // Reset when card changes
  useEffect(() => {
    setIsFlipped(false)
  }, [card.id])

  // Keyboard shortcuts: Space to flip, 1/2/3/4 to rate
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        if (!isFlipped) {
          setIsFlipped(true)
          onFlip?.()
        }
      } else if (isFlipped) {
        const ratingMap: Record<string, 'again' | 'hard' | 'good' | 'easy'> = {
          '1': 'again',
          '2': 'hard',
          '3': 'good',
          '4': 'easy',
        }
        if (ratingMap[e.key]) {
          handleRate(ratingMap[e.key])
        }
      }
    }
    
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isFlipped, onFlip])

  const handleFlip = (e?: React.MouseEvent) => {
    e?.stopPropagation()
    if (!isFlipped) {
      setIsFlipped(true)
      onFlip?.()
    }
  }

  const handleRate = (rating: ReviewResult['rating']) => {
    if (onRate) {
      onRate(rating)
    }
  }

  const difficultyColors = {
    easy: 'border-success/50 bg-success/10',
    medium: 'border-warning/50 bg-warning/10',
    hard: 'border-error/50 bg-error/10',
  }

  const ratingButtons = [
    { rating: 'again' as const, label: 'Again', color: 'bg-error hover:bg-error/90', icon: '✗', key: '1' },
    { rating: 'hard' as const, label: 'Hard', color: 'bg-warning hover:bg-warning/90', icon: '!', key: '2' },
    { rating: 'good' as const, label: 'Good', color: 'bg-success hover:bg-success/90', icon: '✓', key: '3' },
    { rating: 'easy' as const, label: 'Easy', color: 'bg-accent hover:bg-accent/90', icon: '✓✓', key: '4' },
  ]

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={clsx('flex flex-col gap-6', className)}
    >
      {/* Card with flip animation */}
      <div className="relative w-full h-80 perspective-1000">
        <motion.div
          initial={false}
          animate={{ rotateY: isFlipped ? 180 : 0 }}
          transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
          className="relative w-full h-full preserve-3d"
          style={{ transformStyle: 'preserve-3d' }}
          onClick={handleFlip}
        >
          {/* Front - Question */}
          <div
            className="absolute inset-0"
            style={{ backfaceVisibility: 'hidden' }}
          >
            <div className={clsx(
              'w-full h-full rounded-2xl border-2 cursor-pointer',
              isFlipped ? 'opacity-0' : 'opacity-100',
              difficultyColors[card.difficulty]
            )}>
              <div className="p-8 h-full flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs text-textsecondary uppercase tracking-wider">Question</span>
                  <span className={clsx(
                    'px-2 py-1 rounded text-xs font-medium',
                    card.difficulty === 'easy' && 'text-success bg-success/20',
                    card.difficulty === 'medium' && 'text-warning bg-warning/20',
                    card.difficulty === 'hard' && 'text-error bg-error/20'
                  )}>
                    {card.difficulty}
                  </span>
                </div>
                
                <div className="flex-1 flex items-center justify-center">
                  <p className="text-xl font-medium text-text text-center leading-relaxed">
                    {card.question}
                  </p>
                </div>

                <div className="text-center pt-4">
                  <p className="text-sm text-textsecondary">Tap to reveal answer</p>
                  <p className="text-xs text-textsecondary/60 mt-1">or press Space</p>
                </div>
              </div>
            </div>
          </div>

          {/* Back - Answer */}
          <div
            className="absolute inset-0"
            style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
          >
            <div className={clsx(
              'w-full h-full rounded-2xl border-2 bg-gradient-to-br from-surfaceelevated to-surface',
              isFlipped ? 'opacity-100' : 'opacity-0',
              'border-accent/30'
            )}>
              <div className="p-8 h-full flex flex-col">
                <div className="mb-4">
                  <span className="text-xs text-accent uppercase tracking-wider">Answer</span>
                </div>
                
                <div className="flex-1 flex items-center justify-center">
                  <p className="text-xl font-medium text-text text-center leading-relaxed">
                    {card.answer}
                  </p>
                </div>

                <div className="flex justify-center gap-4 pt-4 text-xs text-textsecondary">
                  <span>Reviews: {card.reviewCount}</span>
                  <span>Correct: {card.correctCount}</span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Rating buttons when flipped */}
      {isFlipped && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-4 gap-2"
        >
          {ratingButtons.map((btn) => (
            <motion.button
              key={btn.rating}
              onClick={() => handleRate(btn.rating)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className={clsx(
                'py-4 rounded-xl font-medium text-white transition-all duration-200 flex flex-col items-center relative group',
                btn.color
              )}
            >
              <span className="text-lg">{btn.icon}</span>
              <span className="text-sm">{btn.label}</span>
              <span className="absolute -top-2 right-2 text-[10px] opacity-0 group-hover:opacity-100 bg-black/20 px-1.5 py-0.5 rounded transition-opacity">
                {btn.key}
              </span>
            </motion.button>
          ))}
        </motion.div>
      )}
    </motion.div>
  )
}

// Celebration effect
export function Celebration({ show, count }: { show: boolean; count: number }) {
  if (!show) return null

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: [0, 1, 1, 0] }}
      transition={{ duration: 2 }}
      className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none"
    >
      <motion.div
        initial={{ scale: 0, rotate: 0 }}
        animate={{ scale: [0.5, 1.2, 1], rotate: [0, 10, -10, 0] }}
        transition={{ duration: 0.8 }}
        className="text-center"
      >
        <div className="text-8xl mb-4">🎉</div>
        <div className="text-3xl font-bold text-text">Session Complete!</div>
        <div className="text-xl text-accent mt-2">{count} cards reviewed</div>
      </motion.div>
    </motion.div>
  )
}

// Empty state for no cards to review
export function ReviewEmpty({ onReviewAgain }: { onReviewAgain?: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col items-center justify-center p-12 text-center"
    >
      <div className="w-20 h-20 mb-6 rounded-2xl bg-success/10 flex items-center justify-center">
        <svg className="w-10 h-10 text-success" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </div>
      <h3 className="text-xl font-semibold text-text mb-2">All caught up!</h3>
      <p className="text-textsecondary max-w-sm mb-6">
        No cards due for review. Come back later or add more cards to your deck.
      </p>
      {onReviewAgain && (
        <button
          onClick={onReviewAgain}
          className="px-6 py-3 bg-accent text-white rounded-xl font-medium hover:bg-accent/90 transition-colors"
        >
          Review Again
        </button>
      )}
    </motion.div>
  )
}