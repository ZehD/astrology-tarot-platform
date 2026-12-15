/**
 * A 78-card tarot deck: 22 major arcana and 56 minor arcana in four suits.
 * The keywords are short original text written for this project.
 */

export type Suit = 'major' | 'wands' | 'cups' | 'swords' | 'pentacles';

export interface TarotCard {
  /** Position in the unshuffled deck, 0-77. */
  index: number;
  id: string;
  name: string;
  suit: Suit;
  /** 0-21 for the major arcana, 1-14 (Ace to King) for the minor arcana. */
  number: number;
  upright: readonly string[];
  reversed: readonly string[];
}

type Keywords = readonly [upright: string, reversed: string];

const MAJOR_ARCANA: readonly (readonly [name: string, ...Keywords])[] = [
  ['The Fool', 'new beginnings, spontaneity, a leap of faith', 'recklessness, hesitation, naivety'],
  ['The Magician', 'skill, willpower, resourcefulness', 'manipulation, scattered energy, untapped talent'],
  ['The High Priestess', 'intuition, inner knowing, mystery', 'secrets, ignored instincts, withdrawal'],
  ['The Empress', 'abundance, nurturing, creativity', 'dependence, smothering, creative block'],
  ['The Emperor', 'structure, authority, stability', 'rigidity, control, domination'],
  ['The Hierophant', 'tradition, guidance, shared beliefs', 'dogma, rebellion, breaking convention'],
  ['The Lovers', 'union, values, a meaningful choice', 'imbalance, misalignment, indecision'],
  ['The Chariot', 'determination, momentum, victory', 'lack of direction, aggression, stalled progress'],
  ['Strength', 'courage, patience, gentle power', 'self-doubt, impatience, raw emotion'],
  ['The Hermit', 'reflection, solitude, inner guidance', 'isolation, loneliness, avoidance'],
  ['Wheel of Fortune', 'cycles, turning points, luck', 'resistance to change, setbacks, bad timing'],
  ['Justice', 'fairness, truth, accountability', 'dishonesty, imbalance, avoiding responsibility'],
  ['The Hanged Man', 'pause, surrender, a new perspective', 'stalling, needless sacrifice, indecision'],
  ['Death', 'endings, transformation, release', 'clinging to the past, stagnation, fear of change'],
  ['Temperance', 'balance, moderation, patience', 'excess, discord, impatience'],
  ['The Devil', 'attachment, temptation, the shadow self', 'release, reclaiming power, breaking free'],
  ['The Tower', 'sudden change, upheaval, revelation', 'averted disaster, delayed change, inner turmoil'],
  ['The Star', 'hope, renewal, calm faith', 'discouragement, lost faith, disconnection'],
  ['The Moon', 'illusion, dreams, uncertainty', 'returning clarity, released fear, exposed confusion'],
  ['The Sun', 'joy, success, vitality', 'temporary gloom, overconfidence, delayed success'],
  ['Judgement', 'awakening, reckoning, a calling', 'self-criticism, doubt, ignoring the call'],
  ['The World', 'completion, wholeness, fulfillment', 'loose ends, delays, lack of closure'],
];

export const RANK_NAMES = [
  'Ace',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Page',
  'Knight',
  'Queen',
  'King',
] as const;

/** Keywords for Ace to King, in rank order. */
const MINOR_ARCANA: Record<Exclude<Suit, 'major'>, readonly Keywords[]> = {
  wands: [
    ['inspiration, a new venture, creative spark', 'delays, low motivation, a false start'],
    ['planning, future vision, decisions', 'fear of the unknown, poor planning, playing it safe'],
    ['expansion, foresight, progress', 'obstacles, delays, frustration'],
    ['celebration, home, harmony', 'shaky foundations, tension at home, transition'],
    ['competition, conflict, rivalry', 'avoiding conflict, a truce, inner struggle'],
    ['recognition, victory, confidence', 'ego, a fall from grace, lack of recognition'],
    ['defending your ground, perseverance, challenge', 'overwhelm, giving up, defensiveness'],
    ['speed, movement, swift news', 'delays, frustration, scattered energy'],
    ['resilience, persistence, a last stand', 'exhaustion, suspicion, stubbornness'],
    ['burden, responsibility, hard work', 'delegation, release, collapse under pressure'],
    ['curiosity, enthusiasm, exploration', 'hasty plans, lack of direction, impatience'],
    ['adventure, passion, bold action', 'recklessness, haste, scattered pursuits'],
    ['confidence, warmth, determination', 'jealousy, demands, insecurity'],
    ['vision, leadership, enterprise', 'impulsiveness, arrogance, impossible expectations'],
  ],
  cups: [
    ['new feelings, compassion, emotional openness', 'blocked emotions, emptiness, repressed feelings'],
    ['partnership, mutual attraction, connection', 'imbalance, broken communication, tension'],
    ['friendship, celebration, community', 'overindulgence, gossip, isolation'],
    ['apathy, contemplation, a missed offer', 'renewed interest, acceptance, new awareness'],
    ['loss, grief, regret', 'acceptance, moving on, forgiveness'],
    ['nostalgia, childhood memories, innocence', 'living in the past, rose-tinted memories, moving forward'],
    ['choices, fantasy, wishful thinking', 'clarity, focus, a sober decision'],
    ['walking away, seeking deeper meaning, withdrawal', 'fear of change, aimless drifting, staying too long'],
    ['contentment, wishes fulfilled, satisfaction', 'smugness, unmet wishes, materialism'],
    ['harmony, family, lasting happiness', 'a divided home, disconnection, misaligned values'],
    ['a creative offer, intuition, a tender message', 'emotional immaturity, creative block, insecurity'],
    ['romance, charm, following the heart', 'moodiness, unrealistic ideals, jealousy'],
    ['compassion, calm, emotional security', 'codependence, insecurity, martyrdom'],
    ['emotional balance, diplomacy, generosity', 'volatility, manipulation, coldness'],
  ],
  swords: [
    ['clarity, a breakthrough, truth', 'confusion, misinformation, clouded judgment'],
    ['stalemate, a difficult choice, denial', 'indecision, information overload, the lesser of two evils'],
    ['heartbreak, sorrow, a painful truth', 'recovery, forgiveness, releasing pain'],
    ['rest, recovery, contemplation', 'restlessness, burnout, stagnation'],
    ['conflict, a hollow victory, tension', 'reconciliation, making amends, old resentment'],
    ['transition, moving on, calmer waters', 'unfinished business, resistance to change, baggage'],
    ['strategy, stealth, deception', 'confession, conscience, getting caught'],
    ['restriction, self-imposed limits, feeling trapped', 'release, a new perspective, freedom'],
    ['anxiety, worry, sleepless nights', 'hope, reaching out, easing fears'],
    ['a painful ending, rock bottom, betrayal', 'recovery, regeneration, the worst is over'],
    ['curiosity, new ideas, vigilance', 'gossip, all talk, hasty words'],
    ['ambition, fast thinking, drive', 'impulsiveness, burnout, aggression'],
    ['independence, clear boundaries, honesty', 'coldness, bitterness, harsh judgment'],
    ['intellect, authority, truth', 'abuse of power, manipulation, cruelty'],
  ],
  pentacles: [
    ['opportunity, prosperity, new resources', 'a missed chance, poor planning, scarcity'],
    ['balance, adaptability, juggling priorities', 'overcommitment, disorganization, imbalance'],
    ['teamwork, skill, collaboration', 'disharmony, sloppy work, working alone'],
    ['security, saving, control', 'greed, possessiveness, letting go'],
    ['hardship, insecurity, feeling left out', 'recovery, help arriving, improvement'],
    ['generosity, giving and receiving, fairness', 'strings attached, debt, one-sided charity'],
    ['patience, a long-term view, investment', 'impatience, poor returns, wasted effort'],
    ['craftsmanship, diligence, mastery', 'perfectionism, lack of focus, uninspired work'],
    ['independence, luxury, self-sufficiency', 'overwork, superficiality, financial setbacks'],
    ['legacy, wealth, family security', 'financial loss, family disputes, instability'],
    ['ambition, study, practical plans', 'procrastination, slow progress, missed lessons'],
    ['reliability, routine, steady progress', 'boredom, stagnation, laziness'],
    ['practicality, nurturing, comfort', 'self-neglect, work-home imbalance, smothering'],
    ['abundance, security, discipline', 'greed, stubbornness, materialism'],
  ],
};

export const SUIT_NAMES: Record<Suit, string> = {
  major: 'Major Arcana',
  wands: 'Wands',
  cups: 'Cups',
  swords: 'Swords',
  pentacles: 'Pentacles',
};

function splitKeywords(text: string): readonly string[] {
  return text.split(',').map((k) => k.trim());
}

function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/^the /, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function buildDeck(): readonly TarotCard[] {
  const cards: TarotCard[] = [];
  MAJOR_ARCANA.forEach(([name, upright, reversed], number) => {
    cards.push({
      index: cards.length,
      id: slug(name),
      name,
      suit: 'major',
      number,
      upright: splitKeywords(upright),
      reversed: splitKeywords(reversed),
    });
  });
  for (const suit of ['wands', 'cups', 'swords', 'pentacles'] as const) {
    MINOR_ARCANA[suit].forEach(([upright, reversed], rank) => {
      const name = `${RANK_NAMES[rank]} of ${SUIT_NAMES[suit]}`;
      cards.push({
        index: cards.length,
        id: slug(name),
        name,
        suit,
        number: rank + 1,
        upright: splitKeywords(upright),
        reversed: splitKeywords(reversed),
      });
    });
  }
  return Object.freeze(cards);
}

export const DECK: readonly TarotCard[] = buildDeck();
