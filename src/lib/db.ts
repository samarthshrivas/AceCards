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

  async getDueCards(deckId: string) {
    const now = new Date().toISOString()
    const { data, error } = await supabase
      .from('cards')
      .select('*')
      .eq('deck_id', deckId)
      .lte('next_review_at', now)
      .order('next_review_at', { ascending: true })
    
    if (error) throw error
    return data
  },

  async createCard(card: {
    deckId: string
    question: string
    answer: string
    cardType?: 'definition' | 'concept' | 'relationship' | 'example' | 'edge_case' | 'fill_blank' | 'question'
    difficulty?: 'easy' | 'medium' | 'hard'
  }) {
    const defaultCard = {
      deck_id: card.deckId,
      question: card.question,
      answer: card.answer,
      card_type: card.cardType || 'question',
      difficulty: card.difficulty || 'medium',
      next_review_at: new Date().toISOString(),
      interval_days: 1,
      ease_factor: 2.5,
      review_count: 0,
      correct_count: 0,
      incorrect_count: 0,
      last_reviewed_at: null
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
    const cardsToInsert = cards.map(card => ({
      deck_id: card.deckId,
      question: card.question,
      answer: card.answer,
      card_type: card.cardType || 'question',
      difficulty: card.difficulty || 'medium',
      next_review_at: new Date().toISOString(),
      interval_days: 1,
      ease_factor: 2.5,
      review_count: 0,
      correct_count: 0,
      incorrect_count: 0,
      last_reviewed_at: null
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
    
    // Average accuracy
    const totalCorrect = cards?.reduce((acc, c) => acc + (c.correct_count || 0), 0) || 0
    const totalAttempts = cards?.reduce((acc, c) => acc + (c.correct_count || 0) + (c.incorrect_count || 0), 0) || 0
    const accuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0
    
    const averageEase = cards?.reduce((acc, c) => acc + c.ease_factor, 0) / (totalCards || 1)
    
    return {
      totalCards,
      masteredCards,
      learningCards,
      newCards,
      dueCards,
      averageEase,
      accuracy
    }
  }
}