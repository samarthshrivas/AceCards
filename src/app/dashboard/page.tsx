'use client'

import { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { Nav, Header } from '@/components/Nav'
import { useAuth } from '@/lib/auth'
import { supabase, db } from '@/lib/db'
import { ReviewHeatmap, MasteryChart } from '@/components/MasteryChart'
import type { Deck } from '@/types'

export default function DashboardPage() {
  const router = useRouter()
  const { user, loading: authLoading } = useAuth()
  const [decks, setDecks] = useState<Deck[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<'recent' | 'cards' | 'due'>('recent')
  const [filterBy, setFilterBy] = useState<'all' | 'due' | 'completed'>('all')
  const [streak, setStreak] = useState({ current: 0, longest: 0 })
  const [reviewDates, setReviewDates] = useState<string[]>([])

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login')
    }
  }, [authLoading, user, router])

  useEffect(() => {
    if (user) {
      loadDecks()
    }
  }, [user])

  const loadDecks = async () => {
    if (!user) return
    try {
      const { data: userDecks, error } = await supabase
        .from('decks')
        .select('*, cards(*)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
      
      if (error) {
        console.error('Error loading decks:', error)
      }
      
      const now = new Date().toISOString()
      
      setDecks((userDecks || []).map((d: Record<string, unknown>) => {
        const deckCards = (d.cards as Record<string, unknown>[]) || []
        const dueCount = deckCards.filter((c: Record<string, unknown>) => 
          c.next_review_at && (c.next_review_at as string) <= now
        ).length
        
        // Calculate mastery breakdown
        const mastered = deckCards.filter((c: Record<string, unknown>) => 
          (c.interval_days as number) >= 21 && (c.review_count as number) >= 5
        ).length
        const learning = deckCards.filter((c: Record<string, unknown>) => 
          (c.review_count as number) > 0 && (c.interval_days as number) < 21
        ).length
        const newCards = deckCards.filter((c: Record<string, unknown>) => 
          (c.review_count as number) === 0
        ).length
        const masteredCount = mastered
        const learningCount = learning
        const newCount = newCards
        
        return {
          id: String(d.id),
          userId: String(d.user_id),
          title: String(d.title),
          sourceType: String(d.source_type) as Deck['sourceType'],
          createdAt: String(d.created_at),
          cardCount: deckCards.length,
          dueCount,
          masteredCount,
          learningCount,
          newCount
        }
      }) as Deck[])
    } catch (error) {
      console.error('Failed to load decks:', error)
    } finally {
      setLoading(false)
    }

    // Load streak
    try {
      const streakData = await db.getStreak(user.id)
      setStreak(streakData)
    } catch (error) {
      console.error('Failed to load streak:', error)
    }
  }

  // Load review dates when decks change
  useEffect(() => {
    if (decks.length > 0) {
      loadReviewDates()
    }
  }, [decks])

  const loadReviewDates = async () => {
    try {
      const deckIds = decks.map(d => d.id)
      if (deckIds.length > 0) {
        const { data: cards } = await supabase
          .from('cards')
          .select('last_reviewed_at')
          .in('deck_id', deckIds)
          .not('last_reviewed_at', 'is', null)
        
        if (cards) {
          const dates = cards.map(c => c.last_reviewed_at).filter(Boolean) as string[]
          setReviewDates(dates)
        }
      }
    } catch (error) {
      console.error('Failed to load review activity:', error)
    }
  }

  // Filter and sort decks
  const filteredDecks = useMemo(() => {
    let filtered = [...decks]
    
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(d => d.title.toLowerCase().includes(query))
    }
    
    if (filterBy === 'due') {
      filtered = filtered.filter(d => (d.dueCount || 0) > 0)
    } else if (filterBy === 'completed') {
      filtered = filtered.filter(d => (d.dueCount || 0) === 0 && (d.cardCount || 0) > 0)
    }
    
    if (sortBy === 'cards') {
      filtered.sort((a, b) => (b.cardCount || 0) - (a.cardCount || 0))
    } else if (sortBy === 'due') {
      filtered.sort((a, b) => (b.dueCount || 0) - (a.dueCount || 0))
    } else {
      filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    }
    
    return filtered
  }, [decks, searchQuery, sortBy, filterBy])

  // Calculate stats with mastery breakdown
  const totalCards = decks.reduce((acc, d) => acc + (d.cardCount || 0), 0)
  const dueCards = decks.reduce((acc, d) => acc + (d.dueCount || 0), 0)
  const totalMastered = decks.reduce((acc, d) => acc + (d.masteredCount || 0), 0)
  const totalLearning = decks.reduce((acc, d) => acc + (d.learningCount || 0), 0)
  const totalNew = decks.reduce((acc, d) => acc + (d.newCount || 0), 0)
  
  // Progress percentage
  const masteryProgress = totalCards > 0 ? Math.round((totalMastered / totalCards) * 100) : 0

  if (authLoading || !user) {
    return (
      <main className="min-h-screen pb-24">
        <Header title="Dashboard" />
        <div className="flex items-center justify-center py-12">
          <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen pb-24">
      <Header title="Dashboard" />
      
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Stats row with mastery */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4 mb-8"
        >
          {/* Overall progress bar */}
          {totalCards > 0 && (
            <div className="p-6 bg-surface rounded-2xl border border-border">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-medium text-text">Overall Progress</p>
                <p className="text-sm text-accent font-bold">{masteryProgress}% mastered</p>
              </div>
              <div className="h-3 bg-surfaceelevated rounded-full overflow-hidden">
                <motion.div 
                  className="h-full bg-gradient-to-r from-success via-warning to-accent rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${masteryProgress}%` }}
                  transition={{ duration: 1, ease: 'easeOut' }}
                />
              </div>
              <div className="flex justify-between mt-2 text-xs text-textsecondary">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-success" /> Mastered ({totalMastered})
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-warning" /> Learning ({totalLearning})
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-accent" /> New ({totalNew})
                </span>
              </div>
            </div>
          )}
          
          {/* GitHub-style contribution graph */}
          {reviewDates.length > 0 && (
            <div className="p-6 bg-surface rounded-2xl border border-border">
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm font-medium text-text">Activity</p>
                <p className="text-xs text-textsecondary">
                  {reviewDates.length} reviews in last 12 weeks
                </p>
              </div>
              <div className="flex justify-center">
                <ReviewHeatmap dates={reviewDates} weeks={12} />
              </div>
              <div className="flex items-center justify-end gap-2 mt-3 text-xs text-textsecondary">
                <span>Less</span>
                <div className="w-3 h-3 rounded-sm bg-surfaceelevated" />
                <div className="w-3 h-3 rounded-sm bg-success/20" />
                <div className="w-3 h-3 rounded-sm bg-success/40" />
                <div className="w-3 h-3 rounded-sm bg-success/60" />
                <div className="w-3 h-3 rounded-sm bg-success/80" />
                <span>More</span>
              </div>
            </div>
          )}
          
          {/* Stats grid */}
          <div className="grid md:grid-cols-4 gap-4">
            <div className="p-6 bg-surface rounded-2xl border border-border">
              <p className="text-sm text-textsecondary mb-1">Total Cards</p>
              <p className="text-3xl font-bold text-text">{totalCards}</p>
            </div>
            <div className="p-6 bg-surface rounded-2xl border border-border">
              <p className="text-sm text-textsecondary mb-1">Due Today</p>
              <p className="text-3xl font-bold text-accent">{dueCards}</p>
            </div>
            <div className="p-6 bg-surface rounded-2xl border border-border">
              <p className="text-sm text-textsecondary mb-1">Learning</p>
              <p className="text-3xl font-bold text-warning">{totalLearning}</p>
            </div>
            <div className="p-6 bg-surface rounded-2xl border border-border">
              <p className="text-sm text-textsecondary mb-1">Mastered</p>
              <p className="text-3xl font-bold text-success">{totalMastered}</p>
            </div>
          </div>
        </motion.div>

        {/* Quick actions */}
        <div className="grid md:grid-cols-2 gap-6 mb-12">
          <Link href="/">
            <motion.div
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              className="p-6 bg-gradient-to-br from-surface to-surfaceelevated rounded-2xl border border-border hover:border-accent/30 transition-all"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center">
                  <svg className="w-6 h-6 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-semibold text-text">Create New Deck</h3>
                  <p className="text-sm text-textsecondary">Upload PDF or paste notes</p>
                </div>
              </div>
            </motion.div>
          </Link>

          <Link href="/review">
            <motion.div
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              className="p-6 bg-gradient-to-br from-surface to-surfaceelevated rounded-2xl border border-border hover:border-success/30 transition-all"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-success/10 flex items-center justify-center">
                  <svg className="w-6 h-6 text-success" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-semibold text-text">Start Review</h3>
                  <p className="text-sm text-textsecondary">{dueCards} cards due</p>
                </div>
              </div>
            </motion.div>
          </Link>
        </div>

        {/* Recent decks */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-text">Recent Decks</h2>
            <Link href="/" className="text-sm text-accent hover:underline">
              Create new
            </Link>
          </div>

          {/* Search and Filter */}
          <div className="flex flex-wrap gap-3 mb-6">
            <div className="flex-1 min-w-[200px] relative">
              <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-textsecondary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                placeholder="Search decks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-surfaceelevated rounded-xl border border-border text-sm text-text placeholder:text-textsecondary focus:outline-none focus:border-accent/50"
              />
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'recent' | 'cards' | 'due')}
              className="px-3 py-2 bg-surfaceelevated rounded-xl border border-border text-sm text-text focus:outline-none focus:border-accent/50"
            >
              <option value="recent">Sort: Recent</option>
              <option value="cards">Sort: Most Cards</option>
              <option value="due">Sort: Due</option>
            </select>
            <select
              value={filterBy}
              onChange={(e) => setFilterBy(e.target.value as 'all' | 'due' | 'completed')}
              className="px-3 py-2 bg-surfaceelevated rounded-xl border border-border text-sm text-text focus:outline-none focus:border-accent/50"
            >
              <option value="all">Filter: All</option>
              <option value="due">Filter: Has Due</option>
              <option value="completed">Filter: No Due</option>
            </select>
          </div>

          {filteredDecks.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-12 bg-surface rounded-2xl border border-border"
            >
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-surfaceelevated flex items-center justify-center">
                <svg className="w-8 h-8 text-textsecondary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </div>
              <h3 className="font-semibold text-text mb-2">
                {searchQuery || filterBy !== 'all' ? 'No matching decks' : 'No decks yet'}
              </h3>
              <p className="text-sm text-textsecondary mb-6">
                {searchQuery || filterBy !== 'all' ? 'Try adjusting your search or filter' : 'Create your first deck to get started'}
              </p>
              {!(searchQuery || filterBy !== 'all') && (
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-accent text-white rounded-xl font-medium text-sm hover:bg-accent/90 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Create your first deck
                </Link>
              )}
            </motion.div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredDecks.map((deck) => (
                <DeckCard key={deck.id} deck={deck} />
              ))}
            </div>
          )}
        </div>
      </div>

      <Nav />
    </main>
  )
}

function DeckCard({ deck }: { deck: Deck }) {
  return (
    <Link href={`/deck/${deck.id}`}>
      <motion.div
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className="p-5 bg-surface rounded-2xl border border-border hover:border-accent/30 transition-all group"
      >
        <div className="flex items-start justify-between mb-3">
          <h3 className="font-medium text-text truncate group-hover:text-accent transition-colors">
            {deck.title}
          </h3>
          <span className="text-xs text-textsecondary">
            {new Date(deck.createdAt).toLocaleDateString()}
          </span>
        </div>
        <p className="text-sm text-textsecondary">
          {deck.cardCount || 0} cards
        </p>
        {deck.dueCount !== undefined && deck.dueCount > 0 && (
          <div className="mt-3">
            <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-accent/10 text-accent">
              <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
              {deck.dueCount} due
            </span>
          </div>
        )}
      </motion.div>
    </Link>
  )
}