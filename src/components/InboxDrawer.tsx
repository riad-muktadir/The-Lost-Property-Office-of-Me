import { Check, CheckCheck, Inbox, Sparkles, Trash2, X } from 'lucide-react';
import type { InboxMessage } from '../utils/apiClient';

interface InboxDrawerProps {
  open: boolean;
  onClose: () => void;
  messages: InboxMessage[];
  onMarkRead: (id: string) => Promise<void>;
  onMarkAllRead: () => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const KIND_LABELS: Record<InboxMessage['kind'], string> = {
  welcome: 'Desk Orientation',
  nightly_reminder: 'Nightly Parcel Notice',
  surprise: 'Special Surprise',
  announcement: 'Office Dispatch',
};

export function InboxDrawer({
  open,
  onClose,
  messages,
  onMarkRead,
  onMarkAllRead,
  onDelete,
}: InboxDrawerProps) {
  if (!open) return null;

  const unreadCount = messages.filter((m) => !m.read).length;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inbox-drawer-title"
    >
      <div className="h-full w-full max-w-md bg-[#FFFDF7] dark:bg-[#191511] text-[#211B15] dark:text-[#F4ECD8] border-l border-[#D7CAB0] dark:border-[#3B3128] shadow-2xl flex flex-col">
        <div className="flex items-center justify-between gap-4 border-b border-[#E6DAC2] dark:border-[#342B22] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Inbox className="w-5 h-5 text-[#246A4D] dark:text-[#52B788]" />
            <div>
              <h2 id="inbox-drawer-title" className="font-story text-lg font-bold">
                Account Inbox
              </h2>
              <p className="text-xs text-[#5C5144] dark:text-[#B5A892]">
                {unreadCount} unread · {messages.length} total dispatches
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close inbox"
            className="min-h-[44px] min-w-[44px] rounded-lg border border-[#D7CAB0] dark:border-[#3B3128] flex items-center justify-center hover:bg-[#F5EFE2] dark:hover:bg-[#251F1A]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {unreadCount > 0 && (
          <div className="px-5 py-2.5 border-b border-[#E6DAC2] dark:border-[#342B22] flex justify-end bg-[#F7F1E4] dark:bg-[#14110E]">
            <button
              type="button"
              onClick={() => void onMarkAllRead()}
              className="min-h-[36px] inline-flex items-center gap-1.5 text-xs font-semibold text-[#246A4D] dark:text-[#52B788] hover:underline"
            >
              <CheckCheck className="w-4 h-4" />
              <span>Mark all read</span>
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.length === 0 ? (
            <div className="rounded-xl border border-[#E6DAC2] dark:border-[#342B22] bg-[#FBF7EE] dark:bg-[#1E1915] p-8 text-center space-y-2">
              <p className="font-story text-base font-bold">Your pigeonhole is quiet.</p>
              <p className="text-xs text-[#5C5144] dark:text-[#B5A892]">
                Nightly reminders, surprises, and official office notices will arrive here.
              </p>
            </div>
          ) : (
            messages.map((msg) => (
              <article
                key={msg.id}
                className={`rounded-xl border p-4 space-y-2.5 transition-colors ${
                  msg.read
                    ? 'border-[#E6DAC2] dark:border-[#342B22] bg-[#FBF7EE] dark:bg-[#161310] opacity-85'
                    : 'border-[#246A4D]/60 dark:border-[#52B788]/60 bg-[#FFFFFF] dark:bg-[#1F1A15]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-file-code text-[#246A4D] dark:text-[#52B788] flex items-center gap-1.5">
                      {msg.kind === 'surprise' && <Sparkles className="w-3.5 h-3.5" />}
                      <span>{KIND_LABELS[msg.kind]}</span>
                      {!msg.read && <span>· Unread</span>}
                    </p>
                    <h3 className="font-story text-base font-bold mt-0.5">{msg.title}</h3>
                  </div>
                  <span className="text-[11px] font-file-code text-[#5C5144] dark:text-[#9E927E] shrink-0">
                    {new Date(msg.createdAt).toLocaleDateString()}
                  </span>
                </div>

                <p className="text-sm leading-relaxed text-[#3E352B] dark:text-[#DED3BD]">
                  {msg.body}
                </p>

                {msg.surprisePrompt && (
                  <div className="rounded-lg border border-[#D7CAB0] dark:border-[#3B3128] bg-[#F5EFE2] dark:bg-[#14110E] p-3 text-xs">
                    <span className="block font-semibold text-[#B87C24] dark:text-[#D99B43]">
                      Enclosed Reflection Prompt:
                    </span>
                    <span className="mt-0.5 block italic">{msg.surprisePrompt}</span>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#EAE0CA] dark:border-[#2C241D]">
                  <span className="text-[11px] text-[#5C5144] dark:text-[#9E927E]">
                    From {msg.senderName}
                  </span>
                  <div className="flex items-center gap-2">
                    {!msg.read && (
                      <button
                        type="button"
                        onClick={() => void onMarkRead(msg.id)}
                        className="min-h-[36px] inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold text-[#246A4D] dark:text-[#52B788] hover:bg-[#ECF5F0] dark:hover:bg-[#232D27]"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Read</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void onDelete(msg.id)}
                      aria-label="Delete message"
                      className="min-h-[36px] inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-[#A6382D] dark:text-[#E29A8E] hover:bg-[#FDF1EF] dark:hover:bg-[#2E1B18]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
