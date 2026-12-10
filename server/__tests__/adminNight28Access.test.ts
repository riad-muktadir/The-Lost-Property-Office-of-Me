import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'office-admin-test-'));
process.env.OFFICE_DATA_DIR = tmpDir;
delete process.env.ADMIN_EMAIL;
delete process.env.ADMIN_PASSWORD;

let server: http.Server;
let baseUrl = '';
let adminToken = '';
let playerToken = '';
let playerId = '';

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

test('Unauthenticated admin API access is blocked with 401', async () => {
  const overviewRes = await fetch(`${baseUrl}/api/admin/overview`);
  assert.equal(overviewRes.status, 401);

  const editRes = await fetch(`${baseUrl}/api/admin/nights/28`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ openingLine: 'Blocked edit attempt' }),
  });
  assert.equal(editRes.status, 401);
});

test('Admin can claim/login, edit Night 28 line, save it, and expose it to fresh sessions', async () => {
  const claimRes = await fetch(`${baseUrl}/api/auth/claim-admin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'admin-e2e@office.test',
      password: 'ArchivePassword!99',
      fullName: 'Chief Archivist',
    }),
  });
  assert.equal(claimRes.status, 201);
  const claimJson = (await claimRes.json()) as {
    token: string;
    user: { role: string; email: string };
  };
  assert.equal(claimJson.user.role, 'admin');
  adminToken = claimJson.token;

  const updatedLine = 'Every quiet drawer in the archive knows its keeper by name.';
  const saveRes = await fetch(`${baseUrl}/api/admin/nights/28`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      openingLine: updatedLine,
      pidgeClosing: 'Inspected, approved, and kept warm.',
      stampText: 'VERIFIED NIGHT 28',
    }),
  });
  assert.equal(saveRes.status, 200);
  const saveJson = (await saveRes.json()) as {
    override: { openingLine?: string; pidgeClosing?: string; stampText?: string };
    nightOverrides: Record<number, { openingLine?: string }>;
  };
  assert.equal(saveJson.override.openingLine, updatedLine);
  assert.equal(saveJson.nightOverrides[28]?.openingLine, updatedLine);

  // Fresh unauthenticated client session fetching overrides
  const freshOverridesRes = await fetch(`${baseUrl}/api/nights/overrides`);
  assert.equal(freshOverridesRes.status, 200);
  const freshOverridesJson = (await freshOverridesRes.json()) as {
    nightOverrides: Record<number, { openingLine?: string; pidgeClosing?: string }>;
  };
  assert.equal(freshOverridesJson.nightOverrides[28]?.openingLine, updatedLine);
  assert.equal(
    freshOverridesJson.nightOverrides[28]?.pidgeClosing,
    'Inspected, approved, and kept warm.'
  );
});

test('Standard player account is blocked from admin endpoints with 403', async () => {
  const regRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'clerk-e2e@office.test',
      password: 'ClerkPassword!99',
      fullName: 'Evening Clerk',
      clerkName: 'Clerk E2E',
    }),
  });
  assert.equal(regRes.status, 201);
  const regJson = (await regRes.json()) as {
    token: string;
    user: { id: string; role: string };
  };
  assert.equal(regJson.user.role, 'player');
  playerToken = regJson.token;
  playerId = regJson.user.id;

  const overviewRes = await fetch(`${baseUrl}/api/admin/overview`, {
    headers: { Authorization: `Bearer ${playerToken}` },
  });
  assert.equal(overviewRes.status, 403);

  const editRes = await fetch(`${baseUrl}/api/admin/nights/28`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${playerToken}`,
    },
    body: JSON.stringify({ openingLine: 'Unauthorized edit' }),
  });
  assert.equal(editRes.status, 403);
});

test('Admin can grant early shift access and pause, block, resume, and delete user accounts', async () => {
  // 1. Grant early shift up through Night 4 and open Night 14 directly
  const grantRes = await fetch(`${baseUrl}/api/admin/users/${playerId}/early-shift`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      action: 'unlock_up_to',
      nightNumber: 4,
      note: 'Granted for early weekend review.',
    }),
  });
  assert.equal(grantRes.status, 200);
  const grantJson = (await grantRes.json()) as {
    game: { meta: { adminGrantedUpToNight: number | null; adminEarlyShiftNote: string | null } };
  };
  assert.equal(grantJson.game.meta.adminGrantedUpToNight, 4);

  const playerGameRes = await fetch(`${baseUrl}/api/game`, {
    headers: { Authorization: `Bearer ${playerToken}` },
  });
  assert.equal(playerGameRes.status, 200);
  const playerGameJson = (await playerGameRes.json()) as {
    meta: { adminGrantedUpToNight: number | null };
  };
  assert.equal(playerGameJson.meta.adminGrantedUpToNight, 4);

  // 2. Pause account -> existing token and login blocked with 403
  const pauseRes = await fetch(`${baseUrl}/api/admin/users/${playerId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ status: 'paused' }),
  });
  assert.equal(pauseRes.status, 200);

  const pausedTokenCheck = await fetch(`${baseUrl}/api/game`, {
    headers: { Authorization: `Bearer ${playerToken}` },
  });
  assert.equal(pausedTokenCheck.status, 403);

  const pausedLoginCheck = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'clerk-e2e@office.test',
      password: 'ClerkPassword!99',
    }),
  });
  assert.equal(pausedLoginCheck.status, 403);

  // 3. Block account -> returns 403 with blocked message
  const blockRes = await fetch(`${baseUrl}/api/admin/users/${playerId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ status: 'blocked' }),
  });
  assert.equal(blockRes.status, 200);

  const blockedLoginCheck = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'clerk-e2e@office.test',
      password: 'ClerkPassword!99',
    }),
  });
  assert.equal(blockedLoginCheck.status, 403);

  // 4. Resume account -> login returns 200
  const resumeRes = await fetch(`${baseUrl}/api/admin/users/${playerId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ status: 'active' }),
  });
  assert.equal(resumeRes.status, 200);

  const resumedLoginCheck = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'clerk-e2e@office.test',
      password: 'ClerkPassword!99',
    }),
  });
  assert.equal(resumedLoginCheck.status, 200);

  // 5. Delete account -> removes user cleanly
  const delRes = await fetch(`${baseUrl}/api/admin/users/${playerId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(delRes.status, 200);

  const deletedLoginCheck = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'clerk-e2e@office.test',
      password: 'ClerkPassword!99',
    }),
  });
  assert.equal(deletedLoginCheck.status, 401);
});

test('Minimal registration uses defaults and admin can inspect ID and change user password', async () => {
  const regRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      firstName: 'Nadia',
      lastName: 'Richter',
      nickname: 'Nightingale',
      email: 'nadia@office.test',
      password: 'InitialPass123!',
    }),
  });
  assert.equal(regRes.status, 201);
  const regJson = (await regRes.json()) as {
    user: {
      id: string;
      firstName: string;
      lastName: string;
      fullName: string;
      clerkName: string;
      preferredReminderTime: string;
      bio: string;
      passwordUpdatedAt: string | null;
    };
  };
  assert.equal(regJson.user.firstName, 'Nadia');
  assert.equal(regJson.user.lastName, 'Richter');
  assert.equal(regJson.user.fullName, 'Nadia Richter');
  assert.equal(regJson.user.clerkName, 'Nightingale');
  assert.equal(regJson.user.preferredReminderTime, '20:00');
  assert.equal(regJson.user.bio, '');
  assert.ok(regJson.user.id.startsWith('usr_'));
  assert.ok(regJson.user.passwordUpdatedAt);

  // Admin changes user's password
  const updateRes = await fetch(`${baseUrl}/api/admin/users/${regJson.user.id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      newPassword: 'UpdatedPass456!',
    }),
  });
  assert.equal(updateRes.status, 200);

  // Old password rejected, new password accepted
  const oldLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'nadia@office.test', password: 'InitialPass123!' }),
  });
  assert.equal(oldLogin.status, 401);

  const newLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'nadia@office.test', password: 'UpdatedPass456!' }),
  });
  assert.equal(newLogin.status, 200);
});
