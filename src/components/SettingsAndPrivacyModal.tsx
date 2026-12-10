import { Calendar, Check, Copy, Download, LogOut, ShieldAlert, ShieldCheck, Trash2, UserCheck, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ETHICS_AND_PRIVACY } from '../data/ethics';
import type { GameMeta } from '../data/types';
import type { ThemeMode } from '../hooks/useTheme';
import type { PublicUserProfile } from '../utils/apiClient';
import { exportAllDataAsJson } from '../utils/exportBundle';
import { downloadReminderIcs } from '../utils/icsReminder';

interface SettingsAndPrivacyModalProps {
  open: boolean;
  onClose: () => void;
  user: PublicUserProfile;
  meta: GameMeta;
  theme: ThemeMode;
  onToggleTheme: () => void;
  reducedMotion: boolean;
  onToggleReducedMotion: (next: boolean) => void;
  onUpdateProfile: (payload: {
    firstName: string;
    lastName: string;
    clerkName: string;
    affiliation: string;
    bio: string;
    preferredReminderTime: string;
    emailNotificationsEnabled: boolean;
  }) => Promise<void>;
  onOpenRulesPopup?: () => void;
  onWipeAllData: () => Promise<void>;
  onSignOut: () => void;
}

export function SettingsAndPrivacyModal({
  open,
  onClose,
  user,
  theme,
  onToggleTheme,
  reducedMotion,
  onToggleReducedMotion,
  onUpdateProfile,
  onOpenRulesPopup,
  onWipeAllData,
  onSignOut,
}: SettingsAndPrivacyModalProps) {
  const [firstName, setFirstName] = useState(user.firstName);
  const [lastName, setLastName] = useState(user.lastName);
  const [clerkName, setClerkName] = useState(user.clerkName);
  const [affiliation, setAffiliation] = useState(user.affiliation);
  const [bio, setBio] = useState(user.bio);
  const [preferredTime, setPreferredTime] = useState(user.preferredReminderTime);
  const [emailOptIn, setEmailOptIn] = useState(user.emailNotificationsEnabled);
  const [profileSaved, setProfileSaved] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  const [reminderHour, setReminderHour] = useState(20);
  const [reminderMinute, setReminderMinute] = useState(30);
  const [repeatDays, setRepeatDays] = useState(28);
  const [icsDownloaded, setIcsDownloaded] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [wiping, setWiping] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFirstName(user.firstName);
    setLastName(user.lastName);
    setClerkName(user.clerkName);
    setAffiliation(user.affiliation);
    setBio(user.bio);
    setPreferredTime(user.preferredReminderTime || '20:00');
    setEmailOptIn(user.emailNotificationsEnabled);
  }, [open, user]);

  if (!open) return null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateProfile({
      firstName,
      lastName,
      clerkName,
      affiliation,
      bio,
      preferredReminderTime: preferredTime,
      emailNotificationsEnabled: emailOptIn,
    });
    setProfileSaved(true);
    window.setTimeout(() => setProfileSaved(false), 2500);
  };

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(user.id);
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 1800);
    } catch {
      // Ignore clipboard permission failure
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await exportAllDataAsJson(user.id);
    } finally {
      setExporting(false);
    }
  };

  const handleWipe = async () => {
    setWiping(true);
    try {
      await onWipeAllData();
      setConfirmWipe(false);
      onClose();
    } finally {
      setWiping(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="w-[94vw] md:w-[68vw] max-w-5xl max-h-[88vh] overflow-y-auto rounded-2xl border border-[#D7CAB0] dark:border-[#4E4135] bg-[#FFFDF7] dark:bg-[#1B1713] text-[#211B15] dark:text-[#F4ECD8] shadow-2xl">
        {/* Top Accent Header */}
        <div className="px-6 py-4 border-b border-[#E6DAC2] dark:border-[#342B22] flex items-center justify-between gap-4">
          <div className="space-y-0.5 min-w-0">
            <p className="font-file-code text-xs font-semibold text-[#246A4D] dark:text-[#52B788]">
              ACCOUNT & PREFERENCES
            </p>
            <h2 id="settings-modal-title" className="font-story text-2xl font-bold tracking-tight">
              User Profile & Settings
            </h2>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5C5144] dark:text-[#B5A892]">
              <span className="truncate">{user.email}</span>
              <span aria-hidden="true">·</span>
              <span>{user.role === 'admin' ? 'Administrator' : 'Clerk'}</span>
              <span aria-hidden="true">·</span>
              <span className="font-file-code text-[11px]">ID: {user.id}</span>
              <button
                type="button"
                onClick={() => void handleCopyId()}
                className="inline-flex items-center gap-1 text-[11px] font-file-code text-[#246A4D] dark:text-[#52B788] hover:underline"
              >
                {copiedId ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedId ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[40px] min-w-[40px] rounded-lg border border-[#D7CAB0] dark:border-[#3B3128] flex items-center justify-center hover:bg-[#F5EFE2] dark:hover:bg-[#2A231C] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Wide 2-Column Body */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
          {/* Left Column: Account Profile Details */}
          <form
            onSubmit={handleSaveProfile}
            className="md:col-span-6 flex flex-col justify-between rounded-xl border border-[#E6DAC2] dark:border-[#342B22] bg-[#FAF6EC] dark:bg-[#14110E] p-5 space-y-3"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-[#246A4D] dark:text-[#52B788]" />
                  <h3 className="text-sm font-bold">Personal Desk Profile</h3>
                </div>
                {onOpenRulesPopup && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenRulesPopup();
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#246A4D] dark:text-[#52B788] hover:underline"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Rules & Privacy</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="text-xs font-semibold">
                  First Name
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="mt-1 w-full min-h-[40px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FFFDF7] dark:bg-[#1E1915] px-3 py-1.5 text-sm"
                  />
                </label>
                <label className="text-xs font-semibold">
                  Last Name
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="mt-1 w-full min-h-[40px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FFFDF7] dark:bg-[#1E1915] px-3 py-1.5 text-sm"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="text-xs font-semibold">
                  Nickname (Desk Badge)
                  <input
                    type="text"
                    value={clerkName}
                    onChange={(e) => setClerkName(e.target.value)}
                    className="mt-1 w-full min-h-[40px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FFFDF7] dark:bg-[#1E1915] px-3 py-1.5 text-sm"
                  />
                </label>
                <label className="text-xs font-semibold">
                  Preferred Reminder Time
                  <input
                    type="time"
                    value={preferredTime}
                    onChange={(e) => setPreferredTime(e.target.value)}
                    className="mt-1 w-full min-h-[40px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FFFDF7] dark:bg-[#1E1915] px-3 py-1.5 text-sm"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="text-xs font-semibold">
                  Affiliation (Optional)
                  <input
                    type="text"
                    value={affiliation}
                    onChange={(e) => setAffiliation(e.target.value)}
                    placeholder="e.g. University or studio"
                    className="mt-1 w-full min-h-[40px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FFFDF7] dark:bg-[#1E1915] px-3 py-1.5 text-sm"
                  />
                </label>
                <label className="text-xs font-semibold">
                  Short Personal Note
                  <input
                    type="text"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Add a personal note..."
                    className="mt-1 w-full min-h-[40px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FFFDF7] dark:bg-[#1E1915] px-3 py-1.5 text-sm"
                  />
                </label>
              </div>

              <label className="flex items-center gap-2 text-xs cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={emailOptIn}
                  onChange={(e) => setEmailOptIn(e.target.checked)}
                  className="w-4 h-4 accent-[#2E7D5B]"
                />
                <span>Receive nightly email & Inbox reminders</span>
              </label>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="submit"
                className="min-h-[40px] rounded-lg bg-[#246A4D] dark:bg-[#2E7D5B] px-5 py-2 text-xs font-semibold text-[#FFFDF7] hover:opacity-95"
              >
                Update Profile
              </button>
              {profileSaved && (
                <span className="text-xs font-semibold text-[#246A4D] dark:text-[#52B788]">
                  Profile saved.
                </span>
              )}
            </div>
          </form>

          {/* Right Column: Appearance, Calendar Reminder & Charter Note */}
          <div className="md:col-span-6 flex flex-col gap-4 justify-between">
            {/* Appearance & Accessibility */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-[#E6DAC2] dark:border-[#342B22] bg-[#FAF6EC] dark:bg-[#14110E] p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold">Office Lighting</p>
                  <p className="text-xs text-[#5C5144] dark:text-[#C7BBA4]">
                    {theme === 'dark' ? 'Dark Mode' : 'Normal Mode'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="min-h-[38px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] px-3 py-1.5 text-xs font-semibold hover:bg-[#EDE2C9] dark:hover:bg-[#251F1A]"
                >
                  Switch
                </button>
              </div>

              <div className="rounded-xl border border-[#E6DAC2] dark:border-[#342B22] bg-[#FAF6EC] dark:bg-[#14110E] p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold">Calm Motion</p>
                  <p className="text-xs text-[#5C5144] dark:text-[#C7BBA4]">
                    Reduced animation
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={reducedMotion}
                  onClick={() => onToggleReducedMotion(!reducedMotion)}
                  className={`min-h-[38px] min-w-[56px] rounded-lg px-3 py-1.5 text-xs font-semibold border ${
                    reducedMotion
                      ? 'bg-[#246A4D] dark:bg-[#2E7D5B] text-[#FFFDF7] border-[#246A4D]'
                      : 'bg-[#FFFDF7] dark:bg-[#251F1A] border-[#C9B791] dark:border-[#4E4135]'
                  }`}
                >
                  {reducedMotion ? 'On' : 'Off'}
                </button>
              </div>
            </div>

            {/* Local .ics Calendar Reminder */}
            <div className="rounded-xl border border-[#E6DAC2] dark:border-[#342B22] bg-[#FAF6EC] dark:bg-[#14110E] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#B87C24] dark:text-[#D99B43]" />
                  <h3 className="text-sm font-bold">Calendar Reminder (.ics)</h3>
                </div>
                {icsDownloaded && (
                  <span className="text-xs font-semibold text-[#246A4D] dark:text-[#52B788]">
                    Downloaded.
                  </span>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2">
                <label className="text-xs text-[#5C5144] dark:text-[#C7BBA4]">
                  Hour
                  <input
                    type="number"
                    min={0}
                    max={23}
                    value={reminderHour}
                    onChange={(e) => setReminderHour(Number(e.target.value))}
                    className="mt-1 w-full min-h-[38px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FFFDF7] dark:bg-[#1E1915] px-3 py-1.5 text-sm tabular-nums"
                  />
                </label>
                <label className="text-xs text-[#5C5144] dark:text-[#C7BBA4]">
                  Minute
                  <input
                    type="number"
                    min={0}
                    max={59}
                    value={reminderMinute}
                    onChange={(e) => setReminderMinute(Number(e.target.value))}
                    className="mt-1 w-full min-h-[38px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FFFDF7] dark:bg-[#1E1915] px-3 py-1.5 text-sm tabular-nums"
                  />
                </label>
                <label className="text-xs text-[#5C5144] dark:text-[#C7BBA4]">
                  Days
                  <input
                    type="number"
                    min={1}
                    max={28}
                    value={repeatDays}
                    onChange={(e) => setRepeatDays(Number(e.target.value))}
                    className="mt-1 w-full min-h-[38px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FFFDF7] dark:bg-[#1E1915] px-3 py-1.5 text-sm tabular-nums"
                  />
                </label>
              </div>
              <button
                type="button"
                onClick={() => {
                  downloadReminderIcs(reminderHour, reminderMinute, repeatDays);
                  setIcsDownloaded(true);
                }}
                className="min-h-[38px] inline-flex items-center gap-2 rounded-lg bg-[#246A4D] dark:bg-[#2E7D5B] px-4 py-1.5 text-xs font-semibold text-[#FFFDF7]"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Download Calendar File (.ics)</span>
              </button>
            </div>

            {/* Ethics & counselling note */}
            <div className="rounded-xl bg-[#F4ECD8] dark:bg-[#231D17] border border-[#D8C9A9] dark:border-[#3B3128] p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[#211B15] dark:text-[#F4ECD8]">
                <ShieldAlert className="w-4 h-4 text-[#246A4D] dark:text-[#52B788] shrink-0" />
                <h3>{ETHICS_AND_PRIVACY.notTherapyTitle}</h3>
              </div>
              <p className="text-xs leading-relaxed text-[#3E352B] dark:text-[#D5C9B4]">
                {ETHICS_AND_PRIVACY.notTherapyBody} {ETHICS_AND_PRIVACY.counsellingNote}
              </p>
            </div>
          </div>
        </div>

        {/* Footer Actions: Export, Reset & Sign Out */}
        <div className="px-6 py-4 border-t border-[#E6DAC2] dark:border-[#342B22] bg-[#FAF6EC]/70 dark:bg-[#16120F] space-y-3">
          {confirmWipe && (
            <div className="rounded-lg border border-[#B54135] bg-[#FDF1EF] dark:bg-[#2B1613] p-3 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs">
                This erases your shelf entries, missions, photos, and voice notes for this account.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={wiping}
                  onClick={handleWipe}
                  className="min-h-[36px] rounded-lg bg-[#B54135] px-4 py-1.5 text-xs font-semibold text-[#FFFDF7]"
                >
                  {wiping ? 'Resetting...' : 'Yes, Reset Everything'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmWipe(false)}
                  className="min-h-[36px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] px-4 py-1.5 text-xs"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={exporting}
                onClick={handleExport}
                className="min-h-[40px] inline-flex items-center gap-2 rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FFFDF7] dark:bg-[#251F1A] px-4 py-2 text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5 text-[#B87C24] dark:text-[#D99B43]" />
                <span>{exporting ? 'Preparing Backup...' : 'Export Backup (JSON)'}</span>
              </button>

              {!confirmWipe && (
                <button
                  type="button"
                  onClick={() => setConfirmWipe(true)}
                  className="min-h-[40px] inline-flex items-center gap-2 rounded-lg border border-[#B54135]/60 px-4 py-2 text-xs font-semibold text-[#A6382D] dark:text-[#E8A097]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Reset My Game Data</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onSignOut}
              className="min-h-[40px] inline-flex items-center gap-2 rounded-lg bg-[#211B15] dark:bg-[#2E2720] px-5 py-2 text-xs font-semibold text-[#FFFDF7] hover:opacity-90"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
