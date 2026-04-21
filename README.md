# AI Flashcard Engine

Convert notes / PDFs into smart flashcards using Gemini API.

## Stack
- Next.js (App Router)
- TypeScript
- Tailwind CSS
- Supabase (PostgreSQL)
- Gemini API
- PDF parsing (pdf-parse)

## Features
- Upload PDF / paste notes
- Auto-generate flashcards
- Difficulty tagging
- Spaced repetition review queue
- Progress dashboard

## Setup
```bash
npm install
cp .env.example .env.local
npm run dev