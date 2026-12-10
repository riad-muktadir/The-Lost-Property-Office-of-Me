import assert from 'node:assert/strict';
import test from 'node:test';
import type { GameMeta, MissionRecord } from '../../data/types';
import { buildReminderIcsContent } from '../icsReminder';
import {
  addDaysToDateString,
  getDueMissions,
  getUnlockState,
  isInspectionNightNumber,
} from '../unlockLogic';

function makeMeta(overrides: Partial<GameMeta> = {}): GameMeta {
  return {
    id: 'singleton',
    startedDate: '2026-12-09',
    lastCompletedNight: 0,
    lastCompletedDate: null,
    hasSeenIntro: true,
    clerkName: 'Sam',
    compassWords: null,
    devModeUnlocked: false,
    devSimulatedDayOffset: 0,
    devUnlockAll: false,
    reducedMotionOverride: null,
    bonusShiftsCompleted: 0,
    ...overrides,
  };
}

test('Night 1 unlocks immediately on first day', () => {
  const state = getUnlockState(makeMeta(), new Date('2026-12-09T20:00:00'));
  assert.equal(state.nextNightNumber, 1);
  assert.equal(state.canOpenParcelTonight, true);
  assert.equal(state.isRestingUntilTomorrow, false);
});

test('Night 2 stays resting on same calendar day and unlocks next calendar day', () => {
  const sameDay = getUnlockState(
    makeMeta({ lastCompletedNight: 1, lastCompletedDate: '2026-12-09' }),
    new Date('2026-12-09T23:30:00')
  );
  assert.equal(sameDay.canOpenParcelTonight, false);
  assert.equal(sameDay.isRestingUntilTomorrow, true);

  const nextDay = getUnlockState(
    makeMeta({ lastCompletedNight: 1, lastCompletedDate: '2026-12-09' }),
    new Date('2026-12-10T08:00:00')
  );
  assert.equal(nextDay.nextNightNumber, 2);
  assert.equal(nextDay.canOpenParcelTonight, true);
});

test('Skipping several real days unlocks next night without streak loss', () => {
  const state = getUnlockState(
    makeMeta({ lastCompletedNight: 4, lastCompletedDate: '2026-12-09' }),
    new Date('2026-12-18T19:00:00')
  );
  assert.equal(state.nextNightNumber, 5);
  assert.equal(state.canOpenParcelTonight, true);
});

test('Nights 7, 14, 21, and 28 are always inspection nights regardless of weekday', () => {
  assert.equal(isInspectionNightNumber(7), true);
  assert.equal(isInspectionNightNumber(14), true);
  assert.equal(isInspectionNightNumber(21), true);
  assert.equal(isInspectionNightNumber(28), true);
  assert.equal(isInspectionNightNumber(6), false);
  assert.equal(isInspectionNightNumber(15), false);
});

test('Dev simulated day offset and devUnlockAll unlock next nights cleanly', () => {
  const sim = getUnlockState(
    makeMeta({
      lastCompletedNight: 1,
      lastCompletedDate: '2026-12-09',
      devSimulatedDayOffset: 1,
    }),
    new Date('2026-12-09T20:00:00')
  );
  assert.equal(sim.canOpenParcelTonight, true);
  assert.equal(sim.nextNightNumber, 2);

  const unlockedAll = getUnlockState(
    makeMeta({
      lastCompletedNight: 1,
      lastCompletedDate: '2026-12-09',
      devUnlockAll: true,
    }),
    new Date('2026-12-09T20:00:00')
  );
  assert.equal(unlockedAll.unlockedMaxNight, 28);
  assert.equal(unlockedAll.canOpenParcelTonight, true);
});

test('Post-Night 28 opens the office indefinitely', () => {
  const state = getUnlockState(
    makeMeta({ lastCompletedNight: 28, lastCompletedDate: '2027-01-05' }),
    new Date('2027-01-05T21:00:00')
  );
  assert.equal(state.isPost28OpenOffice, true);
  assert.equal(state.canOpenParcelTonight, true);
});

test('Due missions appear after dueAfterDate', () => {
  const missions: MissionRecord[] = [
    {
      id: 'm1',
      nightNumber: 1,
      objectName: 'Muddy Boot',
      prompt: 'Kick a ball',
      optional: true,
      followUpStatus: 'pending',
      createdAt: '2026-12-09T20:00:00Z',
      dueAfterDate: addDaysToDateString('2026-12-09', 2),
    },
  ];
  assert.equal(getDueMissions(missions, '2026-12-10').length, 0);
  assert.equal(getDueMissions(missions, '2026-12-11').length, 1);
});

test('ICS reminder generator builds valid VCALENDAR payload', () => {
  const ics = buildReminderIcsContent({
    hour: 20,
    minute: 30,
    repeatDays: 14,
    startDate: new Date('2026-12-09T18:00:00'),
  });
  assert.ok(ics.includes('BEGIN:VCALENDAR'));
  assert.ok(ics.includes('RRULE:FREQ=DAILY;COUNT=14'));
  assert.ok(ics.includes('SUMMARY:Mr. Crumb: A parcel is waiting at the office'));
  assert.ok(ics.includes('END:VCALENDAR'));
});

test('Admin early shift unlocks next parcel or opens specific shift without waiting', () => {
  const grantedSeq = getUnlockState(
    makeMeta({
      lastCompletedNight: 1,
      lastCompletedDate: '2026-12-09',
      adminGrantedUpToNight: 3,
    }),
    new Date('2026-12-09T23:00:00')
  );
  assert.equal(grantedSeq.canOpenParcelTonight, true);
  assert.equal(grantedSeq.earlyGrantedByAdmin, true);
  assert.equal(grantedSeq.nextNightNumber, 2);
  assert.equal(grantedSeq.unlockedMaxNight, 3);

  const grantedSpecific = getUnlockState(
    makeMeta({
      lastCompletedNight: 1,
      lastCompletedDate: '2026-12-09',
      adminOpenShiftNight: 14,
    }),
    new Date('2026-12-09T23:00:00')
  );
  assert.equal(grantedSpecific.canOpenParcelTonight, true);
  assert.equal(grantedSpecific.earlyGrantedByAdmin, true);
  assert.equal(grantedSpecific.openSpecificNight, 14);
});
