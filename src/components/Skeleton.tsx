'use client'

import { motion } from 'framer-motion'
import clsx from 'clsx'

interface SkeletonProps {
  className?: string
  variant?: 'text' | 'circular' | 'rectangular'
  width?: string | number
  height?: string | number
}

export function Skeleton({ 
  className, 
  variant = 'rectangular',
  width,
  height 
}: SkeletonProps) {
  const baseClasses = 'animate-pulse bg-surfaceelevated'
  
  const variantClasses = {
    text: 'rounded',
    circular: 'rounded-full',
    rectangular: 'rounded-xl',
  }

  return (
    <div
      className={clsx(
        baseClasses,
        variantClasses[variant],
        className
      )}
      style={{
        width: width,
        height: height,
      }}
    />
  )
}

// Deck card skeleton
export function DeckCardSkeleton() {
  return (
    <div className="p-5 bg-surface rounded-2xl border border-border">
      <div className="flex items-start justify-between mb-3">
        <Skeleton width="60%" height={20} />
        <Skeleton width={60} height={16} />
      </div>
      <Skeleton width="40%" height={16} />
      <div className="mt-3">
        <Skeleton width={70} height={24} variant="text" />
      </div>
    </div>
  )
}

// Dashboard stats skeleton
export function DashboardStatsSkeleton() {
  return (
    <div className="space-y-4">
      {/* Progress bar */}
      <div className="p-6 bg-surface rounded-2xl border border-border">
        <div className="flex justify-between mb-3">
          <Skeleton width={120} height={16} />
          <Skeleton width={60} height={16} />
        </div>
        <Skeleton height={12} className="rounded-full" />
      </div>
      
      {/* Stats grid */}
      <div className="grid md:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="p-6 bg-surface rounded-2xl border border-border">
            <Skeleton width="60%" height={14} className="mb-2" />
            <Skeleton width="40%" height={32} />
          </div>
        ))}
      </div>
    </div>
  )
}

// Review card skeleton
export function ReviewCardSkeleton() {
  return (
    <div className="w-full h-80 bg-surface rounded-2xl border border-border p-6 flex flex-col">
      <div className="flex justify-between mb-6">
        <Skeleton width={80} height={20} />
        <Skeleton width={60} height={24} variant="text" />
      </div>
      <div className="flex-1 flex items-center justify-center">
        <Skeleton width="80%" height={24} />
      </div>
      <div className="text-center">
        <Skeleton width={150} height={16} />
      </div>
    </div>
  )
}

// Flashcard skeleton
export function FlashcardSkeleton() {
  return (
    <div className="w-full h-80 bg-surface rounded-2xl border border-border p-6">
      <div className="flex justify-between mb-4">
        <Skeleton width={80} height={20} />
        <Skeleton width={60} height={24} variant="text" />
      </div>
      <div className="space-y-3">
        <Skeleton width="100%" height={20} />
        <Skeleton width="80%" height={20} />
        <Skeleton width="60%" height={20} />
      </div>
    </div>
  )
}

// Card list skeleton
export function CardListSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="p-4 bg-surface rounded-xl border border-border">
          <div className="flex items-start gap-3">
            <Skeleton width={8} height={8} variant="circular" className="mt-2" />
            <div className="flex-1">
              <Skeleton width="70%" height={16} className="mb-2" />
              <Skeleton width="90%" height={14} />
            </div>
            <Skeleton width={80} height={14} />
          </div>
        </div>
      ))}
    </div>
  )
}

// Button skeleton
export function ButtonSkeleton({ className }: { className?: string }) {
  return (
    <Skeleton 
      height={44} 
      className={clsx('rounded-xl', className)} 
    />
  )
}

// Loading overlay
export function LoadingOverlay({ message = 'Loading...' }: { message?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
    >
      <div className="text-center">
        <div className="w-12 h-12 mx-auto mb-4 border-4 border-accent border-t-transparent rounded-full animate-spin" />
        <p className="text-textsecondary">{message}</p>
      </div>
    </motion.div>
  )
}

// Page loading skeleton
export function PageSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      <DashboardStatsSkeleton />
      
      {/* Quick actions */}
      <div className="grid md:grid-cols-2 gap-6 mb-12 mt-8">
        <Skeleton height={100} />
        <Skeleton height={100} />
      </div>
      
      {/* Decks */}
      <div className="mb-8">
        <Skeleton width={150} height={24} className="mb-4" />
        <div className="flex gap-3 mb-6">
          <Skeleton width={200} height={40} />
          <Skeleton width={100} height={40} />
          <Skeleton width={100} height={40} />
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <DeckCardSkeleton key={i} />
          ))}
        </div>
      </div>
    </div>
  )
}