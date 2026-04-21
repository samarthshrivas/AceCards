# AceCards Database Schema

## Users Table
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

## Decks Table
```sql
CREATE TABLE decks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  source_type TEXT CHECK (source_type IN ('pdf', 'text', 'manual')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

## Cards Table
```sql
CREATE TABLE cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deck_id UUID REFERENCES decks(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  difficulty TEXT CHECK (difficulty IN ('easy', 'medium', 'hard')) DEFAULT 'medium',
  card_type TEXT CHECK (card_type IN ('definition', 'concept', 'relationship', 'example', 'edge_case', 'fill_blank', 'question')) DEFAULT 'question',
  next_review_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  interval_days INTEGER DEFAULT 1,
  ease_factor NUMERIC DEFAULT 2.5,
  review_count INTEGER DEFAULT 0,
  correct_count INTEGER DEFAULT 0,
  incorrect_count INTEGER DEFAULT 0,
  last_reviewed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

## Indexes
```sql
CREATE INDEX idx_cards_deck_due ON cards(deck_id, next_review_at);
```

## Row Level Security
```sql
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE decks ENABLE ROW LEVEL SECURITY;
ALTER TABLE cards ENABLE ROW LEVEL SECURITY;

-- Policies (allow all access for demo - tighten in production)
CREATE POLICY "Allow all access to users" ON users FOR ALL USING (true);
CREATE POLICY "Allow all access to decks" ON decks FOR ALL USING (true);
CREATE POLICY "Allow all access to cards" ON cards FOR ALL USING (true);
```

## Column Mapping

### User
| TypeScript | Database |
|------------|----------|
| `id` | `id` |
| `email` | `email` |
| `createdAt` | `created_at` |

### Deck
| TypeScript | Database |
|------------|----------|
| `id` | `id` |
| `userId` | `user_id` |
| `title` | `title` |
| `sourceType` | `source_type` |
| `createdAt` | `created_at` |

### Card
| TypeScript | Database |
|------------|----------|
| `id` | `id` |
| `deckId` | `deck_id` |
| `question` | `question` |
| `answer` | `answer` |
| `difficulty` | `difficulty` |
| `cardType` | `card_type` |
| `nextReviewAt` | `next_review_at` |
| `intervalDays` | `interval_days` |
| `easeFactor` | `ease_factor` |
| `reviewCount` | `review_count` |
| `correctCount` | `correct_count` |
| `incorrectCount` | `incorrect_count` |
| `lastReviewedAt` | `last_reviewed_at` |
| `createdAt` | `created_at` |