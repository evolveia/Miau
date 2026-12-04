import {
  DEFAULT_COINS,
  DEFAULT_OWNED_ITEMS,
  createDefaultGameRecords,
} from '../constants';
import type {
  AccountEmailVault,
  GameId,
  GameMatchHistoryItem,
  GameStatsRecord,
  RankingEntry,
  UserPetProfile,
} from '../types';

export const GAME_IDS: readonly GameId[] = [
  'fish',
  'memory',
  'escape',
  'galaxy',
  'pacmiau',
  'maze',
];

export const GAME_DISPLAY_META: Record<
  GameId,
  { name: string; shortName: string; emoji: string }
> = {
  pacmiau: {
    name: 'Pac-Miau: Ratos e Cachorros',
    shortName: 'Pac-Miau',
    emoji: '🟡',
  },
  maze: {
    name: 'Labirinto do Leitinho',
    shortName: 'Labirinto',
    emoji: '🥛',
  },
  fish: {
    name: 'Caça aos Peixinhos',
    shortName: 'Peixinhos',
    emoji: '🐟',
  },
  memory: {
    name: 'Memória dos Miados',
    shortName: 'Memória',
    emoji: '🐾',
  },
  escape: {
    name: 'Miau Escape Run',
    shortName: 'Escape Run',
    emoji: '🚗',
  },
  galaxy: {
    name: 'Miau Galáxia vs. Ratos ETs',
    shortName: 'Galáxia',
    emoji: '🚀',
  },
};

export function mergeGameStatsRecord(
  a?: Partial<GameStatsRecord>,
  b?: Partial<GameStatsRecord>
): GameStatsRecord {
  return {
    highScore: Math.max(0, Math.round(Number(a?.highScore) || 0), Math.round(Number(b?.highScore) || 0)),
    maxStage: Math.max(1, Math.round(Number(a?.maxStage) || 1), Math.round(Number(b?.maxStage) || 1)),
    bestTimeSec: Math.max(
      0,
      Math.round(Number(a?.bestTimeSec) || 0),
      Math.round(Number(b?.bestTimeSec) || 0)
    ),
    totalCoins: Math.max(
      0,
      Math.round(Number(a?.totalCoins) || 0),
      Math.round(Number(b?.totalCoins) || 0)
    ),
    plays: Math.max(0, Math.round(Number(a?.plays) || 0), Math.round(Number(b?.plays) || 0)),
  };
}

export function areGameRecordsEqual(
  a: Record<GameId, GameStatsRecord>,
  b: Record<GameId, GameStatsRecord>
): boolean {
  for (const id of GAME_IDS) {
    const ra = a[id];
    const rb = b[id];
    if (
      ra.highScore !== rb.highScore ||
      ra.maxStage !== rb.maxStage ||
      ra.bestTimeSec !== rb.bestTimeSec ||
      ra.totalCoins !== rb.totalCoins ||
      ra.plays !== rb.plays
    ) {
      return false;
    }
  }
  return true;
}

export function mergeMatchHistoryLists(
  lists: GameMatchHistoryItem[][],
  limitCount = 30
): GameMatchHistoryItem[] {
  const byKey = new Map<string, GameMatchHistoryItem>();
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const raw of list) {
      if (!raw || typeof raw !== 'object') continue;
      if (!GAME_IDS.includes(raw.gameId)) continue;
      const safeId =
        typeof raw.id === 'string' && raw.id.trim().length > 0
          ? raw.id.trim().slice(0, 64)
          : `match_${Math.round(Number(raw.playedAtMs) || 0)}_${raw.gameId}`;
      const playedAtMs = Math.max(0, Math.round(Number(raw.playedAtMs) || 0));
      const score = Math.max(0, Math.round(Number(raw.score) || 0));
      const stageReached = Math.max(1, Math.round(Number(raw.stageReached) || 1));
      const durationSec = Math.max(0, Math.round(Number(raw.durationSec) || 0));
      const coinsEarned = Math.max(0, Math.round(Number(raw.coinsEarned) || 0));
      const performanceTier: 'bronze' | 'silver' | 'gold' =
        raw.performanceTier === 'gold' || raw.performanceTier === 'silver'
          ? raw.performanceTier
          : 'bronze';
      const item: GameMatchHistoryItem = {
        id: safeId,
        gameId: raw.gameId,
        gameName:
          typeof raw.gameName === 'string' && raw.gameName.trim().length > 0
            ? raw.gameName.trim().slice(0, 64)
            : GAME_DISPLAY_META[raw.gameId].name,
        score,
        stageReached,
        durationSec,
        coinsEarned,
        performanceTier,
        playedAtMs,
      };
      const fp = `${item.gameId}:${item.playedAtMs}:${item.score}:${item.stageReached}`;
      const existing = byKey.get(item.id) || byKey.get(fp);
      if (!existing) {
        byKey.set(item.id, item);
        byKey.set(fp, item);
      }
    }
  }
  const unique = Array.from(new Set(byKey.values()));
  unique.sort((a, b) => b.playedAtMs - a.playedAtMs);
  return unique.slice(0, limitCount);
}

export function recoverGameRecordsFromSources(params: {
  cloudRecords?: Partial<Record<GameId, Partial<GameStatsRecord>>>;
  cachedRecords?: Partial<Record<GameId, Partial<GameStatsRecord>>>;
  demoRecords?: Partial<Record<GameId, Partial<GameStatsRecord>>>;
  vaultRecords?: Partial<Record<GameId, Partial<GameStatsRecord>>>;
  rankingEntry?: RankingEntry | null;
  matchHistory?: GameMatchHistoryItem[];
}): {
  mergedRecords: Record<GameId, GameStatsRecord>;
  changedFromCloud: boolean;
} {
  const defaults = createDefaultGameRecords();
  const cloudNormalized: Record<GameId, GameStatsRecord> = { ...defaults };
  const merged: Record<GameId, GameStatsRecord> = { ...defaults };

  for (const id of GAME_IDS) {
    cloudNormalized[id] = mergeGameStatsRecord(defaults[id], params.cloudRecords?.[id]);
    let rec = mergeGameStatsRecord(cloudNormalized[id], params.cachedRecords?.[id]);
    if (params.demoRecords?.[id]) {
      rec = mergeGameStatsRecord(rec, params.demoRecords[id]);
    }
    if (params.vaultRecords?.[id]) {
      rec = mergeGameStatsRecord(rec, params.vaultRecords[id]);
    }
    if (params.rankingEntry) {
      const rankScore = Math.max(
        0,
        Math.round(Number(params.rankingEntry.gameScores?.[id]) || 0)
      );
      const rankStage = Math.max(
        1,
        Math.round(Number(params.rankingEntry.gameStages?.[id]) || 1)
      );
      rec = mergeGameStatsRecord(rec, {
        highScore: rankScore,
        maxStage: rankStage,
        plays: rankScore > 0 || rankStage > 1 ? 1 : 0,
      });
    }
    merged[id] = rec;
  }

  if (Array.isArray(params.matchHistory) && params.matchHistory.length > 0) {
    const byGame = new Map<GameId, GameMatchHistoryItem[]>();
    for (const item of params.matchHistory) {
      if (!GAME_IDS.includes(item.gameId)) continue;
      const list = byGame.get(item.gameId) ?? [];
      list.push(item);
      byGame.set(item.gameId, list);
    }
    for (const [gameId, items] of byGame.entries()) {
      const maxScore = items.reduce((m, i) => Math.max(m, i.score || 0), 0);
      const maxStage = items.reduce((m, i) => Math.max(m, i.stageReached || 1), 1);
      const maxTime = items.reduce((m, i) => Math.max(m, i.durationSec || 0), 0);
      const sumCoins = items.reduce((s, i) => s + Math.max(0, i.coinsEarned || 0), 0);
      merged[gameId] = mergeGameStatsRecord(merged[gameId], {
        highScore: maxScore,
        maxStage,
        bestTimeSec: maxTime,
        totalCoins: sumCoins,
        plays: items.length,
      });
    }
  }

  return {
    mergedRecords: merged,
    changedFromCloud: !areGameRecordsEqual(cloudNormalized, merged),
  };
}

export function hasMeaningfulGameProgress(profile?: UserPetProfile | null): boolean {
  if (!profile) return false;
  if ((profile.progress?.gamesPlayed || 0) > 0) return true;
  const recs = profile.gameRecords;
  if (!recs) return false;
  return GAME_IDS.some(
    (id) =>
      (recs[id]?.highScore || 0) > 0 ||
      (recs[id]?.maxStage || 1) > 1 ||
      (recs[id]?.plays || 0) > 0
  );
}

export function reconcileAuthenticatedProfile(params: {
  uid: string;
  cloudProfile: UserPetProfile;
  cloudIsNewDoc: boolean;
  cachedProfile: UserPetProfile | null;
  demoProfile: UserPetProfile | null;
  demoAlreadyMigrated: boolean;
  remoteRanking: RankingEntry | null;
  mergedMatchHistory: GameMatchHistoryItem[];
  pendingUnsyncedCoinDelta: number;
  userInteractedDuringSync?: boolean;
  liveProfile?: UserPetProfile | null;
  emailVault?: AccountEmailVault | null;
}): {
  profile: UserPetProfile;
  shouldPersistToCloud: boolean;
  shouldSyncRanking: boolean;
  migratedDemo: boolean;
} {
  const {
    uid,
    cloudProfile,
    cloudIsNewDoc,
    cachedProfile,
    demoProfile,
    demoAlreadyMigrated,
    remoteRanking,
    mergedMatchHistory,
    pendingUnsyncedCoinDelta,
    userInteractedDuringSync,
    liveProfile,
    emailVault,
  } = params;

  const demoHasGames = !demoAlreadyMigrated && hasMeaningfulGameProgress(demoProfile);
  const demoHasExtraCoins =
    !demoAlreadyMigrated && demoProfile !== null && (demoProfile.coins || 0) > DEFAULT_COINS;
  const shouldConsiderDemo = demoHasGames || demoHasExtraCoins;

  const { mergedRecords, changedFromCloud } = recoverGameRecordsFromSources({
    cloudRecords: cloudProfile.gameRecords,
    cachedRecords: liveProfile?.gameRecords || cachedProfile?.gameRecords,
    demoRecords: shouldConsiderDemo ? demoProfile?.gameRecords : undefined,
    vaultRecords: emailVault?.gameRecords,
    rankingEntry: remoteRanking,
    matchHistory: mergedMatchHistory,
  });

  const sumPlaysFromRecords = GAME_IDS.reduce(
    (sum, id) => sum + (mergedRecords[id]?.plays || 0),
    0
  );

  const mergedOwned = Array.from(
    new Set([
      ...DEFAULT_OWNED_ITEMS,
      ...(cloudProfile.ownedItems || []),
      ...(cachedProfile?.ownedItems || []),
      ...(liveProfile?.ownedItems || []),
      ...(emailVault?.ownedItems || []),
      ...(shouldConsiderDemo ? demoProfile?.ownedItems || [] : []),
    ])
  ).slice(0, 50);

  const mergedAchievements = Array.from(
    new Set([
      ...(cloudProfile.unlockedAchievements || []),
      ...(cachedProfile?.unlockedAchievements || []),
      ...(liveProfile?.unlockedAchievements || []),
      ...(emailVault?.unlockedAchievements || []),
      ...(shouldConsiderDemo ? demoProfile?.unlockedAchievements || [] : []),
    ])
  ).slice(0, 50);

  const cloudProgress = cloudProfile.progress || {
    mealsFed: 0,
    gamesPlayed: 0,
    cleanCount: 0,
    petsCount: 0,
    chatsCount: 0,
  };
  const cacheProg = liveProfile?.progress || cachedProfile?.progress;
  const demoProg = shouldConsiderDemo ? demoProfile?.progress : undefined;
  const vaultProg = emailVault?.progress;

  const mergedProgress = {
    mealsFed: Math.max(
      cloudProgress.mealsFed,
      cacheProg?.mealsFed || 0,
      demoProg?.mealsFed || 0,
      vaultProg?.mealsFed || 0
    ),
    gamesPlayed: Math.max(
      cloudProgress.gamesPlayed,
      cacheProg?.gamesPlayed || 0,
      demoProg?.gamesPlayed || 0,
      vaultProg?.gamesPlayed || 0,
      sumPlaysFromRecords
    ),
    cleanCount: Math.max(
      cloudProgress.cleanCount,
      cacheProg?.cleanCount || 0,
      demoProg?.cleanCount || 0,
      vaultProg?.cleanCount || 0
    ),
    petsCount: Math.max(
      cloudProgress.petsCount,
      cacheProg?.petsCount || 0,
      demoProg?.petsCount || 0,
      vaultProg?.petsCount || 0
    ),
    chatsCount: Math.max(
      cloudProgress.chatsCount,
      cacheProg?.chatsCount || 0,
      demoProg?.chatsCount || 0,
      vaultProg?.chatsCount || 0
    ),
  };

  // Coin preservation:
  // Always keep existing cloud/vault coins; never overwrite them with 0 or lower stale values.
  // Recover unsynced offline coin delta, or one-time demo/new-doc migration gains cleanly.
  let finalCoins = Math.max(0, Math.round(cloudProfile.coins || 0));
  if (cloudIsNewDoc) {
    finalCoins = Math.max(
      finalCoins,
      cachedProfile?.coins || 0,
      emailVault?.coins || 0,
      shouldConsiderDemo ? demoProfile?.coins || 0 : 0
    );
  } else {
    if (emailVault && emailVault.coins > finalCoins) {
      finalCoins = emailVault.coins;
    }
    finalCoins += Math.max(0, Math.round(pendingUnsyncedCoinDelta || 0));
    if (shouldConsiderDemo && demoProfile) {
      const demoExtraCoins = Math.max(0, (demoProfile.coins || 0) - DEFAULT_COINS);
      if (demoExtraCoins > 0) {
        finalCoins += demoExtraCoins;
      }
    }
    // If cloud still had zeroed gamesPlayed while local cache recorded games + higher coins
    // (from prior permission failures before rules fix), preserve the higher cached coins.
    if (
      cloudProgress.gamesPlayed === 0 &&
      (cachedProfile?.progress?.gamesPlayed || 0) > 0 &&
      (cachedProfile?.coins || 0) > finalCoins
    ) {
      finalCoins = cachedProfile!.coins;
    }
  }
  if (userInteractedDuringSync && liveProfile && pendingUnsyncedCoinDelta === 0) {
    finalCoins = Math.max(finalCoins, liveProfile.coins || 0);
  }
  finalCoins = Math.min(10_000_000, Math.max(0, Math.round(finalCoins)));

  // Level & XP monotonic progression
  let finalLevel = Math.max(1, cloudProfile.level || 1);
  let finalXp = Math.max(0, cloudProfile.xp || 0);
  const vaultLevelCandidate = emailVault
    ? ({ level: emailVault.level, xp: emailVault.xp } as Pick<UserPetProfile, 'level' | 'xp'>)
    : null;
  for (const candidate of [
    liveProfile,
    cachedProfile,
    vaultLevelCandidate,
    shouldConsiderDemo ? demoProfile : null,
  ]) {
    if (!candidate) continue;
    if (candidate.level > finalLevel) {
      finalLevel = candidate.level;
      finalXp = Math.max(0, candidate.xp || 0);
    } else if (candidate.level === finalLevel) {
      finalXp = Math.max(finalXp, candidate.xp || 0);
    }
  }

  const activeStats =
    userInteractedDuringSync && liveProfile ? liveProfile.stats : cloudProfile.stats;
  const activeEquipped =
    userInteractedDuringSync && liveProfile
      ? liveProfile.equipped
      : cloudProfile.equipped;
  const activePetName =
    userInteractedDuringSync && liveProfile?.petName
      ? liveProfile.petName
      : cloudProfile.petName || emailVault?.petName || 'Miau';

  const reconciled: UserPetProfile = {
    ...cloudProfile,
    ownerId: uid,
    petName: activePetName,
    coins: finalCoins,
    level: finalLevel,
    xp: finalXp,
    stats: activeStats,
    equipped: activeEquipped,
    ownedItems: mergedOwned,
    unlockedAchievements: mergedAchievements,
    progress: mergedProgress,
    gameRecords: mergedRecords,
    dailyRoutine:
      userInteractedDuringSync && liveProfile?.dailyRoutine
        ? liveProfile.dailyRoutine
        : cloudProfile.dailyRoutine,
  };

  const progressChanged =
    mergedProgress.gamesPlayed !== cloudProgress.gamesPlayed ||
    mergedProgress.mealsFed !== cloudProgress.mealsFed ||
    mergedProgress.cleanCount !== cloudProgress.cleanCount ||
    mergedProgress.petsCount !== cloudProgress.petsCount ||
    mergedProgress.chatsCount !== cloudProgress.chatsCount;
  const itemsChanged =
    mergedOwned.length !== (cloudProfile.ownedItems || []).length ||
    mergedAchievements.length !== (cloudProfile.unlockedAchievements || []).length;
  const coinsChanged = finalCoins !== cloudProfile.coins;
  const levelChanged = finalLevel !== cloudProfile.level || finalXp !== cloudProfile.xp;

  const shouldPersistToCloud =
    changedFromCloud ||
    progressChanged ||
    itemsChanged ||
    coinsChanged ||
    levelChanged ||
    Boolean(userInteractedDuringSync);

  // Sync ranking if user has any game scores/stages missing or higher than remoteRanking
  const totalGameScore = GAME_IDS.reduce(
    (sum, id) => sum + (mergedRecords[id].highScore || 0),
    0
  );
  const bestGameStage = GAME_IDS.reduce(
    (max, id) => Math.max(max, mergedRecords[id].maxStage || 1),
    1
  );
  const rankingBehind =
    totalGameScore > 0 &&
    (!remoteRanking ||
      remoteRanking.totalScore < totalGameScore ||
      remoteRanking.bestStage < bestGameStage ||
      GAME_IDS.some(
        (id) =>
          mergedRecords[id].highScore > (remoteRanking.gameScores?.[id] ?? 0) ||
          mergedRecords[id].maxStage > (remoteRanking.gameStages?.[id] ?? 1)
      ));

  return {
    profile: reconciled,
    shouldPersistToCloud,
    shouldSyncRanking: changedFromCloud || rankingBehind || shouldConsiderDemo,
    migratedDemo: shouldConsiderDemo,
  };
}
