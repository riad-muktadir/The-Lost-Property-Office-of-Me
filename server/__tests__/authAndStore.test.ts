import assert from 'node:assert/strict';
import test from 'node:test';
import {
  hashPassword,
  isValidEmail,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from '../auth.ts';

test('hashPassword and verifyPassword authenticate matching secrets only', () => {
  const secret = 'LanternDesk!2026';
  const stored = hashPassword(secret);

  assert.equal(stored.includes(':'), true);
  assert.equal(verifyPassword(secret, stored), true);
  assert.equal(verifyPassword('WrongPassword', stored), false);
  assert.equal(verifyPassword(secret, 'malformed-hash'), false);
});

test('signSessionToken and verifySessionToken preserve role and reject tampering', () => {
  const token = signSessionToken('usr_123', 'admin');
  const verified = verifySessionToken(token);

  assert.ok(verified);
  assert.equal(verified?.sub, 'usr_123');
  assert.equal(verified?.role, 'admin');

  const [body, sig] = token.split('.');
  const tamperedToken = `${body}.${sig.slice(0, -1)}x`;
  assert.equal(verifySessionToken(tamperedToken), null);
});

test('isValidEmail validates common email formats', () => {
  assert.equal(isValidEmail('clerk@example.edu'), true);
  assert.equal(isValidEmail('  archivist+desk@hsrw.org '), true);
  assert.equal(isValidEmail('not-an-email'), false);
  assert.equal(isValidEmail('missing@domain'), false);
});
