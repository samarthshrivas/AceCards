'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import clsx from 'clsx'
import type { Card } from '@/types'

interface ReviewCardProps {
  card: Card
  onFlip?: () => void
  onNext?: () => void
  className?: string
}

export function ReviewCard({ card, onFlip, onNext, className }: ReviewCardProps) {
  const [isFlipped, setIsFlipped] = useState(false)

  // Reset when card changes
  useEffect(() => {
    setIsFlipped(false)
  }, [card.id])

  const handleFlip = (e?: React.MouseEvent) => {
    e?.stopPropagation()
    if (!isFlipped) {
      setIsFlipped(true)
      onFlip?.()
    }
  }

  const handleNext = (e?: React.MouseEvent) => {
    e?.stopPropagation()
    if (onNext) {
      onNext()
    }
  }

  const difficultyColors = {
    easy: 'border-success/50 bg-success/10',
    medium: 'border-warning/50 bg-warning/10',
    hard: 'border-error/50 bg-error/10',
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={clsx('flex flex-col gap-6', className)}
    >
      {/* Card */}
      <motion.div
        onClick={() => handleFlip()}
        className={clsx(
          'relative cursor-pointer rounded-2xl border-2 transition-all duration-500',
          isFlipped 
            ? 'border-accent shadow-lg shadow-accent/20' 
            : 'border-border hover:border-accent/50',
          difficultyColors[card.difficulty]
        )}
        layout
      >
        <AnimatePresence mode="wait">
          {!isFlipped ? (
            <motion.div
              key="question"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="p-8 min-h-[280px] flex flex-col"
            >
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
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="answer"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="p-8 min-h-[280px] flex flex-col"
            >
              <div className="mb-4">
                <span className="text-xs text-accent uppercase tracking-wider">Answer</span>
              </div>
              
              <div className="flex-1 flex items-center justify-center">
                <p className="text-xl font-medium text-text text-center leading-relaxed">
                  {card.answer}
                </p>
              </div>

              <div className="flex justify-center gap-6 pt-4 text-xs text-textsecondary">
                <span>Reviews: {card.reviewCount}</span>
                <span>Interval: {card.intervalDays}d</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Next button when flipped */}
      {isFlipped && (
        <motion.button
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          onClick={(e) => {
            e.stopPropagation()
            if (onNext) onNext()
          }}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="w-full py-4 bg-accent text-white rounded-xl font-medium hover:bg-accent/90 transition-colors"
        >
          Next Card →
        </motion.button>
      )}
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