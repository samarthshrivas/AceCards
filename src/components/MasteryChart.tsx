'use client'

import { motion } from 'framer-motion'
import clsx from 'clsx'
import type { MasteryLevel } from '@/types'

interface MasteryChartProps {
  distribution: Record<MasteryLevel, number>
  size?: 'sm' | 'md' | 'lg'
  showLabels?: boolean
}

const COLORS: Record<MasteryLevel, string> = {
  new: 'bg-accent',
  learning: 'bg-warning',
  reviewing: 'bg-success/70',
  mastered: 'bg-success',
}

const LABELS: Record<MasteryLevel, string> = {
  new: 'New',
  learning: 'Learning',
  reviewing: 'Reviewing',
  mastered: 'Mastered',
}

export function MasteryChart({ 
  distribution, 
  size = 'md',
  showLabels = true 
}: MasteryChartProps) {
  const total = Object.values(distribution).reduce((a, b) => a + b, 0)
  
  if (total === 0) {
    return (
      <div className="text-center p-4 text-textsecondary">
        No cards yet
      </div>
    )
  }
  
  const sizeClasses = {
    sm: 'h-2',
    md: 'h-4',
    lg: 'h-6',
  }
  
  return (
    <div className="space-y-3">
      {/* Bar chart */}
      <div className={clsx('w-full bg-surfaceelevated rounded-full overflow-hidden', sizeClasses[size])}>
        <motion.div 
          className="h-full flex rounded-full overflow-hidden"
          initial={{ width: 0 }}
          animate={{ width: '100%' }}
          transition={{ duration: 0.5 }}
        >
          {(Object.entries(distribution) as [MasteryLevel, number][]).map(([level, count]) => {
            const percentage = (count / total) * 100
            if (percentage === 0) return null
            
            return (
              <motion.div
                key={level}
                initial={{ width: 0 }}
                animate={{ width: `${percentage}%` }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className={clsx('h-full', COLORS[level])}
                style={{ 
                  opacity: level === 'reviewing' ? 0.8 : 1 
                }}
              />
            )
          })}
        </motion.div>
      </div>
      
      {/* Labels */}
      {showLabels && (
        <div className="flex flex-wrap gap-3 text-xs">
          {(Object.entries(distribution) as [MasteryLevel, number][]).map(([level, count]) => (
            <div key={level} className="flex items-center gap-1.5">
              <span className={clsx('w-2 h-2 rounded-full', COLORS[level])} />
              <span className="text-textsecondary">
                {LABELS[level]} ({count})
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// Compact mastery ring
export function MasteryRing({ 
  mastered,
  total,
  size = 80
}: { 
  mastered: number
  total: number
  size?: number
}) {
  const percentage = total > 0 ? Math.round((mastered / total) * 100) : 0
  const radius = (size - 8) / 2
  const circumference = radius * 2 * Math.PI
  const offset = circumference - (percentage / 100) * circumference
  
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg 
        width={size} 
        height={size} 
        className="transform -rotate-90"
      >
        {/* Background */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="currentColor"
          strokeWidth={4}
          fill="none"
          className="text-border"
        />
        {/* Progress */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="currentColor"
          strokeWidth={4}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="text-success transition-all duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-lg font-bold text-text">{percentage}%</span>
      </div>
    </div>
  )
}

// Review heatmap - shows activity over time
interface HeatmapProps {
  dates: string[]
  weeks?: number
}

export function ReviewHeatmap({ dates, weeks = 12 }: HeatmapProps) {
  const today = new Date()
  const dayMs = 24 * 60 * 60 * 1000
  
  // Count reviews per day
  const reviewCounts: Record<string, number> = {}
  for (const date of dates) {
    const key = new Date(date).toDateString()
    reviewCounts[key] = (reviewCounts[key] || 0) + 1
  }
  
  // Build grid
  const days: Date[][] = []
  for (let w = weeks - 1; w >= 0; w--) {
    const week: Date[] = []
    for (let d = 6; d >= 0; d--) {
      const date = new Date(today.getTime() - (w * 7 + d) * dayMs)
      week.push(date)
    }
    days.push(...week.map(d => [d]))
  }
  
  const maxReviews = Math.max(...Object.values(reviewCounts), 1)
  
  const getIntensity = (date: Date) => {
    const count = reviewCounts[date.toDateString()] || 0
    if (count === 0) return 'bg-surfaceelevated'
    const ratio = count / maxReviews
    if (ratio <= 0.25) return 'bg-success/20'
    if (ratio <= 0.5) return 'bg-success/40'
    if (ratio <= 0.75) return 'bg-success/60'
    return 'bg-success/80'
  }
  
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: weeks }).map((_, weekIndex) => (
        <div key={weekIndex} className="flex flex-col gap-0.5">
          {Array.from({ length: 7 }).map((_, dayIndex) => {
            const date = new Date(today.getTime() - ((weeks - 1 - weekIndex) * 7 + (6 - dayIndex)) * dayMs)
            const isToday = date.toDateString() === today.toDateString()
            const isFuture = date > today
            
            return (
              <div
                key={dayIndex}
                className={clsx(
                  'w-3 h-3 rounded-sm transition-colors',
                  isFuture ? 'bg-transparent' : getIntensity(date),
                  isToday && 'ring-1 ring-accent'
                )}
                title={date.toLocaleDateString()}
              />
            )
          })}
        </div>
      ))}
    </div>
  )
}

// Stats badge for deck card
export function MasteryBadge({ percentage }: { percentage: number }) {
  let color = 'bg-error'
  let label = 'New'
  
  if (percentage >= 90) {
    color = 'bg-success'
    label = 'Mastered'
  } else if (percentage >= 66) {
    color = 'bg-success/70'
    label = 'Reviewing'
  } else if (percentage >= 33) {
    color = 'bg-warning'
    label = 'Learning'
  }
  
  return (
    <div className={clsx(
      'inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium',
      color, 'text-white'
    )}>
      <span>{percentage}%</span>
      <span className="opacity-80">{label}</span>
    </div>
  )
}