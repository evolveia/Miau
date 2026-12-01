import {
  ALARM_CATEGORY_META,
  WEEKDAY_SHORT_LABELS,
  buildFriendlyAlarmCareMessage,
  formatAgendaScheduleSummary,
  type AgendaAlarmItem,
  type AgendaCompletionLog,
  type AlarmCategory,
  type AlarmRepeatMode,
  type AlarmSoundType,
} from '../../services/agendaAlarmService';
import { escapeHtml } from '../../utils/html';

export interface AgendaFormDraft {
  editingId: string | null;
  title: string;
  category: AlarmCategory;
  time: string;
  repeatMode: AlarmRepeatMode;
  weekdays: number[];
  soundType: AlarmSoundType;
  enabled: boolean;
  error: string;
}

export function createInitialAgendaFormDraft(): AgendaFormDraft {
  return {
    editingId: null,
    title: '',
    category: 'medicine',
    time: '08:00',
    repeatMode: 'daily',
    weekdays: [1, 2, 3, 4, 5],
    soundType: 'soft_tone',
    enabled: true,
    error: '',
  };
}

export interface AgendaAlarmModalParams {
  alarms: AgendaAlarmItem[];
  completionLogs: AgendaCompletionLog[];
  draft: AgendaFormDraft;
  notificationSupported: boolean;
  notificationPermission: NotificationPermission | 'unsupported';
  soundEnabled: boolean;
  petName: string;
}

export interface AgendaAlarmModalCallbacks {
  onBackToMenu: () => void;
  onRequestNotificationPermission: () => void;
  onSelectCategoryTemplate: (category: AlarmCategory) => void;
  onSubmitAlarm: (payload: {
    editingId: string | null;
    title: string;
    category: AlarmCategory;
    time: string;
    repeatMode: AlarmRepeatMode;
    weekdays: number[];
    soundType: AlarmSoundType;
    enabled: boolean;
  }) => void;
  onCancelEdit: () => void;
  onToggleAlarm: (id: string) => void;
  onEditAlarm: (id: string) => void;
  onDeleteAlarm: (id: string) => void;
  onTestAlarm: (id: string) => void;
  onDraftChange: (partial: Partial<AgendaFormDraft>) => void;
}

const SOUND_LABELS: Record<AlarmSoundType, string> = {
  soft_tone: '🔔 Tom suave',
  meow: '🐱 Miado do Miau',
  miau_speech: '🗣️ Fala do Miau',
};

export function renderAgendaAlarmModalHtml(
  params: AgendaAlarmModalParams
): string {
  const { alarms, completionLogs, draft } = params;
  const activeCount = alarms.filter((a) => a.enabled).length;

  return `
    <div class="flex items-center justify-between gap-2 mb-3 text-left shrink-0">
      <div class="flex items-center gap-2 min-w-0">
        <button id="btn-agenda-back" type="button" class="px-3 py-1.5 rounded-full bg-white/90 border border-purple-200 text-[#4c2a85] font-extrabold text-xs shadow-sm hover:bg-purple-50 transition shrink-0">← Menu</button>
        <div class="min-w-0">
          <h2 class="font-display text-xl font-bold text-[#3b1f6e] leading-tight truncate">Agenda e Despertador ⏰</h2>
          <p class="text-[11px] font-semibold text-[#6b4d9e] truncate">${activeCount} ${activeCount === 1 ? 'alarme ativo' : 'alarmes ativos'} • Remédios, estudo e despertar</p>
        </div>
      </div>
      <button id="modal-close" type="button" class="w-9 h-9 rounded-full bg-white/90 border border-purple-200 text-purple-800 font-bold shrink-0">✕</button>
    </div>

    <div class="flex-1 min-h-0 flex flex-col gap-3 overflow-y-auto miau-scroll pr-1 text-left">
      ${
        !params.soundEnabled
          ? `<div class="rounded-2xl px-3 py-2 bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold flex items-center gap-2">
               <span>🔇</span>
               <span>O áudio do app está no mudo — os alarmes exibirão o alerta visual na tela sem som.</span>
             </div>`
          : ''
      }

      ${
        params.notificationSupported &&
        params.notificationPermission !== 'granted'
          ? `<div class="rounded-2xl p-3 bg-sky-50 border border-sky-200 text-sky-900 flex items-center justify-between gap-2">
               <div class="min-w-0">
                 <div class="text-xs font-extrabold">Notificações do Navegador</div>
                 <div class="text-[11px] font-semibold opacity-85">Ative para também receber aviso visual do sistema quando o alarme tocar.</div>
               </div>
               <button id="btn-agenda-enable-notif" type="button" class="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-extrabold shrink-0 transition">
                 Ativar
               </button>
             </div>`
          : ''
      }

      <!-- Atalhos Rápidos por Categoria -->
      <div class="rounded-2xl p-3 bg-white/95 border border-purple-200 shadow-sm flex flex-col gap-2">
        <div class="text-[11px] font-extrabold uppercase tracking-wide text-[#7a52b8]">Modelos Rápidos</div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {CATEGORIES}
        </div>
      </div>

      <!-- Formulário Criar / Editar -->
      <form id="agenda-alarm-form" class="rounded-2xl p-3.5 bg-white/95 border border-purple-200 shadow-sm flex flex-col gap-2.5">
        <div class="flex items-center justify-between">
          <div class="text-xs font-extrabold uppercase tracking-wide text-[#7a52b8]">
            ${draft.editingId ? '✏️ Editar Lembrete / Alarme' : '➕ Novo Lembrete / Alarme'}
          </div>
          ${
            draft.editingId
              ? `<button id="btn-agenda-cancel-edit" type="button" class="text-[11px] font-extrabold text-rose-700 hover:underline">Cancelar edição</button>`
              : ''
          }
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div class="sm:col-span-2">
            <label for="agenda-title-input" class="block text-[11px] font-extrabold text-[#4c2a85] mb-1">Título</label>
            <input
              id="agenda-title-input"
              type="text"
              maxlength="60"
              value="${escapeHtml(draft.title)}"
              placeholder="Ex.: Tomar vitamina, Revisar tabuada..."
              class="w-full rounded-xl border border-purple-200 bg-purple-50/70 px-3 py-2 text-xs font-semibold text-[#3b1f6e]"
            />
          </div>
          <div>
            <label for="agenda-time-input" class="block text-[11px] font-extrabold text-[#4c2a85] mb-1">Horário</label>
            <input
              id="agenda-time-input"
              type="time"
              value="${escapeHtml(draft.time)}"
              class="w-full rounded-xl border border-purple-200 bg-purple-50/70 px-3 py-2 text-xs font-extrabold text-[#3b1f6e]"
            />
          </div>
        </div>

        <!-- Categoria -->
        <div>
          <div class="text-[11px] font-extrabold text-[#4c2a85] mb-1">Categoria</div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {FORM_CATEGORIES}
          </div>
        </div>

        <!-- Repetição -->
        <div>
          <div class="text-[11px] font-extrabold text-[#4c2a85] mb-1">Repetição</div>
          <div class="grid grid-cols-3 gap-1.5">
            ${(
              [
                ['daily', 'Diário'],
                ['once', 'Pontual'],
                ['weekdays', 'Dias da semana'],
              ] as const
            )
              .map(
                ([mode, label]) => `
                  <button
                    type="button"
                    data-agenda-repeat="${mode}"
                    class="py-1.5 px-2 rounded-xl border text-[11px] font-extrabold transition ${
                      draft.repeatMode === mode
                        ? 'bg-[#6e45a5] text-white border-[#6e45a5]'
                        : 'bg-purple-50 text-[#4c2a85] border-purple-200'
                    }"
                  >${label}</button>
                `
              )
              .join('')}
          </div>
          ${
            draft.repeatMode === 'weekdays'
              ? `<div class="grid grid-cols-7 gap-1 mt-2">
                   ${WEEKDAY_SHORT_LABELS.map((dayLabel, idx) => {
                     const selected = draft.weekdays.includes(idx);
                     return `
                       <button
                         type="button"
                         data-agenda-weekday="${idx}"
                         class="py-1.5 rounded-lg border text-[10px] font-extrabold transition ${
                           selected
                             ? 'bg-emerald-600 text-white border-emerald-600'
                             : 'bg-purple-50 text-[#5b468f] border-purple-200'
                         }"
                       >${dayLabel}</button>
                     `;
                   }).join('')}
                 </div>`
              : ''
          }
        </div>

        <!-- Som / Alerta -->
        <div>
          <div class="text-[11px] font-extrabold text-[#4c2a85] mb-1">Som do Alerta</div>
          <div class="grid grid-cols-3 gap-1.5">
            ${(['soft_tone', 'meow', 'miau_speech'] as AlarmSoundType[])
              .map(
                (st) => `
                  <button
                    type="button"
                    data-agenda-sound="${st}"
                    class="py-1.5 px-2 rounded-xl border text-[11px] font-extrabold transition ${
                      draft.soundType === st
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-purple-50 text-[#4c2a85] border-purple-200'
                    }"
                  >${SOUND_LABELS[st]}</button>
                `
              )
              .join('')}
          </div>
        </div>

        ${
          draft.error
            ? `<p class="text-xs font-extrabold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-1.5">${escapeHtml(draft.error)}</p>`
            : ''
        }

        <button type="submit" class="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#7c53b8] to-[#5a3696] text-white font-extrabold text-xs shadow-sm hover:brightness-105 transition">
          ${draft.editingId ? '💾 Salvar Alterações' : '⏰ Adicionar à Agenda'}
        </button>
      </form>

      <!-- Lista de Alarmes -->
      <div class="rounded-2xl p-3.5 bg-white/95 border border-purple-200 shadow-sm flex flex-col gap-2">
        <div class="flex items-center justify-between">
          <div class="text-xs font-extrabold uppercase tracking-wide text-[#7a52b8]">Seus Alarmes e Lembretes (${alarms.length})</div>
        </div>
        ${
          alarms.length === 0
            ? `<p class="text-xs font-semibold text-[#6b4d9e] py-2">Nenhum alarme cadastrado ainda. Use os modelos rápidos acima!</p>`
            : alarms
                .map((alarm) => {
                  const meta = ALARM_CATEGORY_META[alarm.category];
                  const snoozeBadge =
                    alarm.snoozedUntilMs && alarm.snoozedUntilMs > Date.now()
                      ? `<span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200">Adiado</span>`
                      : '';
                  return `
                    <div class="rounded-xl p-2.5 border ${
                      alarm.enabled
                        ? 'bg-purple-50/75 border-purple-200'
                        : 'bg-slate-50/70 border-slate-200 opacity-85'
                    } flex flex-col gap-2">
                      <div class="flex items-center justify-between gap-2">
                        <div class="flex items-center gap-2.5 min-w-0">
                          <span class="font-display text-lg font-extrabold text-[#3b1f6e] shrink-0">${escapeHtml(alarm.time)}</span>
                          <div class="min-w-0">
                            <div class="flex items-center gap-1.5 flex-wrap">
                              <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${meta.badgeClasses}">${meta.emoji} ${meta.label}</span>
                              ${snoozeBadge}
                            </div>
                            <div class="text-xs font-extrabold text-[#3b1f6e] truncate mt-0.5">${escapeHtml(alarm.title)}</div>
                            <div class="text-[10px] font-semibold text-[#6b4d9e] truncate">${escapeHtml(formatAgendaScheduleSummary(alarm))} • ${SOUND_LABELS[alarm.soundType]}</div>
                          </div>
                        </div>
                        <button
                          type="button"
                          data-agenda-toggle="${escapeHtml(alarm.id)}"
                          class="px-3 py-1 rounded-full text-[11px] font-extrabold shrink-0 transition ${
                            alarm.enabled
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-300 text-slate-700'
                          }"
                        >${alarm.enabled ? 'Ativo' : 'Inativo'}</button>
                      </div>
                      <div class="flex items-center justify-end gap-1.5 border-t border-purple-100 pt-1.5">
                        <button type="button" data-agenda-test="${escapeHtml(alarm.id)}" class="px-2.5 py-1 rounded-lg bg-sky-100 text-sky-900 text-[10px] font-extrabold hover:bg-sky-200/80 transition">🔔 Testar</button>
                        <button type="button" data-agenda-edit="${escapeHtml(alarm.id)}" class="px-2.5 py-1 rounded-lg bg-purple-100 text-[#4c2a85] text-[10px] font-extrabold hover:bg-purple-200/80 transition">✏️ Editar</button>
                        <button type="button" data-agenda-delete="${escapeHtml(alarm.id)}" class="px-2.5 py-1 rounded-lg bg-rose-100 text-rose-800 text-[10px] font-extrabold hover:bg-rose-200/80 transition">🗑️ Excluir</button>
                      </div>
                    </div>
                  `;
                })
                .join('')
        }
      </div>

      <!-- Registros de Conclusão -->
      <div class="rounded-2xl p-3.5 bg-white/95 border border-purple-200 shadow-sm flex flex-col gap-2">
        <div class="text-xs font-extrabold uppercase tracking-wide text-[#7a52b8]">Registros Recentes</div>
        ${
          completionLogs.length === 0
            ? `<p class="text-[11px] font-semibold text-[#6b4d9e]">Quando você concluir ou registrar um remédio/estudo, o horário aparece salvo aqui.</p>`
            : completionLogs
                .slice(0, 6)
                .map((log) => {
                  const meta = ALARM_CATEGORY_META[log.category];
                  return `
                    <div class="flex items-center justify-between gap-2 text-xs font-bold text-[#3b1f6e] bg-emerald-50/70 border border-emerald-200 rounded-xl px-2.5 py-1.5">
                      <span class="truncate">${meta.emoji} ${escapeHtml(log.actionLabel)}</span>
                      <span class="text-[10px] font-extrabold text-emerald-800 shrink-0">✓ Feito</span>
                    </div>
                  `;
                })
                .join('')
        }
      </div>
    </div>
  `
    .replace(
      '{CATEGORIES}',
      (['wake', 'medicine', 'study', 'custom'] as AlarmCategory[])
        .map((cat) => {
          const meta = ALARM_CATEGORY_META[cat];
          return `
            <button
              type="button"
              data-agenda-template="${cat}"
              class="py-2 px-2 rounded-xl bg-purple-50 hover:bg-purple-100 border border-purple-200 text-[#3b1f6e] text-[11px] font-extrabold flex items-center justify-center gap-1 transition"
            >
              <span>${meta.emoji}</span>
              <span class="truncate">${meta.label}</span>
            </button>
          `;
        })
        .join('')
    )
    .replace(
      '{FORM_CATEGORIES}',
      (['wake', 'medicine', 'study', 'custom'] as AlarmCategory[])
        .map((cat) => {
          const meta = ALARM_CATEGORY_META[cat];
          return `
            <button
              type="button"
              data-agenda-form-category="${cat}"
              class="py-1.5 px-2 rounded-xl border text-[11px] font-extrabold flex items-center justify-center gap-1 transition ${
                draft.category === cat
                  ? 'bg-[#6e45a5] text-white border-[#6e45a5]'
                  : 'bg-purple-50 text-[#4c2a85] border-purple-200'
              }"
            >
              <span>${meta.emoji}</span>
              <span class="truncate">${meta.label}</span>
            </button>
          `;
        })
        .join('')
    );
}

export function bindAgendaAlarmModalEvents(
  root: HTMLElement,
  draft: AgendaFormDraft,
  callbacks: AgendaAlarmModalCallbacks
): void {
  root
    .querySelector('#btn-agenda-back')
    ?.addEventListener('click', callbacks.onBackToMenu);
  root
    .querySelector('#btn-agenda-enable-notif')
    ?.addEventListener('click', callbacks.onRequestNotificationPermission);
  root
    .querySelector('#btn-agenda-cancel-edit')
    ?.addEventListener('click', callbacks.onCancelEdit);

  const titleInput = root.querySelector(
    '#agenda-title-input'
  ) as HTMLInputElement | null;
  const timeInput = root.querySelector(
    '#agenda-time-input'
  ) as HTMLInputElement | null;

  titleInput?.addEventListener('input', () => {
    callbacks.onDraftChange({ title: titleInput.value, error: '' });
  });
  timeInput?.addEventListener('input', () => {
    callbacks.onDraftChange({ time: timeInput.value, error: '' });
  });

  root.querySelectorAll('[data-agenda-template]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.getAttribute('data-agenda-template') as AlarmCategory | null;
      if (cat) callbacks.onSelectCategoryTemplate(cat);
    });
  });

  root.querySelectorAll('[data-agenda-form-category]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.getAttribute(
        'data-agenda-form-category'
      ) as AlarmCategory | null;
      if (cat) {
        callbacks.onDraftChange({
          title: titleInput?.value ?? draft.title,
          time: timeInput?.value ?? draft.time,
          category: cat,
          error: '',
        });
      }
    });
  });

  root.querySelectorAll('[data-agenda-repeat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-agenda-repeat') as AlarmRepeatMode | null;
      if (mode) {
        callbacks.onDraftChange({
          title: titleInput?.value ?? draft.title,
          time: timeInput?.value ?? draft.time,
          repeatMode: mode,
          error: '',
        });
      }
    });
  });

  root.querySelectorAll('[data-agenda-weekday]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const day = Number(btn.getAttribute('data-agenda-weekday'));
      if (!Number.isInteger(day)) return;
      const next = draft.weekdays.includes(day)
        ? draft.weekdays.filter((d) => d !== day)
        : [...draft.weekdays, day];
      callbacks.onDraftChange({
        title: titleInput?.value ?? draft.title,
        time: timeInput?.value ?? draft.time,
        weekdays: next,
        error: '',
      });
    });
  });

  root.querySelectorAll('[data-agenda-sound]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const soundType = btn.getAttribute(
        'data-agenda-sound'
      ) as AlarmSoundType | null;
      if (soundType) {
        callbacks.onDraftChange({
          title: titleInput?.value ?? draft.title,
          time: timeInput?.value ?? draft.time,
          soundType,
          error: '',
        });
      }
    });
  });

  root.querySelector('#agenda-alarm-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    callbacks.onSubmitAlarm({
      editingId: draft.editingId,
      title: titleInput?.value ?? draft.title,
      category: draft.category,
      time: timeInput?.value ?? draft.time,
      repeatMode: draft.repeatMode,
      weekdays: draft.weekdays,
      soundType: draft.soundType,
      enabled: draft.enabled,
    });
  });

  root.querySelectorAll('[data-agenda-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-agenda-toggle');
      if (id) callbacks.onToggleAlarm(id);
    });
  });

  root.querySelectorAll('[data-agenda-edit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-agenda-edit');
      if (id) callbacks.onEditAlarm(id);
    });
  });

  root.querySelectorAll('[data-agenda-delete]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-agenda-delete');
      if (id) callbacks.onDeleteAlarm(id);
    });
  });

  root.querySelectorAll('[data-agenda-test]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-agenda-test');
      if (id) callbacks.onTestAlarm(id);
    });
  });
}

export function renderActiveAlarmOverlayHtml(params: {
  alarm: AgendaAlarmItem;
  petName: string;
  avatarUrl: string;
  isNight?: boolean;
}): string {
  const { alarm, petName, avatarUrl, isNight } = params;
  const meta = ALARM_CATEGORY_META[alarm.category];
  const careText = buildFriendlyAlarmCareMessage(alarm, petName);

  return `
    <div id="agenda-ringing-overlay" class="fixed inset-0 z-50 flex items-center justify-center bg-indigo-950/78 backdrop-blur-md p-4">
      <div class="w-full max-w-sm rounded-3xl p-5 bg-white border-2 border-purple-200 shadow-2xl text-center flex flex-col gap-3.5 ${isNight ? 'miau-night-modal' : ''}">
        <div class="flex items-center justify-center gap-2">
          <img src="${escapeHtml(avatarUrl)}" alt="${escapeHtml(petName)}" class="w-14 h-14 rounded-2xl border-2 border-purple-200 object-cover shadow-sm" />
          <div class="text-left">
            <span class="inline-block text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border ${meta.badgeClasses}">${meta.emoji} ${meta.label}</span>
            <div class="font-display text-2xl font-extrabold text-[#3b1f6e] leading-tight mt-0.5">${escapeHtml(alarm.time)}</div>
          </div>
        </div>

        <div>
          <h2 class="font-display text-lg font-bold text-[#3b1f6e]">${escapeHtml(alarm.title)}</h2>
          <p class="text-xs font-semibold text-[#5b468f] mt-1 leading-relaxed">${escapeHtml(careText)}</p>
        </div>

        <button
          id="btn-alarm-complete"
          type="button"
          class="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-display font-bold text-sm shadow-md hover:brightness-105 transition"
        >
          ✓ ${escapeHtml(meta.completeButtonLabel)}
        </button>

        <div class="grid grid-cols-2 gap-2">
          <button
            id="btn-alarm-snooze-5"
            type="button"
            class="py-2.5 px-3 rounded-xl bg-amber-100 border border-amber-200 text-amber-900 font-extrabold text-xs hover:bg-amber-200/80 transition"
          >
            😴 Adiar 5 min
          </button>
          <button
            id="btn-alarm-snooze-10"
            type="button"
            class="py-2.5 px-3 rounded-xl bg-purple-100 border border-purple-200 text-[#4c2a85] font-extrabold text-xs hover:bg-purple-200/80 transition"
          >
            ⏳ Adiar 10 min
          </button>
        </div>
      </div>
    </div>
  `;
}

export function bindActiveAlarmOverlayEvents(
  root: HTMLElement,
  callbacks: {
    onComplete: () => void;
    onSnooze: (minutes: 5 | 10) => void;
  }
): void {
  root
    .querySelector('#btn-alarm-complete')
    ?.addEventListener('click', callbacks.onComplete);
  root
    .querySelector('#btn-alarm-snooze-5')
    ?.addEventListener('click', () => callbacks.onSnooze(5));
  root
    .querySelector('#btn-alarm-snooze-10')
    ?.addEventListener('click', () => callbacks.onSnooze(10));
}
