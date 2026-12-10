import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { LittleThingObject } from '../shared/littleThingsCatalog.ts';

export type MatchCategory =
  | 'direct'
  | 'synonym'
  | 'related'
  | 'contextual'
  | 'weak'
  | 'unrelated';

export interface EvaluationResult {
  closeness: number; // 0..100 integer
  passed: boolean; // closeness >= 70
  category: MatchCategory;
  feedback: string;
  crumbLine: string;
  engine: 'deterministic' | 'gemini_semantic';
}

export const PASSING_THRESHOLD = 70;

const STOPWORDS = new Set([
  'a',
  'an',
  'the',
  'of',
  'my',
  'our',
  'your',
  'to',
  'for',
  'in',
  'on',
  'with',
  'from',
  'and',
  'or',
  'is',
  'it',
  'its',
  'that',
  'this',
  'about',
  'feeling',
  'feel',
  'sense',
  'being',
  'having',
]);

// Conceptual neighborhood lattice so related words & synonyms work offline as well as online
const CONCEPT_THESAURUS: Record<string, string[]> = {
  childhood: ['kid', 'kids', 'young', 'youth', 'boyhood', 'girlhood', 'juvenile', 'early', 'little', 'playtime', 'recess', 'schoolyard', 'toddler', 'growing'],
  memory: ['memories', 'remember', 'remembering', 'remembrance', 'reminisce', 'reminiscence', 'past', 'nostalgia', 'nostalgic', 'keepsake', 'echo', 'echoes', 'yesteryear'],
  nostalgia: ['nostalgic', 'wistful', 'wistfulness', 'longing', 'yearning', 'bittersweet', 'sentimental', 'sentimentality', 'homesick', 'memory', 'memories', 'past', 'reminiscence'],
  comfort: ['cozy', 'cosy', 'warm', 'warmth', 'safe', 'safety', 'reassurance', 'solace', 'soothing', 'tender', 'tenderness', 'security', 'shelter', 'gentle'],
  innocence: ['pure', 'purity', 'naive', 'simple', 'carefree', 'untroubled', 'unspoiled', 'trusting', 'childlike'],
  family: ['home', 'mother', 'mom', 'father', 'dad', 'parent', 'parents', 'sibling', 'siblings', 'grandparent', 'kin', 'kinship', 'household', 'roots', 'belonging', 'togetherness'],
  belonging: ['accepted', 'home', 'roots', 'connected', 'together', 'togetherness', 'included', 'family', 'welcome'],
  love: ['affection', 'adore', 'adoration', 'devotion', 'care', 'caring', 'fondness', 'romance', 'warmth', 'heart', 'cherish', 'cherishing', 'tenderness', 'loved'],
  friendship: ['friend', 'friends', 'companion', 'companionship', 'pal', 'buddy', 'bond', 'camaraderie', 'fellowship', 'loyalty', 'trust'],
  connection: ['bond', 'bonding', 'closeness', 'intimacy', 'reach', 'together', 'relationship', 'tie', 'bridge', 'shared'],
  imagination: ['imagine', 'imaginative', 'creative', 'creativity', 'fantasy', 'daydream', 'daydreaming', 'dream', 'dreaming', 'pretend', 'makebelieve', 'wonder', 'invention'],
  adventure: ['explore', 'exploration', 'voyage', 'journey', 'quest', 'wanderlust', 'curious', 'curiosity', 'discovery', 'expedition'],
  growing: ['grow', 'growth', 'maturing', 'maturity', 'adult', 'adulthood', 'older', 'outgrow', 'outgrowing', 'transition', 'change', 'changing', 'moving'],
  time: ['hours', 'years', 'aging', 'fleeting', 'moment', 'moments', 'clock', 'tick', 'impermanence', 'seasons', 'history', 'legacy', 'mortality', 'era'],
  freedom: ['free', 'liberate', 'liberation', 'release', 'releasing', 'unleash', 'escape', 'open', 'independence', 'independent', 'autonomy', 'unburden', 'let'],
  letting: ['let', 'release', 'forgive', 'forgiveness', 'accept', 'acceptance', 'surrender', 'leave', 'move', 'clean', 'fresh'],
  care: ['caring', 'nurture', 'nurturing', 'kindness', 'thoughtful', 'thoughtfulness', 'gentle', 'gentleness', 'support', 'mend', 'mending', 'protect', 'protection'],
  perseverance: ['persevere', 'persist', 'persistence', 'grit', 'endure', 'endurance', 'resilient', 'resilience', 'effort', 'struggle', 'hardship', 'dedication', 'determined', 'determination'],
  healing: ['heal', 'recover', 'recovery', 'mend', 'mending', 'repair', 'restoration', 'whole', 'wholeness', 'acceptance', 'grace', 'compassion', 'scar', 'scars'],
  imperfection: ['imperfect', 'flaw', 'flaws', 'crack', 'broken', 'fragile', 'scar', 'scars', 'human', 'kintsugi'],
  gratitude: ['grateful', 'thankful', 'thankfulness', 'appreciate', 'appreciation', 'blessed', 'blessing', 'cherish', 'cherishing'],
  stillness: ['still', 'calm', 'calming', 'quiet', 'quietude', 'peace', 'peaceful', 'serene', 'serenity', 'tranquil', 'tranquility', 'silence', 'rest', 'mindful', 'mindfulness'],
  hope: ['hopeful', 'wish', 'wishes', 'wishing', 'optimism', 'optimistic', 'faith', 'brighter', 'tomorrow', 'future', 'light', 'encouragement', 'prayer'],
  curiosity: ['curious', 'mystery', 'mysterious', 'wonder', 'question', 'questions', 'secret', 'secrets', 'discover', 'discovery', 'unknown', 'intrigue', 'puzzle'],
  passion: ['passionate', 'dream', 'calling', 'art', 'artistry', 'music', 'craft', 'talent', 'purpose', 'devotion', 'ambition', 'hobby', 'unfinished'],
  courage: ['brave', 'bravery', 'bold', 'fearless', 'leap', 'chance', 'risk', 'hesitation', 'hesitate', 'confidence', 'daring'],
  forgiveness: ['forgive', 'forgiving', 'grace', 'mercy', 'fresh', 'clean', 'slate', 'renewal', 'restart', 'second'],
  joy: ['joyful', 'happy', 'happiness', 'delight', 'fun', 'play', 'playful', 'playfulness', 'smile', 'laughter', 'cheer', 'lighthearted'],
};

const EXPANDED_SYNONYM_MAP: Map<string, Set<string>> = (() => {
  const map = new Map<string, Set<string>>();
  for (const [root, neighbors] of Object.entries(CONCEPT_THESAURUS)) {
    const group = [root, ...neighbors];
    for (const term of group) {
      if (!map.has(term)) map.set(term, new Set());
      const set = map.get(term)!;
      for (const peer of group) {
        if (peer !== term) set.add(peer);
      }
    }
  }
  return map;
})();

export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function stemToken(word: string): string {
  if (word.length <= 3) return word;
  if (word.endsWith('ies') && word.length > 4) return `${word.slice(0, -3)}y`;
  if (word.endsWith('ness') && word.length > 6) return word.slice(0, -4);
  if (word.endsWith('ment') && word.length > 6) return word.slice(0, -4);
  if (word.endsWith('ful') && word.length > 5) return word.slice(0, -3);
  if (word.endsWith('ing') && word.length > 5) return word.slice(0, -3);
  if (word.endsWith('ed') && word.length > 4) return word.slice(0, -2);
  if (word.endsWith('es') && word.length > 4) return word.slice(0, -2);
  if (word.endsWith('s') && !word.endsWith('ss') && word.length > 4) {
    return word.slice(0, -1);
  }
  return word;
}

export function tokenizeMeaningful(input: string): string[] {
  const normalized = normalizeText(input);
  if (!normalized) return [];
  const raw = normalized.split(' ').filter(Boolean);
  const filtered = raw.filter((w) => !STOPWORDS.has(w));
  return filtered.length > 0 ? filtered : raw;
}

export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  const curr = new Array<number>(b.length + 1);

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

function tokenSimilarity(a: string, b: string): number {
  if (a === b) return 1;
  const stemA = stemToken(a);
  const stemB = stemToken(b);
  if (stemA === stemB) return 0.96;

  // Typo tolerance for words >= 4 chars
  const maxLen = Math.max(a.length, b.length);
  if (maxLen >= 4) {
    const dist = levenshteinDistance(a, b);
    const stemDist = levenshteinDistance(stemA, stemB);
    const bestDist = Math.min(dist, stemDist);
    if (bestDist === 1 && maxLen >= 5) return 0.9;
    if (bestDist === 1 && maxLen === 4) return 0.82;
    if (bestDist === 2 && maxLen >= 7) return 0.84;
  }

  // Conceptual thesaurus link
  const synsA = EXPANDED_SYNONYM_MAP.get(a) ?? EXPANDED_SYNONYM_MAP.get(stemA);
  if (synsA && (synsA.has(b) || synsA.has(stemB))) {
    return 0.78;
  }

  return 0;
}

function phraseMatchScore(guess: string, targetPhrase: string): number {
  const normGuess = normalizeText(guess);
  const normTarget = normalizeText(targetPhrase);
  if (!normGuess || !normTarget) return 0;
  if (normGuess === normTarget) return 1;

  const gTokens = tokenizeMeaningful(normGuess);
  const tTokens = tokenizeMeaningful(normTarget);
  if (gTokens.length === 0 || tTokens.length === 0) return 0;

  const gJoin = gTokens.map(stemToken).join(' ');
  const tJoin = tTokens.map(stemToken).join(' ');
  if (gJoin === tJoin) return 0.98;

  // Whole-phrase Levenshtein for single typo in phrase
  if (Math.abs(normGuess.length - normTarget.length) <= 3 && normTarget.length >= 6) {
    const d = levenshteinDistance(normGuess, normTarget);
    if (d <= 2) return 0.94;
  }

  // Check coverage of target tokens by guess tokens
  let targetCovered = 0;
  for (const tt of tTokens) {
    let best = 0;
    for (const gt of gTokens) {
      best = Math.max(best, tokenSimilarity(gt, tt));
    }
    targetCovered += best;
  }
  const targetRatio = targetCovered / tTokens.length;

  // Check precision of guess tokens against target tokens (avoid rewarding random paragraphs)
  let guessMatched = 0;
  for (const gt of gTokens) {
    let best = 0;
    for (const tt of tTokens) {
      best = Math.max(best, tokenSimilarity(gt, tt));
    }
    guessMatched += best;
  }
  const precisionRatio = guessMatched / gTokens.length;

  // Balanced F1-like blend skewed gently toward recall of the concept phrase
  if (targetRatio === 0) return 0;
  return 0.65 * targetRatio + 0.35 * precisionRatio;
}

export function buildFeedbackForScore(score: number): {
  category: MatchCategory;
  feedback: string;
  crumbLine: string;
} {
  if (score >= 90) {
    return {
      category: 'direct',
      feedback: 'Beautifully discovered!',
      crumbLine: 'Wonderful! It’s funny how ordinary things can hold extraordinary stories.',
    };
  }
  if (score >= 80) {
    return {
      category: 'synonym',
      feedback: 'You understood the story!',
      crumbLine: 'Splendidly put. You looked right past the object into its quiet meaning.',
    };
  }
  if (score >= 70) {
    return {
      category: 'related',
      feedback: "You're very close! That's enough to unlock the next object.",
      crumbLine: 'You’ve caught the heart of it—let us stamp this discovery cleanly.',
    };
  }
  if (score >= 40) {
    return {
      category: 'contextual',
      feedback: "You're getting warmer. Think a little deeper.",
      crumbLine: "You're getting somewhere! I think you've noticed something.",
    };
  }
  if (score >= 1) {
    return {
      category: 'weak',
      feedback: 'Interesting thought! Try looking at it from another perspective.',
      crumbLine: 'An intriguing angle—turn the parcel softly in your hands and try once more.',
    };
  }
  return {
    category: 'unrelated',
    feedback: 'Not quite! Maybe another clue will help.',
    crumbLine: 'Hmm, that wanders a little far from this drawer. Feel free to request a clue.',
  };
}

export function evaluateDeterministic(
  obj: LittleThingObject,
  rawGuess: string
): EvaluationResult {
  const guess = normalizeText(rawGuess);
  if (!guess) {
    const f = buildFeedbackForScore(0);
    return {
      closeness: 0,
      passed: false,
      ...f,
      engine: 'deterministic',
    };
  }

  let bestScore = 0;

  // 1. Direct primary concept & accepted direct phrases (90..100)
  for (const phrase of [obj.primaryConcept, ...obj.acceptedDirect]) {
    const sim = phraseMatchScore(guess, phrase);
    if (sim >= 0.99) {
      bestScore = Math.max(bestScore, phrase === normalizeText(obj.primaryConcept) ? 100 : 98);
    } else if (sim >= 0.88) {
      bestScore = Math.max(bestScore, Math.round(90 + (sim - 0.88) * 70));
    } else if (sim >= 0.72) {
      bestScore = Math.max(bestScore, Math.round(74 + (sim - 0.72) * 90));
    } else if (sim >= 0.45) {
      bestScore = Math.max(bestScore, Math.round(45 + (sim - 0.45) * 90));
    }
  }

  // 2. Secondary & accepted synonyms (80..89)
  for (const phrase of [...obj.acceptedSynonyms, ...obj.secondaryConcepts]) {
    const sim = phraseMatchScore(guess, phrase);
    if (sim >= 0.93) {
      bestScore = Math.max(bestScore, 88);
    } else if (sim >= 0.8) {
      bestScore = Math.max(bestScore, Math.round(80 + (sim - 0.8) * 55));
    } else if (sim >= 0.6) {
      bestScore = Math.max(bestScore, Math.round(62 + (sim - 0.6) * 80));
    } else if (sim >= 0.4) {
      bestScore = Math.max(bestScore, Math.round(40 + (sim - 0.4) * 95));
    }
  }

  // 3. Related words (70..79)
  for (const phrase of obj.relatedWords) {
    const sim = phraseMatchScore(guess, phrase);
    if (sim >= 0.9) {
      bestScore = Math.max(bestScore, 76);
    } else if (sim >= 0.72) {
      bestScore = Math.max(bestScore, Math.round(70 + (sim - 0.72) * 32));
    } else if (sim >= 0.48) {
      bestScore = Math.max(bestScore, Math.round(42 + (sim - 0.48) * 95));
    }
  }

  // 4. Contextual emotional expressions (40..66 — warm but normally requires a bit deeper unless direct)
  for (const phrase of obj.contextualExpressions) {
    const sim = phraseMatchScore(guess, phrase);
    if (sim >= 0.9) {
      bestScore = Math.max(bestScore, 58);
    } else if (sim >= 0.7) {
      bestScore = Math.max(bestScore, Math.round(44 + (sim - 0.7) * 65));
    } else if (sim >= 0.45) {
      bestScore = Math.max(bestScore, Math.round(24 + (sim - 0.45) * 75));
    }
  }

  // Weak literal match check: if user only typed the physical object name itself (e.g. "teddy bear", "key", "shoes")
  const titleTokens = new Set(tokenizeMeaningful(obj.title).map(stemToken));
  const guessTokens = tokenizeMeaningful(guess).map(stemToken);
  if (
    bestScore < 35 &&
    guessTokens.length > 0 &&
    guessTokens.every((gt) => titleTokens.has(gt))
  ) {
    bestScore = Math.max(bestScore, 22);
  }

  // Subtle cross-concept weak connection check via thesaurus tokens across description
  if (bestScore === 0) {
    const refWords = tokenizeMeaningful(
      [
        obj.primaryConcept,
        ...obj.secondaryConcepts,
        ...obj.acceptedDirect,
        ...obj.acceptedSynonyms,
        ...obj.relatedWords,
        ...obj.contextualExpressions,
      ].join(' ')
    );
    let maxWeak = 0;
    for (const gt of guessTokens) {
      for (const rw of refWords) {
        maxWeak = Math.max(maxWeak, tokenSimilarity(gt, rw));
      }
    }
    if (maxWeak >= 0.75) bestScore = 32;
    else if (maxWeak >= 0.5) bestScore = 18;
  }

  const clamped = Math.max(0, Math.min(100, Math.round(bestScore)));
  const fb = buildFeedbackForScore(clamped);

  return {
    closeness: clamped,
    passed: clamped >= PASSING_THRESHOLD,
    ...fb,
    engine: 'deterministic',
  };
}

let cachedAiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') return null;
  if (!cachedAiClient) {
    cachedAiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAiClient;
}

export async function evaluateAnswerSemantic(
  obj: LittleThingObject,
  rawGuess: string
): Promise<EvaluationResult> {
  const det = evaluateDeterministic(obj, rawGuess);

  // If deterministic matching already has a clear high-confidence direct/synonym hit (>= 85%), return immediately
  if (det.closeness >= 85) {
    return det;
  }

  const ai = getGeminiClient();
  if (!ai) {
    return det;
  }

  try {
    const prompt = [
      `Object: "${obj.title}" (${obj.description})`,
      `Primary hidden concept: "${obj.primaryConcept}"`,
      `Accepted direct concepts: ${obj.acceptedDirect.join(', ')}`,
      `Strong related synonyms: ${[...obj.acceptedSynonyms, ...obj.secondaryConcepts].join(', ')}`,
      `Acceptable related concepts: ${obj.relatedWords.join(', ')}`,
      `Partial contextual ideas (score 40-65 max unless clearly matching primary): ${obj.contextualExpressions.join(', ')}`,
      `Player's guess: "${rawGuess.trim()}"`,
      `Score how closely the player's guess captures the object's hidden emotional/symbolic concept using these exact bands:`,
      `- direct (90-100): clearly names or expresses the primary concept`,
      `- synonym (80-89): strong synonym or close phrasing of the hidden meaning`,
      `- related (70-79): clearly related symbolic meaning that earns a pass`,
      `- contextual (40-66): partially related emotion or theme, not quite the core meaning yet`,
      `- weak (10-39): vague or physical-object-only guess`,
      `- unrelated (0-9): unrelated, gibberish, or off-topic`,
      `Do NOT treat vague unrelated positive words as high scores.`,
    ].join('\n');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              tier: {
                type: Type.STRING,
                description:
                  'One of: direct, synonym, related, contextual, weak, unrelated',
              },
              score: {
                type: Type.INTEGER,
                description: 'Integer closeness 0..100 inside the chosen tier band',
              },
            },
            required: ['tier', 'score'],
          },
          abortSignal: controller.signal,
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        tier?: string;
        score?: number;
      };

      const bandBounds: Record<string, [number, number]> = {
        direct: [90, 98],
        synonym: [80, 89],
        related: [70, 79],
        contextual: [40, 66],
        weak: [10, 39],
        unrelated: [0, 9],
      };

      const tier = parsed.tier && bandBounds[parsed.tier] ? parsed.tier : null;
      if (tier && typeof parsed.score === 'number' && Number.isFinite(parsed.score)) {
        const [minB, maxB] = bandBounds[tier];
        const aiScore = Math.max(minB, Math.min(maxB, Math.round(parsed.score)));
        // Blend cleanly with deterministic bounds: never drop below strong deterministic evidence
        const finalScore = Math.max(det.closeness, aiScore);
        const fb = buildFeedbackForScore(finalScore);
        return {
          closeness: finalScore,
          passed: finalScore >= PASSING_THRESHOLD,
          ...fb,
          engine: 'gemini_semantic',
        };
      }
    } finally {
      clearTimeout(timer);
    }
  } catch {
    // Graceful silent fallback to deterministic evaluator
  }

  return det;
}
