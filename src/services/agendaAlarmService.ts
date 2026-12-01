export type AlarmCategory = 'wake' | 'medicine' | 'study' | 'custom';
export type AlarmRepeatMode = 'daily' | 'once' | 'weekdays';
export type AlarmSoundType = 'soft_tone' | 'meow' | 'miau_speech';

export interface AgendaAlarmItem {
  id: string;
  ownerId: string;
  title: string;
  category: AlarmCategory;
  time: string; // HH:MM
  repeatMode: AlarmRepeatMode;
  weekdays: number[]; // 0=Dom .. 6=Sab
  soundType: AlarmSoundType;
  enabled: boolean;
  snoozedUntilMs: number | null;
  lastTriggeredKey: string; // YYYY-MM-DD HH:MM
  lastCompletedAtMs: number | null;
  createdAtMs: number;
}

export interface AgendaCompletionLog {
  id: string;
  alarmId: string;
  title: string;
  category: AlarmCategory;
  actionLabel: string;
  completedAtMs: number;
}

export interface AgendaStoreSnapshot {
  ownerId: string;
  alarms: AgendaAlarmItem[];
  completionLogs: AgendaCompletionLog[];
}

export interface UpsertAlarmInput {
  id?: string;
  title: string;
  category: AlarmCategory;
  time: string;
  repeatMode: AlarmRepeatMode;
  weekdays?: number[];
  soundType: AlarmSoundType;
  enabled?: boolean;
}

export const ALARM_CATEGORY_META: Record<
  AlarmCategory,
  {
    label: string;
    emoji: string;
    defaultTitle: string;
    defaultTime: string;
    completeButtonLabel: string;
    badgeClasses: string;
  }
> = {
  wake: {
    label: 'Acordar',
    emoji: '⏰',
    defaultTitle: 'Hora de acordar!',
    defaultTime: '07:30',
    completeButtonLabel: 'Já acordei!',
    badgeClasses: 'bg-amber-100 text-amber-900 border-amber-200',
  },
  medicine: {
    label: 'Tomar Remédio',
    emoji: '💊',
    defaultTitle: 'Hora do remédio',
    defaultTime: '08:00',
    completeButtonLabel: 'Registrar remédio',
    badgeClasses: 'bg-rose-100 text-rose-900 border-rose-200',
  },
  study: {
    label: 'Estudar',
    emoji: '📚',
    defaultTitle: 'Hora de estudar com o Miau',
    defaultTime: '15:00',
    completeButtonLabel: 'Começar estudo',
    badgeClasses: 'bg-sky-100 text-sky-900 border-sky-200',
  },
  custom: {
    label: 'Outro',
    emoji: '📌',
    defaultTitle: 'Lembrete do Miau',
    defaultTime: '18:00',
    completeButtonLabel: 'Concluir',
    badgeClasses: 'bg-purple-100 text-purple-900 border-purple-200',
  },
};

export const WEEKDAY_SHORT_LABELS = [
  'Dom',
  'Seg',
  'Ter',
  'Qua',
  'Qui',
  'Sex',
  'Sáb',
] as const;

const STORAGE_KEY_PREFIX = 'miau_agenda_alarms_v1_';

export function isValidTimeString(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test((value || '').trim());
}

export function formatTimeHHMM(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function formatMinuteKey(date: Date): string {
  const y = date.getFullYear();
  const mo = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${mo}-${d} ${formatTimeHHMM(date)}`;
}

export function formatAgendaScheduleSummary(alarm: AgendaAlarmItem): string {
  if (alarm.repeatMode === 'daily') return 'Todos os dias';
  if (alarm.repeatMode === 'once') return 'Pontual (uma vez)';
  const days = [...new Set(alarm.weekdays)]
    .filter((d) => d >= 0 && d <= 6)
    .sort((a, b) => a - b);
  if (days.length === 0) return 'Dias selecionados';
  if (days.length === 7) return 'Todos os dias';
  return days.map((d) => WEEKDAY_SHORT_LABELS[d]).join(', ');
}

export function buildFriendlyAlarmCareMessage(
  alarm: AgendaAlarmItem,
  petName = 'Miau'
): string {
  const name = (petName || 'Miau').trim() || 'Miau';
  if (alarm.category === 'wake') {
    return `Bom dia! O ${name} está te chamando carinhosamente: "${alarm.title}". Que tal espreguiçar e começar o dia?`;
  }
  if (alarm.category === 'medicine') {
    return `Hora de cuidar da saúde! O ${name} lembrou você: "${alarm.title}". Assim que tomar, toque em Registrar!`;
  }
  if (alarm.category === 'study') {
    return `Bora aprender juntos! O ${name} separou este horário para "${alarm.title}". Vamos lá?`;
  }
  return `Ei! O ${name} trouxe um lembrete importante para agora (${alarm.time}): "${alarm.title}".`;
}

export function buildCompletionActionLabel(
  alarm: AgendaAlarmItem,
  now: Date
): string {
  const hhmm = formatTimeHHMM(now);
  if (alarm.category === 'medicine') {
    return `Remédio registrado às ${hhmm}`;
  }
  if (alarm.category === 'study') {
    return `Estudo iniciado às ${hhmm}`;
  }
  if (alarm.category === 'wake') {
    return `Despertar concluído às ${hhmm}`;
  }
  return `${alarm.title} concluído às ${hhmm}`;
}

export function isAlarmScheduledForNow(
  alarm: AgendaAlarmItem,
  now: Date
): boolean {
  if (!alarm.enabled) return false;
  const nowMs = now.getTime();
  const minuteKey = formatMinuteKey(now);

  if (alarm.lastTriggeredKey === minuteKey) {
    return false;
  }

  if (alarm.snoozedUntilMs !== null && nowMs >= alarm.snoozedUntilMs) {
    return true;
  }

  const currentHHMM = formatTimeHHMM(now);
  if (currentHHMM !== alarm.time) {
    return false;
  }

  if (alarm.repeatMode === 'daily' || alarm.repeatMode === 'once') {
    return true;
  }

  const day = now.getDay();
  return alarm.weekdays.includes(day);
}

class AgendaAlarmService {
  private ownerId = 'guest';
  private store: AgendaStoreSnapshot = {
    ownerId: 'guest',
    alarms: [],
    completionLogs: [],
  };

  constructor() {
    this.store = this.loadStore('guest');
  }

  private getStorageKey(ownerId: string): string {
    return `${STORAGE_KEY_PREFIX}${ownerId || 'guest'}`;
  }

  private createStarterDefaults(ownerId: string): AgendaAlarmItem[] {
    const now = Date.now();
    return [
      {
        id: `starter_wake_${ownerId}`,
        ownerId,
        title: 'Acordar com o Miau',
        category: 'wake',
        time: '07:30',
        repeatMode: 'weekdays',
        weekdays: [1, 2, 3, 4, 5],
        soundType: 'soft_tone',
        enabled: false,
        snoozedUntilMs: null,
        lastTriggeredKey: '',
        lastCompletedAtMs: null,
        createdAtMs: now,
      },
      {
        id: `starter_med_${ownerId}`,
        ownerId,
        title: 'Tomar remédio / vitamina',
        category: 'medicine',
        time: '08:00',
        repeatMode: 'daily',
        weekdays: [0, 1, 2, 3, 4, 5, 6],
        soundType: 'meow',
        enabled: false,
        snoozedUntilMs: null,
        lastTriggeredKey: '',
        lastCompletedAtMs: null,
        createdAtMs: now + 1,
      },
      {
        id: `starter_study_${ownerId}`,
        ownerId,
        title: 'Estudar no Vamos Aprender',
        category: 'study',
        time: '15:00',
        repeatMode: 'weekdays',
        weekdays: [1, 2, 3, 4, 5],
        soundType: 'miau_speech',
        enabled: false,
        snoozedUntilMs: null,
        lastTriggeredKey: '',
        lastCompletedAtMs: null,
        createdAtMs: now + 2,
      },
    ];
  }

  public loadStore(ownerId: string): AgendaStoreSnapshot {
    const cleanOwner = ownerId || 'guest';
    const defaultStore: AgendaStoreSnapshot = {
      ownerId: cleanOwner,
      alarms: this.createStarterDefaults(cleanOwner),
      completionLogs: [],
    };
    try {
      if (typeof localStorage === 'undefined') return defaultStore;
      const raw = localStorage.getItem(this.getStorageKey(cleanOwner));
      if (!raw) return defaultStore;
      const parsed = JSON.parse(raw) as Partial<AgendaStoreSnapshot>;
      const alarms = Array.isArray(parsed.alarms)
        ? parsed.alarms
            .filter(
              (a): a is AgendaAlarmItem =>
                Boolean(a) &&
                typeof a.id === 'string' &&
                typeof a.title === 'string' &&
                isValidTimeString(a.time)
            )
            .map((a) => ({
              ...a,
              ownerId: cleanOwner,
              weekdays: Array.isArray(a.weekdays)
                ? a.weekdays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
                : [1, 2, 3, 4, 5],
              snoozedUntilMs:
                typeof a.snoozedUntilMs === 'number' ? a.snoozedUntilMs : null,
              lastTriggeredKey:
                typeof a.lastTriggeredKey === 'string' ? a.lastTriggeredKey : '',
              lastCompletedAtMs:
                typeof a.lastCompletedAtMs === 'number'
                  ? a.lastCompletedAtMs
                  : null,
            }))
        : defaultStore.alarms;
      const completionLogs = Array.isArray(parsed.completionLogs)
        ? parsed.completionLogs.slice(0, 30)
        : [];
      return {
        ownerId: cleanOwner,
        alarms,
        completionLogs,
      };
    } catch {
      return defaultStore;
    }
  }

  private saveStore(): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(
          this.getStorageKey(this.ownerId),
          JSON.stringify(this.store)
        );
      }
    } catch {
      // Ignore storage errors
    }
  }

  public setOwner(ownerId: string): AgendaStoreSnapshot {
    const clean = ownerId || 'guest';
    if (clean === this.ownerId) return this.getSnapshot();
    this.ownerId = clean;
    this.store = this.loadStore(clean);
    return this.getSnapshot();
  }

  public getSnapshot(): AgendaStoreSnapshot {
    return {
      ownerId: this.ownerId,
      alarms: this.store.alarms
        .map((a) => ({ ...a, weekdays: [...a.weekdays] }))
        .sort((a, b) => a.time.localeCompare(b.time)),
      completionLogs: this.store.completionLogs.map((l) => ({ ...l })),
    };
  }

  public getActiveCount(): number {
    return this.store.alarms.filter((a) => a.enabled).length;
  }

  public getAlarmById(id: string): AgendaAlarmItem | null {
    const found = this.store.alarms.find((a) => a.id === id);
    return found ? { ...found, weekdays: [...found.weekdays] } : null;
  }

  public upsertAlarm(input: UpsertAlarmInput): {
    ok: boolean;
    error?: string;
    alarm?: AgendaAlarmItem;
  } {
    const title = (input.title || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    if (!title) {
      return { ok: false, error: 'Digite um título para o lembrete ou alarme.' };
    }
    const time = (input.time || '').trim();
    if (!isValidTimeString(time)) {
      return { ok: false, error: 'Informe um horário válido no formato HH:MM.' };
    }
    const weekdays =
      input.repeatMode === 'weekdays'
        ? Array.from(
            new Set(
              (input.weekdays || []).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
            )
          ).sort((a, b) => a - b)
        : [0, 1, 2, 3, 4, 5, 6];
    if (input.repeatMode === 'weekdays' && weekdays.length === 0) {
      return {
        ok: false,
        error: 'Selecione pelo menos um dia da semana ou mude para Diário/Pontual.',
      };
    }

    const existingIdx = input.id
      ? this.store.alarms.findIndex((a) => a.id === input.id)
      : -1;

    if (existingIdx >= 0) {
      const prev = this.store.alarms[existingIdx];
      const updated: AgendaAlarmItem = {
        ...prev,
        title,
        category: input.category,
        time,
        repeatMode: input.repeatMode,
        weekdays,
        soundType: input.soundType,
        enabled: input.enabled ?? prev.enabled,
        snoozedUntilMs: null,
        lastTriggeredKey: '',
      };
      this.store.alarms[existingIdx] = updated;
      this.saveStore();
      return { ok: true, alarm: { ...updated } };
    }

    const created: AgendaAlarmItem = {
      id: `alarm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      ownerId: this.ownerId,
      title,
      category: input.category,
      time,
      repeatMode: input.repeatMode,
      weekdays,
      soundType: input.soundType,
      enabled: input.enabled ?? true,
      snoozedUntilMs: null,
      lastTriggeredKey: '',
      lastCompletedAtMs: null,
      createdAtMs: Date.now(),
    };
    this.store.alarms.push(created);
    this.saveStore();
    return { ok: true, alarm: { ...created } };
  }

  public toggleAlarmEnabled(id: string): AgendaAlarmItem | null {
    const alarm = this.store.alarms.find((a) => a.id === id);
    if (!alarm) return null;
    alarm.enabled = !alarm.enabled;
    alarm.snoozedUntilMs = null;
    this.saveStore();
    return { ...alarm, weekdays: [...alarm.weekdays] };
  }

  public deleteAlarm(id: string): boolean {
    const before = this.store.alarms.length;
    this.store.alarms = this.store.alarms.filter((a) => a.id !== id);
    if (this.store.alarms.length !== before) {
      this.saveStore();
      return true;
    }
    return false;
  }

  public evaluateDueAlarm(now: Date = new Date()): AgendaAlarmItem | null {
    const minuteKey = formatMinuteKey(now);
    for (const alarm of this.store.alarms) {
      if (isAlarmScheduledForNow(alarm, now)) {
        alarm.lastTriggeredKey = minuteKey;
        alarm.snoozedUntilMs = null;
        this.saveStore();
        return { ...alarm, weekdays: [...alarm.weekdays] };
      }
    }
    return null;
  }

  public completeAlarm(
    id: string,
    now: Date = new Date()
  ): { alarm: AgendaAlarmItem | null; log: AgendaCompletionLog | null } {
    const alarm = this.store.alarms.find((a) => a.id === id);
    if (!alarm) return { alarm: null, log: null };
    const nowMs = now.getTime();
    alarm.snoozedUntilMs = null;
    alarm.lastCompletedAtMs = nowMs;
    if (alarm.repeatMode === 'once') {
      alarm.enabled = false;
    }
    const log: AgendaCompletionLog = {
      id: `log_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
      alarmId: alarm.id,
      title: alarm.title,
      category: alarm.category,
      actionLabel: buildCompletionActionLabel(alarm, now),
      completedAtMs: nowMs,
    };
    this.store.completionLogs = [log, ...this.store.completionLogs].slice(0, 20);
    this.saveStore();
    return {
      alarm: { ...alarm, weekdays: [...alarm.weekdays] },
      log,
    };
  }

  public snoozeAlarm(
    id: string,
    minutes: 5 | 10,
    nowMs = Date.now()
  ): AgendaAlarmItem | null {
    const alarm = this.store.alarms.find((a) => a.id === id);
    if (!alarm) return null;
    alarm.snoozedUntilMs = nowMs + minutes * 60_000;
    this.saveStore();
    return { ...alarm, weekdays: [...alarm.weekdays] };
  }
}

export const agendaAlarmService = new AgendaAlarmService();
