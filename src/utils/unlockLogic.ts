import type { GameMeta, MissionRecord } from '../data/types';

export function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayLocalDate(now: Date = new Date()): string {
  return formatLocalDate(now);
}

export function addDaysToDateString(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + days);
  return formatLocalDate(dt);
}

export function getEffectiveCalendarDate(
  simulatedDayOffset: number = 0,
  now: Date = new Date()
): string {
  const base = formatLocalDate(now);
  if (!simulatedDayOffset) return base;
  return addDaysToDateString(base, simulatedDayOffset);
}

export function isInspectionNightNumber(nightNumber: number): boolean {
  return nightNumber === 7 || nightNumber === 14 || nightNumber === 21 || nightNumber === 28;
}

export function getWeekdayIndex(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.getDay();
}

export interface UnlockState {
  effectiveToday: string;
  nextNightNumber: number; // 1..28 (or 28 when finished)
  canOpenParcelTonight: boolean;
  isRestingUntilTomorrow: boolean;
  isPost28OpenOffice: boolean;
  unlockedMaxNight: number;
  earlyGrantedByAdmin: boolean;
  openSpecificNight: number | null;
}

export function getUnlockState(meta: GameMeta, now: Date = new Date()): UnlockState {
  const effectiveToday = getEffectiveCalendarDate(meta.devSimulatedDayOffset, now);
  const adminGrantedUpTo =
    typeof meta.adminGrantedUpToNight === 'number' &&
    meta.adminGrantedUpToNight >= 1 &&
    meta.adminGrantedUpToNight <= 28
      ? meta.adminGrantedUpToNight
      : null;
  const openSpecificNight =
    typeof meta.adminOpenShiftNight === 'number' &&
    meta.adminOpenShiftNight >= 1 &&
    meta.adminOpenShiftNight <= 28
      ? meta.adminOpenShiftNight
      : null;

  if (meta.lastCompletedNight >= 28 && !openSpecificNight) {
    return {
      effectiveToday,
      nextNightNumber: 28,
      canOpenParcelTonight: true,
      isRestingUntilTomorrow: false,
      isPost28OpenOffice: true,
      unlockedMaxNight: 28,
      earlyGrantedByAdmin: false,
      openSpecificNight: null,
    };
  }

  const nextNightNumber = Math.min(28, Math.max(1, meta.lastCompletedNight + 1));

  if (meta.devUnlockAll) {
    return {
      effectiveToday,
      nextNightNumber,
      canOpenParcelTonight: true,
      isRestingUntilTomorrow: false,
      isPost28OpenOffice: false,
      unlockedMaxNight: 28,
      earlyGrantedByAdmin: false,
      openSpecificNight,
    };
  }

  if (openSpecificNight !== null) {
    return {
      effectiveToday,
      nextNightNumber,
      canOpenParcelTonight: true,
      isRestingUntilTomorrow: false,
      isPost28OpenOffice: false,
      unlockedMaxNight: Math.max(
        nextNightNumber,
        openSpecificNight,
        adminGrantedUpTo ?? 0
      ),
      earlyGrantedByAdmin: true,
      openSpecificNight,
    };
  }

  if (adminGrantedUpTo !== null && nextNightNumber <= adminGrantedUpTo) {
    return {
      effectiveToday,
      nextNightNumber,
      canOpenParcelTonight: true,
      isRestingUntilTomorrow: false,
      isPost28OpenOffice: false,
      unlockedMaxNight: Math.max(adminGrantedUpTo, meta.lastCompletedNight),
      earlyGrantedByAdmin: true,
      openSpecificNight: null,
    };
  }

  if (meta.lastCompletedNight === 0 || !meta.lastCompletedDate) {
    return {
      effectiveToday,
      nextNightNumber: 1,
      canOpenParcelTonight: true,
      isRestingUntilTomorrow: false,
      isPost28OpenOffice: false,
      unlockedMaxNight: 1,
      earlyGrantedByAdmin: false,
      openSpecificNight: null,
    };
  }

  const isNewCalendarDay = effectiveToday > meta.lastCompletedDate;

  return {
    effectiveToday,
    nextNightNumber,
    canOpenParcelTonight: isNewCalendarDay,
    isRestingUntilTomorrow: !isNewCalendarDay,
    isPost28OpenOffice: false,
    unlockedMaxNight: isNewCalendarDay ? nextNightNumber : meta.lastCompletedNight,
    earlyGrantedByAdmin: false,
    openSpecificNight: null,
  };
}

export function getDueMissions(
  missions: MissionRecord[],
  effectiveToday: string
): MissionRecord[] {
  return missions.filter(
    (m) => m.followUpStatus === 'pending' && m.dueAfterDate <= effectiveToday
  );
}
