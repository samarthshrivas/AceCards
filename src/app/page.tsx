'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { UploadBox } from '@/components/UploadBox'
import { Nav, Header } from '@/components/Nav'
import { ReviewHeatmap } from '@/components/MasteryChart'
import { useAuth } from '@/lib/auth'
import { supabase } from '@/lib/db'

export default function HomePage() {
  const router = useRouter()
  const { user, loading: authLoading } = useAuth()

  // Load review activity for heatmap
  const [reviewDates, setReviewDates] = useState<string[]>([])
  
  useEffect(() => {
    if (user?.id) {
      loadReviewActivity()
    }
  }, [user])

  const loadReviewActivity = async () => {
    if (!user?.id) return
    try {
      const { data: decks } = await supabase
        .from('decks')
        .select('id')
        .eq('user_id', user.id)
      
      if (!decks?.length) return
      
      const deckIds = decks.map((d: { id: string }) => d.id)
      
      const { data: cards } = await supabase
        .from('cards')
        .select('last_reviewed_at')
        .in('deck_id', deckIds)
        .not('last_reviewed_at', 'is', null)
      
      if (cards) {
        const dates = cards.map((c: { last_reviewed_at: string | null }) => c.last_reviewed_at).filter(Boolean) as string[]
        setReviewDates(dates)
      }
    } catch (error) {
      console.error('Failed to load review activity:', error)
    }
  }

  const handleUpload = async (data: { text: string; file?: File }) => {
    // Redirect to login if not authenticated
    if (!user) {
      router.push('/login')
      return
    }

    const formData = new FormData()
    if (data.file) {
      formData.append('file', data.file)
    } else {
      formData.append('text', data.text)
    }
    formData.append('userId', user.id)
    
    const response = await fetch('/api/upload', {
      method: 'POST',
      body: formData,
    })
    
    const result = await response.json()
    
    if (!result.success) {
      throw new Error(result.error || 'Upload failed')
    }
    
    // If it's a PDF, cards are already generated - navigate to deck
    if (result.deckId && !result.needsGeneration) {
      router.push(`/deck/${result.deckId}`)
      return
    }
    
    // If text input, need to generate cards
    if (result.needsGeneration) {
      const generateResponse = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: data.text,
          deckId: result.deckId,
          userId: user.id,
        }),
      })
      
      const generateResult = await generateResponse.json()
      
      if (!generateResult.success) {
        throw new Error(generateResult.error || 'Generation failed')
      }
      
      router.push(`/deck/${generateResult.deckId}`)
    }
  }

  // Show loading only while checking auth
  if (authLoading) {
    return (
      <main className="min-h-screen pb-24">
        <div className="flex items-center justify-center py-12">
          <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
        </div>
      </main>
    )
  }

  // Render page even when not logged in
  return (
    <main className="min-h-screen pb-24">
      <Header title="Create" />
      
      {/* Hero section */}
      <section className="relative py-16 px-6 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-accent/5 via-transparent to-transparent" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-accent/10 rounded-full blur-[120px]" />
        
        <div className="relative max-w-3xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h1 className="text-4xl md:text-5xl font-bold text-text tracking-tight">
              Turn notes into{' '}
              <span className="text-accent"> ace </span>
              cards
            </h1>
            <p className="mt-4 text-lg text-textsecondary max-w-lg mx-auto">
              Upload PDFs or paste text. AI generates smart flashcards with 
              spaced repetition for effective learning.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Upload section */}
      <section className="px-6 pb-16">
        <div className="max-w-2xl mx-auto">
          <UploadBox onUpload={handleUpload} />
        </div>
      </section>

      {/* Activity heatmap - only show for logged in users with activity */}
      {user && reviewDates.length > 0 && (
        <section className="px-6 pb-8">
          <div className="max-w-2xl mx-auto">
            <div className="p-6 bg-surface rounded-2xl border border-border">
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm font-medium text-text">Your Activity</p>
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
          </div>
        </section>
      )}

      {/* Features */}
      <section className="px-6 py-12 border-t border-border">
        <div className="max-w-4xl mx-auto grid md:grid-cols-3 gap-6">
          {[
            {
              icon: (
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              ),
              title: 'PDF & Text',
              description: 'Upload PDFs or paste notes from any source',
            },
            {
              icon: (
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              ),
              title: 'AI Powered',
              description: 'Auto-generates questions from your content',
            },
            {
              icon: (
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              ),
              title: 'Spaced Repetition',
              description: 'Smart scheduling for lasting memory',
            },
          ].map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="text-center p-6"
            >
              <div className="w-12 h-12 mx-auto mb-4 rounded-xl bg-surface border border-border flex items-center justify-center text-accent">
                {feature.icon}
              </div>
              <h3 className="font-semibold text-text mb-1">{feature.title}</h3>
              <p className="text-sm text-textsecondary">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <Nav />
    </main>
  )
}