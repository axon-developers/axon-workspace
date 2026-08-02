export interface ParsedTaskInput {
  title: string;
  dueDate?: string;
  dueTime?: string;
  projectId?: string;
  sectionName?: string;
  label?: string;
  priority: 'P1' | 'P2' | 'P3' | 'P4';
  recurringType?: 'none' | 'daily' | 'weekly' | 'monthly' | 'weekdays';
  recurringDay?: string;
  reminderMinutesBefore?: number;
}

const DAY_MAP: Record<string, string> = {
  monday: 'MON', tuesday: 'TUE', wednesday: 'WED',
  thursday: 'THU', friday: 'FRI', saturday: 'SAT', sunday: 'SUN'
};

export function parseTaskInput(input: string): ParsedTaskInput {
  let title = input;
  let priority: 'P1' | 'P2' | 'P3' | 'P4' = 'P4';
  let projectId: string | undefined;
  let sectionName: string | undefined;
  let label: string | undefined;
  let dueDate: string | undefined;
  let dueTime: string | undefined;
  let recurringType: 'none' | 'daily' | 'weekly' | 'monthly' | 'weekdays' | undefined;
  let recurringDay: string | undefined;
  let reminderMinutesBefore: number | undefined;

  const today = new Date();

  // 1. Parse Priority (p1, p2, p3, p4)
  const priorityMatch = title.match(/\b(p1|p2|p3|p4)\b/i);
  if (priorityMatch) {
    priority = priorityMatch[1].toUpperCase() as 'P1' | 'P2' | 'P3' | 'P4';
    title = title.replace(priorityMatch[0], '').trim();
  }

  // 2. Parse Project (#projectName)
  const projectMatch = title.match(/#([a-zA-Z0-9_\-]+)/);
  if (projectMatch) {
    projectId = projectMatch[1].toLowerCase();
    title = title.replace(projectMatch[0], '').trim();
  }

  // 3. Parse Section (/sectionName)
  const sectionMatch = title.match(/\/([a-zA-Z0-9_\-]+)/);
  if (sectionMatch) {
    sectionName = sectionMatch[1];
    title = title.replace(sectionMatch[0], '').trim();
  }

  // 4. Parse Label (@labelName)
  const labelMatch = title.match(/@([a-zA-Z0-9_\-]+)/);
  if (labelMatch) {
    label = labelMatch[1];
    title = title.replace(labelMatch[0], '').trim();
  }

  // 5. Parse Reminders ("remind 15m", "remind 10 min", "remind 1h")
  const reminderMatch = title.match(/\bremind\s+(\d+)\s*(m|min|mins|h|hr|hrs)?\s*(before)?\b/i);
  if (reminderMatch) {
    const amount = parseInt(reminderMatch[1], 10);
    const unit = reminderMatch[2] ? reminderMatch[2].toLowerCase() : 'm';
    reminderMinutesBefore = unit.startsWith('h') ? amount * 60 : amount;
    title = title.replace(reminderMatch[0], '').trim();
  }

  // 6. Parse Recurring Patterns (BEFORE date parsing)
  if (/\b(every\s+day|daily)\b/i.test(title)) {
    recurringType = 'daily';
    title = title.replace(/\b(every\s+day|daily)\b/i, '').trim();
  } else if (/\b(every\s+weekday|weekdays)\b/i.test(title)) {
    recurringType = 'weekdays';
    title = title.replace(/\b(every\s+weekday|weekdays)\b/i, '').trim();
  } else if (/\b(every\s+week|weekly)\b/i.test(title)) {
    recurringType = 'weekly';
    title = title.replace(/\b(every\s+week|weekly)\b/i, '').trim();
  } else if (/\bevery\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i.test(title)) {
    const everyDayMatch = title.match(/\bevery\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i);
    if (everyDayMatch) {
      recurringType = 'weekly';
      recurringDay = DAY_MAP[everyDayMatch[1].toLowerCase()];
      title = title.replace(everyDayMatch[0], '').trim();
    }
  } else if (/\b(every\s+month|monthly)\b/i.test(title)) {
    recurringType = 'monthly';
    title = title.replace(/\b(every\s+month|monthly)\b/i, '').trim();
  } else if (/\bevery\s+(\d{1,2})(st|nd|rd|th)?\b/i.test(title)) {
    const dayNumMatch = title.match(/\bevery\s+(\d{1,2})(st|nd|rd|th)?\b/i);
    if (dayNumMatch) {
      recurringType = 'monthly';
      recurringDay = dayNumMatch[1];
      title = title.replace(dayNumMatch[0], '').trim();
    }
  }

  // 7. Parse Relative Date Keywords ("in 3 days", "in 1 day", "in 2 weeks")
  const relativeDaysMatch = title.match(/\bin\s+(\d+)\s+(day|days|week|weeks)\b/i);
  if (relativeDaysMatch) {
    const amount = parseInt(relativeDaysMatch[1], 10);
    const unit = relativeDaysMatch[2].toLowerCase();
    const futureDate = new Date(today);
    futureDate.setDate(futureDate.getDate() + (unit.startsWith('week') ? amount * 7 : amount));
    dueDate = futureDate.toISOString().split('T')[0];
    title = title.replace(relativeDaysMatch[0], '').trim();
  } else if (/\b(today)\b/i.test(title)) {
    dueDate = today.toISOString().split('T')[0];
    title = title.replace(/\b(today)\b/i, '').trim();
  } else if (/\b(tomorrow)\b/i.test(title)) {
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    dueDate = tomorrow.toISOString().split('T')[0];
    title = title.replace(/\b(tomorrow)\b/i, '').trim();
  } else if (/\b(next monday)\b/i.test(title)) {
    const nextMon = new Date(today);
    nextMon.setDate(nextMon.getDate() + ((1 + 7 - nextMon.getDay()) % 7 || 7));
    dueDate = nextMon.toISOString().split('T')[0];
    title = title.replace(/\b(next monday)\b/i, '').trim();
  } else if (/\b(this week)\b/i.test(title)) {
    const sunday = new Date(today);
    sunday.setDate(sunday.getDate() + (7 - sunday.getDay()));
    dueDate = sunday.toISOString().split('T')[0];
    title = title.replace(/\b(this week)\b/i, '').trim();
  }

  // 8. Parse Time (e.g., "at 5pm", "at 10:30am", "17:00")
  const timeMatch = title.match(/\bat\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i);
  if (timeMatch) {
    let hrs = parseInt(timeMatch[1], 10);
    const mins = timeMatch[2] ? timeMatch[2] : '00';
    const ampm = timeMatch[3] ? timeMatch[3].toLowerCase() : null;

    if (ampm === 'pm' && hrs < 12) hrs += 12;
    if (ampm === 'am' && hrs === 12) hrs = 0;

    dueTime = `${String(hrs).padStart(2, '0')}:${mins}`;
    title = title.replace(timeMatch[0], '').trim();
  }

  // Clean up trailing spaces and punctuation
  title = title.replace(/\s+/g, ' ').replace(/[,;.]$/, '').trim();

  return {
    title: title || input,
    dueDate,
    dueTime,
    projectId,
    sectionName,
    label,
    priority,
    recurringType,
    recurringDay,
    reminderMinutesBefore
  };
}
