import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import {
  LITTLE_THINGS_BY_ID,
  LITTLE_THINGS_CATALOG,
} from '../../shared/littleThingsCatalog.ts';
import {
  evaluateDeterministic,
  PASSING_THRESHOLD,
} from '../littleThingsEvaluator.ts';
import {
  selectBalancedSessionObjects,
  SESSION_OBJECT_COUNT,
} from '../littleThingsEngine.ts';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'office-lt-test-'));
process.env.OFFICE_DATA_DIR = tmpDir;
delete process.env.ADMIN_EMAIL;
delete process.env.ADMIN_PASSWORD;
delete process.env.GEMINI_API_KEY;

let server: http.Server;
let baseUrl = '';

before(async () => {
  const { createApp } = await import('../../server.ts');
  const app = await createApp({ enableFrontend: false, enableScheduler: false });
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (addr && typeof addr === 'object') {
        baseUrl = `http://127.0.0.1:${addr.port}`;
      }
      resolve();
    });
  });
});

after(async () => {
  if (server) {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('Little Things catalog contains >= 24 unique difficulty-tagged objects with 3 hints each', () => {
  assert.ok(LITTLE_THINGS_CATALOG.length >= 24);
  const seenIds = new Set<string>();
  const difficulties = new Set<string>();

  for (const obj of LITTLE_THINGS_CATALOG) {
    assert.equal(seenIds.has(obj.id), false);
    seenIds.add(obj.id);
    difficulties.add(obj.difficulty);
    assert.equal(obj.hints.length, 3);
    assert.ok(obj.primaryConcept.length > 0);
    assert.ok(obj.acceptedDirect.length > 0);
  }

  assert.equal(difficulties.has('easy'), true);
  assert.equal(difficulties.has('medium'), true);
  assert.equal(difficulties.has('hard'), true);
});

test('selectBalancedSessionObjects selects 5 distinct balanced objects and avoids recent repeats', () => {
  const firstPick = selectBalancedSessionObjects([]);
  assert.equal(firstPick.length, SESSION_OBJECT_COUNT);
  assert.equal(new Set(firstPick.map((o) => o.id)).size, SESSION_OBJECT_COUNT);

  const easyCount = firstPick.filter((o) => o.difficulty === 'easy').length;
  const medCount = firstPick.filter((o) => o.difficulty === 'medium').length;
  const hardCount = firstPick.filter((o) => o.difficulty === 'hard').length;
  assert.equal(easyCount, 2);
  assert.equal(medCount, 2);
  assert.equal(hardCount, 1);

  const recentIds = firstPick.map((o) => o.id);
  const secondPick = selectBalancedSessionObjects(recentIds, recentIds);
  assert.equal(secondPick.length, SESSION_OBJECT_COUNT);
  for (const obj of secondPick) {
    assert.equal(recentIds.includes(obj.id), false);
  }
});

test('Deterministic semantic closeness evaluator scores direct, synonym, related, typo, literal, and unrelated answers accurately without harsh text', () => {
  const teddy = LITTLE_THINGS_BY_ID['OBJ001'];
  assert.ok(teddy);

  const direct = evaluateDeterministic(teddy, 'Childhood memories');
  assert.ok(direct.closeness >= 90);
  assert.equal(direct.passed, true);

  const synonym = evaluateDeterministic(teddy, 'nostalgia');
  assert.ok(synonym.closeness >= 80);
  assert.equal(synonym.passed, true);

  const related = evaluateDeterministic(teddy, 'bedtime stories');
  assert.ok(related.closeness >= PASSING_THRESHOLD);
  assert.equal(related.passed, true);

  const typo = evaluateDeterministic(teddy, 'childhod memores');
  assert.ok(typo.closeness >= PASSING_THRESHOLD);
  assert.equal(typo.passed, true);

  const contextual = evaluateDeterministic(teddy, 'protection');
  assert.ok(contextual.closeness >= 40 && contextual.closeness < PASSING_THRESHOLD);
  assert.equal(contextual.passed, false);

  const literal = evaluateDeterministic(teddy, 'teddy bear');
  assert.ok(literal.closeness < PASSING_THRESHOLD);
  assert.equal(literal.passed, false);

  const unrelated = evaluateDeterministic(teddy, 'refrigerator');
  assert.ok(unrelated.closeness < 40);
  assert.equal(unrelated.passed, false);

  for (const res of [contextual, literal, unrelated]) {
    const lower = `${res.feedback} ${res.crumbLine}`.toLowerCase();
    assert.equal(/\b(wrong|failed|failure|lost|incorrect)\b/.test(lower), false);
  }
});

test('Little Things HTTP API enforces auth, prevents spoilers, isolates players, and persists full 5-object completion', async () => {
  // 1. Unauthenticated access is blocked
  const unauthRes = await fetch(`${baseUrl}/api/little-things/state`);
  assert.equal(unauthRes.status, 401);

  // 2. Register Player A and Player B
  const regA = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'alice-lt@office.test',
      password: 'ArchiveUser!123',
      firstName: 'Alice',
      lastName: 'Reed',
    }),
  });
  assert.equal(regA.status, 201);
  const { token: tokenA } = (await regA.json()) as { token: string };

  const regB = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'bob-lt@office.test',
      password: 'ArchiveUser!456',
      firstName: 'Bob',
      lastName: 'Vale',
    }),
  });
  assert.equal(regB.status, 201);
  const { token: tokenB } = (await regB.json()) as { token: string };

  // 3. Start Drawer sessions independently for A and B
  const startA = await fetch(`${baseUrl}/api/little-things/session/start`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenA}`,
    },
    body: JSON.stringify({}),
  });
  assert.equal(startA.status, 200);
  const startAJson = (await startA.json()) as {
    state: {
      activeSession: {
        objects: Array<{
          id: string;
          hintsRevealed: number;
          revealedHints: string[];
          discovered: boolean;
          primaryConcept: string | null;
          completionMessage: string | null;
        }>;
      };
    };
  };

  assert.equal(startAJson.state.activeSession.objects.length, 5);
  const firstObjA = startAJson.state.activeSession.objects[0];
  assert.equal(firstObjA.hintsRevealed, 1);
  assert.equal(firstObjA.revealedHints.length, 1);
  assert.equal(firstObjA.discovered, false);
  // Anti-spoiler check
  assert.equal(firstObjA.primaryConcept, null);
  assert.equal(firstObjA.completionMessage, null);

  // 4. Reject empty, whitespace, and >160 char guesses gracefully
  const emptyRes = await fetch(`${baseUrl}/api/little-things/guess`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenA}`,
    },
    body: JSON.stringify({ objectId: firstObjA.id, guess: '   ' }),
  });
  assert.equal(emptyRes.status, 400);

  const longRes = await fetch(`${baseUrl}/api/little-things/guess`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenA}`,
    },
    body: JSON.stringify({ objectId: firstObjA.id, guess: 'a'.repeat(161) }),
  });
  assert.equal(longRes.status, 400);

  // 5. Hint progression works without penalty (1 -> 2 -> 3)
  const hint2Res = await fetch(`${baseUrl}/api/little-things/hint`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenA}`,
    },
    body: JSON.stringify({ objectId: firstObjA.id }),
  });
  assert.equal(hint2Res.status, 200);
  const hint2Json = (await hint2Res.json()) as {
    state: { activeSession: { objects: Array<{ hintsRevealed: number; revealedHints: string[] }> } };
  };
  assert.equal(hint2Json.state.activeSession.objects[0].hintsRevealed, 2);
  assert.equal(hint2Json.state.activeSession.objects[0].revealedHints.length, 2);

  // 6. Wrong/unrelated guess does not block or punish, then direct concept solves all 5 objects
  const wrongGuess = await fetch(`${baseUrl}/api/little-things/guess`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenA}`,
    },
    body: JSON.stringify({ objectId: firstObjA.id, guess: 'airplane' }),
  });
  assert.equal(wrongGuess.status, 200);
  const wrongJson = (await wrongGuess.json()) as {
    evaluation: { passed: boolean; closeness: number };
    newlyDiscovered: boolean;
  };
  assert.equal(wrongJson.evaluation.passed, false);
  assert.equal(wrongJson.newlyDiscovered, false);

  let latestRewards: string[] = [];
  for (let i = 0; i < 5; i++) {
    const obj = startAJson.state.activeSession.objects[i];
    const catalogDef = LITTLE_THINGS_BY_ID[obj.id];
    const solveRes = await fetch(`${baseUrl}/api/little-things/guess`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        objectId: obj.id,
        guess: catalogDef.acceptedSynonyms[0] ?? catalogDef.primaryConcept,
      }),
    });
    assert.equal(solveRes.status, 200);
    const solveJson = (await solveRes.json()) as {
      evaluation: { passed: boolean; closeness: number };
      newlyDiscovered: boolean;
      newlyGrantedRewards: string[];
      state: {
        activeSession: {
          completedAt: string | null;
          objects: Array<{
            discovered: boolean;
            primaryConcept: string | null;
            completionMessage: string | null;
          }>;
        };
      };
    };
    assert.equal(solveJson.evaluation.passed, true);
    assert.equal(solveJson.newlyDiscovered, true);
    assert.equal(solveJson.state.activeSession.objects[i].discovered, true);
    assert.equal(
      solveJson.state.activeSession.objects[i].primaryConcept,
      catalogDef.primaryConcept
    );
    assert.ok(solveJson.state.activeSession.objects[i].completionMessage);

    if (i < 4) {
      await fetch(`${baseUrl}/api/little-things/advance`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenA}`,
        },
        body: JSON.stringify({ targetIndex: i + 1 }),
      });
    } else {
      assert.ok(solveJson.state.activeSession.completedAt);
      latestRewards = solveJson.newlyGrantedRewards;
    }
  }

  assert.ok(latestRewards.length > 0);

  // 7. Verify persistence across fresh reload for Player A
  const reloadA = await fetch(`${baseUrl}/api/little-things/state`, {
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  assert.equal(reloadA.status, 200);
  const stateA = (await reloadA.json()) as {
    collection: Array<{ objectId: string; primaryConcept: string }>;
    unlockedDecorationIds: string[];
    equippedDecorationIds: string[];
    totalSessionsCompleted: number;
  };
  assert.equal(stateA.collection.length, 5);
  assert.equal(stateA.totalSessionsCompleted, 1);
  assert.equal(stateA.unlockedDecorationIds.length, 1);
  assert.equal(stateA.equippedDecorationIds.length, 1);

  // 8. Verify Player B remains completely isolated (fresh unsolved session, 0 collection, 0 completions)
  const stateBRes = await fetch(`${baseUrl}/api/little-things/state`, {
    headers: { Authorization: `Bearer ${tokenB}` },
  });
  assert.equal(stateBRes.status, 200);
  const stateB = (await stateBRes.json()) as {
    activeSession: {
      id: string;
      completedAt: string | null;
      summary: { discoveredCount: number; totalAttempts: number };
    } | null;
    collection: unknown[];
    unlockedDecorationIds: unknown[];
    totalSessionsCompleted: number;
  };
  assert.ok(stateB.activeSession);
  assert.equal(stateB.activeSession?.completedAt, null);
  assert.equal(stateB.activeSession?.summary.discoveredCount, 0);
  assert.equal(stateB.activeSession?.summary.totalAttempts, 0);
  assert.equal(stateB.collection.length, 0);
  assert.equal(stateB.unlockedDecorationIds.length, 0);
  assert.equal(stateB.totalSessionsCompleted, 0);
});
