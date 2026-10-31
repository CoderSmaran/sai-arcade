import type { Choice, Line } from './types'

/**
 * All dialogue for the one-day story. Every line has a version per level (age mode):
 * Little Sprouts (young kids) = very short, warm sentences; Gardener (teens) = real choices;
 * Seeker (adults) = adds inner thoughts, Arjuna's story and a journal question.
 * The game has one message, Bhagavad Gita 2.47, shown at the end.
 */

export const STORY = {
  intro: [
    {
      id: 'intro.guide.1',
      speaker: 'sarathi',
      text: {
        default: 'This field has been dry for a long time. Here are some seeds and a watering can. Plant them, water them, and let\'s see what grows.',
        sprouts: 'Hi! Let\'s grow a garden! 🌱',
        seeker: 'Long ago I drove a chariot for a friend who froze, afraid of what his actions would bring. Today, let\'s simply garden. Here are seeds and a watering can.',
      },
    },
    {
      id: 'intro.guide.2',
      speaker: 'sarathi',
      text: {
        default: 'Try to grow 20 fruit. The well is by the field when your can runs dry.',
        sprouts: 'Tap a brown plot to plant a seed. Then give it water! 💧',
      },
    },
  ] satisfies Line[],

  bare: [
    { id: 'bare.you', speaker: 'mitra', text: { default: 'Some came up and some didn\'t. I watered them all the same!', sprouts: 'Some seeds are still sleeping!' } },
    { id: 'bare.guide', speaker: 'sarathi', text: { default: 'Then you did your part. Whether a seed wakes up is not yours to decide.', sprouts: 'You did your part! Do your best, then let it go!' } },
  ] satisfies Line[],

  storm: [
    { id: 'storm.guide', speaker: 'sarathi', text: { default: 'A storm is coming! Cover the little seedlings and tie up the tall plants. Quickly!', sprouts: 'Whoosh! A big wind! Let\'s help the plants! 🍃' } },
  ] satisfies Line[],

  afterStorm: [
    { id: 'after.thought', speaker: 'thought', text: { default: 'Half of it is gone. What\'s the point? I did everything right.', sprouts: 'Oh no, the plants are all droopy. 😢', seeker: 'Half of it is gone, after everything I did right. Maybe trying was the mistake.' } },
    { id: 'after.guide', speaker: 'sarathi', text: { default: 'The storm took the fruit. It couldn\'t take the work you did, or who you became doing it.', sprouts: 'The wind wasn\'t your fault. You can help them again!' } },
  ] satisfies Line[],

  choice: {
    prompt: { id: 'choice.guide', speaker: 'sarathi', text: { default: 'So. What will you do now?', sprouts: 'What do you want to do?' } } satisfies Line,
    choices: [
      { id: 'replant', label: { default: 'Get up and replant.', sprouts: 'Help the plants again! 🌱' }, heart: 'replantAfterStorm' },
      { id: 'leave', label: { default: 'Walk away. It\'s pointless.' }, heart: 'walkAwayAfterStorm' },
    ] satisfies Choice[],
    /** Little Sprouts never fail: their second option is just a rest, with no effect on the score. */
    kidsChoices: [
      { id: 'replant', label: 'Help the plants again! 🌱', heart: 'replantAfterStorm' },
      { id: 'rest', label: 'Rest a little first' },
    ] satisfies Choice[],
    again: { id: 'choice.again', speaker: 'sarathi', text: { default: 'Take your time. The seeds are patient. Ready?', sprouts: 'That\'s okay! Ready now?' } } satisfies Line,
  },

  walkedAway: [
    { id: 'away.girl', speaker: 'meena', text: { default: 'Come on, we can still save some! Even if it\'s just us two.' } },
    { id: 'away.thought', speaker: 'thought', text: { default: 'They\'re still out there trying… because of what I started.' } },
  ] satisfies Line[],

  replant: [
    { id: 'replant.guide', speaker: 'sarathi', text: { default: 'Then let\'s plant again. Together.', sprouts: 'Yay! Let\'s do it together!' } },
  ] satisfies Line[],

  short: [
    { id: 'short.thought', speaker: 'thought', text: { default: 'It\'s not 20. After everything, I didn\'t make it.', sprouts: 'I didn\'t get 20. 😞' } },
  ] satisfies Line[],

  reveal: [
    { id: 'reveal.guide.1', speaker: 'sarathi', text: { default: 'May I?', sprouts: 'Can I show you something?' } },
    { id: 'reveal.guide.2', speaker: 'sarathi', text: { default: 'You kept counting fruit. I was counting something else.', sprouts: 'You counted fruit. I counted your kind heart! 💛' } },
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

/** Bhagavad Gita 2.47: the game's one message, shown at the end and formatted per level. */
export const VERSE = {
  english: 'You have a right to your actions, but never to their fruits. Do not let the results be your motive, and do not cling to doing nothing either.',
  transliteration: 'karmaṇy evādhikāras te mā phaleṣu kadācana\nmā karma-phala-hetur bhūr mā te saṅgo \'stv akarmaṇi',
  reference: 'Bhagavad Gita 2.47',
  sprouts: 'Do your best, then let it go!',
  context: 'Spoken by Krishna to his friend Arjuna on the eve of a great battle. Arjuna, frozen by fear of the outcome, wanted to lay down his bow. Krishna, serving as his charioteer, reminded him that our part is the action itself, done sincerely, not the result.',
}
