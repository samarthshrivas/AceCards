'use client'

import { motion } from 'framer-motion'
import clsx from 'clsx'

type SessionType = 'all' | 'hard' | 'learning' | 'new' | 'mastered'

interface SessionSelectorProps {
  onSelect: (type: SessionType) => void
  deckStats?: {
    total: number
    new: number
    learning: number
    reviewing: number
    mastered: number
  }
}

const SESSION_OPTIONS: Array<{
  type: SessionType
  label: string
  description: string
  icon: string
  color: string
}> = [
  {
    type: 'all',
    label: 'All Cards',
    description: 'Review all due cards',
    icon: '📚',
    color: 'border-accent/30 hover:border-accent',
  },
  {
    type: 'hard',
    label: 'Hard Only',
    description: 'Cards you struggle with',
    icon: '🔥',
    color: 'border-error/30 hover:border-error',
  },
  {
    type: 'learning',
    label: 'Learning',
    description: 'Cards in progress',
    icon: '📖',
    color: 'border-warning/30 hover:border-warning',
  },
  {
    type: 'new',
    label: 'New',
    description: 'Never reviewed',
    icon: '🆕',
    color: 'border-accent/50 hover:border-accent',
  },
]

export function SessionSelector({ onSelect, deckStats }: SessionSelectorProps) {
  // Use deckStats if provided, otherwise estimate from options
  const hasStats = deckStats && deckStats.total > 0
  
  const getCount = (type: SessionType): number => {
    if (!deckStats) return 0
    switch (type) {
      case 'all': return deckStats.total
      case 'hard': return Math.floor(deckStats.total * 0.2) // Estimate
      case 'learning': return deckStats.learning
      case 'new': return deckStats.new
      case 'mastered': return deckStats.mastered
      default: return 0
    }
  }

  const estimateTime = (type: SessionType): string => {
    const count = getCount(type)
    if (count === 0) return '0 min'
    const minutes = Math.ceil(count * 0.5) // ~30 seconds per card
    if (minutes < 1) return '< 1 min'
    if (minutes === 1) return '1 min'
    return `${minutes} min`
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      <h3 className="text-lg font-semibold text-text">
        Select Review Mode
      </h3>
      
      <div className="space-y-3">
        {SESSION_OPTIONS.map((option) => {
          const count = getCount(option.type)
          const time = estimateTime(option.type)
          const disabled = hasStats && count === 0
          
          return (
            <button
              key={option.type}
              onClick={() => !disabled && onSelect(option.type)}
              disabled={disabled}
              className={clsx(
                'w-full p-4 bg-surface rounded-xl border-2 text-left transition-all',
                disabled 
                  ? 'opacity-50 cursor-not-allowed border-border'
                  : option.color
              )}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{option.icon}</span>
                  <div>
                    <p className="font-medium text-text">{option.label}</p>
                    <p className="text-sm text-textsecondary">{option.description}</p>
                  </div>
                </div>
                
                {hasStats && (
                  <div className="text-right">
                    <p className="text-lg font-bold text-text">{count}</p>
                    <p className="text-xs text-textsecondary">{time}</p>
                  </div>
                )}
              </div>
            </button>
          )
        })}
      </div>
    </motion.div>
  )
}

// Session indicator during review
interface SessionIndicatorProps {
  type: SessionType
  current: number
  total: number
  correct: number
}

export function SessionIndicator({ type, current, total, correct }: SessionIndicatorProps) {
  const typeLabels: Record<SessionType, string> = {
    all: 'All',
    hard: 'Hard',
    learning: 'Learning',
    new: 'New',
    mastered: 'Mastered',
  }

  const typeIcons: Record<SessionType, string> = {
    all: '📚',
    hard: '🔥',
    learning: '📖',
    new: '🆕',
    mastered: '🏆',
  }

  return (
    <div className="flex items-center justify-between text-sm">
      <div className="flex items-center gap-2">
        <span>{typeIcons[type]}</span>
        <span className="text-textsecondary">{typeLabels[type]} Review</span>
      </div>
      <div className="flex items-center gap-4">
        <span className="text-textsecondary">
          {current + 1} / {total}
        </span>
        <span className="text-success">
          ✓ {correct}
        </span>
      </div>
    </div>
  )
}

// Streak milestone badges
interface StreakMilestonesProps {
  currentStreak: number
}

export function StreakMilestones({ currentStreak }: StreakMilestonesProps) {
  const milestones = [
    { days: 7, label: '1 Week', icon: '🗓️' },
    { days: 30, label: '1 Month', icon: '🌙' },
    { days: 100, label: '100 Days', icon: '💯' },
    { days: 365, label: '1 Year', icon: '🎉' },
  ]

  return (
    <div className="flex flex-wrap gap-2">
      {milestones.map((milestone) => {
        const achieved = currentStreak >= milestone.days
        return (
          <div
            key={milestone.days}
            className={clsx(
              'px-3 py-1.5 rounded-full text-sm font-medium flex items-center gap-1.5 border',
              achieved
                ? 'bg-warning/20 text-warning border-warning/30'
                : 'bg-surface text-textsecondary border-border'
            )}
          >
            <span>{milestone.icon}</span>
            <span>{milestone.label}</span>
          </div>
        )
      })}
    </div>
  )
}

// Quick stats pill
export function StatPill({ label, value, color }: { 
  label: string
  value: number | string
  color: string
}) {
  return (
    <div className={clsx(
      'inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium',
      color
    )}>
      <span>{value}</span>
      <span className="opacity-80">{label}</span>
    </div>
  )
}