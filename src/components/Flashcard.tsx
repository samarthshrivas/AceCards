'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import clsx from 'clsx'
import type { Card } from '@/types'

interface FlashcardProps {
  card: Card
  onFlip?: () => void
  className?: string
}

export function Flashcard({ card, onFlip, className }: FlashcardProps) {
  const [isFlipped, setIsFlipped] = useState(false)

  const handleFlip = () => {
    setIsFlipped(!isFlipped)
    onFlip?.()
  }

  const difficultyColors = {
    easy: 'bg-success/20 text-success border-success/30',
    medium: 'bg-warning/20 text-warning border-warning/30',
    hard: 'bg-error/20 text-error border-error/30',
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={clsx('relative cursor-pointer', className)}
      onClick={handleFlip}
    >
      {/* Card container */}
      <div className="relative w-full h-80 perspective-1000">
        <motion.div
          initial={false}
          animate={{ rotateY: isFlipped ? 180 : 0 }}
          transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
          className="relative w-full h-full preserve-3d"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {/* Front */}
          <div
            className="absolute inset-0 backface-hidden"
            style={{ backfaceVisibility: 'hidden' }}
          >
            <div className="relative w-full h-full bg-gradient-to-br from-surface via-surface to-surfaceelevated rounded-2xl border border-border overflow-hidden">
              {/* Background pattern */}
              <div className="absolute inset-0 opacity-5">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,var(--accent)_1px,transparent_1px)] bg-[size:20px_20px]" />
              </div>

              {/* Difficulty badge */}
              <div className="absolute top-4 right-4">
                <span className={clsx(
                  'px-3 py-1 rounded-full text-xs font-medium border',
                  difficultyColors[card.difficulty]
                )}>
                  {card.difficulty}
                </span>
              </div>

              {/* Content */}
              <div className="relative h-full flex flex-col items-center justify-center p-8">
                <p className="text-lg text-textsecondary text-center mb-2">Question</p>
                <p className="text-xl font-medium text-text text-center leading-relaxed">
                  {card.question}
                </p>
              </div>

              {/* Flip hint */}
              <div className="absolute bottom-4 left-0 right-0 text-center">
                <p className="text-xs text-textsecondary">Click to reveal answer</p>
              </div>
            </div>
          </div>

          {/* Back */}
          <div
            className="absolute inset-0 backface-hidden"
            style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
          >
            <div className="relative w-full h-full bg-gradient-to-br from-surfaceelevated via-surface to-surface rounded-2xl border border-accent/30 overflow-hidden">
              {/* Glow effect */}
              <div className="absolute inset-0 bg-accent/5" />

              {/* Content */}
              <div className="relative h-full flex flex-col items-center justify-center p-8">
                <p className="text-lg text-accent text-center mb-2">Answer</p>
                <p className="text-xl font-medium text-text text-center leading-relaxed">
                  {card.answer}
                </p>
              </div>

              {/* Stats */}
              <div className="absolute bottom-4 left-4 right-4 flex justify-between text-xs text-textsecondary">
                <span>Reviews: {card.reviewCount}</span>
                <span>Interval: {card.intervalDays}d</span>
                <span>Ease: {card.easeFactor.toFixed(1)}</span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  )
}

// Compact flashcard for lists
export function FlashcardCompact({ card }: { card: Card }) {
  const difficultyColors = {
    easy: 'bg-success',
    medium: 'bg-warning',
    hard: 'bg-error',
  }

  const cardTypeIcons: Record<string, string> = {
    definition: '📖',
    concept: '💡',
    relationship: '🔗',
    example: '📝',
    edge_case: '⚠️',
    fill_blank: '❓',
    question: '❓',
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      whileHover={{ scale: 1.01 }}
      className="group p-4 bg-surface rounded-xl border border-border hover:border-accent/30 transition-all cursor-pointer"
    >
      <div className="flex items-start gap-3">
        <div className={clsx(
          'w-2 h-2 rounded-full mt-2',
          difficultyColors[card.difficulty]
        )} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs">{cardTypeIcons[card.cardType] || '❓'}</span>
            <p className="text-sm font-medium text-text truncate group-hover:text-accent transition-colors">
              {card.question}
            </p>
          </div>
          <p className="text-xs text-textsecondary mt-1 line-clamp-2">
            {card.answer}
          </p>
        </div>
        <div className="text-xs text-textsecondary flex flex-col items-end">
          <span>{new Date(card.nextReviewAt).toLocaleDateString()}</span>
          {card.reviewCount > 0 && (
            <span className="text-[10px] text-textsecondary/60">
              {card.correctCount}/{card.reviewCount} ✓
            </span>
          )}
        </div>
      </div>
    </motion.div>
  )
}

// Celebration effect for completed reviews
export function Celebration({ show }: { show: boolean }) {
  if (!show) return null
  
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0 }}
      animate={{ opacity: [0, 1, 1, 0], scale: [0.5, 1.2, 1] }}
      transition={{ duration: 1.5, times: [0, 0.3, 0.7, 1] }}
      className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none"
    >
      <div className="text-8xl">🎉</div>
    </motion.div>
  )
}

// Streak badge component
export function StreakBadge({ streak }: { streak: number }) {
  if (streak < 2) return null
  
  return (
    <motion.div
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      className="inline-flex items-center gap-1 px-2 py-1 bg-accent/20 rounded-full"
    >
      <span>🔥</span>
      <span className="text-sm font-bold text-accent">{streak}</span>
    </motion.div>
  )
}