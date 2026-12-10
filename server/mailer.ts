import crypto from 'node:crypto';
import nodemailer from 'nodemailer';
import { getStore, saveStore } from './store.ts';
import type { EmailDispatchLog, InboxMessage, InboxMessageKind, ServerUserRecord } from './types.ts';

function getSmtpTransporter() {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  if (!host || !user || !pass) return null;

  const port = Number(process.env.SMTP_PORT || '587');
  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

function getLocalDateStr(now: Date): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export async function deliverMessageToUser(
  user: ServerUserRecord,
  options: {
    kind: InboxMessageKind;
    title: string;
    body: string;
    senderName: string;
    surprisePrompt?: string;
    sendEmailCopy?: boolean;
  }
): Promise<EmailDispatchLog | null> {
  const store = getStore();
  if (!store.inbox[user.id]) {
    store.inbox[user.id] = [];
  }

  const inboxMsg: InboxMessage = {
    id: `msg_${crypto.randomUUID()}`,
    kind: options.kind,
    title: options.title,
    body: options.body,
    senderName: options.senderName,
    surprisePrompt: options.surprisePrompt,
    read: false,
    createdAt: new Date().toISOString(),
  };

  store.inbox[user.id].unshift(inboxMsg);

  if (!options.sendEmailCopy) {
    return null;
  }

  const transporter = getSmtpTransporter();
  if (!transporter) {
    const logEntry: EmailDispatchLog = {
      id: `mail_${crypto.randomUUID()}`,
      toEmail: user.email,
      toName: user.fullName,
      subject: options.title,
      deliveryMode: 'inbox_only',
      status: 'sent',
      createdAt: new Date().toISOString(),
    };
    store.emailLogs.unshift(logEntry);
    store.emailLogs = store.emailLogs.slice(0, 100);
    return logEntry;
  }

  try {
    const fromAddr =
      process.env.SMTP_FROM?.trim() ||
      process.env.SMTP_USER?.trim() ||
      'noreply@lostproperty.local';

    await transporter.sendMail({
      from: fromAddr,
      to: user.email,
      subject: options.title,
      text: `${options.body}\n\n— ${options.senderName}`,
    });

    const logEntry: EmailDispatchLog = {
      id: `mail_${crypto.randomUUID()}`,
      toEmail: user.email,
      toName: user.fullName,
      subject: options.title,
      deliveryMode: 'smtp',
      status: 'sent',
      createdAt: new Date().toISOString(),
    };
    store.emailLogs.unshift(logEntry);
    store.emailLogs = store.emailLogs.slice(0, 100);
    return logEntry;
  } catch (err) {
    const logEntry: EmailDispatchLog = {
      id: `mail_${crypto.randomUUID()}`,
      toEmail: user.email,
      toName: user.fullName,
      subject: options.title,
      deliveryMode: 'smtp',
      status: 'failed',
      error: err instanceof Error ? err.message : 'SMTP delivery failed',
      createdAt: new Date().toISOString(),
    };
    store.emailLogs.unshift(logEntry);
    store.emailLogs = store.emailLogs.slice(0, 100);
    return logEntry;
  }
}

export async function dispatchNightlyReminders(
  markDateStr?: string
): Promise<{ deliveredCount: number; smtpConfigured: boolean }> {
  const store = getStore();
  const settings = store.notificationSettings;
  const activeRecipients = store.users.filter(
    (u) => u.status === 'active' && u.emailNotificationsEnabled
  );

  let deliveredCount = 0;
  for (const user of activeRecipients) {
    const personalizedBody = settings.messageTemplate.replace(
      /\{\{name\}\}/g,
      user.clerkName || user.fullName
    );
    await deliverMessageToUser(user, {
      kind: 'nightly_reminder',
      title: settings.subjectTemplate,
      body: personalizedBody,
      senderName: 'Mr. Crumb · Nightly Shift Desk',
      sendEmailCopy: true,
    });
    deliveredCount += 1;
  }

  if (markDateStr) {
    store.notificationSettings.lastAutoDispatchedDate = markDateStr;
  }
  saveStore();

  return {
    deliveredCount,
    smtpConfigured: Boolean(getSmtpTransporter()),
  };
}

export function startNightlyNotificationScheduler(): () => void {
  const timer = setInterval(() => {
    const store = getStore();
    const settings = store.notificationSettings;
    if (!settings.enabled) return;

    const now = new Date();
    const todayStr = getLocalDateStr(now);
    if (settings.lastAutoDispatchedDate === todayStr) return;

    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const targetMinutes = settings.sendHour * 60 + settings.sendMinute;
    if (currentMinutes >= targetMinutes) {
      void dispatchNightlyReminders(todayStr);
    }
  }, 30_000);

  return () => clearInterval(timer);
}
