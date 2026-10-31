import type { Choice, Line } from './types'

/**
 * All dialogue, keyed by level. Each line can vary by age mode:
 * Little Sprouts = very short and warm, Gardener = moderate, Seeker = moderate + a little more depth.
 * Sarathi's lines are his own words; the only scripture quoted in the game is Gita 2.47 (at the end).
 */

export const LEVEL0 = {
  opening: [
    {
      id: 'l0.narrator.1',
      speaker: 'narrator',
      text: {
        default: 'Vrindagram. The fields have been dry for a long, long time. Nobody plants anymore.',
        sprouts: 'This is Vrindagram. The fields are dry and sleepy.',
      },
    },
  ] satisfies Line[],

  tulsi: [
    { id: 'l0.tulsi.1', speaker: 'tulsi', text: { default: 'Mitra, child. Up so early? There is nothing to do. Nothing grows anymore.', sprouts: 'Hello, little Mitra. Nothing grows here anymore.' } },
    { id: 'l0.mitra.1', speaker: 'mitra', text: { default: 'Grandmother, can I try? There must be something left to plant.', sprouts: 'Can I try, Grandmother?' } },
    { id: 'l0.tulsi.2', speaker: 'tulsi', text: { default: 'This is the last handful from the old jar. Plant them if you like. They won\'t grow. Nothing grows anymore.', sprouts: 'Here are my last seeds. Plant them if you like. They won\'t grow.' } },
    { id: 'l0.tulsi.3', speaker: 'tulsi', text: { default: 'Take my old watering can too. It leaks a little, like me.', sprouts: 'And take my watering can!' } },
  ] satisfies Line[],

  sarathiIntro: [
    { id: 'l0.sarathi.1', speaker: 'sarathi', text: { default: 'Ah, a morning visitor. You carry seeds like they might break. Good. They might.', sprouts: 'Hello, Mitra! Those seeds look special.' } },
    { id: 'l0.mitra.2', speaker: 'mitra', text: { default: 'Grandmother says they won\'t grow. But I want to grow enough to save the whole village!', sprouts: 'I want to grow lots of fruit and save the village!' } },
    { id: 'l0.sarathi.2', speaker: 'sarathi', text: { default: 'A big wish. I could walk with you for a while, if you like. I am called Sarathi. I used to drive chariots; now I mostly drive monkeys.', sprouts: 'I\'m Sarathi. Can I come with you?', seeker: 'A big wish. I could walk with you for a while. I am called Sarathi. Long ago I drove a chariot for a friend who had lost his courage. Now I mostly drive monkeys.' } },
    { id: 'l0.kapi.1', speaker: 'kapi', text: { default: '*chatters and swings off the fence*', sprouts: 'Ooh ooh! 🐒' } },
    { id: 'l0.sarathi.3', speaker: 'sarathi', text: { default: 'That is Kapi. He has opinions about everything. I will come on one condition.', sprouts: 'This is Kapi! I\'ll come with you if you make one promise.' } },
  ] satisfies Line[],

  promise: {
    prompt: { id: 'l0.sarathi.4', speaker: 'sarathi', text: { default: 'Promise to listen, not just to win.', sprouts: 'Promise to listen, not just to win?' } } satisfies Line,
    choices: [
      { id: 'promise', label: { default: 'I promise.', sprouts: 'I promise! 🤞' }, flag: 'promised' },
      { id: 'why', label: { default: 'Why? Isn\'t winning the point?', sprouts: 'Why?' } },
    ] satisfies Choice[],
    why: [
      { id: 'l0.sarathi.5', speaker: 'sarathi', text: { default: 'Winning is a fine visitor. A poor master. Listen, and you will see what I mean.', sprouts: 'Because listening helps us grow too.' } },
    ] satisfies Line[],
    after: [
      { id: 'l0.sarathi.6', speaker: 'sarathi', text: { default: 'Then let\'s begin. The field is waiting, even if it doesn\'t look like it.', sprouts: 'Yay! Let\'s go to the field!' } },
    ] satisfies Line[],
  },

  goal: [{ id: 'l0.narrator.2', speaker: 'narrator', text: { default: 'Grow 100 fruit to save Vrindagram.', sprouts: 'Let\'s grow 100 fruit for the village!' } }] satisfies Line[],
}

export const LEVEL1 = {
  start: [
    { id: 'l1.sarathi.1', speaker: 'sarathi', text: { default: 'Nine seeds, nine plots. Plant them, water them. The well is by the field when your can runs dry.', sprouts: 'Tap a plot to plant a seed. Then give it water!' } },
  ] satisfies Line[],

  complaint: [
    { id: 'l1.mitra.1', speaker: 'mitra', text: { default: 'Some of them came up, and some didn\'t. I watered them all the same!', sprouts: 'Some seeds didn\'t wake up! I watered them all!' } },
    { id: 'l1.sarathi.2', speaker: 'sarathi', text: { default: 'Then you did your part. Whether the seed wakes up is the seed\'s business, and the sun\'s, and the rain\'s.', sprouts: 'You did your part! Waking up is the seed\'s job.' } },
  ] satisfies Line[],

  kapiDig: { id: 'l1.thought.kapi', speaker: 'thought', text: { default: 'Kapi is digging up a seed to see if it\'s growing!', sprouts: 'Oh no! Kapi is digging!' } } satisfies Line,
  kapiCalled: [{ id: 'l1.sarathi.kapi1', speaker: 'sarathi', text: { default: 'Patience, little one. Checking a seed every minute doesn\'t make it grow faster. Kapi included.', sprouts: 'Good job! Seeds need time.' } }] satisfies Line[],
  kapiDamaged: [{ id: 'l1.sarathi.kapi2', speaker: 'sarathi', text: { default: 'He dug it up to see if it was growing. Now it never will. Worry does that to seeds, too.', sprouts: 'Oops, Kapi hurt the seed. That\'s okay.' } }] satisfies Line[],

  stubborn: {
    prompt: { id: 'l1.thought.stubborn', speaker: 'thought', text: { default: 'This one has had water three times and still nothing. What should I do?', sprouts: 'This seed still won\'t wake up. What now?', seeker: 'Three waterings, and still bare earth. Is it wasted effort, or is effort never wasted?' } } satisfies Line,
    choices: [
      { id: 'keep', label: { default: 'Keep watering it anyway.', sprouts: 'Keep giving it water! 💧' }, heart: 'keepTending' },
      { id: 'skip', label: { default: 'Leave it be for now.', sprouts: 'Let it rest.' } },
      { id: 'rip', label: { default: 'Rip it out. It\'s useless.', sprouts: 'Pull it out!' }, heart: 'ripOutPlot' },
    ] satisfies Choice[],
    keep: [{ id: 'l1.sarathi.keep', speaker: 'sarathi', text: { default: 'You water it knowing it may never answer. That is a rare kind of strength.', sprouts: 'So kind! Good job, Mitra.' } }] satisfies Line[],
    skip: [{ id: 'l1.sarathi.skip', speaker: 'sarathi', text: { default: 'Resting is not quitting. The ground will remember.', sprouts: 'That\'s okay. Seeds can rest.' } }] satisfies Line[],
    rip: [{ id: 'l1.sarathi.rip', speaker: 'sarathi', text: { default: 'Hmm. Frustration pulls hard, doesn\'t it? The seed never saw it coming.', sprouts: 'Oh. Maybe next time we can be gentle.' } }] satisfies Line[],
  },

  kidsJoin: [
    { id: 'l1.meena.1', speaker: 'meena', text: { default: 'Mitra! We saw you watering, even the bare ones. Can we help?', sprouts: 'Mitra! Can we help too?' } },
    { id: 'l1.ravi.1', speaker: 'ravi', text: { default: 'We found tiny cans! We\'ll do exactly what you do.', sprouts: 'We have tiny cans!' } },
  ] satisfies Line[],

  exit: [
    { id: 'l1.sarathi.exit', speaker: 'sarathi', text: { default: 'Good. Tomorrow will test you.', sprouts: 'Good job today! Tomorrow will be windy.' } },
  ] satisfies Line[],
}
