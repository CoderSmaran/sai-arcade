export const DIFFICULTIES = ['Easy', 'Medium', 'Advanced']

export const GAMES = [
  {
    id: 'fishing',
    title: 'Values Fishing',
    emoji: '🎣',
    difficulty: 'Easy',
    description:
      'Drop your hook into a calm lake and catch the glowing fish of Truth, Righteousness, Peace, Love and Non-Violence. Let Ego, Greed and Anger swim by.',
    quote:
      'Hands that help are holier than lips that pray. Cast your net for truth and love, and let worldly attachments swim by.',
    source: 'Sathya Sai Baba',
    accent: 'from-amber-300/30 to-sky-400/20',
  },
  {
    id: 'maze',
    title: 'The Maya Maze',
    subtitle: 'Journey Beyond Wealth',
    emoji: '🪷',
    difficulty: 'Easy',
    description:
      'Navigate a winding maze toward the Divine Lotus. Shiny coins glitter in the dead-ends — but are they worth the detour?',
    quote:
      'He who is temperate in his habits of eating, sleeping, working and recreation can mitigate all material pains by practicing the yoga system.',
    source: 'Bhagavad Gita 6.17',
    accent: 'from-pink-300/30 to-amber-300/20',
  },
  {
    id: 'reflex',
    title: 'Dharma Reflex',
    subtitle: 'Fast Clicker',
    emoji: '⚡',
    difficulty: 'Medium',
    description:
      'Virtues and vices flash across the field. Tap Seva, Kindness and Truth fast to build combos — but never click Jealousy, Hatred or Gossip!',
    quote:
      'Watch your thoughts, words, actions, character, and heart. Discriminate rapidly between the transient and the eternal.',
    source: 'Sathya Sai Baba',
    accent: 'from-orange-400/30 to-fuchsia-400/20',
  },
  {
    id: 'cyber',
    title: 'Cyber Dharma',
    subtitle: 'Clear the Vulns & Bad Actions',
    emoji: '🛡️',
    difficulty: 'Advanced',
    description:
      'Defend the Mind & Community Network. Triage phishing, malware, DDoS and zero-days with the right tool while letting authentic traffic through.',
    quote:
      'Just as you guard a fortress from external enemies, guard your mind and digital karma from malicious intent and carelessness.',
    source: 'Inspired by Bhagavad Gita 6.5',
    accent: 'from-teal-300/30 to-indigo-400/20',
  },
]

export const DIFFICULTY_STYLE = {
  Easy: 'bg-emerald-400/15 text-emerald-200 border-emerald-300/40',
  Medium: 'bg-amber-400/15 text-amber-200 border-amber-300/40',
  Advanced: 'bg-rose-400/15 text-rose-200 border-rose-300/40',
}

export const gameById = (id) => GAMES.find((g) => g.id === id)
