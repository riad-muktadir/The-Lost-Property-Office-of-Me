import { useState } from 'react';
import { MISSION_FOLLOWUP_COPY } from '../data/characters';
import type { MissionRecord } from '../data/types';

interface MissionCheckInBannerProps {
  mission: MissionRecord;
  onRespond: (
    missionId: string,
    status: 'done' | 'not_done' | 'skipped',
    note?: string
  ) => Promise<void>;
}

export function MissionCheckInBanner({
  mission,
  onRespond,
}: MissionCheckInBannerProps) {
  const [note, setNote] = useState('');
  const [reaction, setReaction] = useState<string | null>(null);

  const handlePick = async (status: 'done' | 'not_done' | 'skipped', text: string) => {
    setReaction(text);
    await onRespond(mission.id, status, note);
  };

  return (
    <div className="rounded-xl bg-[#F4ECD8] text-[#211B15] p-4 sm:p-5 border border-[#D8C9A9] space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-xs font-file-code text-[#246A4D]">
          MISSION CHECK-IN · {mission.objectName}
        </p>
        <span className="text-xs text-[#5C5144]">No deadline · No penalty</span>
      </div>

      <p className="font-story text-base font-bold">{mission.prompt}</p>
      <p className="text-sm text-[#473D32]">{MISSION_FOLLOWUP_COPY.prompt}</p>

      {!reaction ? (
        <div className="space-y-2.5">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional brief note..."
            className="w-full min-h-[44px] rounded-lg border border-[#BCA982] bg-[#FCF7EC] px-3 py-2 text-sm text-[#211B15]"
          />
          <div className="flex flex-wrap gap-2">
            {MISSION_FOLLOWUP_COPY.options.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => void handlePick(opt.id, opt.reaction)}
                className="min-h-[44px] rounded-lg border border-[#BCA982] bg-[#FCF7EC] px-3.5 py-2 text-xs font-semibold text-[#211B15] hover:bg-[#246A4D] hover:text-[#FFFDF7] hover:border-[#246A4D] transition-colors"
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <p className="text-sm italic text-[#246A4D]">{reaction}</p>
      )}
    </div>
  );
}

export function MissionsLedgerView({
  missions,
  onRespond,
}: {
  missions: MissionRecord[];
  onRespond: (
    missionId: string,
    status: 'done' | 'not_done' | 'skipped',
    note?: string
  ) => Promise<void>;
}) {
  if (missions.length === 0) {
    return (
      <div className="rounded-2xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#FFFDF7] dark:bg-[#1A1511] p-8 text-center space-y-2">
        <h2 className="font-story text-xl font-bold">Pocket Missions Ledger</h2>
        <p className="text-sm text-[#5C5144] dark:text-[#C7BBA4]">
          When you choose “Take Home” for an object, its optional real-life gesture appears here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-story text-xl font-bold">
          Pocket Missions ({missions.length})
        </h2>
        <p className="text-xs text-[#5C5144] dark:text-[#B5A892]">
          Badly is fine · No streaks or penalties
        </p>
      </div>

      <div className="space-y-3">
        {missions.map((m) => (
          <div
            key={m.id}
            className="rounded-xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#FFFDF7] dark:bg-[#1D1814] p-4 sm:p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-file-code text-[#B87C24] dark:text-[#D99B43]">
                NIGHT {String(m.nightNumber).padStart(2, '0')} · {m.objectName}
              </p>
              <span className="text-xs text-[#5C5144] dark:text-[#C7BBA4]">
                {m.followUpStatus === 'done'
                  ? 'Attempted'
                  : m.followUpStatus === 'not_done'
                    ? 'Awaiting calmly'
                    : m.followUpStatus === 'skipped'
                      ? 'Set aside'
                      : 'Open'}
              </span>
            </div>

            <p className="font-story text-base">{m.prompt}</p>
            {m.followUpNote && (
              <p className="text-xs italic text-[#5C5144] dark:text-[#C7BBA4]">
                Note: “{m.followUpNote}”
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              {MISSION_FOLLOWUP_COPY.options.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => void onRespond(m.id, opt.id)}
                  className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors ${
                    m.followUpStatus === opt.id
                      ? 'bg-[#246A4D] dark:bg-[#2E7D5B] text-[#FFFDF7] border-[#246A4D] dark:border-[#52B788]'
                      : 'bg-[#F5EFE2] dark:bg-[#251F1A] text-[#211B15] dark:text-[#D8CCB8] border-[#D7CAB0] dark:border-[#3B3128] hover:bg-[#EAE0CC] dark:hover:bg-[#312922]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
