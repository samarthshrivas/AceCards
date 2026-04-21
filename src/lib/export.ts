// Deck Export/Import Utilities
// Export decks to Anki-compatible formats

import type { Card } from '@/types'

/**
 * Export cards to CSV format (Anki compatible)
 */
export function exportToCSV(cards: Card[], deckName: string): string {
  const headers = ['#', 'Card Type', 'Front', 'Back', 'Tags']
  
  const rows = cards.map((card, index) => [
    index + 1,
    card.cardType || 'Basic',
    escapeCSV(card.question),
    escapeCSV(card.answer),
    `${deckName} ${card.difficulty}`
  ])
  
  return [
    headers.join(','),
    ...rows.map(row => row.join(','))
  ].join('\n')
}

/**
 * Escape content for CSV
 */
function escapeCSV(content: string): string {
  if (content.includes(',') || content.includes('"') || content.includes('\n')) {
    return `"${content.replace(/"/g, '""')}"`
  }
  return content
}

/**
 * Export cards to JSON format
 */
export function exportToJSON(cards: Card[], deckName: string): string {
  const ankiCards = cards.map(card => ({
    front: card.question,
    back: card.answer,
    tags: [deckName, card.cardType, card.difficulty]
  }))
  
  return JSON.stringify(ankiCards, null, 2)
}

/**
 * Export cards to TSV format (tab-separated)
 */
export function exportToTSV(cards: Card[]): string {
  const headers = ['Question', 'Answer', 'Type', 'Difficulty', 'Reviews', 'Interval', 'Ease']
  
  const rows = cards.map(card => [
    card.question,
    card.answer,
    card.cardType || 'question',
    card.difficulty || 'medium',
    card.reviewCount,
    card.intervalDays,
    card.easeFactor.toFixed(2)
  ])
  
  return [
    headers.join('\t'),
    ...rows.map(row => row.join('\t'))
  ].join('\n')
}

/**
 * Generate file download
 */
export function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  
  URL.revokeObjectURL(url)
}

/**
 * Export deck to Anki
 */
export async function exportDeckToAnki(cards: Card[], deckName: string, format: 'csv' | 'json' = 'csv'): Promise<void> {
  const safeName = deckName.replace(/[^a-z0-9]/gi, '_').toLowerCase()
  
  if (format === 'csv') {
    const csv = exportToCSV(cards, deckName)
    downloadFile(csv, `${safeName}.csv`, 'text/csv')
  } else {
    const json = exportToJSON(cards, deckName)
    downloadFile(json, `${safeName}.json`, 'application/json')
  }
}

/**
 * Parse CSV import (basic implementation)
 */
export function parseCSVImport(content: string): Array<{ question: string; answer: string }> {
  const lines = content.split('\n').filter(line => line.trim())
  if (lines.length < 2) return []
  
  // Skip header if present
  const startIndex = lines[0].includes('Front') || lines[0].includes('Question') ? 1 : 0
  
  const cards: Array<{ question: string; answer: string }> = []
  
  for (let i = startIndex; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line) continue
    
    // Parse CSV line (handle quoted fields)
    const fields = parseCSVLine(line)
    
    if (fields.length >= 2) {
      cards.push({
        question: fields[0].trim(),
        answer: fields[1].trim()
      })
    }
  }
  
  return cards
}

/**
 * Parse a CSV line handling quotes
 */
function parseCSVLine(line: string): string[] {
  const fields: string[] = []
  let current = ''
  let inQuotes = false
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (char === ',' && !inQuotes) {
      fields.push(current)
      current = ''
    } else {
      current += char
    }
  }
  
  fields.push(current)
  return fields
}

/**
 * Export cards with metadata for review history
 */
export function exportWithHistory(
  cards: Card[],
  deckName: string
): string {
  const headers = [
    'Question',
    'Answer',
    'Type',
    'Difficulty',
    'Reviews',
    'Correct',
    'Incorrect',
    'Accuracy %',
    'Interval (days)',
    'Ease Factor',
    'Last Reviewed'
  ]
  
  const rows = cards.map(card => {
    const accuracy = card.reviewCount > 0
      ? Math.round((card.correctCount / card.reviewCount) * 100)
      : 0
    
    return [
      escapeCSV(card.question),
      escapeCSV(card.answer),
      card.cardType || 'question',
      card.difficulty || 'medium',
      card.reviewCount,
      card.correctCount,
      card.incorrectCount,
      accuracy,
      card.intervalDays,
      card.easeFactor.toFixed(2),
      card.lastReviewedAt ? new Date(card.lastReviewedAt).toLocaleDateString() : 'Never'
    ]
  })
  
  return [
    headers.join(','),
    ...rows.map(row => row.join(','))
  ].join('\n')
}