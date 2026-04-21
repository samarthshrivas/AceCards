import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Helper function to get the service role client (for admin operations)
export function getSupabaseAdmin() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
  
  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  })
}

// Database operations
export const db = {
  // User operations
  async getUser(email: string) {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .single()
    
    if (error) throw error
    return data
  },

  async createUser(email: string) {
    const { data, error } = await supabase
      .from('users')
      .insert({ email })
      .select()
      .single()
    
    if (error) throw error
    return data
  },

  // Deck operations
  async getDecks(userId: string) {
    const { data, error } = await supabase
      .from('decks')
      .select('*, cards(*)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
    
    if (error) throw error
    return data
  },

  async getDeck(id: string) {
    const { data, error } = await supabase
      .from('decks')
      .select('*, cards(*)')
      .eq('id', id)
      .single()
    
    if (error) throw error
    return data
  },

  async createDeck(userId: string, title: string, sourceType: 'pdf' | 'text' | 'manual') {
    const { data, error } = await supabase
      .from('decks')
      .insert({ user_id: userId, title, source_type: sourceType })
      .select()
      .single()
    
    if (error) throw error
    return data
  },

  async updateDeck(id: string, updates: { title?: string }) {
    const { data, error } = await supabase
      .from('decks')
      .update(updates)
      .eq('id', id)
      .select()
      .single()
    
    if (error) throw error
    return data
  },

  async deleteDeck(id: string) {
    // First delete all cards in the deck
    await supabase.from('cards').delete().eq('deck_id', id)
    
    // Then delete the deck
    const { error } = await supabase
      .from('decks')
      .delete()
      .eq('id', id)
    
    if (error) throw error
  },

  // Card operations
  async getCards(deckId: string) {
    const { data, error } = await supabase
      .from('cards')
      .select('*')
      .eq('deck_id', deckId)
      .order('created_at', { ascending: false })
    
    if (error) throw error
    return data
  },

  async getDueCards(
    deckId: string, 
    limit: number = 20,
    options?: {
      sessionType?: 'all' | 'hard' | 'learning' | 'new' | 'mastered'
      difficulty?: 'easy' | 'medium' | 'hard'
    }
  ) {
    const now = new Date().toISOString()
    let query = supabase
      .from('cards')
      .select('*')
      .eq('deck_id', deckId)
    
    // Filter by session type
    if (options?.sessionType === 'new') {
      // Only new cards
      query = query.eq('review_count', 0)
    } else if (options?.sessionType === 'hard') {
      // Hard cards - low ease factor or high incorrect count
      query = query.lt('ease_factor', 2.3).or('incorrect_count.gt.2')
    } else if (options?.sessionType === 'learning') {
      // Learning - reviewed but not mastered
      query = query.gt('review_count', 0).lt('review_count', 5)
    } else if (options?.sessionType === 'mastered') {
      // Mastered cards for review
      query = query.gte('review_count', 5).gte('interval_days', 21)
    } else {
      // Default: due cards (next_review_at <= now) + new cards
      query = query.lte('next_review_at', now)
    }
    
    // Filter by difficulty if specified
    if (options?.difficulty) {
      query = query.eq('difficulty', options.difficulty)
    }
    
    // Order and limit
    const { data: cards, error } = await query
      .order('next_review_at', { ascending: true })
      .limit(limit)
    
    if (error) throw error
    
    // If default 'all' mode and not enough due cards, fill with new
    if (!options?.sessionType && cards && cards.length < limit) {
      const remainingSlots = limit - cards.length
      const existingIds = cards.map(c => c.id)
      
      const { data: newCards } = await supabase
        .from('cards')
        .select('*')
        .eq('deck_id', deckId)
        .eq('review_count', 0)
        .not('id', 'in', existingIds)
        .order('created_at', { ascending: true })
        .limit(remainingSlots)
      
      if (newCards) {
        return [...cards, ...newCards]
      }
    }
    
    return cards
  },

  async createCard(card: {
    deckId: string
    question: string
    answer: string
    cardType?: 'definition' | 'concept' | 'relationship' | 'example' | 'edge_case' | 'fill_blank' | 'question'
    difficulty?: 'easy' | 'medium' | 'hard'
  }) {
    const now = new Date().toISOString()
    const defaultCard = {
      deck_id: card.deckId,
      question: card.question,
      answer: card.answer,
      card_type: card.cardType || 'question',
      difficulty: card.difficulty || 'medium',
      next_review_at: now,
      interval_days: 1,
      ease_factor: 2.5,
      review_count: 0,
      correct_count: 0,
      incorrect_count: 0,
      last_reviewed_at: null,
      created_at: now
    }
    
    const { data, error } = await supabase
      .from('cards')
      .insert(defaultCard)
      .select()
      .single()
    
    if (error) throw error
    return data
  },

  async createCards(cards: Array<{
    deckId: string
    question: string
    answer: string
    cardType?: 'definition' | 'concept' | 'relationship' | 'example' | 'edge_case' | 'fill_blank' | 'question'
    difficulty?: 'easy' | 'medium' | 'hard'
  }>) {
    const now = new Date().toISOString()
    const cardsToInsert = cards.map(card => ({
      deck_id: card.deckId,
      question: card.question,
      answer: card.answer,
      card_type: card.cardType || 'question',
      difficulty: card.difficulty || 'medium',
      next_review_at: now,
      interval_days: 1,
      ease_factor: 2.5,
      review_count: 0,
      correct_count: 0,
      incorrect_count: 0,
      last_reviewed_at: null,
      created_at: now
    }))
    
    const { data, error } = await supabase
      .from('cards')
      .insert(cardsToInsert)
      .select()
    
    if (error) throw error
    return data
  },

  async updateCard(id: string, updates: {
    question?: string
    answer?: string
    difficulty?: 'easy' | 'medium' | 'hard'
    nextReviewAt?: string
    intervalDays?: number
    easeFactor?: number
    reviewCount?: number
  }) {
    // Map camelCase to snake_case
    const snakeUpdates: Record<string, unknown> = {}
    if (updates.question !== undefined) snakeUpdates.question = updates.question
    if (updates.answer !== undefined) snakeUpdates.answer = updates.answer
    if (updates.difficulty !== undefined) snakeUpdates.difficulty = updates.difficulty
    if (updates.nextReviewAt !== undefined) snakeUpdates.next_review_at = updates.nextReviewAt
    if (updates.intervalDays !== undefined) snakeUpdates.interval_days = updates.intervalDays
    if (updates.easeFactor !== undefined) snakeUpdates.ease_factor = updates.easeFactor
    if (updates.reviewCount !== undefined) snakeUpdates.review_count = updates.reviewCount

    const { data, error } = await supabase
      .from('cards')
      .update(snakeUpdates)
      .eq('id', id)
      .select()
      .single()
    
    if (error) throw error
    return data
  },

  async deleteCard(id: string) {
    const { error } = await supabase
      .from('cards')
      .delete()
      .eq('id', id)
    
    if (error) throw error
  },

  // Stats with mastery tracking
  async getDeckStats(deckId: string) {
    const { data: cards, error } = await supabase
      .from('cards')
      .select('*')
      .eq('deck_id', deckId)
    
    if (error) throw error
    
    const now = new Date().toISOString()
    const totalCards = cards?.length || 0
    
    // Calculate mastery based on interval and review count
    const masteredCards = cards?.filter(c => c.interval_days >= 21 && c.review_count >= 5).length || 0
    const learningCards = cards?.filter(c => c.review_count > 0 && c.interval_days < 21).length || 0
    const newCards = cards?.filter(c => c.review_count === 0).length || 0
    const dueCards = cards?.filter(c => c.next_review_at <= now).length || 0
    
    // Average accuracy using correct/incorrect counts
    const totalCorrect = cards?.reduce((acc, c) => acc + (c.correct_count || 0), 0) || 0
    const totalIncorrect = cards?.reduce((acc, c) => acc + (c.incorrect_count || 0), 0) || 0
    const totalAttempts = totalCorrect + totalIncorrect
    const accuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0
    
    const averageEase = cards?.reduce((acc, c) => acc + c.ease_factor, 0) / (totalCards || 1)
    
    return {
      totalCards,
      masteredCards,
      learningCards,
      newCards,
      dueCards,
      averageEase,
      accuracy,
      totalCorrect,
      totalIncorrect
    }
  },

  // Get streak from review history
  async getStreak(userId: string): Promise<{ current: number; longest: number }> {
    // Get all cards with review history for this user
    const { data: decks, error: decksError } = await supabase
      .from('decks')
      .select('id')
      .eq('user_id', userId)
    
    if (decksError || !decks?.length) {
      return { current: 0, longest: 0 }
    }
    
    const deckIds = decks.map(d => d.id)
    
    const { data: cards, error: cardsError } = await supabase
      .from('cards')
      .select('last_reviewed_at')
      .in('deck_id', deckIds)
      .not('last_reviewed_at', 'is', null)
      .order('last_reviewed_at', { ascending: false })
    
    if (cardsError || !cards?.length) {
      return { current: 0, longest: 0 }
    }
    
    // Extract unique review dates
    const reviewDates = cards
      .map(c => c.last_reviewed_at)
      .filter((d): d is string => !!d)
      .map(d => new Date(d).toDateString())
    
    const uniqueDates = [...new Set(reviewDates)].sort((a, b) => 
      new Date(b).getTime() - new Date(a).getTime()
    )
    
    let current = 0
    let longest = 0
    let streak = 0
    
    const today = new Date().toDateString()
    const yesterday = new Date(Date.now() - 86400000).toDateString()
    
    // Check if user studied today or yesterday
    if (uniqueDates[0] === today || uniqueDates[0] === yesterday) {
      // Count consecutive days
      for (let i = 0; i < uniqueDates.length; i++) {
        const expectedDate = new Date()
        expectedDate.setDate(expectedDate.getDate() - i)
        
        if (uniqueDates[i] === expectedDate.toDateString()) {
          streak++
        } else {
          break
        }
      }
      current = streak
    }
    
    // Calculate longest streak
    let tempStreak = 1
    for (let i = 1; i < uniqueDates.length; i++) {
      const prev = new Date(uniqueDates[i - 1])
      const curr = new Date(uniqueDates[i])
      const diffDays = (prev.getTime() - curr.getTime()) / 86400000
      
      if (diffDays === 1) {
        tempStreak++
        longest = Math.max(longest, tempStreak)
      } else {
        tempStreak = 1
      }
    }
    longest = Math.max(longest, tempStreak)
    
    return { current, longest }
  }
}