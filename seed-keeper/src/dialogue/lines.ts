import type { Line } from './types'

/**
 * All dialogue for the one-day story. Every line has a version per level (age mode):
 * Little Sprouts (young kids) = very short, warm sentences; Gardener (teens) = real choices;
 * Seeker (adults) = adds inner thoughts, Arjuna's story and a journal question.
 * The game has one message, Bhagavad Gita 2.47, shown at the end.
 */

export const STORY = {
  intro: [
    {
      id: 'intro.guide',
      speaker: 'sarathi',
      text: {
        default: 'Tap a plot to plant a seed; it gets watered too. If a seedling doesn\'t come up, water it again. Plant as many as you can.',
        sprouts: 'Tap a brown plot to plant a seed! 🌱 If it\'s sleepy, give it more water! 💧',
      },
    },
  ] satisfies Line[],

  bare: [
    { id: 'bare.guide', speaker: 'sarathi', text: { default: 'Some seeds come up and some don\'t. That part was never yours. Just keep planting.', sprouts: 'Some seeds are sleepy. That\'s okay! Keep planting!' } },
  ] satisfies Line[],

  storm: [
    { id: 'storm.guide', speaker: 'sarathi', text: { default: 'Here comes a storm. Nothing you do can stop it. Stand with me and watch.', sprouts: 'Here comes a big wind! Let\'s stand together and watch. 🍃' } },
  ] satisfies Line[],

  afterStorm: [
    { id: 'after.thought', speaker: 'thought', text: { default: 'Half of them are gone. All that work…', sprouts: 'Oh no, the wind knocked half the plants down!', seeker: 'Half of them are gone, after all that work. Was it wasted?' } },
    { id: 'after.guide', speaker: 'sarathi', text: { default: 'The storm took the plants, not the work you did. Your right is to the work, never to its fruits. Now, replant what you can.', sprouts: 'It\'s not your fault! Your job is the planting. Let\'s plant new ones! 🌱' } },
  ] satisfies Line[],

  reveal: [
    { id: 'reveal.guide.1', speaker: 'sarathi', text: { default: 'You kept watching the fruit. I was counting something else.', sprouts: 'You counted fruit. I counted something better!' } },
    { id: 'reveal.guide.2', speaker: 'sarathi', text: { default: 'Every seed you planted, every time you watered one that didn\'t come up, every plant you replanted in the rain.', sprouts: 'Every seed you planted. Every time you helped. 💛' } },
  ] satisfies Line[],

  verseIntro: [
    { id: 'verse.guide', speaker: 'sarathi', text: { default: 'Here is the one thing I hope you remember.', sprouts: 'Here\'s something special to remember:' } },
  ] satisfies Line[],

  endings: {
    livingGarden: { id: 'end.high', speaker: 'sarathi', text: { default: 'You worked like the fruit didn\'t matter, and look what grew.', sprouts: 'You did your best, and look what grew! 🌻' } } satisfies Line,
    newShoots: { id: 'end.mid', speaker: 'sarathi', text: { default: 'You stumbled, then kept going. That\'s all anyone can do.', sprouts: 'You kept trying. That\'s wonderful!' } } satisfies Line,
    firstSeed: { id: 'end.low', speaker: 'sarathi', text: { default: 'The work isn\'t finished, and that\'s a gift. Plant again tomorrow.', sprouts: 'Tomorrow we can plant again! 🌱' } } satisfies Line,
  },
}

/** A short reflection for Gardener, and a journal question for Seeker, shown on the end screen. */
export const REFLECTION = {
  gardener: 'When did you last quit something because the result wasn\'t guaranteed?',
  seeker: 'What would you do even if no one rewarded you for it?',
}

/**
 * Bhagavad Gita 2.47, the game's one message, shown on every screen.
 * A close, word-for-word translation of: karmaṇy evādhikāras te (your right is to action alone) /
 * mā phaleṣu kadācana (never to its fruits) / mā karma-phala-hetur bhūr (let not the fruits of action be
 * your motive) / mā te saṅgo 'stv akarmaṇi (nor let your attachment be to inaction).
 */
export const VERSE = {
  english: 'You have a right to your actions alone, but never to their fruits. Let not the fruits of action be your motive, nor let yourself be attached to inaction.',
  transliteration: 'karmaṇy evādhikāras te mā phaleṣu kadācana\nmā karma-phala-hetur bhūr mā te saṅgo \'stv akarmaṇi',
  reference: 'Bhagavad Gita 2.47',
  sprouts: 'Do your best, then let it go!',
  context: 'Spoken by Krishna to his friend Arjuna on the eve of a great battle. Arjuna, frozen by fear of the outcome, wanted to lay down his bow. Krishna, serving as his charioteer, reminded him that our part is the action itself, done sincerely, not the result.',
}
