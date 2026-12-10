import { Copy, Printer } from 'lucide-react';
import { useState } from 'react';
import { MrCrumbSvg } from '../assets/svg/MrCrumbSvg';
import { ETHICS_AND_PRIVACY } from '../data/ethics';
import { REPORT_CORPORATE_TITLES } from '../data/reportCopy';
import type { ComplaintRecord, GameMeta, MissionRecord, ShelfEntry } from '../data/types';

interface MonthlyReportProps {
  meta: GameMeta;
  entries: ShelfEntry[];
  missions: MissionRecord[];
  complaints: ComplaintRecord[];
}

export function MonthlyReport({
  meta,
  entries,
  missions,
  complaints,
}: MonthlyReportProps) {
  const [copied, setCopied] = useState(false);

  const reclaimedCount = entries.filter((e) => e.decision === 'take_home').length;
  const releasedCount = entries.filter((e) => e.decision === 'release').length;
  const visitedCount = entries.filter((e) => e.decision === 'visit').length;
  const keptCount = entries.filter((e) => e.decision === 'keep').length;

  const talkedOutCount = entries.filter((e) => e.trace === 'talked_out_of_it').length;
  const busyCount = entries.filter((e) => e.trace === 'life_got_busy').length;
  const putDownCount = entries.filter((e) => e.trace === 'put_it_down').length;
  const notSureCount = entries.filter((e) => e.trace === 'not_sure').length;

  const missionsTried = missions.filter((m) => m.followUpStatus === 'done').length;
  const skippedCount = entries.filter((e) => e.skippedQuestion).length;

  const titleIndex = (reclaimedCount + releasedCount + entries.length) % REPORT_CORPORATE_TITLES.length;
  const honoraryTitle = REPORT_CORPORATE_TITLES[titleIndex];

  const handleCopySummary = async () => {
    const summary = [
      `THE LOST PROPERTY OFFICE OF ME — MONTHLY AUTHENTICITY REPORT`,
      `Clerk: ${meta.clerkName} (${honoraryTitle})`,
      `Items reclaimed (lit windows): ${reclaimedCount}`,
      `Items released with dignity (paper lanterns): ${releasedCount}`,
      `Memories visited (brass plaques): ${visitedCount}`,
      `Items kept patiently on shelf: ${keptCount}`,
      `Complaints resolved: ${complaints.length}`,
      `Compass bearings: ${meta.compassWords ? meta.compassWords.join(' · ') : 'Unengraved'}`,
      `Status: Still under construction.`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-[#F4ECD8] text-[#211B15] p-6 sm:p-8 border-2 border-[#C9B791] shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#D8C9A9] pb-5">
          <div>
            <p className="text-xs font-file-code text-[#5C5144]">
              DEPARTMENTAL PERFORMANCE & PARCEL REVIEW
            </p>
            <h2 className="font-story text-2xl sm:text-3xl font-bold mt-1">
              Monthly Authenticity Report
            </h2>
            <p className="text-sm text-[#473D32] mt-1">
              Issued to <strong>{meta.clerkName}</strong> · Honorary Title:{' '}
              <em>{honoraryTitle}</em>
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <MrCrumbSvg mood="proud" className="w-16 h-16" />
            <span className="border-2 border-[#B54135] px-2.5 py-1 font-file-code text-xs font-bold text-[#B54135] -rotate-3">
              STILL UNDER CONSTRUCTION
            </span>
          </div>
        </div>

        {/* Corporate-comedy ledger grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Items reclaimed', value: reclaimedCount, note: 'Lit windows' },
            { label: 'Released with dignity', value: releasedCount, note: 'Paper lanterns' },
            { label: 'Memories visited', value: visitedCount, note: 'Brass plaques' },
            { label: 'Complaints resolved', value: complaints.length, note: 'Forms stamped' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl bg-[#EAE0C8] p-4 border border-[#D0C09E]"
            >
              <p className="text-xs font-semibold text-[#5C5144]">{stat.label}</p>
              <p className="font-file-code text-2xl font-bold mt-1">{stat.value}</p>
              <p className="text-xs text-[#5C5144] mt-0.5">{stat.note}</p>
            </div>
          ))}
        </div>

        {/* Excuses filed & real-life ledger */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl bg-[#FCF7EC] p-4 border border-[#D8C9A9] space-y-2">
            <h3 className="font-story text-base font-bold">Excuses & Origins Filed</h3>
            <ul className="text-sm space-y-1.5 text-[#3E352B]">
              <li className="flex justify-between">
                <span>Someone talked me out of it</span>
                <span className="font-file-code font-semibold">{talkedOutCount}</span>
              </li>
              <li className="flex justify-between">
                <span>Life got busy</span>
                <span className="font-file-code font-semibold">{busyCount}</span>
              </li>
              <li className="flex justify-between">
                <span>I put it down myself</span>
                <span className="font-file-code font-semibold">{putDownCount}</span>
              </li>
              <li className="flex justify-between">
                <span>Not sure / mysterious origins</span>
                <span className="font-file-code font-semibold">{notSureCount}</span>
              </li>
            </ul>
          </div>

          <div className="rounded-xl bg-[#FCF7EC] p-4 border border-[#D8C9A9] space-y-2">
            <h3 className="font-story text-base font-bold">Desk Notes & Bearings</h3>
            <ul className="text-sm space-y-1.5 text-[#3E352B]">
              <li className="flex justify-between">
                <span>Kept safely on shelf</span>
                <span className="font-file-code font-semibold">{keptCount}</span>
              </li>
              <li className="flex justify-between">
                <span>Questions kindly skipped</span>
                <span className="font-file-code font-semibold">{skippedCount}</span>
              </li>
              <li className="flex justify-between">
                <span>Tiny missions attempted</span>
                <span className="font-file-code font-semibold">{missionsTried}</span>
              </li>
              <li className="flex justify-between gap-2">
                <span>Compass words</span>
                <span className="font-semibold text-right">
                  {meta.compassWords ? meta.compassWords.join(' · ') : 'Not yet engraved'}
                </span>
              </li>
            </ul>
          </div>
        </div>

        <p className="text-xs text-[#5C5144] border-t border-[#D8C9A9] pt-4 leading-relaxed">
          {ETHICS_AND_PRIVACY.reportPrivacyNote} {ETHICS_AND_PRIVACY.notTherapyBody}
        </p>

        <div className="no-print flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleCopySummary}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-[#2E7D5B] px-4 py-2 text-sm font-semibold text-[#F4ECD8] hover:bg-[#38946D] transition-colors"
          >
            <Copy className="w-4 h-4" />
            <span>{copied ? 'Summary Copied' : 'Copy Text Summary'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-lg border border-[#8E816C] px-4 py-2 text-sm font-semibold text-[#211B15] hover:bg-[#E7DBC0] transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>Print / Save as PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
}
