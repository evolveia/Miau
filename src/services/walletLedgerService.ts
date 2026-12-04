import { DEFAULT_OWNED_ITEMS, createDefaultGameRecords } from '../constants';
import type {
  AccessPlatform,
  AccountEmailVault,
  AccountWalletSummary,
  AuthAccessMethod,
  CoinLedgerCategory,
  CoinLedgerEntry,
  GameId,
  GameStatsRecord,
  ProgressionLogEntry,
  ProgressionLogKind,
} from '../types';
import { GAME_IDS, mergeGameStatsRecord } from './playerProgressSyncService';

const LEDGER_STORAGE_PREFIX = 'miau_coin_ledger_v1_';
const PROGRESSION_STORAGE_PREFIX = 'miau_progression_log_v1_';
const WALLET_SUMMARY_STORAGE_PREFIX = 'miau_wallet_summary_v1_';

export const MAX_LOCAL_LEDGER_ITEMS = 120;
export const MAX_LOCAL_PROGRESSION_ITEMS = 80;

const VALID_CATEGORIES = new Set<CoinLedgerCategory>([
  'minigame',
  'education',
  'care',
  'bath',
  'routine',
  'mission',
  'achievement',
  'level_up',
  'ranking_prize',
  'shop_item',
  'food',
  'consumable',
  'migration',
]);

const VALID_PROGRESSION_KINDS = new Set<ProgressionLogKind>([
  'level_up',
  'score_record',
  'stage_up',
  'ranking_milestone',
]);

const VALID_PLATFORMS = new Set<AccessPlatform>(['web', 'pwa_app']);
const VALID_AUTH_METHODS = new Set<AuthAccessMethod>([
  'google',
  'email_password',
  'email_register',
  'local',
]);

function safeInt(
  value: unknown,
  min: number,
  max: number,
  fallback = min
): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

function sanitizeId(raw: unknown, prefix: string, ms: number): string {
  const str = typeof raw === 'string' ? raw.replace(/[^a-zA-Z0-9_-]/g, '_') : '';
  return str.length >= 1 ? str.slice(0, 64) : `${prefix}_${ms}_${Math.random().toString(36).slice(2, 7)}`;
}

export function detectAccessPlatform(isStandaloneOverride?: boolean): AccessPlatform {
  if (typeof isStandaloneOverride === 'boolean') {
    return isStandaloneOverride ? 'pwa_app' : 'web';
  }
  if (typeof window === 'undefined') return 'web';
  const standaloneDisplay =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;
  const iosStandalone = Boolean(
    (navigator as Navigator & { standalone?: boolean }).standalone
  );
  return standaloneDisplay || iosStandalone ? 'pwa_app' : 'web';
}

export function getPlatformDisplayLabel(platform: AccessPlatform): string {
  return platform === 'pwa_app' ? 'App Instalado (PWA)' : 'Navegador Web';
}

export function getAuthMethodDisplayLabel(authMethod: AuthAccessMethod): string {
  if (authMethod === 'google') return 'Conta Google';
  if (authMethod === 'email_register') return 'Cadastro por E-mail';
  if (authMethod === 'email_password') return 'Autenticação por E-mail';
  return 'Acesso Local';
}

/**
 * Pure TypeScript SHA-256 hex digest for canonical email vault IDs (safe 64-char hex ID).
 */
export function computeEmailVaultId(rawEmail: string): string {
  const normalized = (rawEmail || '').trim().toLowerCase();
  const encoder = new TextEncoder();
  const bytes = encoder.encode(normalized);

  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1,
    0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
    0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
    0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
    0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
    0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
    0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
    0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
    0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);

  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);

  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }

  return Array.from(H)
    .map((n) => n.toString(16).padStart(8, '0'))
    .join('');
}

export function normalizeCoinLedgerEntry(
  ownerId: string,
  raw: Partial<CoinLedgerEntry>
): CoinLedgerEntry {
  const createdAtMs = safeInt(raw.createdAtMs, 0, 9999999999999, Date.now());
  const kind = raw.kind === 'spend' ? 'spend' : 'earn';
  const category = VALID_CATEGORIES.has(raw.category as CoinLedgerCategory)
    ? (raw.category as CoinLedgerCategory)
    : kind === 'spend'
      ? 'shop_item'
      : 'care';
  const platform = VALID_PLATFORMS.has(raw.platform as AccessPlatform)
    ? (raw.platform as AccessPlatform)
    : 'web';
  const authMethod = VALID_AUTH_METHODS.has(raw.authMethod as AuthAccessMethod)
    ? (raw.authMethod as AuthAccessMethod)
    : 'local';

  return {
    id: sanitizeId(raw.id, 'tx', createdAtMs),
    ownerId: (ownerId || 'guest').slice(0, 128),
    kind,
    category,
    amount: safeInt(raw.amount, 1, 10000000, 1),
    balanceAfter: safeInt(raw.balanceAfter, 0, 10000000, 0),
    description:
      typeof raw.description === 'string' && raw.description.trim().length > 0
        ? raw.description.trim().slice(0, 140)
        : kind === 'spend'
          ? 'Gasto na loja'
          : 'Recompensa recebida',
    platform,
    authMethod,
    createdAtMs,
  };
}

export function createCoinLedgerEntry(params: {
  ownerId: string;
  kind: 'earn' | 'spend';
  category: CoinLedgerCategory;
  amount: number;
  balanceAfter: number;
  description: string;
  platform: AccessPlatform;
  authMethod: AuthAccessMethod;
  createdAtMs?: number;
}): CoinLedgerEntry {
  const nowMs = params.createdAtMs ?? Date.now();
  const txId = `tx_${nowMs}_${Math.random().toString(36).slice(2, 8)}`;
  return normalizeCoinLedgerEntry(params.ownerId, {
    id: txId,
    ownerId: params.ownerId,
    kind: params.kind,
    category: params.category,
    amount: params.amount,
    balanceAfter: params.balanceAfter,
    description: params.description,
    platform: params.platform,
    authMethod: params.authMethod,
    createdAtMs: nowMs,
  });
}

export function loadCoinLedgerLocal(ownerId: string): CoinLedgerEntry[] {
  try {
    const raw = localStorage.getItem(`${LEDGER_STORAGE_PREFIX}${ownerId || 'guest'}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return mergeCoinLedgerLists(ownerId, [parsed as CoinLedgerEntry[]]);
  } catch {
    return [];
  }
}

export function saveCoinLedgerLocal(
  ownerId: string,
  entries: CoinLedgerEntry[]
): CoinLedgerEntry[] {
  const merged = mergeCoinLedgerLists(ownerId, [entries]);
  try {
    localStorage.setItem(
      `${LEDGER_STORAGE_PREFIX}${ownerId || 'guest'}`,
      JSON.stringify(merged)
    );
  } catch {
    // Ignore storage quota errors
  }
  return merged;
}

export function mergeCoinLedgerLists(
  ownerId: string,
  lists: Array<Partial<CoinLedgerEntry>[] | null | undefined>,
  maxItems = MAX_LOCAL_LEDGER_ITEMS
): CoinLedgerEntry[] {
  const byKey = new Map<string, CoinLedgerEntry>();
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const raw of list) {
      if (!raw || typeof raw !== 'object') continue;
      const item = normalizeCoinLedgerEntry(ownerId, raw);
      const fp = `${item.kind}:${item.category}:${item.amount}:${item.createdAtMs}:${item.description}`;
      if (!byKey.has(item.id) && !byKey.has(fp)) {
        byKey.set(item.id, item);
        byKey.set(fp, item);
      }
    }
  }
  const unique = Array.from(new Set(byKey.values()));
  unique.sort((a, b) => b.createdAtMs - a.createdAtMs);
  return unique.slice(0, maxItems);
}

export function normalizeProgressionLogEntry(
  ownerId: string,
  raw: Partial<ProgressionLogEntry>
): ProgressionLogEntry {
  const createdAtMs = safeInt(raw.createdAtMs, 0, 9999999999999, Date.now());
  const kind = VALID_PROGRESSION_KINDS.has(raw.kind as ProgressionLogKind)
    ? (raw.kind as ProgressionLogKind)
    : 'level_up';
  const platform = VALID_PLATFORMS.has(raw.platform as AccessPlatform)
    ? (raw.platform as AccessPlatform)
    : 'web';
  const authMethod = VALID_AUTH_METHODS.has(raw.authMethod as AuthAccessMethod)
    ? (raw.authMethod as AuthAccessMethod)
    : 'local';
  const validGameId = GAME_IDS.includes(raw.gameId as GameId)
    ? (raw.gameId as GameId)
    : undefined;

  const entry: ProgressionLogEntry = {
    id: sanitizeId(raw.id, 'prog', createdAtMs),
    ownerId: (ownerId || 'guest').slice(0, 128),
    kind,
    title:
      typeof raw.title === 'string' && raw.title.trim().length > 0
        ? raw.title.trim().slice(0, 80)
        : 'Evolução de Conta',
    detail:
      typeof raw.detail === 'string' && raw.detail.trim().length > 0
        ? raw.detail.trim().slice(0, 160)
        : 'Marco registrado no Miau',
    level: safeInt(raw.level, 1, 999, 1),
    xp: safeInt(raw.xp, 0, 100000, 0),
    platform,
    authMethod,
    createdAtMs,
  };
  if (validGameId) entry.gameId = validGameId;
  if (typeof raw.score === 'number' && Number.isFinite(raw.score)) {
    entry.score = safeInt(raw.score, 0, 50000000, 0);
  }
  if (typeof raw.stage === 'number' && Number.isFinite(raw.stage)) {
    entry.stage = safeInt(raw.stage, 1, 999, 1);
  }
  if (typeof raw.overallRank === 'number' && Number.isFinite(raw.overallRank)) {
    entry.overallRank = safeInt(raw.overallRank, 1, 100000, 1);
  }
  return entry;
}

export function createProgressionLogEntry(params: {
  ownerId: string;
  kind: ProgressionLogKind;
  title: string;
  detail: string;
  level: number;
  xp: number;
  gameId?: GameId;
  score?: number;
  stage?: number;
  overallRank?: number;
  platform: AccessPlatform;
  authMethod: AuthAccessMethod;
  createdAtMs?: number;
}): ProgressionLogEntry {
  const nowMs = params.createdAtMs ?? Date.now();
  return normalizeProgressionLogEntry(params.ownerId, {
    id: `prog_${nowMs}_${Math.random().toString(36).slice(2, 8)}`,
    ...params,
    createdAtMs: nowMs,
  });
}

export function loadProgressionLogLocal(ownerId: string): ProgressionLogEntry[] {
  try {
    const raw = localStorage.getItem(
      `${PROGRESSION_STORAGE_PREFIX}${ownerId || 'guest'}`
    );
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return mergeProgressionLogs(ownerId, [parsed as ProgressionLogEntry[]]);
  } catch {
    return [];
  }
}

export function saveProgressionLogLocal(
  ownerId: string,
  entries: ProgressionLogEntry[]
): ProgressionLogEntry[] {
  const merged = mergeProgressionLogs(ownerId, [entries]);
  try {
    localStorage.setItem(
      `${PROGRESSION_STORAGE_PREFIX}${ownerId || 'guest'}`,
      JSON.stringify(merged)
    );
  } catch {
    // Ignore storage quota errors
  }
  return merged;
}

export function mergeProgressionLogs(
  ownerId: string,
  lists: Array<Partial<ProgressionLogEntry>[] | null | undefined>,
  maxItems = MAX_LOCAL_PROGRESSION_ITEMS
): ProgressionLogEntry[] {
  const byKey = new Map<string, ProgressionLogEntry>();
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const raw of list) {
      if (!raw || typeof raw !== 'object') continue;
      const item = normalizeProgressionLogEntry(ownerId, raw);
      const fp = `${item.kind}:${item.title}:${item.level}:${item.score ?? ''}:${item.stage ?? ''}:${item.createdAtMs}`;
      if (!byKey.has(item.id) && !byKey.has(fp)) {
        byKey.set(item.id, item);
        byKey.set(fp, item);
      }
    }
  }
  const unique = Array.from(new Set(byKey.values()));
  unique.sort((a, b) => b.createdAtMs - a.createdAtMs);
  return unique.slice(0, maxItems);
}

export function normalizeWalletSummary(
  ownerId: string,
  raw?: Partial<AccountWalletSummary> | null
): AccountWalletSummary {
  const currentCoins = safeInt(raw?.currentCoins, 0, 10000000, 0);
  const baselineCoins = safeInt(raw?.baselineCoins, 0, 10000000, currentCoins);
  const totalEarned = safeInt(raw?.totalEarned, 0, 50000000, 0);
  const totalSpent = safeInt(raw?.totalSpent, 0, 50000000, 0);
  return {
    ownerId: (ownerId || 'guest').slice(0, 128),
    playerName:
      typeof raw?.playerName === 'string'
        ? raw.playerName.trim().slice(0, 80)
        : '',
    email:
      typeof raw?.email === 'string' ? raw.email.trim().slice(0, 160) : '',
    currentCoins,
    baselineCoins,
    totalEarned,
    totalSpent,
    highestCoins: Math.max(
      currentCoins,
      safeInt(raw?.highestCoins, 0, 10000000, currentCoins)
    ),
    level: safeInt(raw?.level, 1, 999, 1),
    xp: safeInt(raw?.xp, 0, 100000, 0),
    totalScore: safeInt(raw?.totalScore, 0, 50000000, 0),
    bestStage: safeInt(raw?.bestStage, 1, 999, 1),
    overallRank: safeInt(raw?.overallRank, 0, 100000, 0),
    lastPlatform: VALID_PLATFORMS.has(raw?.lastPlatform as AccessPlatform)
      ? (raw!.lastPlatform as AccessPlatform)
      : 'web',
    lastAuthMethod: VALID_AUTH_METHODS.has(raw?.lastAuthMethod as AuthAccessMethod)
      ? (raw!.lastAuthMethod as AuthAccessMethod)
      : 'local',
    updatedAtMs: safeInt(raw?.updatedAtMs, 0, 9999999999999, Date.now()),
  };
}

export function loadWalletSummaryLocal(ownerId: string): AccountWalletSummary | null {
  try {
    const raw = localStorage.getItem(
      `${WALLET_SUMMARY_STORAGE_PREFIX}${ownerId || 'guest'}`
    );
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AccountWalletSummary>;
    return normalizeWalletSummary(ownerId, parsed);
  } catch {
    return null;
  }
}

export function saveWalletSummaryLocal(
  ownerId: string,
  summary: AccountWalletSummary
): AccountWalletSummary {
  const norm = normalizeWalletSummary(ownerId, summary);
  try {
    localStorage.setItem(
      `${WALLET_SUMMARY_STORAGE_PREFIX}${ownerId || 'guest'}`,
      JSON.stringify(norm)
    );
  } catch {
    // Ignore storage quota errors
  }
  return norm;
}

export function reconcileWalletAndLedgers(params: {
  ownerId: string;
  localSummary: AccountWalletSummary | null;
  cloudSummary: AccountWalletSummary | null;
  localLedger: CoinLedgerEntry[];
  cloudLedger: CoinLedgerEntry[];
  profileCoins: number;
  profileLevel: number;
  profileXp: number;
  totalScore: number;
  bestStage: number;
  overallRank: number;
  playerName: string;
  email: string;
  platform: AccessPlatform;
  authMethod: AuthAccessMethod;
}): {
  summary: AccountWalletSummary;
  mergedLedger: CoinLedgerEntry[];
  reconciledCoins: number;
  unsyncedLocalEntries: CoinLedgerEntry[];
  migrationEntry: CoinLedgerEntry | null;
} {
  const {
    ownerId,
    localSummary,
    cloudSummary,
    localLedger,
    cloudLedger,
    profileCoins,
    profileLevel,
    profileXp,
    totalScore,
    bestStage,
    overallRank,
    playerName,
    email,
    platform,
    authMethod,
  } = params;

  const cloudIds = new Set(cloudLedger.map((e) => e.id));
  const cloudFps = new Set(
    cloudLedger.map(
      (e) => `${e.kind}:${e.category}:${e.amount}:${e.createdAtMs}:${e.description}`
    )
  );
  const unsyncedLocalEntries = localLedger.filter((e) => {
    const fp = `${e.kind}:${e.category}:${e.amount}:${e.createdAtMs}:${e.description}`;
    return !cloudIds.has(e.id) && !cloudFps.has(fp);
  });

  const mergedLedger = mergeCoinLedgerLists(ownerId, [localLedger, cloudLedger]);

  // Calculate sums from all known ledger entries
  let ledgerEarned = 0;
  let ledgerSpent = 0;
  for (const entry of mergedLedger) {
    if (entry.kind === 'earn') ledgerEarned += entry.amount;
    else ledgerSpent += entry.amount;
  }

  // Compute baselineCoins from summaries only when historical entries before the ledger window were trimmed.
  // When no cloudSummary exists yet, start baseline at 0 so the user's pre-ledger coin balance becomes
  // a visible 'migration' ledger entry balancing totalEarned - totalSpent === currentCoins.
  const cloudBaseline = cloudSummary ? cloudSummary.baselineCoins : 0;
  const localBaseline = localSummary ? localSummary.baselineCoins : 0;
  const baselineCoins = Math.max(cloudBaseline, localBaseline);

  // Sum historical totals reported prior to current ledger window (if ledger was trimmed past 120)
  const totalEarned = Math.max(
    ledgerEarned,
    cloudSummary?.totalEarned ?? 0,
    localSummary?.totalEarned ?? 0
  );
  const totalSpent = Math.max(
    ledgerSpent,
    cloudSummary?.totalSpent ?? 0,
    localSummary?.totalSpent ?? 0
  );

  let netFromLedger = ledgerEarned - ledgerSpent;
  const rawComputed = baselineCoins + netFromLedger;
  let computedCoins = Math.max(0, rawComputed);

  let migrationEntry: CoinLedgerEntry | null = null;
  if (profileCoins > rawComputed) {
    const preservedDiff = profileCoins - rawComputed;
    migrationEntry = createCoinLedgerEntry({
      ownerId,
      kind: 'earn',
      category: 'migration',
      amount: preservedDiff,
      balanceAfter: profileCoins,
      description: 'Saldo preservado e sincronizado na nuvem',
      platform,
      authMethod,
    });
    mergedLedger.unshift(migrationEntry);
    computedCoins = profileCoins;
    netFromLedger += preservedDiff;
  }

  const finalEarned = Math.max(
    totalEarned,
    ledgerEarned + (migrationEntry ? migrationEntry.amount : 0)
  );
  const reconciledCoins = Math.min(10000000, Math.max(0, Math.round(computedCoins)));

  const summary = normalizeWalletSummary(ownerId, {
    ownerId,
    playerName: playerName || cloudSummary?.playerName || localSummary?.playerName || '',
    email: email || cloudSummary?.email || localSummary?.email || '',
    currentCoins: reconciledCoins,
    baselineCoins: Math.max(0, baselineCoins),
    totalEarned: finalEarned,
    totalSpent,
    highestCoins: Math.max(
      reconciledCoins,
      cloudSummary?.highestCoins ?? 0,
      localSummary?.highestCoins ?? 0
    ),
    level: Math.max(
      1,
      profileLevel,
      cloudSummary?.level ?? 1,
      localSummary?.level ?? 1
    ),
    xp: Math.max(0, profileXp),
    totalScore: Math.max(
      totalScore,
      cloudSummary?.totalScore ?? 0,
      localSummary?.totalScore ?? 0
    ),
    bestStage: Math.max(
      1,
      bestStage,
      cloudSummary?.bestStage ?? 1,
      localSummary?.bestStage ?? 1
    ),
    overallRank:
      overallRank > 0
        ? overallRank
        : cloudSummary?.overallRank || localSummary?.overallRank || 0,
    lastPlatform: platform,
    lastAuthMethod: authMethod,
    updatedAtMs: Date.now(),
  });

  return {
    summary,
    mergedLedger: mergedLedger.slice(0, MAX_LOCAL_LEDGER_ITEMS),
    reconciledCoins,
    unsyncedLocalEntries: migrationEntry
      ? [migrationEntry, ...unsyncedLocalEntries]
      : unsyncedLocalEntries,
    migrationEntry,
  };
}

export function normalizeAccountEmailVault(
  raw: Partial<AccountEmailVault> & { verifiedEmail: string }
): AccountEmailVault {
  const defaults = createDefaultGameRecords();
  const gameRecords: Record<GameId, GameStatsRecord> = { ...defaults };
  for (const id of GAME_IDS) {
    gameRecords[id] = mergeGameStatsRecord(defaults[id], raw.gameRecords?.[id]);
  }
  const ownedSet = new Set<string>(DEFAULT_OWNED_ITEMS);
  if (Array.isArray(raw.ownedItems)) {
    for (const item of raw.ownedItems) {
      if (typeof item === 'string' && item.trim().length > 0) {
        ownedSet.add(item.trim().slice(0, 64));
      }
    }
  }
  const achSet = new Set<string>();
  if (Array.isArray(raw.unlockedAchievements)) {
    for (const item of raw.unlockedAchievements) {
      if (typeof item === 'string' && item.trim().length > 0) {
        achSet.add(item.trim().slice(0, 64));
      }
    }
  }
  const prog = raw.progress || {
    mealsFed: 0,
    gamesPlayed: 0,
    cleanCount: 0,
    petsCount: 0,
    chatsCount: 0,
  };

  return {
    verifiedEmail: raw.verifiedEmail.trim().toLowerCase().slice(0, 160),
    authEmail:
      typeof raw.authEmail === 'string' && raw.authEmail.trim().length > 0
        ? raw.authEmail.trim().slice(0, 160)
        : raw.verifiedEmail.trim().slice(0, 160),
    primaryOwnerId: (raw.primaryOwnerId || '').slice(0, 128),
    playerName: (raw.playerName || 'Jogador Miau').trim().slice(0, 80),
    petName: (raw.petName || 'Miau').trim().slice(0, 32),
    coins: safeInt(raw.coins, 0, 10000000, 0),
    baselineCoins: safeInt(raw.baselineCoins, 0, 10000000, 0),
    totalEarned: safeInt(raw.totalEarned, 0, 50000000, 0),
    totalSpent: safeInt(raw.totalSpent, 0, 50000000, 0),
    level: safeInt(raw.level, 1, 999, 1),
    xp: safeInt(raw.xp, 0, 100000, 0),
    ownedItems: Array.from(ownedSet).slice(0, 50),
    unlockedAchievements: Array.from(achSet).slice(0, 50),
    progress: {
      mealsFed: safeInt(prog.mealsFed, 0, 1000000, 0),
      gamesPlayed: safeInt(prog.gamesPlayed, 0, 1000000, 0),
      cleanCount: safeInt(prog.cleanCount, 0, 1000000, 0),
      petsCount: safeInt(prog.petsCount, 0, 1000000, 0),
      chatsCount: safeInt(prog.chatsCount, 0, 1000000, 0),
    },
    gameRecords,
    lastPlatform: VALID_PLATFORMS.has(raw.lastPlatform as AccessPlatform)
      ? (raw.lastPlatform as AccessPlatform)
      : 'web',
    lastAuthMethod: VALID_AUTH_METHODS.has(raw.lastAuthMethod as AuthAccessMethod)
      ? (raw.lastAuthMethod as AuthAccessMethod)
      : 'local',
    updatedAtMs: safeInt(raw.updatedAtMs, 0, 9999999999999, Date.now()),
  };
}

export const LEDGER_CATEGORY_META: Record<
  CoinLedgerCategory,
  { emoji: string; label: string }
> = {
  minigame: { emoji: '🎮', label: 'Minijogo' },
  education: { emoji: '🎓', label: 'Vamos Aprender' },
  care: { emoji: '💖', label: 'Carinho & Cuidados' },
  bath: { emoji: '🛁', label: 'Banho' },
  routine: { emoji: '⏰', label: 'Rotina Diária' },
  mission: { emoji: '🎯', label: 'Missão Diária' },
  achievement: { emoji: '🏆', label: 'Conquista' },
  level_up: { emoji: '⭐', label: 'Subiu de Nível' },
  ranking_prize: { emoji: '🥇', label: 'Prêmio do Pódio' },
  shop_item: { emoji: '🛍️', label: 'Loja de Visual' },
  food: { emoji: '🐟', label: 'Alimentação' },
  consumable: { emoji: '🍣', label: 'Lanchinho Especial' },
  migration: { emoji: '☁️', label: 'Sincronização Segura' },
};
