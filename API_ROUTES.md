POST /api/upload
- accepts PDF
- extracts text

POST /api/generate
- input: text / deckId
- Gemini generates flashcards

POST /api/review
- input: cardId, rating
- updates spaced repetition schedule