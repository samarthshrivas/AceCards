// User Types
export interface User {
  id: string
  email: string
  createdAt: string
}

// Deck Types
export interface Deck {
  id: string
  userId: string
  title: string
  sourceType: 'pdf' | 'text' | 'manual'
  createdAt: string
  cardCount?: number
  dueCount?: number
  masteredCount?: number  // Cards with interval >= 21 days, review >= 5
  learningCount?: number // Cards with reviews but not mastered
  newCount?: number    // Never reviewed cards
}

// Card Types
// Card type enum for diverse flashcard generation
export type CardType = 
  | 'definition'    // Define a term or concept
  | 'concept'       // Explain a concept
  | 'relationship'  // Show relationships between concepts
  | 'example'       // Worked example or application
  | 'edge_case'     // Edge case or exception
  | 'fill_blank'    // Fill in the blank
  | 'question'      // Standard Q&A

// Card interface with full metadata for SRS
export interface Card {
  id: string
  deckId: string
  question: string
  answer: string
  cardType: CardType
  difficulty: 'easy' | 'medium' | 'hard'
  nextReviewAt: string
  intervalDays: number
  easeFactor: number
  reviewCount: number
  correctCount: number   // Times answered correctly
  incorrectCount: number // Times answered incorrectly
  lastReviewedAt: string | null
  createdAt: string
}

// Mastery level based on performance
export type MasteryLevel = 'new' | 'learning' | 'reviewing' | 'mastered'

// Calculate mastery from card stats
export function getMasteryLevel(card: Card): MasteryLevel {
  if (card.reviewCount === 0) return 'new'
  const accuracy = card.correctCount / card.reviewCount
  if (card.reviewCount >= 5 && accuracy >= 0.9 && card.intervalDays >= 21) return 'mastered'
  if (card.reviewCount >= 3 && accuracy >= 0.7) return 'reviewing'
  return 'learning'
}

// Review Types
export interface ReviewResult {
  cardId: string
  rating: 'again' | 'hard' | 'good' | 'easy'
}

export interface ReviewSession {
  deckId: string
  cards: Card[]
  currentIndex: number
  completed: number
  correct: number
  incorrect: number
}

// Generation Types
export interface GeneratedCard {
  question: string
  answer: string
  cardType?: CardType
  difficulty?: 'easy' | 'medium' | 'hard'
}

export interface GenerationRequest {
  text: string
  deckId?: string
  count?: number
}

export interface GenerationResponse {
  cards: GeneratedCard[]
  deckId: string
}

// Upload Types
export interface UploadResponse {
  success: boolean
  text?: string
  error?: string
  deckId?: string
}

// Stats Types
export interface DeckStats {
  totalCards: number
  masteredCards: number
  learningCards: number
  dueCards: number
  averageEase: number
  streak: number
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
}