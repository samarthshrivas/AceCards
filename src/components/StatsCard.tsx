'use client'

import { motion } from 'framer-motion'
import clsx from 'clsx'
import type { DeckStats } from '@/types'

interface StatsCardProps {
  stats: DeckStats
  className?: string
}

export function StatsCard({ stats, className }: StatsCardProps) {
  const statItems = [
    { label: 'Total Cards', value: stats.totalCards, color: 'text-text' },
    { label: 'Due Today', value: stats.dueCards, color: 'text-accent' },
    { label: 'Learning', value: stats.learningCards, color: 'text-warning' },
    { label: 'Mastered', value: stats.masteredCards, color: 'text-success' },
  ]

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={clsx('grid grid-cols-2 md:grid-cols-4 gap-4', className)}
    >
      {statItems.map((item, index) => (
        <motion.div
          key={item.label}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
          className="relative p-6 bg-surface rounded-2xl border border-border overflow-hidden"
        >
          {/* Background accent */}
          <div className={clsx(
            'absolute top-0 right-0 w-24 h-24 rounded-full opacity-10 translate-x-8 -translate-y-8',
            item.color === 'text-accent' && 'bg-accent',
            item.color === 'text-warning' && 'bg-warning',
            item.color === 'text-success' && 'bg-success',
            item.color === 'text-text' && 'bg-text'
          )} />

          {/* Content */}
          <div className="relative">
            <p className="text-sm text-textsecondary mb-1">{item.label}</p>
            <p className={clsx('text-3xl font-bold', item.color)}>
              {item.value}
            </p>
          </div>
        </motion.div>
      ))}
    </motion.div>
  )
}

// Single stat for inline display
export function StatInline({ 
  label, 
  value, 
  icon,
  trend,
  className 
}: { 
  label: string
  value: number | string
  icon?: React.ReactNode
  trend?: { value: number; positive: boolean }
  className?: string
}) {
  return (
    <div className={clsx('flex items-center gap-3', className)}>
      {icon && (
        <div className="w-10 h-10 rounded-lg bg-surfaceelevated flex items-center justify-center text-textsecondary">
          {icon}
        </div>
      )}
      <div>
        <p className="text-xs text-textsecondary">{label}</p>
        <div className="flex items-center gap-2">
          <p className="text-lg font-semibold text-text">{value}</p>
          {trend && (
            <span className={clsx(
              'text-xs',
              trend.positive ? 'text-success' : 'text-error'
            )}>
              {trend.positive ? '+' : ''}{trend.value}%
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

// Streak display
export function StreakDisplay({ streak }: { streak: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex items-center gap-2 px-4 py-2 bg-warning/10 rounded-full"
    >
      <svg className="w-5 h-5 text-warning" fill="currentColor" viewBox="0 0 24 24">
        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
      </svg>
      <span className="text-sm font-medium text-warning">{streak} day streak</span>
    </motion.div>
  )
}

// Progress ring
export function ProgressRing({ 
  progress, 
  size = 80,
  strokeWidth = 6,
  className 
}: { 
  progress: number
  size?: number
  strokeWidth?: number
  className?: string
}) {
  const radius = (size - strokeWidth) / 2
  const circumference = radius * 2 * Math.PI
  const offset = circumference - (progress / 100) * circumference

  return (
    <div className={clsx('relative', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="transform -rotate-90">
        {/* Background circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          fill="none"
          className="text-border"
        />
        {/* Progress circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="text-accent transition-all duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-xl font-bold text-text">{Math.round(progress)}%</span>
      </div>
    </div>
  )
}