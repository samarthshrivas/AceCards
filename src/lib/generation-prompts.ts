// Generation Prompt Templates Library
// Creates diverse, high-quality flashcards with different card types

import type { CardType } from '@/types'

interface PromptTemplate {
  cardType: CardType
  description: string
  template: string
  example: {
    question: string
    answer: string
  }
}

const PROMPT_TEMPLATES: PromptTemplate[] = [
  {
    cardType: 'definition',
    description: 'Define a term or concept clearly',
    template: `Generate a definition-style flashcard. 

Rules:
- State the term being defined clearly
- Provide a concise but complete definition
- Include the field/domain if relevant
- Example: "In [field], [term] refers to [definition]."`,
    example: {
      question: 'What is photosynthesis?',
      answer: 'Photosynthesis is the process by which green plants and some other organisms convert light energy into chemical energy, producing glucose and oxygen from carbon dioxide and water.'
    }
  },
  {
    cardType: 'concept',
    description: 'Explain a concept with context',
    template: `Generate a concept-style flashcard that explains a key idea.

Rules:
- Explain the core idea in 1-2 sentences
- Include why it matters or its significance
- Connect to related concepts when helpful
- Make it a "lightbulb moment" for learners`,
    example: {
      question: 'Why does the sky appear blue?',
      answer: 'The sky appears blue because of Rayleigh scattering - shorter wavelengths of visible light (blue) are scattered more by atmospheric molecules than longer wavelengths (red). This scattered blue light reaches our eyes from all directions.'
    }
  },
  {
    cardType: 'relationship',
    description: 'Show relationships between concepts',
    template: `Generate a relationship-style flashcard showing how concepts connect.

Rules:
- Clearly identify the two or more concepts
- Explain THE relationship (causes, enables, requires, opposes, etc.)
- Use "because", "leads to", "enables", "depends on", etc.
- Help learner build mental models`,
    example: {
      question: 'How are temperature and heat related but different?',
      answer: 'Temperature and heat are related but different: Temperature is a measure of average kinetic energy (intensity), while heat is the total energy transferred due to temperature difference. Think of it as "amount" vs "intensity" - a cup of boiling water has same temperature as a pot of boiling water, but much less heat energy.'
    }
  },
  {
    cardType: 'example',
    description: 'Worked example or real-world application',
    template: `Generate an example-style flashcard with a worked example.

Rules:
- Present a realistic scenario or problem
- Show step-by-step solution or application
- Highlight the key principle being applied
- Make it practical and memorable`,
    example: {
      question: 'Calculate the force needed to accelerate a 1000kg car from 0 to 20m/s in 10 seconds.',
      answer: 'Given: m=1000kg, v=20m/s, t=10s. Step 1: a = v/t = 2 m/s². Step 2: F = ma = 2000 N. Answer: 2000 Newtons.'
    }
  },
  {
    cardType: 'edge_case',
    description: 'Edge case or important exception',
    template: `Generate an edge case flashcard highlighting exceptions or boundary conditions.

Rules:
- State the general rule first
- Then explain the exception/edge case
- Explain WHY it\'s an exception
- Make learner aware of limitations`,
    example: {
      question: 'Are all metals good conductors of electricity?',
      answer: 'No, not all metals are good conductors. While metals like copper, silver, and gold are excellent conductors, metals like titanium and stainless steel have relatively high resistivity. Also, mercury is a liquid metal at room temperature and a poor conductor compared to solid copper.'
    }
  },
  {
    cardType: 'fill_blank',
    description: 'Fill in the blank style',
    template: `Generate a fill-in-the-blank flashcard.

Rules:
- Create a sentence with a clear blank
- The blank should represent a key fact or term
- Provide enough context to make it challenging but solvable
- Test recognition and recall`,
    example: {
      question: 'The___is the powerhouse of the cell, responsible for producing ATP through cellular respiration.',
      answer: 'mitochondria'
    }
  }
]

// Get prompt for generating a specific card type
export function getPromptTemplate(cardType: CardType): PromptTemplate | undefined {
  return PROMPT_TEMPLATES.find(t => t.cardType === cardType)
}

// Get all templates
export function getAllTemplates(): PromptTemplate[] {
  return PROMPT_TEMPLATES
}

// Generate distribution instructions for balanced deck
export function getDistributionInstructions(
  totalCards: number,
  distribution?: Partial<Record<CardType, number>>
): string {
  // Default balanced distribution
  const defaultDist: Record<CardType, number> = {
    definition: Math.ceil(totalCards * 0.15),   // 15% definitions
    concept: Math.ceil(totalCards * 0.20),      // 20% concepts
    relationship: Math.ceil(totalCards * 0.15), // 15% relationships
    example: Math.ceil(totalCards * 0.20),      // 20% examples
    edge_case: Math.ceil(totalCards * 0.10),    // 10% edge cases
    fill_blank: Math.ceil(totalCards * 0.10),  // 10% fill blanks
    question: Math.ceil(totalCards * 0.10)      // 10% standard Q&A
  }
  
  const dist = distribution || defaultDist
  
  let instructions = `\nGenerate a BALANCED deck of ${totalCards} flashcards with this distribution:\n`
  
  for (const [type, count] of Object.entries(dist)) {
    if (count > 0) {
      const template = PROMPT_TEMPLATES.find(t => t.cardType === type)
      instructions += `- ${count} ${type} cards: ${template?.description}\n`
    }
  }
  
  instructions += `\nIMPORTANT:\n`
  instructions += `- Use EACH card type, not just one kind\n`
  instructions += `- VARY the difficulty: ~40% easy, ~35% medium, ~25% challenging/hard\n`
  instructions += `- Easy: foundational concepts, clear recall\n`
  instructions += `- Medium: requires understanding, some application\n`
  instructions += `- Challenging: edge cases, comparisons, multi-step problems\n`
  instructions += `- Make cards self-contained - include necessary context\n`
  instructions += `- Questions should be clear and specific\n`
  instructions += `- Answers should be complete but concise\n`
  instructions += `- Include difficulty field: {"question": "...", "answer": "...", "card_type": "...", "difficulty": "easy|medium|hard"}\n`
  
  return instructions
}

// Full system prompt for Gemini
export function getGenerationSystemPrompt(): string {
  return `You are an expert flashcard creator. Your task is to generate HIGH-QUALITY flashcards that feel like they were written by a great teacher, not scraped by a bot.

Guidelines for quality:
1. Each card should test ONE specific concept or piece of knowledge
2. Questions should be clear, specific, and unambiguous
3. Answers should be complete but concise
4. Avoid redundant or overly similar cards
5. Include variety in card types (definitions, concepts, relationships, examples, edge cases)
6. Make cards self-contained - include necessary context in question or answer
7. Focus on understanding, not memorization

Generate flashcards in this JSON format:
{"cards": [{"question": "...", "answer": "...", "card_type": "..."}]}

Output ONLY valid JSON, no additional text.`
}

export { PROMPT_TEMPLATES }