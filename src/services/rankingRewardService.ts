import type {
  GameId,
  RankingCategoryId,
  RankingCongratulationNotice,
  RankingEntry,
  RankingRewardsState,
} from '../types';
import { GAME_DISPLAY_META, GAME_IDS } from './playerProgressSyncService';

const RANKING_REWARDS_STORAGE_PREFIX = 'miau_ranking_rewards_v1_';

export const OVERALL_PODIUM_PRIZES: Record<1 | 2 | 3, number> = {
  1: 300,
  2: 200,
  3: 120,
};

export const GAME_PODIUM_PRIZES: Record<1 | 2 | 3, number> = {
  1: 150,
  2: 100,
  3: 60,
};

export const RANKING_CATEGORY_IDS: readonly RankingCategoryId[] = [
  'all',
  ...GAME_IDS,
];

export const RANKING_CATEGORY_META: Record<
  RankingCategoryId,
  { label: string; shortLabel: string; emoji: string }
> = {
  all: {
    label: 'Ranking Geral',
    shortLabel: 'Geral',
    emoji: '🏆',
  },
  ...Object.fromEntries(
    GAME_IDS.map((id) => [
      id,
      {
        label: GAME_DISPLAY_META[id].name,
        shortLabel: GAME_DISPLAY_META[id].shortName,
        emoji: GAME_DISPLAY_META[id].emoji,
      },
    ])
  ),
} as Record<
  RankingCategoryId,
  { label: string; shortLabel: string; emoji: string }
>;

export function getRankingPrizeCoins(
  category: RankingCategoryId,
  rank: 1 | 2 | 3
): number {
  return category === 'all'
    ? OVERALL_PODIUM_PRIZES[rank]
    : GAME_PODIUM_PRIZES[rank];
}

export function getPodiumMedal(rank: number): '🥇' | '🥈' | '🥉' | null {
  if (rank === 1) return '🥇';
  if (rank === 2) return '🥈';
  if (rank === 3) return '🥉';
  return null;
}

export function mergeRankingEntriesMonotonic(
  entries: RankingEntry[],
  currentUserId?: string
): RankingEntry[] {
  const byId = new Map<string, RankingEntry>();

  for (const raw of entries) {
    if (!raw || typeof raw.id !== 'string' || !raw.id) continue;
    const prev = byId.get(raw.id);
    if (!prev) {
      byId.set(raw.id, {
        ...raw,
        gameScores: raw.gameScores ? { ...raw.gameScores } : undefined,
        gameStages: raw.gameStages ? { ...raw.gameStages } : undefined,
        isCurrentUser: currentUserId ? raw.id === currentUserId : raw.isCurrentUser,
      });
      continue;
    }

    const mergedGameScores: Partial<Record<GameId, number>> = {
      ...(prev.gameScores || {}),
    };
    const mergedGameStages: Partial<Record<GameId, number>> = {
      ...(prev.gameStages || {}),
    };

    for (const id of GAME_IDS) {
      const s = Math.max(
        prev.gameScores?.[id] ?? 0,
        raw.gameScores?.[id] ?? 0
      );
      const st = Math.max(
        prev.gameStages?.[id] ?? 1,
        raw.gameStages?.[id] ?? 1
      );
      if (s > 0 || prev.gameScores?.[id] !== undefined || raw.gameScores?.[id] !== undefined) {
        mergedGameScores[id] = s;
      }
      if (st > 1 || prev.gameStages?.[id] !== undefined || raw.gameStages?.[id] !== undefined) {
        mergedGameStages[id] = st;
      }
    }

    const latest = (raw.updatedAtMs || 0) >= (prev.updatedAtMs || 0) ? raw : prev;
    byId.set(raw.id, {
      ...prev,
      ...latest,
      playerName: latest.playerName || prev.playerName,
      petName: latest.petName || prev.petName,
      schooling: latest.schooling || prev.schooling || '',
      totalScore: Math.max(prev.totalScore || 0, raw.totalScore || 0),
      bestStage: Math.max(prev.bestStage || 1, raw.bestStage || 1),
      coinsEarned: Math.max(prev.coinsEarned || 0, raw.coinsEarned || 0),
      gameScores:
        Object.keys(mergedGameScores).length > 0 ? mergedGameScores : undefined,
      gameStages:
        Object.keys(mergedGameStages).length > 0 ? mergedGameStages : undefined,
      isCurrentUser: currentUserId
        ? raw.id === currentUserId
        : Boolean(prev.isCurrentUser || raw.isCurrentUser),
      updatedAtMs: Math.max(prev.updatedAtMs || 0, raw.updatedAtMs || 0),
    });
  }

  return Array.from(byId.values());
}

export function getCategoryScoreAndStage(
  entry: RankingEntry,
  category: RankingCategoryId
): { score: number; stage: number } {
  if (category === 'all') {
    return {
      score: Math.max(0, Math.round(entry.totalScore || 0)),
      stage: Math.max(1, Math.round(entry.bestStage || 1)),
    };
  }
  return {
    score: Math.max(0, Math.round(entry.gameScores?.[category] ?? 0)),
    stage: Math.max(1, Math.round(entry.gameStages?.[category] ?? 1)),
  };
}

export interface PodiumLeaderItem {
  rank: 1 | 2 | 3;
  medal: '🥇' | '🥈' | '🥉';
  entryId: string;
  playerName: string;
  petName: string;
  score: number;
  stage: number;
  prizeCoins: number;
  isCurrentUser: boolean;
}

export interface CategoryPositionSummary {
  category: RankingCategoryId;
  label: string;
  shortLabel: string;
  emoji: string;
  rank: number | null;
  totalPlayers: number;
  score: number;
  stage: number;
  isTop3: boolean;
  medal: '🥇' | '🥈' | '🥉' | null;
  top3Leaders: PodiumLeaderItem[];
  podiumShoutoutMessage: string;
}

export function computeCategoryPosition(
  entries: RankingEntry[],
  category: RankingCategoryId,
  userId: string
): CategoryPositionSummary {
  const deduped = mergeRankingEntriesMonotonic(entries, userId);
  const scoredRows = deduped
    .map((entry) => {
      const { score, stage } = getCategoryScoreAndStage(entry, category);
      return { entry, score, stage };
    })
    .filter((row) => row.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.stage - a.stage ||
        (b.entry.coinsEarned || 0) - (a.entry.coinsEarned || 0)
    );

  const meta = RANKING_CATEGORY_META[category];
  const myIndex = scoredRows.findIndex((r) => r.entry.id === userId);
  const myEntry = deduped.find((e) => e.id === userId);
  const myFallback = myEntry
    ? getCategoryScoreAndStage(myEntry, category)
    : { score: 0, stage: 1 };

  const rank = myIndex >= 0 ? myIndex + 1 : null;
  const score = myIndex >= 0 ? scoredRows[myIndex].score : myFallback.score;
  const stage = myIndex >= 0 ? scoredRows[myIndex].stage : myFallback.stage;
  const isTop3 = rank !== null && rank <= 3 && score > 0;
  const medal = isTop3 ? getPodiumMedal(rank) : null;

  const top3Leaders: PodiumLeaderItem[] = scoredRows
    .slice(0, 3)
    .map((row, idx) => {
      const pos = (idx + 1) as 1 | 2 | 3;
      return {
        rank: pos,
        medal: getPodiumMedal(pos) || '🥇',
        entryId: row.entry.id,
        playerName: row.entry.playerName,
        petName: row.entry.petName,
        score: row.score,
        stage: row.stage,
        prizeCoins: getRankingPrizeCoins(category, pos),
        isCurrentUser: row.entry.id === userId,
      };
    });

  const podiumShoutoutMessage =
    top3Leaders.length > 0
      ? `🎉 Parabéns ao Top 3 de ${meta.label}: ${top3Leaders
          .map((l) => `${l.medal} ${l.playerName} (${l.score} pts)`)
          .join(' • ')}!`
      : `Jogue ${meta.label} para estrear o pódio e ganhar moedas na loja do Miau!`;

  return {
    category,
    label: meta.label,
    shortLabel: meta.shortLabel,
    emoji: meta.emoji,
    rank,
    totalPlayers: scoredRows.length,
    score,
    stage,
    isTop3,
    medal,
    top3Leaders,
    podiumShoutoutMessage,
  };
}

export function computeAllCategoryPositions(
  entries: RankingEntry[],
  userId: string
): Record<RankingCategoryId, CategoryPositionSummary> {
  const out = {} as Record<RankingCategoryId, CategoryPositionSummary>;
  for (const cat of RANKING_CATEGORY_IDS) {
    out[cat] = computeCategoryPosition(entries, cat, userId);
  }
  return out;
}

export function createEmptyRankingRewardsState(
  ownerId = 'guest'
): RankingRewardsState {
  return {
    ownerId,
    claimedTiers: {},
    totalPrizeCoins: 0,
    congratulatedNotices: [],
    updatedAtMs: Date.now(),
  };
}

export function normalizeRankingRewardsState(
  ownerId: string,
  raw?: Partial<RankingRewardsState> | null
): RankingRewardsState {
  const claimedTiers: Partial<Record<RankingCategoryId, 1 | 2 | 3>> = {};
  if (raw?.claimedTiers && typeof raw.claimedTiers === 'object') {
    for (const cat of RANKING_CATEGORY_IDS) {
      const tier = raw.claimedTiers[cat];
      if (tier === 1 || tier === 2 || tier === 3) {
        claimedTiers[cat] = tier;
      }
    }
  }

  const notices: RankingCongratulationNotice[] = Array.isArray(
    raw?.congratulatedNotices
  )
    ? raw.congratulatedNotices
        .filter(
          (n): n is RankingCongratulationNotice =>
            Boolean(n) &&
            typeof n === 'object' &&
            RANKING_CATEGORY_IDS.includes(n.category) &&
            (n.rank === 1 || n.rank === 2 || n.rank === 3) &&
            typeof n.message === 'string' &&
            n.message.trim().length > 0
        )
        .map((n) => ({
          id: String(n.id || `rw_${n.category}_${n.rank}_${n.createdAtMs || 0}`).slice(0, 64),
          category: n.category,
          categoryLabel: String(
            n.categoryLabel || RANKING_CATEGORY_META[n.category].label
          ).slice(0, 64),
          rank: n.rank,
          medal: getPodiumMedal(n.rank) || '🥇',
          score: Math.max(0, Math.round(Number(n.score) || 0)),
          stage: Math.max(1, Math.round(Number(n.stage) || 1)),
          coinsAwarded: Math.max(0, Math.round(Number(n.coinsAwarded) || 0)),
          message: n.message.trim().slice(0, 260),
          createdAtMs: Math.max(0, Math.round(Number(n.createdAtMs) || Date.now())),
        }))
        .slice(0, 25)
    : [];

  return {
    ownerId,
    claimedTiers,
    totalPrizeCoins: Math.max(
      0,
      Math.round(Number(raw?.totalPrizeCoins) || 0)
    ),
    congratulatedNotices: notices,
    updatedAtMs: Math.max(0, Math.round(Number(raw?.updatedAtMs) || Date.now())),
  };
}

export function mergeRankingRewardsStates(
  ownerId: string,
  local?: RankingRewardsState | null,
  cloud?: RankingRewardsState | null
): RankingRewardsState {
  const normA = local ? normalizeRankingRewardsState(ownerId, local) : null;
  const normB = cloud ? normalizeRankingRewardsState(ownerId, cloud) : null;
  if (!normA && !normB) return createEmptyRankingRewardsState(ownerId);
  if (!normA) return normB!;
  if (!normB) return normA;

  const claimedTiers: Partial<Record<RankingCategoryId, 1 | 2 | 3>> = {};
  for (const cat of RANKING_CATEGORY_IDS) {
    const tA = normA.claimedTiers[cat];
    const tB = normB.claimedTiers[cat];
    if (tA && tB) {
      claimedTiers[cat] = Math.min(tA, tB) as 1 | 2 | 3;
    } else if (tA || tB) {
      claimedTiers[cat] = (tA || tB) as 1 | 2 | 3;
    }
  }

  const noticeMap = new Map<string, RankingCongratulationNotice>();
  for (const n of [...normB.congratulatedNotices, ...normA.congratulatedNotices]) {
    if (!noticeMap.has(n.id)) {
      noticeMap.set(n.id, n);
    }
  }
  const mergedNotices = Array.from(noticeMap.values())
    .sort((a, b) => b.createdAtMs - a.createdAtMs)
    .slice(0, 25);

  return {
    ownerId,
    claimedTiers,
    totalPrizeCoins: Math.max(normA.totalPrizeCoins, normB.totalPrizeCoins),
    congratulatedNotices: mergedNotices,
    updatedAtMs: Math.max(normA.updatedAtMs, normB.updatedAtMs),
  };
}

export function evaluateTop3RewardsAndMessages(params: {
  uid: string;
  playerName: string;
  petName: string;
  entries: RankingEntry[];
  currentState: RankingRewardsState;
  nowMs?: number;
}): {
  nextState: RankingRewardsState;
  coinsAwarded: number;
  newAwards: RankingCongratulationNotice[];
  positionsByCategory: Record<RankingCategoryId, CategoryPositionSummary>;
  hasUpdates: boolean;
} {
  const nowMs = params.nowMs ?? Date.now();
  const safePlayer = (params.playerName || 'Jogador').trim().slice(0, 32) || 'Jogador';
  const safePet = (params.petName || 'Miau').trim().slice(0, 24) || 'Miau';
  const base = normalizeRankingRewardsState(params.uid, params.currentState);
  const positionsByCategory = computeAllCategoryPositions(
    params.entries,
    params.uid
  );

  const nextClaimed = { ...base.claimedTiers };
  const newAwards: RankingCongratulationNotice[] = [];
  let coinsAwarded = 0;

  for (const cat of RANKING_CATEGORY_IDS) {
    const pos = positionsByCategory[cat];
    if (!pos.isTop3 || !pos.rank || pos.score <= 0) continue;
    const rank = pos.rank as 1 | 2 | 3;
    const prevBestRank = nextClaimed[cat];
    if (prevBestRank && rank >= prevBestRank) {
      continue;
    }

    const fullPrize = getRankingPrizeCoins(cat, rank);
    const prevPrize = prevBestRank ? getRankingPrizeCoins(cat, prevBestRank) : 0;
    const delta = Math.max(0, fullPrize - prevPrize);
    const medal = getPodiumMedal(rank) || '🥇';

    const message =
      cat === 'all'
        ? `Parabéns, ${safePlayer}! Você e ${safePet} alcançaram o ${rank}º lugar (${medal}) no Ranking Geral com ${pos.score} pts! +${delta} moedas para a loja de acessórios do Miau!`
        : `Parabéns, ${safePlayer}! ${rank}º lugar (${medal}) em ${pos.shortLabel} (Fase ${pos.stage} • ${pos.score} pts)! +${delta} moedas para a loja do Miau!`;

    const notice: RankingCongratulationNotice = {
      id: `podium_${cat}_r${rank}_${nowMs}`.slice(0, 64),
      category: cat,
      categoryLabel: pos.label.slice(0, 64),
      rank,
      medal,
      score: pos.score,
      stage: pos.stage,
      coinsAwarded: delta,
      message: message.slice(0, 260),
      createdAtMs: nowMs,
    };

    nextClaimed[cat] = rank;
    coinsAwarded += delta;
    newAwards.push(notice);
  }

  if (newAwards.length === 0) {
    return {
      nextState: base,
      coinsAwarded: 0,
      newAwards: [],
      positionsByCategory,
      hasUpdates: false,
    };
  }

  const nextState: RankingRewardsState = {
    ownerId: params.uid,
    claimedTiers: nextClaimed,
    totalPrizeCoins: base.totalPrizeCoins + coinsAwarded,
    congratulatedNotices: [...newAwards, ...base.congratulatedNotices].slice(0, 25),
    updatedAtMs: nowMs,
  };

  return {
    nextState,
    coinsAwarded,
    newAwards,
    positionsByCategory,
    hasUpdates: true,
  };
}

export function loadRankingRewardsLocal(ownerId = 'guest'): RankingRewardsState {
  const safeId = (ownerId || 'guest').replace(/[^a-zA-Z0-9_-]/g, '_');
  try {
    const raw = localStorage.getItem(`${RANKING_REWARDS_STORAGE_PREFIX}${safeId}`);
    if (!raw) return createEmptyRankingRewardsState(ownerId);
    const parsed = JSON.parse(raw) as Partial<RankingRewardsState>;
    return normalizeRankingRewardsState(ownerId, parsed);
  } catch {
    return createEmptyRankingRewardsState(ownerId);
  }
}

export function saveRankingRewardsLocal(
  state: RankingRewardsState
): RankingRewardsState {
  const safeId = (state.ownerId || 'guest').replace(/[^a-zA-Z0-9_-]/g, '_');
  const norm = normalizeRankingRewardsState(state.ownerId, state);
  try {
    localStorage.setItem(
      `${RANKING_REWARDS_STORAGE_PREFIX}${safeId}`,
      JSON.stringify(norm)
    );
  } catch {
    // Ignore storage quota errors
  }
  return norm;
}
