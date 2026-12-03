import {
  ACHIEVEMENTS,
  DEFAULT_OWNED_ITEMS,
  FOOD_ITEMS,
  ROUTINE_SCHEDULE,
  SHOP_CONSUMABLES,
  SHOP_ITEMS,
} from '../../constants';
import {
  SCHOOLING_OPTIONS,
  getSchoolingLabel,
} from '../../data/educationModules';
import type {
  AchievementDef,
  DailyMissionsSnapshot,
  EquippedItems,
  GameId,
  GameMatchHistoryItem,
  GameStatsRecord,
  MiauMood,
  RankingCategoryId,
  RankingEntry,
  RankingRewardsState,
  RoutineCategory,
  RoutineSlotDef,
  SchoolingLevel,
  ShopTab,
  UserPetProfile,
} from '../../types';
import { escapeHtml } from '../../utils/html';
import {
  getCoinEconomySnapshot,
  getOrganizedCareSchedule,
} from '../../services/coinEconomyService';
import {
  GAME_PODIUM_PRIZES,
  OVERALL_PODIUM_PRIZES,
  computeAllCategoryPositions,
  type CategoryPositionSummary,
} from '../../services/rankingRewardService';
import { getRoomThemeClasses } from '../../services/roomThemeService';
import {
  WRITING_DAILY_BONUS,
  WRITING_MEDALS,
  type WritingProgress,
} from '../../modules/writing/writingEngine';
import type { PushPermissionState } from '../../services/pushNotificationService';
import { renderMiauSvg } from '../MiauIllustration';

export function renderFeedModalHtml(): string {
  return `
    <div class="flex items-center justify-between gap-2 mb-3 shrink-0">
      <div class="flex items-center gap-2 min-w-0">
        <button data-modal-close type="button" class="px-3 py-1.5 rounded-full bg-white/90 border border-purple-200 text-[#4c2a85] font-extrabold text-xs shadow-sm hover:bg-purple-50 transition shrink-0">← Voltar</button>
        <div class="min-w-0">
          <h2 class="font-display text-xl font-bold text-[#3b1f6e] truncate">Alimentar o Miau 🐟</h2>
          <p class="text-[11px] font-semibold text-[#6b4d9e] truncate">Escolha um petisco delicioso para ganhar +Fome e +XP</p>
        </div>
      </div>
      <button id="modal-close" type="button" class="w-9 h-9 rounded-full bg-white/90 border border-purple-200 text-purple-800 font-bold shrink-0">✕</button>
    </div>
    <div class="flex-1 min-h-0 overflow-y-auto miau-scroll pr-1">
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        ${FOOD_ITEMS.map(
          (item) => `
            <button data-food="${item.id}" class="bg-white/90 hover:bg-white rounded-2xl p-3 border border-purple-100 shadow-sm text-left flex flex-col gap-1 active:scale-95 transition">
              <div class="flex items-center justify-between">
                <span class="text-3xl">${item.emoji}</span>
                <span class="text-xs font-extrabold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">🪙 ${item.cost}</span>
              </div>
              <div class="font-display text-sm font-bold text-[#3b1f6e] leading-tight">${escapeHtml(item.name)}</div>
              <div class="text-[11px] text-[#6b4d9e] leading-tight">+${item.hungerBoost}% Fome • +${item.xpReward} XP</div>
              ${
                item.happinessBoost
                  ? `<span class="inline-block self-start text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 mt-0.5">+${item.happinessBoost}% Feliz 💖</span>`
                  : ''
              }
            </button>
          `
        ).join('')}
      </div>
    </div>
  `;
}

export function renderCleanModalHtml(
  hygiene?: number,
  economySnap?: ReturnType<typeof getCoinEconomySnapshot>
): string {
  const hygienePct = typeof hygiene === 'number' ? Math.round(hygiene) : null;
  const threshold = economySnap?.bathHygieneThreshold ?? 80;
  const needsBath = hygienePct !== null ? hygienePct < threshold : true;
  const bathCoinsLine = economySnap
    ? `🪙 Moedas de banho hoje: ${economySnap.bathCoinsToday}/${economySnap.bathDailyCap}${
        economySnap.bathCooldownSec > 0
          ? ` • próximo bônus em ${Math.ceil(economySnap.bathCooldownSec / 60)} min`
          : ''
      }`
    : '';
  return `
    <div class="flex items-center justify-between gap-2 mb-4 shrink-0">
      <div class="flex items-center gap-2 min-w-0">
        <button data-modal-close type="button" class="px-3 py-1.5 rounded-full bg-white/90 border border-purple-200 text-[#4c2a85] font-extrabold text-xs shadow-sm hover:bg-purple-50 transition shrink-0">← Voltar</button>
        <h2 class="font-display text-xl font-bold text-[#3b1f6e] truncate">Banho & Limpeza 🧼</h2>
      </div>
      <button id="modal-close" type="button" class="w-9 h-9 rounded-full bg-white/90 border border-purple-200 text-purple-800 font-bold shrink-0">✕</button>
    </div>
    <div class="flex-1 min-h-0 flex flex-col justify-center max-w-md mx-auto w-full gap-4">
      <div class="bg-white/85 rounded-3xl p-5 border border-purple-100 shadow-sm text-center flex flex-col gap-2.5">
        <div class="text-5xl">🛁🫧</div>
        <p class="text-sm font-semibold text-[#5e4294]">Deixe o pelo branquinho do Miau brilhando! Você ganha moedas de banho sempre que a higiene estiver abaixo de ${threshold}%.</p>
        ${
          hygienePct !== null
            ? `<div class="rounded-2xl px-3 py-2 text-xs font-extrabold ${
                needsBath
                  ? 'bg-cyan-50 border border-cyan-200 text-cyan-900'
                  : 'bg-emerald-50 border border-emerald-200 text-emerald-900'
              }">
                Higiene atual: ${hygienePct}% · ${
                  needsBath
                    ? 'Precisa de banho! (+🪙 ao completar)'
                    : `Já está limpinho (bônus abaixo de ${threshold}%)`
                }
              </div>`
            : ''
        }
        ${
          bathCoinsLine
            ? `<div class="text-[11px] font-bold text-amber-800 bg-amber-50/90 border border-amber-200 rounded-xl px-3 py-1.5">${escapeHtml(bathCoinsLine)}</div>`
            : ''
        }
      </div>
      <div class="flex flex-col gap-3">
        <button id="btn-instant-bath" class="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-400 to-sky-500 text-white font-display font-bold shadow-md hover:brightness-105">
          🚿 Banho de Espuma Completo (+35% Higiene)
        </button>
        <button id="btn-sponge-mode" class="w-full py-3 rounded-2xl bg-white border border-sky-200 text-sky-800 font-bold text-sm hover:bg-sky-50">
          🫧 Esfregar Miau na Sala de Estar
        </button>
      </div>
    </div>
  `;
}

export function renderGamesHubModalHtml(
  profile: UserPetProfile,
  activeMiniGame: 'none' | GameId
): string {
  if (activeMiniGame !== 'none') {
    return `<div id="minigame-host" class="flex-1 flex flex-col min-h-0 h-full"></div>`;
  }
  const recs = profile.gameRecords!;
  return `
    <div class="flex items-center justify-between mb-3 gap-2 shrink-0">
      <div class="flex items-center gap-2 min-w-0">
        <button data-modal-close type="button" class="px-3 py-1.5 rounded-full bg-white/90 border border-purple-200 text-[#4c2a85] font-extrabold text-xs shadow-sm hover:bg-purple-50 transition shrink-0">← Voltar</button>
        <h2 class="font-display text-xl font-bold text-[#3b1f6e] truncate">Minijogos do Miau 🎮</h2>
      </div>
      <div class="flex items-center gap-1.5 shrink-0">
        <button id="btn-open-ranking" type="button" class="px-3 py-1.5 rounded-full bg-amber-100 text-amber-900 font-extrabold text-xs shadow-sm hover:bg-amber-200 transition">🏆 Ranking</button>
        <button id="modal-close" type="button" class="w-9 h-9 rounded-full bg-white/90 border border-purple-200 text-purple-800 font-bold">✕</button>
      </div>
    </div>
    <p class="text-xs font-semibold text-[#6b4d9e] mb-3 shrink-0">Escolha um desafio para jogar em tela cheia, subir de fase e ganhar moedas!</p>
    <div class="flex-1 min-h-0 overflow-y-auto miau-scroll pr-1">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button id="start-fish-game" class="bg-white/90 hover:bg-white rounded-2xl p-4 border border-emerald-100 shadow-sm flex items-center gap-3.5 text-left active:scale-95 transition">
          <div class="w-14 h-14 rounded-2xl bg-gradient-to-br from-sky-300 to-emerald-400 flex items-center justify-center text-3xl shadow shrink-0">🐟</div>
          <div class="flex-1 min-w-0">
            <div class="font-display text-base font-bold text-[#3b1f6e] leading-tight">Caça aos Peixinhos</div>
            <div class="text-xs text-[#6b4d9e]">Pegue peixes em fases progressivas 1–4+!</div>
            <div class="text-[11px] font-extrabold text-emerald-700 mt-1">Recorde: ${recs.fish.highScore} pts • Fase ${recs.fish.maxStage}</div>
          </div>
          <span class="text-xs font-extrabold text-emerald-700 bg-emerald-100 px-3 py-1.5 rounded-full shrink-0">Jogar</span>
        </button>

        <button id="start-memory-game" class="bg-white/90 hover:bg-white rounded-2xl p-4 border border-purple-100 shadow-sm flex items-center gap-3.5 text-left active:scale-95 transition">
          <div class="w-14 h-14 rounded-2xl bg-gradient-to-br from-fuchsia-300 to-purple-500 flex items-center justify-center text-3xl shadow shrink-0">🐾</div>
          <div class="flex-1 min-w-0">
            <div class="font-display text-base font-bold text-[#3b1f6e] leading-tight">Memória dos Miados</div>
            <div class="text-xs text-[#6b4d9e]">Repita sequências musicais de miados!</div>
            <div class="text-[11px] font-extrabold text-purple-700 mt-1">Recorde: ${recs.memory.highScore} pts • Fase ${recs.memory.maxStage}</div>
          </div>
          <span class="text-xs font-extrabold text-purple-700 bg-purple-100 px-3 py-1.5 rounded-full shrink-0">Jogar</span>
        </button>

        <button id="start-escape-game" class="bg-white/90 hover:bg-white rounded-2xl p-4 border border-amber-100 shadow-sm flex items-center gap-3.5 text-left active:scale-95 transition">
          <div class="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-300 to-orange-500 flex items-center justify-center text-3xl shadow shrink-0">🚗</div>
          <div class="flex-1 min-w-0">
            <div class="font-display text-base font-bold text-[#3b1f6e] leading-tight">Miau Escape Run</div>
            <div class="text-xs text-[#6b4d9e]">Dirija em 1ª pessoa desviando na pista!</div>
            <div class="text-[11px] font-extrabold text-amber-700 mt-1">Recorde: ${recs.escape.highScore} pts • Fase ${recs.escape.maxStage}</div>
          </div>
          <span class="text-xs font-extrabold text-amber-800 bg-amber-100 px-3 py-1.5 rounded-full shrink-0">Jogar</span>
        </button>

        <button id="start-galaxy-game" class="bg-white/90 hover:bg-white rounded-2xl p-4 border border-indigo-100 shadow-sm flex items-center gap-3.5 text-left active:scale-95 transition">
          <div class="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-400 to-violet-700 flex items-center justify-center text-3xl shadow shrink-0">🚀</div>
          <div class="flex-1 min-w-0">
            <div class="font-display text-base font-bold text-[#3b1f6e] leading-tight">Miau Galáxia vs. Ratos ETs</div>
            <div class="text-xs text-[#6b4d9e]">Nave espacial contra invasores e chefões!</div>
            <div class="text-[11px] font-extrabold text-indigo-700 mt-1">Recorde: ${recs.galaxy.highScore} pts • Fase ${recs.galaxy.maxStage}</div>
          </div>
          <span class="text-xs font-extrabold text-indigo-700 bg-indigo-100 px-3 py-1.5 rounded-full shrink-0">Jogar</span>
        </button>

        <button id="start-pacmiau-game" class="bg-slate-950 hover:bg-slate-900 rounded-2xl p-4 border-2 border-blue-500 shadow-sm flex items-center gap-3.5 text-left active:scale-95 transition">
          <div class="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-300 to-yellow-500 flex items-center justify-center text-3xl shadow shrink-0">🟡</div>
          <div class="flex-1 min-w-0">
            <div class="font-display text-base font-bold text-amber-300 leading-tight">Pac-Miau: Ratos e Cachorros</div>
            <div class="text-xs text-blue-200">Labirinto neon, 244 bolinhas, 4 cachorros e ratos!</div>
            <div class="text-[11px] font-extrabold text-cyan-300 mt-1">Recorde: ${recs.pacmiau.highScore} pts • Fase ${recs.pacmiau.maxStage}</div>
          </div>
          <span class="text-xs font-extrabold text-slate-950 bg-amber-300 px-3 py-1.5 rounded-full shrink-0">Jogar</span>
        </button>

        <button id="start-maze-game" class="bg-white/90 hover:bg-white rounded-2xl p-4 border border-sky-200 shadow-sm flex items-center gap-3.5 text-left active:scale-95 transition">
          <div class="w-14 h-14 rounded-2xl bg-gradient-to-br from-sky-300 to-violet-500 flex items-center justify-center text-3xl shadow shrink-0">🥛</div>
          <div class="flex-1 min-w-0">
            <div class="font-display text-base font-bold text-[#3b1f6e] leading-tight">Labirinto do Leitinho</div>
            <div class="text-xs text-[#6b4d9e]">Guie o Miau por labirintos crescentes até o leite!</div>
            <div class="text-[11px] font-extrabold text-sky-700 mt-1">Recorde: ${recs.maze.highScore} pts • Fase ${recs.maze.maxStage}</div>
          </div>
          <span class="text-xs font-extrabold text-sky-800 bg-sky-100 px-3 py-1.5 rounded-full shrink-0">Jogar</span>
        </button>
      </div>
    </div>
  `;
}

export function renderCustomizeModalHtml(
  profile: UserPetProfile,
  shopTab: ShopTab,
  options?: {
    previewEquipped?: Partial<EquippedItems> | null;
    mood?: MiauMood;
  }
): string {
  const effectiveEquipped: EquippedItems = {
    ...profile.equipped,
    ...(options?.previewEquipped ?? {}),
  };
  const previewItem =
    SHOP_ITEMS.find(
      (item) =>
        (item.category === 'hat' &&
          options?.previewEquipped?.hat === item.id &&
          item.id !== profile.equipped.hat) ||
        (item.category === 'accessory' &&
          options?.previewEquipped?.accessory === item.id &&
          item.id !== profile.equipped.accessory) ||
        (item.category === 'background' &&
          options?.previewEquipped?.background === item.id &&
          item.id !== profile.equipped.background)
    ) || null;
  const theme = getRoomThemeClasses(effectiveEquipped.background, false);
  const previewMood = options?.mood ?? 'happy';
  const filtered =
    shopTab === 'consumable'
      ? []
      : SHOP_ITEMS.filter((i) => i.category === shopTab);

  return `
    <div class="flex items-center justify-between gap-2 mb-2.5 shrink-0">
      <div class="flex items-center gap-2 min-w-0">
        <button data-modal-close type="button" class="px-3 py-1.5 rounded-full bg-white/90 border border-purple-200 text-[#4c2a85] font-extrabold text-xs shadow-sm hover:bg-purple-50 transition shrink-0">← Voltar</button>
        <h2 class="font-display text-xl font-bold text-[#3b1f6e] truncate">Loja 2.0 & Visual 🛍️</h2>
      </div>
      <div class="flex items-center gap-1.5 shrink-0">
        <span class="px-2.5 py-1 rounded-full bg-amber-100 border border-amber-200 text-amber-900 text-xs font-extrabold">🪙 ${profile.coins}</span>
        <button id="modal-close" type="button" class="w-9 h-9 rounded-full bg-white/90 border border-purple-200 text-purple-800 font-bold shrink-0">✕</button>
      </div>
    </div>

    <!-- Palco de Pré-visualização ao Vivo (para "Experimentar" itens) -->
    <div class="rounded-3xl p-2.5 mb-2.5 border-2 ${previewItem ? 'border-amber-300 shadow-md' : 'border-purple-200'} bg-gradient-to-b ${theme.wall} flex items-center gap-3 shrink-0 relative overflow-hidden">
      <div class="w-20 h-20 rounded-2xl bg-white/25 backdrop-blur-sm border border-white/50 flex items-center justify-center shrink-0">
        <div class="w-16 h-16">
          ${renderMiauSvg(previewMood, effectiveEquipped, false, 'none')}
        </div>
      </div>
      <div class="flex-1 min-w-0 rounded-2xl bg-white/92 backdrop-blur-sm px-3 py-2 border border-purple-100 shadow-sm">
        ${
          previewItem
            ? `
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="text-[10px] font-extrabold uppercase tracking-wide px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">✨ Experimentando</span>
                <span class="text-xs font-display font-bold text-[#3b1f6e] truncate">${escapeHtml(previewItem.name)}</span>
              </div>
              <div class="flex items-center gap-1.5 mt-2 flex-wrap">
                <button data-shopitem="${previewItem.id}" type="button" class="px-2.5 py-1 rounded-full bg-gradient-to-r from-[#6e45a5] to-[#9b5de5] text-white text-[11px] font-extrabold shadow-sm active:scale-95">
                  Comprar 🪙 ${previewItem.price}
                </button>
                <button data-shop-try-stop type="button" class="px-2.5 py-1 rounded-full bg-purple-100 text-[#4c2a85] text-[11px] font-extrabold active:scale-95">
                  Parar teste
                </button>
              </div>
            `
            : `
              <div class="text-xs font-display font-bold text-[#3b1f6e] truncate">🐾 Visual de ${escapeHtml(profile.petName)}</div>
              <p class="text-[11px] font-semibold text-[#5e4294] leading-tight mt-0.5">Toque em <b>Experimentar</b> para testar qualquer chapéu, acessório ou fundo antes de comprar!</p>
            `
        }
      </div>
    </div>

    <div class="grid grid-cols-4 gap-1.5 mb-2.5 shrink-0">
      ${(['hat', 'accessory', 'background', 'consumable'] as const)
        .map((tab) => {
          const label =
            tab === 'hat'
              ? '🎩 Chapéus'
              : tab === 'accessory'
                ? '🎀 Acessórios'
                : tab === 'background'
                  ? '🖼️ Fundos'
                  : '🍽️ Comidas';
          const active = shopTab === tab;
          return `<button data-shoptab="${tab}" type="button" class="py-2 px-1 rounded-full text-[11px] font-extrabold transition truncate ${active ? 'bg-[#6e45a5] text-white shadow' : 'bg-white/90 text-[#4c2a85] border border-purple-100'}">${label}</button>`;
        })
        .join('')}
    </div>

    <div class="flex-1 min-h-0 overflow-y-auto miau-scroll pr-1">
      ${
        shopTab === 'consumable'
          ? `
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pb-1">
              ${SHOP_CONSUMABLES.map(
                (food) => `
                  <div class="bg-white/95 rounded-2xl p-3 border border-purple-100 shadow-sm flex flex-col gap-2">
                    <div class="flex items-start justify-between gap-2">
                      <div class="flex items-center gap-2.5 min-w-0">
                        <span class="w-11 h-11 rounded-2xl flex items-center justify-center text-2xl shrink-0" style="background:${food.previewColor}">${food.emoji}</span>
                        <div class="min-w-0">
                          <div class="font-display text-sm font-bold text-[#3b1f6e] truncate">${escapeHtml(food.name)}</div>
                          <div class="text-[11px] font-semibold text-[#5e4294] leading-tight">${escapeHtml(food.description)}</div>
                        </div>
                      </div>
                      <span class="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 shrink-0">🪙 ${food.price}</span>
                    </div>
                    <div class="flex flex-wrap gap-1 text-[10px] font-extrabold">
                      <span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">+${food.hungerBoost}% Fome</span>
                      <span class="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800">+${food.happinessBoost}% Feliz</span>
                      <span class="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800">+${food.funBoost}% Diversão</span>
                      ${
                        food.sleepBoost
                          ? `<span class="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800">+${food.sleepBoost}% Sono</span>`
                          : ''
                      }
                      <span class="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800">+${food.xpReward} XP</span>
                    </div>
                    <button data-shop-consumable="${food.id}" type="button" class="w-full py-2 rounded-xl bg-gradient-to-r from-[#6e45a5] to-[#9b5de5] text-white font-extrabold text-xs shadow-sm active:scale-95 transition">
                      Comprar & Servir 🪙 ${food.price}
                    </button>
                  </div>
                `
              ).join('')}
            </div>
          `
          : `
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pb-1">
              ${filtered
                .map((item) => {
                  const owned = profile.ownedItems.includes(item.id);
                  const equipped =
                    (item.category === 'hat' && profile.equipped.hat === item.id) ||
                    (item.category === 'accessory' &&
                      profile.equipped.accessory === item.id) ||
                    (item.category === 'background' &&
                      profile.equipped.background === item.id);
                  const isPreviewing = previewItem?.id === item.id;
                  return `
                    <div class="bg-white/95 rounded-2xl p-3 border-2 ${
                      equipped
                        ? 'border-[#6e45a5]'
                        : isPreviewing
                          ? 'border-amber-400'
                          : 'border-white'
                    } shadow-sm flex flex-col gap-2 text-left transition">
                      <div class="flex items-center justify-between gap-1">
                        <span class="w-10 h-10 rounded-xl flex items-center justify-center text-2xl shrink-0" style="background:${item.previewColor}">${item.emoji}</span>
                        ${
                          equipped
                            ? '<span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-purple-600 text-white">Equipado</span>'
                            : owned
                              ? '<span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">Seu</span>'
                              : `<span class="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">🪙 ${item.price}</span>`
                        }
                      </div>
                      <div class="font-display text-xs font-bold text-[#3b1f6e] leading-tight">${escapeHtml(item.name)}</div>
                      ${
                        owned
                          ? `<button data-shopitem="${item.id}" type="button" class="mt-auto w-full py-1.5 rounded-xl text-[11px] font-extrabold ${
                              equipped
                                ? 'bg-purple-100 text-[#4c2a85]'
                                : 'bg-[#6e45a5] text-white shadow-sm'
                            } active:scale-95 transition">${equipped ? 'Em uso' : 'Equipar'}</button>`
                          : `<div class="mt-auto flex gap-1.5">
                               <button data-shop-try="${item.id}" type="button" class="flex-1 py-1.5 rounded-xl text-[10px] font-extrabold ${
                                 isPreviewing
                                   ? 'bg-amber-200 text-amber-950'
                                   : 'bg-purple-100 text-[#4c2a85]'
                               } active:scale-95 transition">${isPreviewing ? 'Testando' : 'Experimentar'}</button>
                               <button data-shopitem="${item.id}" type="button" class="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-[#6e45a5] to-[#9b5de5] text-white text-[10px] font-extrabold shadow-sm active:scale-95 transition">🪙 ${item.price}</button>
                             </div>`
                      }
                    </div>
                  `;
                })
                .join('')}
            </div>
          `
      }
    </div>
  `;
}

function getAchProgressValue(
  profile: UserPetProfile,
  key: AchievementDef['progressKey']
): number {
  if (key === 'shopBought') {
    return profile.ownedItems.some((id) => !DEFAULT_OWNED_ITEMS.includes(id))
      ? 1
      : 0;
  }
  return profile.progress[key] ?? 0;
}

export function renderAchievementsModalHtml(profile: UserPetProfile): string {
  const unlockedList = profile.unlockedAchievements || [];
  const totalEarned = ACHIEVEMENTS.filter((a) =>
    unlockedList.includes(a.id)
  ).reduce((sum, a) => sum + a.coinReward, 0);
  return `
    <div class="flex items-center justify-between gap-2 mb-3 shrink-0">
      <div class="flex items-center gap-2 min-w-0">
        <button data-modal-close type="button" class="px-3 py-1.5 rounded-full bg-white/90 border border-purple-200 text-[#4c2a85] font-extrabold text-xs shadow-sm hover:bg-purple-50 transition shrink-0">← Voltar</button>
        <div class="min-w-0">
          <h2 class="font-display text-xl font-bold text-[#3b1f6e] truncate">Conquistas 🏆</h2>
          <p class="text-[11px] font-semibold text-[#6b4d9e] truncate">${unlockedList.length} de ${ACHIEVEMENTS.length} desbloqueadas • 🪙 ${totalEarned} bônus ganhos</p>
        </div>
      </div>
      <button id="modal-close" type="button" class="w-9 h-9 rounded-full bg-white/90 border border-purple-200 text-purple-800 font-bold shrink-0">✕</button>
    </div>
    <div class="flex-1 min-h-0 overflow-y-auto miau-scroll pr-1">
      <div class="flex flex-col gap-2.5">
        ${ACHIEVEMENTS.map((ach) => {
          const isUnlocked = unlockedList.includes(ach.id);
          const current = Math.min(
            ach.target,
            getAchProgressValue(profile, ach.progressKey)
          );
          const pct = Math.round((current / ach.target) * 100);
          return `
            <div class="rounded-2xl p-3 border ${isUnlocked ? 'bg-gradient-to-r from-amber-50/95 to-purple-50/95 border-amber-300 shadow-sm' : 'bg-white/75 border-purple-100'} flex items-center gap-3">
              <div class="w-11 h-11 rounded-2xl flex items-center justify-center text-2xl shrink-0 ${isUnlocked ? 'bg-amber-200/80 shadow-inner' : 'bg-purple-100/80 grayscale opacity-75'}">
                ${ach.emoji}
              </div>
              <div class="flex-1 min-w-0">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-display text-sm font-bold text-[#3b1f6e] truncate">${escapeHtml(ach.title)}</span>
                  ${
                    isUnlocked
                      ? `<span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 shrink-0">✓ +🪙 ${ach.coinReward}</span>`
                      : `<span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 shrink-0">🪙 +${ach.coinReward}</span>`
                  }
                </div>
                <p class="text-[11px] text-[#5e4294] leading-tight mt-0.5">${escapeHtml(ach.description)}</p>
                <div class="mt-1.5 flex items-center gap-2">
                  <div class="flex-1 h-1.5 bg-purple-100 rounded-full overflow-hidden">
                    <div class="h-full rounded-full ${isUnlocked ? 'bg-emerald-400' : 'bg-purple-400'} transition-all" style="width: ${pct}%"></div>
                  </div>
                  <span class="text-[10px] font-extrabold text-[#6b4d9e]">${current}/${ach.target}</span>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

const RANKING_TABS: Array<{
  id: 'all' | GameId;
  label: string;
  emoji: string;
  shortName: string;
}> = [
  { id: 'all', label: 'Geral', emoji: '🏆', shortName: 'Todos os Jogos' },
  { id: 'pacmiau', label: 'Pac-Miau', emoji: '🟡', shortName: 'Pac-Miau' },
  { id: 'maze', label: 'Labirinto', emoji: '🥛', shortName: 'Labirinto do Leitinho' },
  { id: 'fish', label: 'Peixinhos', emoji: '🐟', shortName: 'Caça aos Peixinhos' },
  { id: 'memory', label: 'Memória', emoji: '🐾', shortName: 'Memória dos Miados' },
  { id: 'escape', label: 'Escape', emoji: '🚗', shortName: 'Miau Escape Run' },
  { id: 'galaxy', label: 'Galáxia', emoji: '🚀', shortName: 'Miau Galáxia' },
];

function getEntryScoreForTab(
  entry: RankingEntry,
  tab: 'all' | GameId
): { score: number; stage: number } {
  if (tab === 'all') {
    return { score: entry.totalScore, stage: entry.bestStage };
  }
  return {
    score: entry.gameScores?.[tab] ?? 0,
    stage: entry.gameStages?.[tab] ?? 1,
  };
}

function formatHistoryDate(ms: number): string {
  try {
    const d = new Date(ms);
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${dd}/${mm} ${hh}:${min}`;
  } catch {
    return '';
  }
}

export type RankingSchoolingFilter = 'all' | SchoolingLevel;

export const SCHOOLING_RANKING_FILTERS: Array<{
  id: RankingSchoolingFilter;
  label: string;
  emoji: string;
}> = [
  { id: 'all', label: 'Todas Escolaridades', emoji: '🌐' },
  ...SCHOOLING_OPTIONS.map((opt) => ({
    id: opt.id as RankingSchoolingFilter,
    label:
      opt.id === 'educacao_infantil'
        ? 'Ed. Infantil'
        : opt.id === 'fundamental_1'
          ? 'Fund. I'
          : opt.id === 'fundamental_2'
            ? 'Fund. II'
            : opt.id === 'medio'
              ? 'Ens. Médio'
              : 'Superior',
    emoji:
      opt.id === 'educacao_infantil'
        ? '🧸'
        : opt.id === 'fundamental_1'
          ? '📘'
          : opt.id === 'fundamental_2'
            ? '🔬'
            : opt.id === 'medio'
              ? '📐'
              : '🎓',
  })),
];

export function filterAndSortRankingEntries(params: {
  entries: RankingEntry[];
  gameTab: 'all' | GameId;
  schoolingFilter: RankingSchoolingFilter;
}): Array<{ entry: RankingEntry; score: number; stage: number }> {
  const { entries, gameTab, schoolingFilter } = params;
  return [...entries]
    .filter((entry) =>
      schoolingFilter === 'all'
        ? true
        : (entry.schooling || '') === schoolingFilter
    )
    .map((entry) => ({
      entry,
      ...getEntryScoreForTab(entry, gameTab),
    }))
    .filter((row) => gameTab === 'all' || row.score > 0 || row.entry.isCurrentUser)
    .sort((a, b) => b.score - a.score || b.stage - a.stage);
}

export function renderRankingModalHtml(params: {
  currentEntry: RankingEntry;
  leaderboard: RankingEntry[];
  rankingLoading: boolean;
  activeTab: 'all' | GameId;
  schoolingFilter?: RankingSchoolingFilter;
  gameRecords: Record<GameId, GameStatsRecord>;
  matchHistory: GameMatchHistoryItem[];
  positionsByCategory?: Record<RankingCategoryId, CategoryPositionSummary>;
  rankingRewards?: RankingRewardsState;
  userCoins?: number;
}): string {
  const {
    currentEntry,
    leaderboard,
    rankingLoading,
    activeTab,
    schoolingFilter = 'all',
    gameRecords,
    matchHistory,
    rankingRewards,
    userCoins,
  } = params;
  const activeTabInfo =
    RANKING_TABS.find((t) => t.id === activeTab) ?? RANKING_TABS[0];
  const activeSchoolingInfo =
    SCHOOLING_RANKING_FILTERS.find((s) => s.id === schoolingFilter) ??
    SCHOOLING_RANKING_FILTERS[0];

  const sortedBoard = filterAndSortRankingEntries({
    entries: leaderboard,
    gameTab: activeTab,
    schoolingFilter,
  });

  const positions =
    params.positionsByCategory ??
    computeAllCategoryPositions(leaderboard, currentEntry.id);
  const activePosition = positions[activeTab];
  const myStats = getEntryScoreForTab(currentEntry, activeTab);
  const displayCoins =
    typeof userCoins === 'number' ? userCoins : currentEntry.coinsEarned;
  const recentNotices = rankingRewards?.congratulatedNotices ?? [];
  const filteredHistory =
    activeTab === 'all'
      ? matchHistory
      : matchHistory.filter((item) => item.gameId === activeTab);

  const perGameCards: Array<{ id: GameId; emoji: string; name: string }> = [
    { id: 'pacmiau', emoji: '🟡', name: 'Pac-Miau' },
    { id: 'maze', emoji: '🥛', name: 'Labirinto' },
    { id: 'fish', emoji: '🐟', name: 'Peixinhos' },
    { id: 'memory', emoji: '🐾', name: 'Memória' },
    { id: 'escape', emoji: '🚗', name: 'Escape Run' },
    { id: 'galaxy', emoji: '🚀', name: 'Galáxia' },
  ];

  const activeRankStr = activePosition?.rank
    ? `#${activePosition.rank} de ${activePosition.totalPlayers}`
    : 'Sem pontos ainda';

  return `
    <div class="flex items-center justify-between gap-2 mb-2.5 shrink-0">
      <div class="min-w-0">
        <h2 class="font-display text-xl font-bold text-[#3b1f6e] truncate">Ranking & Histórico 🏆</h2>
        <p class="text-[11px] font-semibold text-[#6b4d9e] truncate">${escapeHtml(activeTabInfo.shortName)}: ${escapeHtml(activeRankStr)} • ${myStats.score} pts • Fase ${myStats.stage}</p>
      </div>
      <div class="flex items-center gap-1.5 shrink-0">
        <button id="btn-ranking-open-shop" type="button" class="px-2.5 py-1.5 rounded-full bg-amber-100 border border-amber-200 text-amber-900 font-extrabold text-[11px] hover:bg-amber-200 transition">🛍️ Loja 🪙 ${displayCoins}</button>
        <button id="btn-ranking-back" type="button" class="px-3 py-1.5 rounded-full bg-white/90 border border-purple-200 text-purple-800 font-bold text-xs">← Jogos</button>
        <button id="modal-close" type="button" class="w-9 h-9 rounded-full bg-white/90 border border-purple-200 text-purple-800 font-bold">✕</button>
      </div>
    </div>

    <!-- Segmento por Jogo -->
    <div class="flex gap-1.5 overflow-x-auto pb-1 mb-1.5 shrink-0 miau-scroll">
      ${RANKING_TABS.map((tab) => {
        const active = tab.id === activeTab;
        return `<button data-ranking-tab="${tab.id}" type="button" class="px-3 py-1.5 rounded-full text-[11px] font-extrabold whitespace-nowrap transition shrink-0 ${
          active
            ? 'bg-[#6e45a5] text-white shadow-sm'
            : 'bg-white/90 text-[#4c2a85] border border-purple-100 hover:bg-white'
        }">${tab.emoji} ${tab.label}</button>`;
      }).join('')}
    </div>

    <!-- Segmento por Escolaridade -->
    <div class="flex gap-1.5 overflow-x-auto pb-1.5 mb-2 shrink-0 miau-scroll">
      ${SCHOOLING_RANKING_FILTERS.map((sch) => {
        const active = sch.id === schoolingFilter;
        return `<button data-ranking-schooling="${sch.id}" type="button" class="px-2.5 py-1 rounded-full text-[10px] font-extrabold whitespace-nowrap transition shrink-0 ${
          active
            ? 'bg-sky-600 text-white shadow-sm'
            : 'bg-white/90 text-[#4c2a85] border border-sky-200 hover:bg-sky-50'
        }">${sch.emoji} ${sch.label}</button>`;
      }).join('')}
    </div>

    ${
      rankingLoading
        ? `<div class="flex-1 flex items-center justify-center text-xs font-bold text-[#6b4d9e]">Carregando ranking...</div>`
        : `<div class="flex-1 min-h-0 flex flex-col gap-3 overflow-y-auto miau-scroll pr-1">
            <!-- Premiação do Pódio & Parabéns ao Top 3 -->
            <div class="bg-gradient-to-br from-amber-50 via-white to-purple-50 rounded-2xl p-3 border-2 border-amber-300 shadow-sm flex flex-col gap-2 shrink-0">
              <div class="flex items-center justify-between gap-2 flex-wrap">
                <div class="text-xs font-extrabold text-[#3b1f6e]">🎉 Parabéns aos 3 Primeiros & Premiação</div>
                <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-purple-100 text-[#4c2a85]">Seu saldo: 🪙 ${displayCoins}</span>
              </div>
              <p class="text-[11px] font-bold text-[#4c2a85] leading-snug bg-white/90 rounded-xl px-2.5 py-2 border border-amber-200">
                ${escapeHtml(activePosition.podiumShoutoutMessage)}
              </p>
              ${
                activePosition.top3Leaders.length > 0
                  ? `<div class="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                       ${activePosition.top3Leaders
                         .map(
                           (leader) => `
                             <div class="rounded-xl px-2.5 py-1.5 border ${leader.isCurrentUser ? 'bg-amber-100/90 border-amber-400' : 'bg-white/90 border-purple-100'} flex items-center justify-between gap-1.5">
                               <div class="min-w-0">
                                 <div class="text-[11px] font-extrabold text-[#3b1f6e] truncate">${leader.medal} ${escapeHtml(leader.playerName)}</div>
                                 <div class="text-[10px] font-semibold text-[#6b4d9e]">${leader.score} pts • F.${leader.stage}</div>
                               </div>
                               <span class="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-amber-200 text-amber-950 shrink-0">+🪙 ${leader.prizeCoins}</span>
                             </div>
                           `
                         )
                         .join('')}
                     </div>`
                  : ''
              }
              <div class="rounded-xl bg-white/85 border border-purple-100 px-2.5 py-2 flex flex-col gap-1 text-[10px] font-bold text-[#5a3696]">
                <div>🏆 Ranking Geral (Top 3): 🥇 +${OVERALL_PODIUM_PRIZES[1]} 🪙 · 🥈 +${OVERALL_PODIUM_PRIZES[2]} 🪙 · 🥉 +${OVERALL_PODIUM_PRIZES[3]} 🪙</div>
                <div>🎮 Cada Jogo (Top 3): 🥇 +${GAME_PODIUM_PRIZES[1]} 🪙 · 🥈 +${GAME_PODIUM_PRIZES[2]} 🪙 · 🥉 +${GAME_PODIUM_PRIZES[3]} 🪙 (gaste na loja de acessórios do Miau!)</div>
              </div>
              ${
                recentNotices.length > 0
                  ? `<div class="rounded-xl bg-emerald-50/90 border border-emerald-200 px-2.5 py-2 flex flex-col gap-1">
                       <div class="text-[10px] font-extrabold text-emerald-900">🎊 Suas Mensagens de Parabéns do Pódio (${recentNotices.length})</div>
                       ${recentNotices
                         .slice(0, 3)
                         .map(
                           (n) => `<div class="text-[10px] font-semibold text-emerald-800 leading-snug">${n.medal} ${escapeHtml(n.message)}</div>`
                         )
                         .join('')}
                     </div>`
                  : ''
              }
            </div>

            <!-- Melhores Pontuações por Jogo -->
            <div class="bg-white/90 rounded-2xl p-3 border border-purple-100 shrink-0">
              <div class="text-[11px] font-extrabold uppercase tracking-wide text-[#6b4d9e] mb-2">📊 Seus Melhores por Jogo</div>
              <div class="grid grid-cols-2 gap-2">
                ${perGameCards
                  .map((g) => {
                    const rec = gameRecords[g.id];
                    const selected = activeTab === g.id;
                    return `
                      <button data-ranking-tab="${g.id}" type="button" class="rounded-xl p-2 text-left border transition ${
                        selected
                          ? 'bg-purple-100/90 border-purple-400 shadow-sm'
                          : 'bg-white/95 border-purple-100 hover:bg-purple-50/70'
                      }">
                        <div class="flex items-center justify-between gap-1">
                          <span class="text-xs font-extrabold text-[#3b1f6e] truncate">${g.emoji} ${g.name}</span>
                          <span class="text-[10px] font-extrabold text-purple-700">F.${rec?.maxStage || 1}</span>
                        </div>
                        <div class="text-sm font-display font-bold text-[#4c2a85] mt-0.5">${rec?.highScore || 0} pts</div>
                        <div class="text-[10px] font-semibold text-[#7a60a8]">${rec?.plays || 0} partida(s) • 🪙 ${rec?.totalCoins || 0}</div>
                      </button>
                    `;
                  })
                  .join('')}
              </div>
            </div>

            <!-- Classificação -->
            <div class="flex flex-col gap-2">
              <div class="text-[11px] font-extrabold uppercase tracking-wide text-[#6b4d9e] px-1">🏅 Classificação — ${escapeHtml(activeTabInfo.shortName)} • ${escapeHtml(activeSchoolingInfo.label)}</div>
              ${
                sortedBoard.length === 0
                  ? `<div class="rounded-2xl p-4 bg-white/90 border border-purple-100 text-xs font-semibold text-[#5e4294] text-center">Nenhum jogador nesta escolaridade e jogo ainda. Defina sua escolaridade no Perfil para competir aqui!</div>`
                  : sortedBoard
                      .map(({ entry, score, stage }, idx) => {
                        const rank = idx + 1;
                        const medal =
                          rank === 1
                            ? '🥇'
                            : rank === 2
                              ? '🥈'
                              : rank === 3
                                ? '🥉'
                                : `#${rank}`;
                        const schLabel = entry.schooling
                          ? getSchoolingLabel(entry.schooling)
                          : '';
                        return `
                          <div class="rounded-2xl p-3 border flex items-center gap-2.5 ${entry.isCurrentUser ? 'bg-gradient-to-r from-amber-50 to-purple-50 border-purple-400 shadow-sm' : 'bg-white/90 border-purple-100'}">
                            <div class="w-9 h-9 rounded-xl ${rank <= 3 ? 'bg-amber-100 text-base' : 'bg-purple-100 text-xs'} font-extrabold text-[#4c2a85] flex items-center justify-center shrink-0">${medal}</div>
                            <div class="flex-1 min-w-0">
                              <div class="font-display text-sm font-bold text-[#3b1f6e] truncate">${escapeHtml(entry.playerName)} ${entry.isCurrentUser ? '(Você)' : ''}</div>
                              <div class="text-[10px] font-semibold text-[#6b4d9e] truncate">Pet: ${escapeHtml(entry.petName)} • Fase Máx ${stage}${schLabel ? ` • ${escapeHtml(schLabel)}` : ''}</div>
                            </div>
                            <div class="text-right shrink-0">
                              <div class="text-xs font-extrabold text-[#3b1f6e]">${score} pts</div>
                              <div class="text-[10px] font-bold text-amber-700">🪙 ${entry.coinsEarned}</div>
                            </div>
                          </div>
                        `;
                      })
                      .join('')
              }
            </div>

            <!-- Histórico Recente de Partidas -->
            <div class="flex flex-col gap-1.5 pb-1">
              <div class="text-[11px] font-extrabold uppercase tracking-wide text-[#6b4d9e] px-1">🕒 Histórico Recente de Partidas</div>
              ${
                filteredHistory.length === 0
                  ? `<div class="rounded-2xl p-3 bg-white/75 border border-purple-100 text-xs font-semibold text-[#7a60a8] text-center">Nenhuma partida registrada ainda nesta categoria. Jogue para marcar seu histórico!</div>`
                  : filteredHistory
                      .slice(0, 12)
                      .map((item) => {
                        const emoji =
                          item.gameId === 'fish'
                            ? '🐟'
                            : item.gameId === 'memory'
                              ? '🐾'
                              : item.gameId === 'escape'
                                ? '🚗'
                                : item.gameId === 'pacmiau'
                                  ? '🟡'
                                  : item.gameId === 'maze'
                                    ? '🥛'
                                    : '🚀';
                        const tierMedal =
                          item.performanceTier === 'gold'
                            ? '🥇'
                            : item.performanceTier === 'silver'
                              ? '🥈'
                              : '🥉';
                        return `
                          <div class="rounded-xl px-3 py-2 bg-white/85 border border-purple-100 flex items-center justify-between gap-2">
                            <div class="flex items-center gap-2 min-w-0">
                              <span class="text-base shrink-0">${emoji}</span>
                              <div class="min-w-0">
                                <div class="text-xs font-bold text-[#3b1f6e] truncate">${escapeHtml(item.gameName)} ${tierMedal}</div>
                                <div class="text-[10px] font-semibold text-[#7a60a8]">Fase ${item.stageReached} • ${item.durationSec}s • ${formatHistoryDate(item.playedAtMs)}</div>
                              </div>
                            </div>
                            <div class="text-right shrink-0">
                              <div class="text-xs font-extrabold text-[#4c2a85]">${item.score} pts</div>
                              <div class="text-[10px] font-bold text-amber-700">+🪙 ${item.coinsEarned}</div>
                            </div>
                          </div>
                        `;
                      })
                      .join('')
              }
            </div>
          </div>`
    }
  `;
}

export function renderRoutineModalHtml(
  profile: UserPetProfile,
  isSleeping: boolean,
  isSlotInWindow: (slot: RoutineSlotDef, now: Date) => boolean,
  writingProgress?: WritingProgress,
  pushSummary?: {
    supported: boolean;
    enabled: boolean;
    permission: PushPermissionState;
    threshold: number;
  },
  dailyMissions?: DailyMissionsSnapshot
): string {
  const completed = profile.dailyRoutine?.completedSlots || [];
  const now = new Date();
  const nowTimeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const dailySteps = writingProgress?.dailyStepsCount ?? 0;
  const dailyGoal = writingProgress?.dailyGoalTarget ?? 3;
  const dailyPct = Math.min(100, Math.round((dailySteps / Math.max(1, dailyGoal)) * 100));
  const dailyDone = dailySteps >= dailyGoal;
  const streakDays = writingProgress?.streakDays ?? 0;
  const medalsCount = writingProgress?.unlockedMedals.length ?? 0;
  const vowelsCount = writingProgress?.masteredVowels.length ?? 0;
  const groups: Array<{
    cat: RoutineCategory;
    title: string;
    actionId: string;
    actionLabel: string;
  }> = [
    {
      cat: 'food',
      title: '🍽️ Horários de Alimentação',
      actionId: 'btn-routine-feed',
      actionLabel: 'Alimentar Agora',
    },
    {
      cat: 'bath',
      title: '🛁 Horários de Banho',
      actionId: 'btn-routine-bath',
      actionLabel: 'Dar Banho Agora',
    },
    {
      cat: 'sleep',
      title: '🌙 Horários de Soneca',
      actionId: 'btn-routine-sleep',
      actionLabel: isSleeping ? 'Dormindo...' : 'Iniciar Soneca',
    },
  ];
  const careTimings = getOrganizedCareSchedule(
    profile.stats,
    completed,
    isSleeping,
    now
  );
  const economySnap = getCoinEconomySnapshot(profile.ownerId || 'guest');
  const missionsCompletedCount = dailyMissions
    ? dailyMissions.missions.filter((m) => m.completed).length
    : 0;
  return `
    <div class="flex items-center justify-between gap-2 mb-3 shrink-0">
      <div class="flex items-center gap-2 min-w-0">
        <button data-modal-close type="button" class="px-3 py-1.5 rounded-full bg-white/90 border border-purple-200 text-[#4c2a85] font-extrabold text-xs shadow-sm hover:bg-purple-50 transition shrink-0">← Voltar</button>
        <div class="min-w-0">
          <h2 class="font-display text-xl font-bold text-[#3b1f6e] truncate">Missões & Rotina 📅</h2>
          <p class="text-[11px] font-semibold text-[#6b4d9e] truncate">Cuide do Miau, cumpra missões (${nowTimeStr}) e mantenha sua sequência!</p>
        </div>
      </div>
      <button id="modal-close" type="button" class="w-9 h-9 rounded-full bg-white/90 border border-purple-200 text-purple-800 font-bold shrink-0">✕</button>
    </div>
    <div class="flex-1 min-h-0 flex flex-col gap-3 overflow-y-auto miau-scroll pr-1">
      ${
        dailyMissions
          ? `
            <!-- Missões Diárias + Sequência de Dias (Streak) -->
            <div class="bg-gradient-to-br from-amber-50 via-white to-purple-50 rounded-2xl p-3 border-2 border-amber-300 shadow-sm flex flex-col gap-2">
              <div class="flex items-center justify-between gap-2 flex-wrap">
                <div class="flex items-center gap-2">
                  <span class="text-xs font-extrabold text-[#3b1f6e]">🎯 Missões Diárias (${missionsCompletedCount}/${dailyMissions.missions.length})</span>
                  <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 border border-orange-200">
                    🔥 ${dailyMissions.currentStreak} dia(s) seguido(s)
                  </span>
                </div>
                <span class="text-[10px] font-bold text-[#6b4d9e]">Recorde: ${dailyMissions.bestStreak}d</span>
              </div>
              <div class="flex flex-col gap-1.5">
                ${dailyMissions.missions
                  .map((m) => {
                    const pct = Math.min(
                      100,
                      Math.round((m.progress / Math.max(1, m.target)) * 100)
                    );
                    return `
                      <div class="rounded-xl p-2 border ${
                        m.completed
                          ? 'bg-emerald-50 border-emerald-200'
                          : 'bg-white/95 border-purple-100'
                      } flex items-center gap-2.5">
                        <span class="w-8 h-8 rounded-lg flex items-center justify-center text-lg shrink-0 ${
                          m.completed ? 'bg-emerald-100' : 'bg-purple-100'
                        }">${m.emoji}</span>
                        <div class="flex-1 min-w-0">
                          <div class="flex items-center justify-between gap-1">
                            <span class="text-xs font-bold text-[#3b1f6e] truncate">${escapeHtml(m.title)}</span>
                            <span class="text-[10px] font-extrabold shrink-0 ${
                              m.completed
                                ? 'text-emerald-700'
                                : 'text-amber-800'
                            }">${m.completed ? '✅ Concluída' : `+🪙 ${m.coinReward}`}</span>
                          </div>
                          <div class="mt-1 flex items-center gap-2">
                            <div class="flex-1 h-1.5 rounded-full bg-purple-100 overflow-hidden">
                              <div class="h-full rounded-full ${
                                m.completed ? 'bg-emerald-500' : 'bg-[#7b52b8]'
                              }" style="width: ${Math.max(4, pct)}%"></div>
                            </div>
                            <span class="text-[10px] font-extrabold text-[#5e4294] shrink-0">${m.progress}/${m.target}</span>
                          </div>
                        </div>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
              <div class="rounded-xl px-2.5 py-1.5 text-[10px] font-extrabold flex items-center justify-between gap-2 ${
                dailyMissions.allCompletedBonusClaimed
                  ? 'bg-emerald-100 text-emerald-900'
                  : 'bg-amber-100/90 text-amber-950'
              }">
                <span>🎁 Bônus ao completar todas as 3 missões</span>
                <span>${
                  dailyMissions.allCompletedBonusClaimed
                    ? '✅ Resgatado!'
                    : `+🪙 ${dailyMissions.allCompletedBonusCoins}`
                }</span>
              </div>
            </div>
          `
          : ''
      }
      <!-- Cronograma Organizado de Fome, Banho e Sono -->
      <div class="bg-white/90 rounded-2xl p-3 border border-purple-200 shadow-sm flex flex-col gap-2">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-extrabold text-[#4c2a85]">⏱️ Tempo de Fome, Banho e Sono</span>
          <span class="text-[10px] font-bold text-[#6b4d9e]">Ritmo equilibrado</span>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
          ${careTimings
            .map((ct) => {
              const badgeClass =
                ct.urgency === 'urgent'
                  ? 'bg-rose-100 text-rose-800 border-rose-200'
                  : ct.urgency === 'soon'
                    ? 'bg-amber-100 text-amber-800 border-amber-200'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200';
              return `
                <div class="rounded-xl p-2.5 border ${badgeClass} flex flex-col gap-1">
                  <div class="flex items-center justify-between gap-1">
                    <span class="text-xs font-extrabold text-[#3b1f6e]">${ct.emoji} ${escapeHtml(ct.title)}</span>
                    <span class="text-[11px] font-extrabold text-[#4c2a85]">${ct.currentValue}%</span>
                  </div>
                  <div class="text-[10px] font-bold leading-tight">${escapeHtml(ct.statusLabel)}</div>
                  <div class="text-[9px] font-semibold opacity-80">${escapeHtml(ct.cadenceLabel)} (${ct.completedCount}/${ct.totalCount})</div>
                </div>
              `;
            })
            .join('')}
        </div>
        <div class="rounded-xl bg-amber-50/90 border border-amber-200 px-2.5 py-1.5 text-[10px] font-bold text-amber-900 flex items-center justify-between gap-2 flex-wrap">
          <span>🪙 Cota diária equilibrada:</span>
          <span>Carinho ${economySnap.petCoinsToday}/${economySnap.petDailyCap} · Bolinha ${economySnap.ballCoinsToday}/${economySnap.ballDailyCap} · Banho ${economySnap.bathCoinsToday}/${economySnap.bathDailyCap} · Jogos ${economySnap.minigameCoinsToday}/${economySnap.minigameDailyCap}</span>
        </div>
        ${
          pushSummary
            ? `<div class="rounded-xl ${
                pushSummary.enabled
                  ? 'bg-emerald-50/90 border-emerald-200 text-emerald-900'
                  : 'bg-sky-50/90 border-sky-200 text-sky-900'
              } border px-2.5 py-2 flex items-center justify-between gap-2 flex-wrap">
                 <div class="min-w-0">
                   <div class="text-[11px] font-extrabold">
                     ${
                       pushSummary.enabled && pushSummary.permission === 'granted'
                         ? `🔔 Notificações Push ativas (aviso em ≤ ${pushSummary.threshold}%)`
                         : pushSummary.enabled
                           ? `🔔 Alertas no App ativos (aviso em ≤ ${pushSummary.threshold}%)`
                           : '🔔 Quer receber avisos quando fome, banho ou sono estiverem baixos?'
                     }
                   </div>
                 </div>
                 <button id="btn-routine-push-action" type="button" class="px-2.5 py-1 rounded-full text-[10px] font-extrabold shrink-0 ${
                   pushSummary.enabled
                     ? 'bg-white text-emerald-800 border border-emerald-200'
                     : 'bg-sky-600 text-white shadow-sm hover:bg-sky-700'
                 }">
                   ${pushSummary.enabled ? 'Configurar' : '🔔 Ativar Push'}
                 </button>
               </div>`
            : ''
        }
      </div>
      ${
        writingProgress
          ? `
            <div class="bg-gradient-to-br from-purple-50 via-white to-pink-50 rounded-2xl p-3 border-2 border-[#a882e3] shadow-sm flex flex-col gap-2">
              <div class="flex items-center justify-between gap-2 flex-wrap">
                <div class="min-w-0">
                  <span class="text-xs font-extrabold text-[#4c2a85]">✍️ Hábito Diário de Escrita e Estudo</span>
                  <div class="text-[10px] font-semibold text-[#6b4d9e]">
                    Meta de hoje: ${Math.min(dailySteps, dailyGoal)}/${dailyGoal} letras • 🔥 ${streakDays} dia(s) • 🏅 ${medalsCount}/${WRITING_MEDALS.length}
                  </div>
                </div>
                <button id="btn-routine-open-writing" type="button" class="px-3 py-1.5 rounded-full bg-gradient-to-r from-[#6e45a5] to-[#9b5de5] text-white text-[10px] font-extrabold shadow-sm hover:brightness-110 shrink-0">
                  ${dailyDone ? '✓ Praticar Mais' : '✍️ Estudar Agora'}
                </button>
              </div>
              <div class="w-full h-2 rounded-full bg-purple-100 overflow-hidden border border-purple-200/70">
                <div class="h-full rounded-full ${dailyDone ? 'bg-gradient-to-r from-emerald-400 to-teal-500' : 'bg-gradient-to-r from-[#7b52b8] to-[#ec4899]'} transition-all duration-300" style="width: ${Math.max(8, dailyPct)}%"></div>
              </div>
              <div class="flex items-center justify-between gap-2 text-[10px] font-bold flex-wrap">
                <span class="text-[#5a3696]">Vogais: ${vowelsCount}/5 • ★ ${writingProgress.totalStars}</span>
                <span class="px-2 py-0.5 rounded-full ${dailyDone ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">
                  ${dailyDone ? '✅ Recompensa diária resgatada!' : `🎁 Bônus: +🪙${WRITING_DAILY_BONUS.coins} • +${WRITING_DAILY_BONUS.xp} XP`}
                </span>
              </div>
            </div>
          `
          : ''
      }
      ${groups
        .map((g) => {
          const slots = ROUTINE_SCHEDULE.filter((s) => s.category === g.cat);
          return `
            <div class="bg-white/85 rounded-2xl p-3 border border-purple-100 flex flex-col gap-2">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-extrabold text-[#4c2a85]">${g.title}</span>
                <button id="${g.actionId}" type="button" class="px-3 py-1 rounded-full bg-[#6e45a5] text-white text-[10px] font-extrabold shadow-sm hover:brightness-110">${g.actionLabel}</button>
              </div>
              <div class="flex flex-col gap-1.5">
                ${slots
                  .map((slot) => {
                    const done = completed.includes(slot.id);
                    const inWin = !done && isSlotInWindow(slot, now);
                    return `
                      <div class="rounded-xl px-2.5 py-2 border flex items-center justify-between gap-2 ${done ? 'bg-emerald-50 border-emerald-200' : inWin ? 'bg-amber-50 border-amber-300' : 'bg-purple-50/50 border-purple-100'}">
                        <div class="flex items-center gap-2 min-w-0">
                          <span class="text-lg">${slot.emoji}</span>
                          <div class="min-w-0">
                            <div class="text-xs font-bold text-[#3b1f6e] truncate">${escapeHtml(slot.label)}</div>
                            <div class="text-[10px] font-semibold text-[#6b4d9e]">Horário: ${escapeHtml(slot.timeLabel)}</div>
                          </div>
                        </div>
                        ${
                          done
                            ? `<span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 shrink-0">✓ Feito</span>`
                            : inWin
                              ? `<span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-200 text-amber-900 shrink-0 animate-pulse">⏰ +🪙 ${slot.bonusCoins}</span>`
                              : `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white text-[#6b4d9e] shrink-0">+🪙 ${slot.bonusCoins}</span>`
                        }
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            </div>
          `;
        })
        .join('')}
    </div>
  `;
}
