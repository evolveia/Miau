import { XP_PER_LEVEL } from '../../constants';
import {
  GAME_DISPLAY_META,
  GAME_IDS,
} from '../../services/playerProgressSyncService';
import {
  LEDGER_CATEGORY_META,
  getAuthMethodDisplayLabel,
  getPlatformDisplayLabel,
} from '../../services/walletLedgerService';
import type {
  AccountWalletSummary,
  CoinLedgerEntry,
  GameId,
  GameStatsRecord,
  ProgressionLogEntry,
} from '../../types';
import { escapeHtml } from '../../utils/html';

export type WalletEvolutionTab = 'all' | 'earn' | 'spend' | 'evolution';

export interface WalletEvolutionModalParams {
  petName: string;
  summary: AccountWalletSummary;
  leaderboardRank: number | null;
  totalPlayers: number;
  ledger: CoinLedgerEntry[];
  progressionLog: ProgressionLogEntry[];
  gameRecords: Record<GameId, GameStatsRecord>;
  activeTab: WalletEvolutionTab;
  isSyncing: boolean;
  lastSyncAtMs: number | null;
  isAuthenticated: boolean;
}

export interface WalletEvolutionEventHandlers {
  onBack: () => void;
  onSelectTab: (tab: WalletEvolutionTab) => void;
  onSyncNow: () => Promise<void>;
  onOpenShop: () => void;
  onOpenRanking: () => void;
}

function formatDateTimePtBr(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return 'Agora';
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return 'Recente';
  }
}

export function renderWalletEvolutionModalHtml(
  params: WalletEvolutionModalParams
): string {
  const { summary, activeTab } = params;
  const xpPct = Math.max(
    0,
    Math.min(100, Math.round((summary.xp / XP_PER_LEVEL) * 100))
  );
  const rankDisplay = params.leaderboardRank
    ? `#${params.leaderboardRank}${params.totalPlayers > 0 ? ` de ${params.totalPlayers}` : ''}`
    : summary.overallRank > 0
      ? `#${summary.overallRank}`
      : 'Sem pontos';

  const platformBadge = getPlatformDisplayLabel(summary.lastPlatform);
  const authBadge = getAuthMethodDisplayLabel(summary.lastAuthMethod);

  const filteredLedger =
    activeTab === 'earn'
      ? params.ledger.filter((e) => e.kind === 'earn')
      : activeTab === 'spend'
        ? params.ledger.filter((e) => e.kind === 'spend')
        : params.ledger;

  const renderLedgerList = () => {
    if (filteredLedger.length === 0) {
      return `
        <div class="rounded-2xl p-4 bg-white/85 border border-purple-100 text-center text-xs font-semibold text-[#6b4d9e]">
          ${
            activeTab === 'spend'
              ? 'Nenhum gasto registrado ainda. Visite a Loja para personalizar seu bichinho!'
              : 'Nenhuma movimentação neste filtro ainda. Jogue, estude ou cuide do pet para registrar!'
          }
        </div>
      `;
    }
    return filteredLedger
      .map((entry) => {
        const meta = LEDGER_CATEGORY_META[entry.category] ?? {
          emoji: entry.kind === 'earn' ? '🪙' : '🛍️',
          label: entry.kind === 'earn' ? 'Ganho' : 'Gasto',
        };
        const isEarn = entry.kind === 'earn';
        const platLabel = entry.platform === 'pwa_app' ? '📲 App PWA' : '🌐 Web';
        return `
          <div class="rounded-2xl px-3 py-2.5 bg-white/95 border border-purple-100 shadow-sm flex items-center justify-between gap-2.5">
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="w-9 h-9 rounded-xl ${isEarn ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-700'} flex items-center justify-center text-base shrink-0">${meta.emoji}</span>
              <div class="min-w-0">
                <div class="text-xs font-extrabold text-[#3b1f6e] truncate">${escapeHtml(entry.description)}</div>
                <div class="text-[10px] font-semibold text-[#7a60a8] flex items-center gap-1.5 flex-wrap">
                  <span>${escapeHtml(meta.label)}</span>
                  <span>•</span>
                  <span>${escapeHtml(formatDateTimePtBr(entry.createdAtMs))}</span>
                  <span>•</span>
                  <span>${platLabel}</span>
                </div>
              </div>
            </div>
            <div class="text-right shrink-0">
              <div class="text-xs font-extrabold ${isEarn ? 'text-emerald-700' : 'text-rose-600'}">
                ${isEarn ? '+' : '-'}🪙 ${entry.amount.toLocaleString('pt-BR')}
              </div>
              <div class="text-[10px] font-bold text-[#6b4d9e]">
                Saldo: ${entry.balanceAfter.toLocaleString('pt-BR')}
              </div>
            </div>
          </div>
        `;
      })
      .join('');
  };

  const renderEvolutionSection = () => {
    const gameCards = GAME_IDS.map((gameId) => {
      const meta = GAME_DISPLAY_META[gameId];
      const rec = params.gameRecords[gameId];
      return `
        <div class="rounded-xl p-2.5 bg-white/95 border border-purple-100 flex flex-col gap-0.5">
          <div class="text-[11px] font-extrabold text-[#3b1f6e] truncate">${meta.emoji} ${escapeHtml(meta.shortName)}</div>
          <div class="text-xs font-extrabold text-[#5a3696]">${(rec?.highScore || 0).toLocaleString('pt-BR')} pts</div>
          <div class="text-[10px] font-semibold text-[#7a60a8]">
            Fase ${rec?.maxStage || 1} • ${rec?.plays || 0} partida(s) • 🪙 ${rec?.totalCoins || 0}
          </div>
        </div>
      `;
    }).join('');

    const milestonesHtml =
      params.progressionLog.length > 0
        ? params.progressionLog
            .map((m) => {
              const icon =
                m.kind === 'level_up'
                  ? '⭐'
                  : m.kind === 'ranking_milestone'
                    ? '🥇'
                    : m.kind === 'stage_up'
                      ? '🚩'
                      : '🏆';
              const platLabel = m.platform === 'pwa_app' ? '📲 App PWA' : '🌐 Web';
              return `
                <div class="rounded-2xl px-3 py-2.5 bg-white/95 border border-purple-100 shadow-sm flex items-start gap-2.5">
                  <span class="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center text-base shrink-0">${icon}</span>
                  <div class="flex-1 min-w-0">
                    <div class="text-xs font-extrabold text-[#3b1f6e] truncate">${escapeHtml(m.title)}</div>
                    <div class="text-[11px] font-semibold text-[#5b468f]">${escapeHtml(m.detail)}</div>
                    <div class="text-[10px] font-semibold text-[#7a60a8] mt-0.5">
                      Nível ${m.level} • ${escapeHtml(formatDateTimePtBr(m.createdAtMs))} • ${platLabel}
                    </div>
                  </div>
                </div>
              `;
            })
            .join('')
        : `
          <div class="rounded-2xl p-3.5 bg-white/85 border border-purple-100 text-center text-xs font-semibold text-[#6b4d9e]">
            Novas subidas de nível, recordes e pódios aparecerão aqui automaticamente!
          </div>
        `;

    return `
      <div class="flex flex-col gap-2.5">
        <div class="text-xs font-extrabold text-[#3b1f6e]">🎮 Desempenho Salvo por Jogo</div>
        <div class="grid grid-cols-2 gap-2">${gameCards}</div>
        <div class="text-xs font-extrabold text-[#3b1f6e] mt-1">📈 Linha do Tempo de Evolução</div>
        <div class="flex flex-col gap-2">${milestonesHtml}</div>
      </div>
    `;
  };

  return `
    <div class="flex items-center justify-between gap-2 mb-3 text-left shrink-0">
      <div class="flex items-center gap-2 min-w-0">
        <button id="btn-wallet-back" type="button" class="px-3 py-1.5 rounded-full bg-white/90 border border-purple-200 text-[#4c2a85] font-extrabold text-xs shadow-sm hover:bg-purple-50 transition shrink-0">← Voltar</button>
        <div class="min-w-0">
          <h2 class="font-display text-xl font-bold text-[#3b1f6e] leading-tight truncate">Moedas, Extrato & Evolução 💰</h2>
          <p class="text-[11px] font-semibold text-[#6b4d9e] truncate">Saldo protegido no Web, App PWA e Nuvem</p>
        </div>
      </div>
      <button id="modal-close" type="button" class="w-9 h-9 rounded-full bg-white/90 border border-purple-200 text-purple-800 font-bold shrink-0">✕</button>
    </div>

    <div class="flex-1 min-h-0 flex flex-col gap-3 overflow-y-auto miau-scroll pr-1 text-left">
      <!-- Saldo Hero Card -->
      <div class="rounded-3xl p-4 bg-gradient-to-br from-amber-50 via-white to-purple-50 border-2 border-amber-200 shadow-sm flex flex-col gap-3">
        <div class="flex items-start justify-between gap-2 flex-wrap">
          <div class="min-w-0">
            <div class="text-[11px] font-extrabold uppercase tracking-wide text-amber-800">Saldo Atual de ${escapeHtml(summary.playerName || 'Jogador')}</div>
            <div class="font-display text-3xl font-bold text-[#3b1f6e] flex items-center gap-1.5 mt-0.5">
              <span>🪙</span>
              <span id="wallet-current-coins">${summary.currentCoins.toLocaleString('pt-BR')}</span>
            </div>
            <div class="text-[11px] font-semibold text-[#6b4d9e] mt-0.5 truncate">
              ${escapeHtml(authBadge)}${summary.email ? ` • ${escapeHtml(summary.email)}` : ''} • ${escapeHtml(platformBadge)}
            </div>
          </div>
          <div class="flex flex-col items-end gap-1.5 shrink-0">
            <button
              id="btn-wallet-sync-cloud"
              type="button"
              ${params.isSyncing ? 'disabled' : ''}
              class="px-3 py-1.5 rounded-full bg-[#6e45a5] text-white text-[11px] font-extrabold shadow-sm hover:brightness-110 disabled:opacity-60 transition"
            >
              ${params.isSyncing ? '⏳ Sincronizando...' : params.isAuthenticated ? '🔄 Sincronizar Nuvem' : '💾 Salvo Local'}
            </button>
            ${
              params.lastSyncAtMs
                ? `<span class="text-[10px] font-semibold text-[#7a60a8]">Atualizado às ${escapeHtml(formatDateTimePtBr(params.lastSyncAtMs))}</span>`
                : ''
            }
          </div>
        </div>

        <div class="grid grid-cols-3 gap-2 text-center">
          <div class="rounded-2xl bg-white/95 border border-emerald-200 px-2 py-2">
            <div class="text-[10px] font-bold text-emerald-800">Total Ganho</div>
            <div class="text-xs font-extrabold text-emerald-700">+🪙 ${summary.totalEarned.toLocaleString('pt-BR')}</div>
          </div>
          <div class="rounded-2xl bg-white/95 border border-rose-200 px-2 py-2">
            <div class="text-[10px] font-bold text-rose-800">Total Gasto</div>
            <div class="text-xs font-extrabold text-rose-600">-🪙 ${summary.totalSpent.toLocaleString('pt-BR')}</div>
          </div>
          <div class="rounded-2xl bg-white/95 border border-amber-200 px-2 py-2">
            <div class="text-[10px] font-bold text-amber-800">Maior Saldo</div>
            <div class="text-xs font-extrabold text-amber-900">🪙 ${summary.highestCoins.toLocaleString('pt-BR')}</div>
          </div>
        </div>
      </div>

      <!-- Evolução de Nível, Pontuação & Ranking -->
      <div class="rounded-2xl p-3.5 bg-white/95 border border-purple-200 shadow-sm flex flex-col gap-2.5">
        <div class="flex items-center justify-between gap-2">
          <div class="text-xs font-extrabold text-[#3b1f6e]">⭐ Nível ${summary.level} de ${escapeHtml(params.petName)}</div>
          <span class="text-[11px] font-extrabold text-[#5a3696]">${summary.xp}/${XP_PER_LEVEL} XP</span>
        </div>
        <div class="w-full h-2.5 rounded-full bg-purple-100 overflow-hidden">
          <div class="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 transition-all" style="width:${xpPct}%"></div>
        </div>
        <div class="grid grid-cols-3 gap-2 text-center pt-0.5">
          <div class="rounded-xl bg-purple-50/80 border border-purple-100 px-2 py-1.5">
            <div class="text-[10px] font-bold text-[#6b4d9e]">Pontuação</div>
            <div class="text-xs font-extrabold text-[#3b1f6e]">⭐ ${summary.totalScore.toLocaleString('pt-BR')}</div>
          </div>
          <div class="rounded-xl bg-purple-50/80 border border-purple-100 px-2 py-1.5">
            <div class="text-[10px] font-bold text-[#6b4d9e]">Melhor Fase</div>
            <div class="text-xs font-extrabold text-[#3b1f6e]">🚩 Fase ${summary.bestStage}</div>
          </div>
          <div class="rounded-xl bg-purple-50/80 border border-purple-100 px-2 py-1.5">
            <div class="text-[10px] font-bold text-[#6b4d9e]">Ranking Geral</div>
            <div class="text-xs font-extrabold text-[#3b1f6e]">🏆 ${escapeHtml(rankDisplay)}</div>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <button id="btn-wallet-open-shop" type="button" class="py-2 px-2.5 rounded-xl bg-purple-100 text-[#4c2a85] text-xs font-extrabold hover:bg-purple-200/80 transition">
            🛍️ Gastar na Loja
          </button>
          <button id="btn-wallet-open-ranking" type="button" class="py-2 px-2.5 rounded-xl bg-amber-100 text-amber-900 text-xs font-extrabold hover:bg-amber-200/80 transition">
            🏆 Ranking & Pódio
          </button>
        </div>
      </div>

      <!-- Filter Tabs -->
      <div class="grid grid-cols-4 gap-1.5 bg-white/80 p-1 rounded-2xl border border-purple-200 shrink-0">
        ${(
          [
            ['all', 'Tudo'],
            ['earn', 'Ganhos'],
            ['spend', 'Gastos'],
            ['evolution', 'Evolução'],
          ] as Array<[WalletEvolutionTab, string]>
        )
          .map(
            ([id, label]) => `
              <button
                data-wallet-tab="${id}"
                type="button"
                class="py-1.5 px-2 rounded-xl text-[11px] font-extrabold transition ${
                  activeTab === id
                    ? 'bg-[#6e45a5] text-white shadow-sm'
                    : 'text-[#5b468f] hover:bg-purple-50'
                }"
              >${label}</button>
            `
          )
          .join('')}
      </div>

      <!-- List -->
      <div class="flex flex-col gap-2 pb-2">
        ${activeTab === 'evolution' ? renderEvolutionSection() : renderLedgerList()}
      </div>
    </div>
  `;
}

export function bindWalletEvolutionModalEvents(
  root: HTMLElement,
  handlers: WalletEvolutionEventHandlers
): void {
  root.querySelector('#btn-wallet-back')?.addEventListener('click', () => {
    handlers.onBack();
  });
  root.querySelector('#btn-wallet-open-shop')?.addEventListener('click', () => {
    handlers.onOpenShop();
  });
  root.querySelector('#btn-wallet-open-ranking')?.addEventListener('click', () => {
    handlers.onOpenRanking();
  });
  root.querySelector('#btn-wallet-sync-cloud')?.addEventListener('click', () => {
    void handlers.onSyncNow();
  });
  root.querySelectorAll('[data-wallet-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.getAttribute('data-wallet-tab') as WalletEvolutionTab | null;
      if (tab) handlers.onSelectTab(tab);
    });
  });
}
