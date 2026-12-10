import crypto from 'node:crypto';
import {
  DESK_DECORATION_REWARDS,
  LITTLE_THINGS_BY_ID,
  LITTLE_THINGS_CATALOG,
} from '../shared/littleThingsCatalog.ts';
import type {
  DeskDecorationReward,
  LittleThingIllustrationId,
  LittleThingDifficulty,
  LittleThingObject,
} from '../shared/littleThingsCatalog.ts';
import type {
  LittleThingsAttempt,
  LittleThingsCollectionItem,
  LittleThingsObjectProgress,
  LittleThingsSession,
  PlayerLittleThingsState,
} from './types.ts';

export const SESSION_OBJECT_COUNT = 5;

export interface SanitizedObjectView {
  id: string;
  title: string;
  illustrationId: LittleThingIllustrationId;
  imageCaption: string;
  description: string;
  difficulty: LittleThingDifficulty;
  hintsRevealed: number;
  revealedHints: string[];
  attempts: LittleThingsAttempt[];
  bestCloseness: number;
  discovered: boolean;
  discoveredCloseness: number | null;
  discoveredAt: string | null;
  // Revealed ONLY after discovered === true (never leaked beforehand)
  primaryConcept: string | null;
  secondaryConcepts: string[] | null;
  completionMessage: string | null;
}

export interface SanitizedLittleThingsState {
  activeSession: {
    id: string;
    startedAt: string;
    completedAt: string | null;
    triggeredByNight: number | null;
    currentIndex: number;
    objects: SanitizedObjectView[];
    summary: {
      discoveredCount: number;
      totalObjects: number;
      totalAttempts: number;
      totalHintsRequested: number;
      averageCloseness: number;
      rewardsGranted: string[];
    };
  } | null;
  collection: LittleThingsCollectionItem[];
  unlockedDecorationIds: string[];
  equippedDecorationIds: string[];
  allDecorations: DeskDecorationReward[];
  totalSessionsCompleted: number;
  totalCatalogSize: number;
}

function cryptoShuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Selects 5 distinct, difficulty-balanced objects for an individual player,
 * avoiding recently played objects whenever sufficient unplayed objects exist.
 */
export function selectBalancedSessionObjects(
  recentObjectIds: string[],
  excludeIds: string[] = []
): LittleThingObject[] {
  const excludeSet = new Set(excludeIds);
  const recentSet = new Set(recentObjectIds);

  // Prefer objects neither recently played nor excluded
  let pool = LITTLE_THINGS_CATALOG.filter(
    (obj) => !recentSet.has(obj.id) && !excludeSet.has(obj.id)
  );

  // If fewer than 5 completely fresh objects remain, avoid just the immediate last 5
  if (pool.length < SESSION_OBJECT_COUNT) {
    const immediateLast = new Set(recentObjectIds.slice(-SESSION_OBJECT_COUNT));
    const expanded = LITTLE_THINGS_CATALOG.filter((obj) => !immediateLast.has(obj.id));
    if (expanded.length >= SESSION_OBJECT_COUNT) {
      pool = expanded;
    } else {
      pool = [...LITTLE_THINGS_CATALOG];
    }
  }

  const easyPool = cryptoShuffle(pool.filter((o) => o.difficulty === 'easy'));
  const medPool = cryptoShuffle(pool.filter((o) => o.difficulty === 'medium'));
  const hardPool = cryptoShuffle(pool.filter((o) => o.difficulty === 'hard'));

  const picked: LittleThingObject[] = [];
  const pickedIds = new Set<string>();

  const take = (list: LittleThingObject[], count: number) => {
    for (const item of list) {
      if (picked.length >= SESSION_OBJECT_COUNT) break;
      if (count <= 0) break;
      if (!pickedIds.has(item.id)) {
        picked.push(item);
        pickedIds.add(item.id);
        count--;
      }
    }
  };

  // Target difficulty balance: 2 easy, 2 medium, 1 hard
  take(easyPool, 2);
  take(medPool, 2);
  take(hardPool, 1);

  if (picked.length < SESSION_OBJECT_COUNT) {
    const remaining = cryptoShuffle(pool.filter((o) => !pickedIds.has(o.id)));
    take(remaining, SESSION_OBJECT_COUNT - picked.length);
  }

  // Final safety pass in case pool was tightly constrained
  if (picked.length < SESSION_OBJECT_COUNT) {
    const allRemaining = cryptoShuffle(
      LITTLE_THINGS_CATALOG.filter((o) => !pickedIds.has(o.id))
    );
    take(allRemaining, SESSION_OBJECT_COUNT - picked.length);
  }

  return cryptoShuffle(picked);
}

export function createInitialLittleThingsState(): PlayerLittleThingsState {
  return {
    activeSession: null,
    collection: [],
    unlockedDecorationIds: [],
    equippedDecorationIds: [],
    recentObjectIds: [],
    totalSessionsCompleted: 0,
  };
}

export function startNewLittleThingsSession(
  state: PlayerLittleThingsState,
  triggeredByNight: number | null = null
): LittleThingsSession {
  const prevIds = state.activeSession?.objectIds ?? [];
  const selected = selectBalancedSessionObjects(state.recentObjectIds, prevIds);
  const now = new Date().toISOString();

  const objectsState: Record<string, LittleThingsObjectProgress> = {};
  for (const obj of selected) {
    objectsState[obj.id] = {
      hintsRevealed: 1, // Hint 1 shown initially
      attempts: [],
      bestCloseness: 0,
      discovered: false,
      discoveredCloseness: null,
      discoveredAt: null,
    };
  }

  const session: LittleThingsSession = {
    id: `lt_sess_${crypto.randomUUID()}`,
    startedAt: now,
    completedAt: null,
    triggeredByNight,
    objectIds: selected.map((o) => o.id),
    currentIndex: 0,
    objectsState,
    rewardsGranted: [],
  };

  state.activeSession = session;
  return session;
}

export function recordObjectDiscovery(
  state: PlayerLittleThingsState,
  objectId: string,
  closeness: number
): string[] {
  const session = state.activeSession;
  if (!session) return [];

  const objDef = LITTLE_THINGS_BY_ID[objectId];
  if (!objDef) return [];

  const now = new Date().toISOString();
  const existingIdx = state.collection.findIndex((c) => c.objectId === objectId);
  if (existingIdx >= 0) {
    state.collection[existingIdx] = {
      ...state.collection[existingIdx],
      bestCloseness: Math.max(state.collection[existingIdx].bestCloseness, closeness),
    };
  } else {
    state.collection.unshift({
      objectId: objDef.id,
      title: objDef.title,
      illustrationId: objDef.illustrationId,
      primaryConcept: objDef.primaryConcept,
      description: objDef.description,
      completionMessage: objDef.completionMessage,
      bestCloseness: closeness,
      discoveredAt: now,
    });
  }

  // Keep recentObjectIds updated (cap at last 15 so catalog cycles smoothly)
  state.recentObjectIds = [
    ...state.recentObjectIds.filter((id) => id !== objectId),
    objectId,
  ].slice(-15);

  const allDiscovered = session.objectIds.every(
    (id) => session.objectsState[id]?.discovered
  );

  const newlyGrantedRewards: string[] = [];
  if (allDiscovered && !session.completedAt) {
    session.completedAt = now;
    state.totalSessionsCompleted += 1;

    // Grant next locked vintage desk decoration
    const nextDecor = DESK_DECORATION_REWARDS.find(
      (d) => !state.unlockedDecorationIds.includes(d.id)
    );
    if (nextDecor) {
      state.unlockedDecorationIds.push(nextDecor.id);
      if (state.equippedDecorationIds.length < 3) {
        state.equippedDecorationIds.push(nextDecor.id);
      }
      newlyGrantedRewards.push(nextDecor.name);
    } else {
      newlyGrantedRewards.push('Archival Keepsake Ribbon');
    }

    newlyGrantedRewards.push('5 Story Cards Preserved in Memory Collection');
    session.rewardsGranted = newlyGrantedRewards;
  }

  return newlyGrantedRewards;
}

export function sanitizeLittleThingsState(
  state: PlayerLittleThingsState
): SanitizedLittleThingsState {
  const session = state.activeSession;

  let sanitizedSession: SanitizedLittleThingsState['activeSession'] = null;
  if (session) {
    let totalAttempts = 0;
    let totalHintsRequested = 0;
    let discoveredCount = 0;
    let closenessSum = 0;

    const objects: SanitizedObjectView[] = session.objectIds
      .map((objId) => {
        const def = LITTLE_THINGS_BY_ID[objId];
        const prog = session.objectsState[objId];
        if (!def || !prog) return null;

        totalAttempts += prog.attempts.length;
        // First hint is initial; additional hints requested = hintsRevealed - 1
        totalHintsRequested += Math.max(0, prog.hintsRevealed - 1);
        if (prog.discovered) {
          discoveredCount += 1;
          closenessSum += prog.discoveredCloseness ?? prog.bestCloseness;
        }

        const revealedHints = def.hints.slice(0, Math.max(1, Math.min(3, prog.hintsRevealed)));

        return {
          id: def.id,
          title: def.title,
          illustrationId: def.illustrationId,
          imageCaption: def.imageCaption,
          description: def.description,
          difficulty: def.difficulty,
          hintsRevealed: prog.hintsRevealed,
          revealedHints,
          attempts: prog.attempts,
          bestCloseness: prog.bestCloseness,
          discovered: prog.discovered,
          discoveredCloseness: prog.discoveredCloseness,
          discoveredAt: prog.discoveredAt,
          primaryConcept: prog.discovered ? def.primaryConcept : null,
          secondaryConcepts: prog.discovered ? def.secondaryConcepts : null,
          completionMessage: prog.discovered ? def.completionMessage : null,
        } satisfies SanitizedObjectView;
      })
      .filter((x): x is SanitizedObjectView => Boolean(x));

    sanitizedSession = {
      id: session.id,
      startedAt: session.startedAt,
      completedAt: session.completedAt,
      triggeredByNight: session.triggeredByNight,
      currentIndex: Math.min(
        Math.max(0, session.currentIndex),
        Math.max(0, objects.length - 1)
      ),
      objects,
      summary: {
        discoveredCount,
        totalObjects: objects.length,
        totalAttempts,
        totalHintsRequested,
        averageCloseness:
          discoveredCount > 0 ? Math.round(closenessSum / discoveredCount) : 0,
        rewardsGranted: session.rewardsGranted,
      },
    };
  }

  return {
    activeSession: sanitizedSession,
    collection: state.collection,
    unlockedDecorationIds: state.unlockedDecorationIds,
    equippedDecorationIds: state.equippedDecorationIds,
    allDecorations: DESK_DECORATION_REWARDS,
    totalSessionsCompleted: state.totalSessionsCompleted,
    totalCatalogSize: LITTLE_THINGS_CATALOG.length,
  };
}
