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
    { id: 'l0.tulsi.1', speaker: 'tulsi', text: { default: 'Child. Up so early? There is nothing to do. Nothing grows anymore.', sprouts: 'Hello, little one. Nothing grows here anymore.' } },
    { id: 'l0.mitra.1', speaker: 'mitra', text: { default: 'Grandmother, can I try? There must be something left to plant.', sprouts: 'Can I try, Grandmother?' } },
    { id: 'l0.tulsi.2', speaker: 'tulsi', text: { default: 'This is the last handful from the old jar. Plant them if you like. They won\'t grow. Nothing grows anymore.', sprouts: 'Here are my last seeds. Plant them if you like. They won\'t grow.' } },
    { id: 'l0.tulsi.3', speaker: 'tulsi', text: { default: 'Take my old watering can too. It leaks a little, like me.', sprouts: 'And take my watering can!' } },
  ] satisfies Line[],

  sarathiIntro: [
    { id: 'l0.sarathi.1', speaker: 'sarathi', text: { default: 'Ah, a morning visitor. You carry seeds like they might break. Good. They might.', sprouts: 'Hello, little one! Those seeds look special.' } },
    { id: 'l0.mitra.2', speaker: 'mitra', text: { default: 'Grandmother says they won\'t grow. But I want to grow enough to save the whole village!', sprouts: 'I want to grow lots of fruit and save the village!' } },
    { id: 'l0.sarathi.2', speaker: 'sarathi', text: { default: 'A big wish. I could walk with you for a while, if you like. I used to drive chariots; now I mostly drive monkeys.', sprouts: 'I\'m a guide. Can I come with you?', seeker: 'A big wish. I could walk with you for a while. Long ago I drove a chariot for a friend who had lost his courage. Now I mostly drive monkeys.' } },
    { id: 'l0.kapi.1', speaker: 'kapi', text: { default: '*chatters and swings off the fence*', sprouts: 'Ooh ooh! 🐒' } },
    { id: 'l0.sarathi.3', speaker: 'sarathi', text: { default: 'That is my monkey. He has opinions about everything. I will come on one condition.', sprouts: 'This is my monkey friend! I\'ll come with you if you make one promise.' } },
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

  kapiDig: { id: 'l1.thought.kapi', speaker: 'thought', text: { default: 'The monkey is digging up a seed to see if it\'s growing!', sprouts: 'Oh no! The monkey is digging!' } } satisfies Line,
  kapiCalled: [{ id: 'l1.sarathi.kapi1', speaker: 'sarathi', text: { default: 'Patience, little one. Checking a seed every minute doesn\'t make it grow faster. Monkeys included.', sprouts: 'Good job! Seeds need time.' } }] satisfies Line[],
  kapiDamaged: [{ id: 'l1.sarathi.kapi2', speaker: 'sarathi', text: { default: 'He dug it up to see if it was growing. Now it never will. Worry does that to seeds, too.', sprouts: 'Oops, the monkey hurt the seed. That\'s okay.' } }] satisfies Line[],

  stubborn: {
    prompt: { id: 'l1.thought.stubborn', speaker: 'thought', text: { default: 'This one has had water three times and still nothing. What should I do?', sprouts: 'This seed still won\'t wake up. What now?', seeker: 'Three waterings, and still bare earth. Is it wasted effort, or is effort never wasted?' } } satisfies Line,
    choices: [
      { id: 'keep', label: { default: 'Keep watering it anyway.', sprouts: 'Keep giving it water! 💧' }, heart: 'keepTending' },
      { id: 'skip', label: { default: 'Leave it be for now.', sprouts: 'Let it rest.' } },
      { id: 'rip', label: { default: 'Rip it out. It\'s useless.', sprouts: 'Pull it out!' }, heart: 'ripOutPlot' },
    ] satisfies Choice[],
    keep: [{ id: 'l1.sarathi.keep', speaker: 'sarathi', text: { default: 'You water it knowing it may never answer. That is a rare kind of strength.', sprouts: 'So kind! Good job!' } }] satisfies Line[],
    skip: [{ id: 'l1.sarathi.skip', speaker: 'sarathi', text: { default: 'Resting is not quitting. The ground will remember.', sprouts: 'That\'s okay. Seeds can rest.' } }] satisfies Line[],
    rip: [{ id: 'l1.sarathi.rip', speaker: 'sarathi', text: { default: 'Hmm. Frustration pulls hard, doesn\'t it? The seed never saw it coming.', sprouts: 'Oh. Maybe next time we can be gentle.' } }] satisfies Line[],
  },

  kidsJoin: [
    { id: 'l1.meena.1', speaker: 'meena', text: { default: 'Hey! We saw you watering, even the bare ones. Can we help?', sprouts: 'Hi! Can we help too?' } },
    { id: 'l1.ravi.1', speaker: 'ravi', text: { default: 'We found tiny cans! We\'ll do exactly what you do.', sprouts: 'We have tiny cans!' } },
  ] satisfies Line[],

  exit: [
    { id: 'l1.sarathi.exit', speaker: 'sarathi', text: { default: 'Good. Tomorrow will test you.', sprouts: 'Good job today! Tomorrow will be windy.' } },
  ] satisfies Line[],
}

export const LEVEL2 = {
  start: [
    { id: 'l2.sarathi.1', speaker: 'sarathi', text: { default: 'Here it comes. Tie the tall stems, cover the little ones, dig channels so the water can run off. Quickly now.', sprouts: 'Whoosh, a big wind! Let\'s help the plants!' } },
  ] satisfies Line[],
  despair: [
    { id: 'l2.thought.1', speaker: 'thought', text: { default: 'What\'s the point? I did everything right.', sprouts: 'I tried so hard. 😢', seeker: 'What\'s the point? I did everything right, and still it\'s gone. Maybe trying was the mistake.' } },
    { id: 'l2.tulsi.1', speaker: 'tulsi', text: { default: 'Better to stop now, child, before it hurts more. I told you. Nothing grows here.', sprouts: 'Oh dear. Maybe we should stop.' } },
  ] satisfies Line[],
  sarathiSits: [
    { id: 'l2.sarathi.2', speaker: 'sarathi', text: { default: 'Mind if I sit? The mud is warmer than it looks.', sprouts: 'Can I sit with you?' } },
    { id: 'l2.sarathi.3', speaker: 'sarathi', text: { default: 'Tell me something. Did you love the watering?', sprouts: 'Did you like watering the plants?' } },
  ] satisfies Line[],
  /** Captions for the flashback, chosen from what the player actually did in Level 1. */
  flashback: {
    tendBare: { default: 'You watered a bare plot again and again, with nothing to show for it.', sprouts: 'You gave water to a sleepy seed!' },
    kapi: { default: 'You called the monkey back before he hurt a seed.', sprouts: 'You helped the monkey be gentle!' },
    sprout: { default: 'Your first sprout pushed up through the dry earth.', sprouts: 'Your first sprout popped up! 🌱' },
    plant: { default: 'You planted seeds Grandmother said would never grow.', sprouts: 'You planted the seeds!' },
    water: { default: 'You carried water from the well, again and again.', sprouts: 'You carried lots of water!' },
    weed: { default: 'You knelt and pulled the weeds by hand.', sprouts: 'You pulled the weeds!' },
    help: { default: 'You tied up the stems against the wind.', sprouts: 'You helped the plants stand up!' },
  } as const,
  afterFlashback: [
    { id: 'l2.sarathi.4', speaker: 'sarathi', text: { default: 'The storm took the fruit. It couldn\'t take the work you did, or who you became doing it.', sprouts: 'The wind took some fruit. But it can\'t take your kindness!' } },
  ] satisfies Line[],
  choice: {
    prompt: { id: 'l2.sarathi.5', speaker: 'sarathi', text: { default: 'So. What will you do now?', sprouts: 'What do you want to do?' } } satisfies Line,
    choices: [
      { id: 'replant', label: { default: 'Get up and replant.', sprouts: 'Help the plants again! 🌱' }, heart: 'replantAfterStorm' },
      { id: 'wait', label: { default: 'I need a moment.', sprouts: 'Sit a little longer.' } },
      { id: 'leave', label: { default: 'Walk away. It\'s pointless.', sprouts: 'Go home.' }, heart: 'walkAwayAfterStorm' },
    ] satisfies Choice[],
    again: { id: 'l2.sarathi.6', speaker: 'sarathi', text: { default: 'Take all the time you need. The seeds are patient. So am I. What will you do?', sprouts: 'That\'s okay. Ready now?' } } satisfies Line,
  },
  night: [
    { id: 'l2.meena.1', speaker: 'meena', text: { default: 'Hold the cloth over it! This one is still alive!', sprouts: 'Look! This little plant is still okay!' } },
    { id: 'l2.ravi.1', speaker: 'ravi', text: { default: 'Our friend would want us to save it. They didn\'t give up on the bare ones.', sprouts: 'Let\'s keep it safe, like our friend did!' } },
    { id: 'l2.thought.2', speaker: 'thought', text: { default: 'They\'re out there in the rain… because of me.', sprouts: 'The children are still helping!' } },
  ] satisfies Line[],
  replantGo: [
    { id: 'l2.meena.2', speaker: 'meena', text: { default: 'You came back! We\'ll replant with you!', sprouts: 'Yay! Let\'s do it together!' } },
  ] satisfies Line[],
  rainbow: [
    { id: 'l2.sarathi.7', speaker: 'sarathi', text: { default: 'Notice: you\'re smiling, and the counter hasn\'t moved.', sprouts: 'Look, a rainbow! And you\'re smiling! 🌈' } },
  ] satisfies Line[],
}

export const LEVEL3 = {
  start: [
    { id: 'l3.thought.1', speaker: 'thought', text: { default: 'The garden is coming back. Slowly, but it\'s coming back.', sprouts: 'The garden is growing again! 🌱' } },
  ] satisfies Line[],
  arrive: [
    { id: 'l3.dhanpal.1', speaker: 'dhanpal', text: { default: 'Ho there, little farmer! Merchant of marvels, at your service. Look at this fruit. Gold! Shining, perfect gold!', sprouts: 'Hello! Look at my magic candy fruit! ✨' } },
    { id: 'l3.thought.2', speaker: 'thought', text: { default: 'The monkey has gone completely wild for the gold. The guide isn\'t saying anything. He\'s just… watching.', sprouts: 'The monkey loves the shiny fruit! The guide is quiet.' } },
  ] satisfies Line[],
  offer: { id: 'l3.dhanpal.2', speaker: 'dhanpal', text: { default: 'Carry my crates to the next town this afternoon, and I\'ll give you eighty golden fruit. Eighty! Your little counter would nearly burst.', sprouts: 'Help me carry boxes this afternoon, and I\'ll give you lots of magic candy fruit!' } } satisfies Line,
  innerThought: [
    { id: 'l3.thought.seeker', speaker: 'thought', text: { default: 'Eighty fruit. Almost all of it, in one afternoon. But the garden would be alone, and the children with it. Who am I growing this for?' } },
  ] satisfies Line[],
  choices: [
    { id: 'take', label: { default: 'Take the deal. Eighty fruit!', sprouts: 'Yes! Candy fruit!' }, heart: 'takeMerchantDeal' },
    { id: 'decline', label: { default: 'Thank you, but my garden needs me.', sprouts: 'No thank you. My plants need me.' }, heart: 'declineMerchant' },
    { id: 'invite', label: { default: 'Why not plant with us instead?', sprouts: 'Want to plant with us?' }, heart: 'inviteMerchant' },
  ] satisfies Choice[],
  took: [
    { id: 'l3.narrator.took', speaker: 'narrator', text: { default: 'That afternoon, you carried crates down the long road. The garden waited alone.', sprouts: 'You carried boxes all afternoon…' } },
  ] satisfies Line[],
  hollow: [
    { id: 'l3.thought.hollow', speaker: 'thought', text: { default: 'The plants have wilted… and the golden fruit is light as air.', sprouts: 'Oh no, the plants are droopy!' } },
    { id: 'l3.dhanpal.hollow', speaker: 'dhanpal', text: { default: 'Ah. You noticed. Painted wood, hollow inside. I\'ve been selling them so long I forgot they were empty.', sprouts: 'Oops. My fruit is just painted wood.' } },
    { id: 'l3.sarathi.second', speaker: 'sarathi', text: { default: 'The day isn\'t over. Wilted isn\'t dead. Would you like to try again?', sprouts: 'It\'s okay! Let\'s give the plants water.' } },
  ] satisfies Line[],
  declined: [
    { id: 'l3.dhanpal.declined', speaker: 'dhanpal', text: { default: 'Hmph. Suit yourself, little farmer. Strange child. Strange village.', sprouts: 'Oh! Okay then. Goodbye!' } },
  ] satisfies Line[],
  invited: [
    { id: 'l3.dhanpal.invited1', speaker: 'dhanpal', text: { default: 'Plant? Me? …I was a farmer once, you know. Before the dry years. I gave up and started selling shine instead.', sprouts: 'Plant? I used to be a farmer! A long time ago.' } },
    { id: 'l3.dhanpal.invited2', speaker: 'dhanpal', text: { default: 'Hand me a seed, child. My hands still remember.', sprouts: 'Let\'s plant together!' } },
  ] satisfies Line[],
  tulsi: [
    { id: 'l3.tulsi.1', speaker: 'tulsi', text: { default: 'Child. I was wrong to say nothing grows. I kept a second jar hidden, in case I ever believed again.', sprouts: 'Child, I found more seeds! Let\'s plant them together.' } },
    { id: 'l3.tulsi.2', speaker: 'tulsi', text: { default: 'Come. Let\'s plant them together. My knees are old, but they still bend.', sprouts: 'Come on!' } },
  ] satisfies Line[],
  villagers: [
    { id: 'l3.villager.1', speaker: 'villager', text: { default: 'Look, the old fields! If the children can plant after a storm like that, so can we.', sprouts: 'We want to help too!' } },
  ] satisfies Line[],
  end: [
    { id: 'l3.sarathi.end', speaker: 'sarathi', text: { default: 'Look how many hands are in the soil now. Tomorrow, we celebrate.', sprouts: 'So many helpers! Tomorrow is a party! 🎉' } },
  ] satisfies Line[],
}

export const LEVEL4 = {
  start: [
    { id: 'l4.sarathi.1', speaker: 'sarathi', text: { default: 'The harvest festival. Pick what has grown, and hand the baskets around.', sprouts: 'Party time! Let\'s pick the fruit! 🍎' } },
  ] satisfies Line[],
  short: [
    { id: 'l4.thought.1', speaker: 'thought', text: { default: 'Even after everything… it\'s not one hundred. I didn\'t save the village.', sprouts: 'It\'s not 100. I didn\'t make it. 😞' } },
  ] satisfies Line[],
  reveal: [
    { id: 'l4.sarathi.2', speaker: 'sarathi', text: { default: 'May I?', sprouts: 'Can I show you something?' } },
    { id: 'l4.sarathi.3', speaker: 'sarathi', text: { default: 'You kept counting fruit. I was counting something else.', sprouts: 'You counted fruit. I counted your kind heart! 💛' } },
  ] satisfies Line[],
  verseIntro: [
    { id: 'l4.sarathi.verse', speaker: 'sarathi', text: { default: 'Long ago, I said this to a friend who had lost his courage. Now I say it to you.', sprouts: 'Here is something special to remember.' } },
  ] satisfies Line[],
  endings: {
    livingGarden: { id: 'l4.end.high', speaker: 'sarathi', text: { default: 'You worked like the fruit didn\'t matter, and look what grew.', sprouts: 'You did your best, and look what grew! 🌻' } } satisfies Line,
    newShoots: { id: 'l4.end.mid', speaker: 'sarathi', text: { default: 'You stumbled, then kept going. That\'s all anyone can do.', sprouts: 'You kept trying. That\'s wonderful!' } } satisfies Line,
    firstSeed: { id: 'l4.end.low', speaker: 'sarathi', text: { default: 'The work isn\'t finished, and that\'s a gift. Plant again tomorrow.', sprouts: 'Tomorrow we can plant again! 🌱' } } satisfies Line,
  },
  farewell: [
    { id: 'l4.sarathi.bye', speaker: 'sarathi', text: { default: 'My road goes on from here. Yours goes on from here, too.', sprouts: 'Goodbye, little one! Keep growing!' } },
  ] satisfies Line[],
  handSeeds: [
    { id: 'l4.mitra.seeds', speaker: 'mitra', text: { default: 'Here. These are yours to plant. Don\'t worry about what grows. Just keep planting.', sprouts: 'Here are some seeds for you! Do your best!' } },
  ] satisfies Line[],
}

/** Bhagavad Gita 2.47: the one verse quoted as scripture, shown at the end, formatted per age mode. */
export const VERSE = {
  english: 'You have a right to your actions, but never to their fruits. Do not let the results be your motive, and do not cling to doing nothing either.',
  transliteration: 'karmaṇy evādhikāras te mā phaleṣu kadācana\nmā karma-phala-hetur bhūr mā te saṅgo \'stv akarmaṇi',
  reference: 'Bhagavad Gita 2.47',
  sprouts: 'Do your best, then let it go!',
  context: 'Spoken by Krishna to Arjuna, his friend, on the eve of a great battle. Arjuna, frozen by fear of the outcome, wanted to lay down his bow. Krishna, serving as his charioteer, reminded him that our part is the action itself, done sincerely, not the result.',
}

/**
 * Verses from the Bhagavad Gita shown on each level's title card. These follow standard English
 * translations (close to Swami Sivananda's widely published rendering), with chapter and verse.
 */
export const GITA_QUOTES: Record<number, { text: string; ref: string }> = {
  0: {
    text: 'Let a man lift himself by his own Self alone; let him not lower himself. For this self alone is the friend of oneself, and this self alone is the enemy of oneself.',
    ref: 'Bhagavad Gita 6.5',
  },
  1: {
    text: 'Perform action, O Arjuna, being steadfast in yoga, abandoning attachment and balanced in success and failure. Evenness of mind is called yoga.',
    ref: 'Bhagavad Gita 2.48',
  },
  2: {
    text: 'The contacts of the senses with their objects, which cause heat and cold, pleasure and pain, come and go; they are impermanent. Endure them bravely, O Arjuna.',
    ref: 'Bhagavad Gita 2.14',
  },
  3: {
    text: 'That man attains peace who, abandoning all desires, moves about without longing, without the sense of "mine" and without egoism.',
    ref: 'Bhagavad Gita 2.71',
  },
  4: {
    text: 'In this path no effort is ever lost, and no harm is done. Even a little of this practice protects one from great fear.',
    ref: 'Bhagavad Gita 2.40',
  },
}
