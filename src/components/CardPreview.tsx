'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import clsx from 'clsx'
import type { Card } from '@/types'

interface CardPreviewModalProps {
  card: Card | null
  isOpen: boolean
  onClose: () => void
  onEdit?: (card: Card) => void
  onDelete?: (cardId: string) => void
}

const CARD_TYPE_ICONS: Record<string, string> = {
  definition: '📖',
  concept: '💡',
  relationship: '🔗',
  example: '📝',
  edge_case: '⚠️',
  fill_blank: '❓',
  question: '❓',
}

const DIFFICULTY_COLORS = {
  easy: 'bg-success/20 text-success border-success/30',
  medium: 'bg-warning/20 text-warning border-warning/30',
  hard: 'bg-error/20 text-error border-error/30',
}

export function CardPreviewModal({ 
  card, 
  isOpen, 
  onClose,
  onEdit,
  onDelete 
}: CardPreviewModalProps) {
  const [isFlipped, setIsFlipped] = useState(false)

  // Reset flip state when card changes
  if (card && !isOpen) {
    setIsFlipped(false)
  }

  const handleFlip = () => {
    setIsFlipped(!isFlipped)
  }

  if (!card) return null

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg"
          >
            {/* Card */}
            <div 
              className="relative w-full h-80 cursor-pointer"
              onClick={handleFlip}
            >
              <motion.div
                animate={{ rotateY: isFlipped ? 180 : 0 }}
                transition={{ duration: 0.5 }}
                className="relative w-full h-full preserve-3d"
                style={{ transformStyle: 'preserve-3d' }}
              >
                {/* Front */}
                <div
                  className="absolute inset-0 backface-hidden"
                  style={{ backfaceVisibility: 'hidden' }}
                >
                  <div className="w-full h-full bg-gradient-to-br from-surface to-surfaceelevated rounded-2xl border-2 border-border p-6 flex flex-col">
                    {/* Header */}
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">{CARD_TYPE_ICONS[card.cardType] || '❓'}</span>
                        <span className="text-xs text-textsecondary uppercase tracking-wider">
                          {card.cardType || 'Basic'}
                        </span>
                      </div>
                      <span className={clsx(
                        'px-3 py-1 rounded-full text-xs font-medium border',
                        DIFFICULTY_COLORS[card.difficulty]
                      )}>
                        {card.difficulty}
                      </span>
                    </div>

                    {/* Question */}
                    <div className="flex-1 flex items-center justify-center">
                      <p className="text-xl font-medium text-text text-center leading-relaxed">
                        {card.question}
                      </p>
                    </div>

                    {/* Footer */}
                    <div className="text-center">
                      <p className="text-sm text-textsecondary">Click to flip</p>
                    </div>
                  </div>
                </div>

                {/* Back */}
                <div
                  className="absolute inset-0 backface-hidden"
                  style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
                >
                  <div className="w-full h-full bg-gradient-to-br from-surfaceelevated to-surface rounded-2xl border-2 border-accent/30 p-6 flex flex-col">
                    {/* Header */}
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-xs text-accent uppercase tracking-wider">Answer</span>
                      <span className="text-xs text-textsecondary">
                        {card.reviewCount > 0 
                          ? `${card.correctCount}/${card.reviewCount} correct`
                          : 'Not reviewed'}
                      </span>
                    </div>

                    {/* Answer */}
                    <div className="flex-1 flex items-center justify-center">
                      <p className="text-xl font-medium text-text text-center leading-relaxed">
                        {card.answer}
                      </p>
                    </div>

                    {/* Stats */}
                    <div className="flex justify-center gap-4 text-xs text-textsecondary">
                      <span>Interval: {card.intervalDays}d</span>
                      <span>Ease: {card.easeFactor.toFixed(1)}</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 mt-4">
              <button
                onClick={onClose}
                className="flex-1 py-3 bg-surface border border-border rounded-xl font-medium hover:bg-surfaceelevated transition-colors"
              >
                Close
              </button>
              {onEdit && (
                <button
                  onClick={() => onEdit(card)}
                  className="flex-1 py-3 bg-accent text-white rounded-xl font-medium hover:bg-accent/90 transition-colors"
                >
                  Edit
                </button>
              )}
              {onDelete && (
                <button
                  onClick={() => onDelete(card.id)}
                  className="px-4 py-3 bg-error/10 text-error rounded-xl font-medium hover:bg-error/20 transition-colors"
                >
                  Delete
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// Simple tooltip preview
interface CardTooltipProps {
  card: Card
  children: React.ReactNode
}

export function CardTooltip({ card, children }: CardTooltipProps) {
  const [show, setShow] = useState(false)

  return (
    <div 
      className="relative inline-block"
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
    >
      {children}
      
      {show && (
        <motion.div
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 p-4 bg-surface rounded-xl border border-border shadow-xl"
        >
          <p className="text-sm font-medium text-text line-clamp-3 mb-2">
            {card.question}
          </p>
          <p className="text-xs text-textsecondary">
            Click to view full card
          </p>
        </motion.div>
      )}
    </div>
  )
}

// Edit card form
interface CardEditFormProps {
  card: Card
  onSave: (updates: Partial<Card>) => void
  onCancel: () => void
}

export function CardEditForm({ card, onSave, onCancel }: CardEditFormProps) {
  const [question, setQuestion] = useState(card.question)
  const [answer, setAnswer] = useState(card.answer)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (question.trim() && answer.trim()) {
      onSave({ question: question.trim(), answer: answer.trim() })
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm text-textsecondary mb-2">Question</label>
        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          className="w-full px-4 py-3 bg-surfaceelevated rounded-xl border border-border text-text resize-none h-24 focus:outline-none focus:border-accent/50"
          placeholder="Question..."
        />
      </div>
      
      <div>
        <label className="block text-sm text-textsecondary mb-2">Answer</label>
        <textarea
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          className="w-full px-4 py-3 bg-surfaceelevated rounded-xl border border-border text-text resize-none h-24 focus:outline-none focus:border-accent/50"
          placeholder="Answer..."
        />
      </div>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 py-3 bg-surface border border-border rounded-xl font-medium hover:bg-surfaceelevated transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!question.trim() || !answer.trim()}
          className="flex-1 py-3 bg-accent text-white rounded-xl font-medium hover:bg-accent/90 transition-colors disabled:opacity-50"
        >
          Save
        </button>
      </div>
    </form>
  )
}