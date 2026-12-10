function pad2(num: number): string {
  return String(num).padStart(2, '0');
}

function toIcsLocalTimestamp(date: Date, hour: number, minute: number): string {
  const y = date.getFullYear();
  const m = pad2(date.getMonth() + 1);
  const d = pad2(date.getDate());
  return `${y}${m}${d}T${pad2(hour)}${pad2(minute)}00`;
}

export function buildReminderIcsContent(options: {
  hour: number;
  minute: number;
  repeatDays: number;
  startDate?: Date;
}): string {
  const start = options.startDate ? new Date(options.startDate) : new Date();
  // Start tomorrow so the reminder feels gentle and unhurried
  start.setDate(start.getDate() + 1);

  const dtStart = toIcsLocalTimestamp(start, options.hour, options.minute);
  const endDate = new Date(start);
  endDate.setMinutes(options.minute + 10);
  const dtEnd = toIcsLocalTimestamp(start, options.hour, endDate.getMinutes());
  const stamp = toIcsLocalTimestamp(new Date(), new Date().getHours(), new Date().getMinutes());
  const uid = `lpo-of-me-${Date.now()}@local.office`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//The Lost Property Office of Me//Gentle Shift Reminder//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `RRULE:FREQ=DAILY;COUNT=${Math.max(1, Math.min(28, options.repeatDays))}`,
    'SUMMARY:Mr. Crumb: A parcel is waiting at the office',
    'DESCRIPTION:Your night-shift parcel is waiting whenever you feel like opening it. Skip or rest anytime—no deadlines or penalties.',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:Mr. Crumb: A parcel is waiting at the office.',
    'TRIGGER:-PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return lines.join('\r\n');
}

export function downloadReminderIcs(hour: number, minute: number, repeatDays: number): void {
  const content = buildReminderIcsContent({ hour, minute, repeatDays });
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'lost-property-office-reminder.ics';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
