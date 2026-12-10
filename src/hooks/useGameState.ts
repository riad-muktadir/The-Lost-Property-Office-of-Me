import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  ComplaintRecord,
  GameMeta,
  InspectionRecord,
  MissionRecord,
  ShelfEntry,
} from '../data/types';
import {
  clearAllGameData,
  deleteMediaBlob,
  loadGameSnapshot,
  replaceLocalSnapshot,
  saveComplaintRecord,
  saveGameMeta,
  saveInspectionRecord,
  saveMediaBlob,
  saveMission,
  saveShelfEntry,
} from '../db/indexedDb';
import type { PublicUserProfile, ServerGameSnapshot } from '../utils/apiClient';
import { gameApi } from '../utils/apiClient';
import { getDueMissions, getUnlockState } from '../utils/unlockLogic';

export function useGameState(
  token: string | null,
  user: PublicUserProfile | null
) {
  const userId = user?.id;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [meta, setMeta] = useState<GameMeta | null>(null);
  const [entries, setEntries] = useState<ShelfEntry[]>([]);
  const [missions, setMissions] = useState<MissionRecord[]>([]);
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [inspections, setInspections] = useState<InspectionRecord[]>([]);
  const [activeDevNight, setActiveDevNight] = useState<number | null>(null);

  const syncToServer = useCallback(
    (snapshot: ServerGameSnapshot) => {
      if (!token) return;
      void gameApi.save(token, snapshot).catch(() => {
        // Local IndexedDB keeps changes safely if offline briefly
      });
    },
    [token]
  );

  useEffect(() => {
    if (!token || !userId) {
      setMeta(null);
      setEntries([]);
      setMissions([]);
      setComplaints([]);
      setInspections([]);
      setActiveDevNight(null);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);

    Promise.all([gameApi.load(token), loadGameSnapshot(userId)])
      .then(async ([serverSnap, localSnap]) => {
        if (!active) return;
        // Prefer server snapshot when it has progress or initialized clerkName,
        // otherwise keep whichever has more entries
        const chosen: ServerGameSnapshot =
          serverSnap.entries.length >= localSnap.entries.length
            ? serverSnap
            : localSnap;

        // Server-authoritative admin early-shift grants always apply
        chosen.meta = {
          ...chosen.meta,
          adminGrantedUpToNight: serverSnap.meta.adminGrantedUpToNight ?? null,
          adminOpenShiftNight: serverSnap.meta.adminOpenShiftNight ?? null,
          adminEarlyShiftNote: serverSnap.meta.adminEarlyShiftNote ?? null,
        };

        const params = new URLSearchParams(window.location.search);
        if (params.get('dev') === '1' && !chosen.meta.devModeUnlocked) {
          chosen.meta = { ...chosen.meta, devModeUnlocked: true };
        }
        if (user?.clerkName && (!chosen.meta.clerkName || chosen.meta.clerkName === 'Night Clerk')) {
          chosen.meta = { ...chosen.meta, clerkName: user.clerkName };
        }

        await replaceLocalSnapshot(chosen, userId);
        if (!active) return;

        setMeta(chosen.meta);
        setEntries(chosen.entries.sort((a, b) => a.nightNumber - b.nightNumber));
        setMissions(chosen.missions.sort((a, b) => a.nightNumber - b.nightNumber));
        setComplaints(chosen.complaints.sort((a, b) => a.nightNumber - b.nightNumber));
        setInspections(chosen.inspections.sort((a, b) => a.nightNumber - b.nightNumber));
        setLoading(false);
      })
      .catch(async (err) => {
        if (!active) return;
        try {
          const fallback = await loadGameSnapshot(userId);
          if (!active) return;
          setMeta(fallback.meta);
          setEntries(fallback.entries);
          setMissions(fallback.missions);
          setComplaints(fallback.complaints);
          setInspections(fallback.inspections);
          setLoading(false);
        } catch {
          setError(err instanceof Error ? err.message : 'Unable to open your filing ledger.');
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [token, userId, user?.clerkName]);

  const unlockState = useMemo(() => {
    if (!meta) return null;
    return getUnlockState(meta);
  }, [meta]);

  const dueMissions = useMemo(() => {
    if (!unlockState) return [];
    return getDueMissions(missions, unlockState.effectiveToday);
  }, [missions, unlockState]);

  const updateMeta = useCallback(
    async (updater: (prev: GameMeta) => GameMeta) => {
      if (!userId) return;
      setMeta((prev) => {
        if (!prev) return prev;
        const next = updater(prev);
        void saveGameMeta(next, userId);
        syncToServer({
          meta: next,
          entries,
          missions,
          complaints,
          inspections,
        });
        return next;
      });
    },
    [userId, entries, missions, complaints, inspections, syncToServer]
  );

  const completeIntro = useCallback(
    async (clerkName: string) => {
      if (!meta || !userId) return;
      const trimmed = clerkName.trim() || user?.clerkName || 'Night Clerk';
      const next: GameMeta = {
        ...meta,
        hasSeenIntro: true,
        clerkName: trimmed,
      };
      setMeta(next);
      await saveGameMeta(next, userId);
      syncToServer({
        meta: next,
        entries,
        missions,
        complaints,
        inspections,
      });
    },
    [meta, userId, user?.clerkName, entries, missions, complaints, inspections, syncToServer]
  );

  const completeNight = useCallback(
    async (
      entry: ShelfEntry,
      newMission?: MissionRecord | null,
      compassWords?: [string, string, string] | null
    ) => {
      if (!meta || !unlockState || !userId) return;
      await saveShelfEntry(entry, userId);

      const nextEntries = [
        ...entries.filter((e) => e.nightNumber !== entry.nightNumber),
        entry,
      ].sort((a, b) => a.nightNumber - b.nightNumber);
      setEntries(nextEntries);

      let nextMissions = missions;
      if (newMission) {
        await saveMission(newMission, userId);
        nextMissions = [
          ...missions.filter((m) => m.id !== newMission.id),
          newMission,
        ].sort((a, b) => a.nightNumber - b.nightNumber);
        setMissions(nextMissions);
      }

      const nextCompletedNight = Math.max(meta.lastCompletedNight, entry.nightNumber);
      const clearedSpecific =
        meta.adminOpenShiftNight === entry.nightNumber
          ? null
          : meta.adminOpenShiftNight ?? null;
      const nextMeta: GameMeta = {
        ...meta,
        lastCompletedNight: nextCompletedNight,
        lastCompletedDate:
          entry.nightNumber > meta.lastCompletedNight || !meta.lastCompletedDate
            ? unlockState.effectiveToday
            : meta.lastCompletedDate,
        compassWords: compassWords ?? meta.compassWords,
        adminOpenShiftNight: clearedSpecific,
      };
      setMeta(nextMeta);
      await saveGameMeta(nextMeta, userId);
      setActiveDevNight(null);

      syncToServer({
        meta: nextMeta,
        entries: nextEntries,
        missions: nextMissions,
        complaints,
        inspections,
      });
    },
    [meta, unlockState, userId, entries, missions, complaints, inspections, syncToServer]
  );

  const revisitEntry = useCallback(
    async (nightNumber: number, newText: string) => {
      if (!meta || !unlockState || !userId) return;
      const existing = entries.find((e) => e.nightNumber === nightNumber);
      if (!existing) return;

      const updated: ShelfEntry = {
        ...existing,
        revisitAnswers: [
          ...existing.revisitAnswers,
          { date: unlockState.effectiveToday, text: newText },
        ],
        updatedAt: new Date().toISOString(),
      };
      await saveShelfEntry(updated, userId);
      const nextEntries = entries.map((e) =>
        e.nightNumber === nightNumber ? updated : e
      );
      setEntries(nextEntries);
      syncToServer({
        meta,
        entries: nextEntries,
        missions,
        complaints,
        inspections,
      });
    },
    [meta, entries, unlockState, userId, missions, complaints, inspections, syncToServer]
  );

  const toggleHideEntry = useCallback(
    async (nightNumber: number) => {
      if (!meta || !userId) return;
      const existing = entries.find((e) => e.nightNumber === nightNumber);
      if (!existing) return;

      const updated: ShelfEntry = {
        ...existing,
        hiddenDuringInspection: !existing.hiddenDuringInspection,
        updatedAt: new Date().toISOString(),
      };
      await saveShelfEntry(updated, userId);
      const nextEntries = entries.map((e) =>
        e.nightNumber === nightNumber ? updated : e
      );
      setEntries(nextEntries);
      syncToServer({
        meta,
        entries: nextEntries,
        missions,
        complaints,
        inspections,
      });
    },
    [meta, entries, userId, missions, complaints, inspections, syncToServer]
  );

  const attachMediaToEntry = useCallback(
    async (
      nightNumber: number,
      kind: 'photo' | 'voice',
      blob: Blob,
      mimeType: string
    ): Promise<string> => {
      if (!userId) throw new Error('Account required');
      const id = `${kind}_n${nightNumber}_${Date.now()}`;
      await saveMediaBlob(
        {
          id,
          kind,
          mimeType,
          blob,
          createdAt: new Date().toISOString(),
        },
        userId
      );
      const existing = entries.find((e) => e.nightNumber === nightNumber);
      if (existing && meta) {
        const oldId = kind === 'photo' ? existing.photoId : existing.voiceNoteId;
        if (oldId) {
          void deleteMediaBlob(oldId, userId);
        }
        const updated: ShelfEntry = {
          ...existing,
          photoId: kind === 'photo' ? id : existing.photoId,
          voiceNoteId: kind === 'voice' ? id : existing.voiceNoteId,
          updatedAt: new Date().toISOString(),
        };
        await saveShelfEntry(updated, userId);
        const nextEntries = entries.map((e) =>
          e.nightNumber === nightNumber ? updated : e
        );
        setEntries(nextEntries);
        syncToServer({
          meta,
          entries: nextEntries,
          missions,
          complaints,
          inspections,
        });
      }
      return id;
    },
    [userId, entries, meta, missions, complaints, inspections, syncToServer]
  );

  const removeMediaFromEntry = useCallback(
    async (nightNumber: number, kind: 'photo' | 'voice') => {
      if (!userId || !meta) return;
      const existing = entries.find((e) => e.nightNumber === nightNumber);
      if (!existing) return;
      const mediaId = kind === 'photo' ? existing.photoId : existing.voiceNoteId;
      if (mediaId) {
        await deleteMediaBlob(mediaId, userId);
      }
      const updated: ShelfEntry = {
        ...existing,
        photoId: kind === 'photo' ? undefined : existing.photoId,
        voiceNoteId: kind === 'voice' ? undefined : existing.voiceNoteId,
        updatedAt: new Date().toISOString(),
      };
      await saveShelfEntry(updated, userId);
      const nextEntries = entries.map((e) =>
        e.nightNumber === nightNumber ? updated : e
      );
      setEntries(nextEntries);
      syncToServer({
        meta,
        entries: nextEntries,
        missions,
        complaints,
        inspections,
      });
    },
    [userId, meta, entries, missions, complaints, inspections, syncToServer]
  );

  const recordComplaint = useCallback(
    async (record: ComplaintRecord) => {
      if (!userId || !meta) return;
      await saveComplaintRecord(record, userId);
      const nextComplaints = [
        ...complaints.filter((c) => c.id !== record.id),
        record,
      ].sort((a, b) => a.nightNumber - b.nightNumber);
      setComplaints(nextComplaints);
      syncToServer({
        meta,
        entries,
        missions,
        complaints: nextComplaints,
        inspections,
      });
    },
    [userId, meta, entries, missions, complaints, inspections, syncToServer]
  );

  const recordInspection = useCallback(
    async (record: InspectionRecord) => {
      if (!userId || !meta) return;
      await saveInspectionRecord(record, userId);
      const nextInspections = [
        ...inspections.filter((i) => i.nightNumber !== record.nightNumber),
        record,
      ].sort((a, b) => a.nightNumber - b.nightNumber);
      setInspections(nextInspections);
      syncToServer({
        meta,
        entries,
        missions,
        complaints,
        inspections: nextInspections,
      });
    },
    [userId, meta, entries, missions, complaints, inspections, syncToServer]
  );

  const respondToMission = useCallback(
    async (
      missionId: string,
      status: 'done' | 'not_done' | 'skipped',
      note?: string
    ) => {
      if (!userId || !meta) return;
      const target = missions.find((m) => m.id === missionId);
      if (!target) return;
      const updated: MissionRecord = {
        ...target,
        followUpStatus: status,
        followUpNote: note?.trim() ? note.trim() : target.followUpNote,
      };
      await saveMission(updated, userId);
      const nextMissions = missions.map((m) =>
        m.id === missionId ? updated : m
      );
      setMissions(nextMissions);
      syncToServer({
        meta,
        entries,
        missions: nextMissions,
        complaints,
        inspections,
      });
    },
    [userId, meta, entries, missions, complaints, inspections, syncToServer]
  );

  const recordBonusShift = useCallback(async () => {
    if (!meta || !userId) return;
    const next: GameMeta = {
      ...meta,
      bonusShiftsCompleted: meta.bonusShiftsCompleted + 1,
    };
    setMeta(next);
    await saveGameMeta(next, userId);
    syncToServer({
      meta: next,
      entries,
      missions,
      complaints,
      inspections,
    });
  }, [meta, userId, entries, missions, complaints, inspections, syncToServer]);

  const wipeEverything = useCallback(async () => {
    if (!userId) return;
    const fresh = await clearAllGameData(userId);
    if (token) {
      try {
        const serverFresh = await gameApi.wipe(token);
        await replaceLocalSnapshot(serverFresh, userId);
        setMeta(serverFresh.meta);
        setEntries(serverFresh.entries);
        setMissions(serverFresh.missions);
        setComplaints(serverFresh.complaints);
        setInspections(serverFresh.inspections);
        setActiveDevNight(null);
        return;
      } catch {
        // Fall through to local fresh snapshot
      }
    }
    setMeta(fresh.meta);
    setEntries([]);
    setMissions([]);
    setComplaints([]);
    setInspections([]);
    setActiveDevNight(null);
  }, [userId, token]);

  return {
    loading,
    error,
    meta,
    entries,
    missions,
    complaints,
    inspections,
    unlockState,
    dueMissions,
    activeDevNight,
    setActiveDevNight,
    updateMeta,
    completeIntro,
    completeNight,
    revisitEntry,
    toggleHideEntry,
    attachMediaToEntry,
    removeMediaFromEntry,
    recordComplaint,
    recordInspection,
    respondToMission,
    recordBonusShift,
    wipeEverything,
  };
}
