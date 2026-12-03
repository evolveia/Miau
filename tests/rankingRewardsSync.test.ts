import assert from 'node:assert/strict';
import test, { beforeEach, describe } from 'node:test';

const memoryStorage = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    get length() {
      return memoryStorage.size;
    },
    clear() {
      memoryStorage.clear();
    },
    getItem(key: string) {
      return memoryStorage.has(key) ? memoryStorage.get(key)! : null;
    },
    key(index: number) {
      return Array.from(memoryStorage.keys())[index] ?? null;
    },
    removeItem(key: string) {
      memoryStorage.delete(key);
    },
    setItem(key: string, value: string) {
      memoryStorage.set(key, String(value));
    },
  } satisfies Storage,
  configurable: true,
});

import {
  DEFAULT_COINS,
  SEED_RANKING_ENTRIES,
  createDefaultGameRecords,
  createDefaultProfile,
} from '../src/constants';
import {
  mergeMatchHistoryLists,
  reconcileAuthenticatedProfile,
  recoverGameRecordsFromSources,
} from '../src/services/playerProgressSyncService';
import {
  GAME_PODIUM_PRIZES,
  OVERALL_PODIUM_PRIZES,
  computeCategoryPosition,
  createEmptyRankingRewardsState,
  evaluateTop3RewardsAndMessages,
  loadRankingRewardsLocal,
  mergeRankingEntriesMonotonic,
  mergeRankingRewardsStates,
  saveRankingRewardsLocal,
} from '../src/services/rankingRewardService';
import { createEmptyHumanProfile } from '../src/services/userProfileService';
import type { GameMatchHistoryItem, RankingEntry } from '../src/types';
import { renderRankingModalHtml } from '../src/ui/modals/CareAndGamesModals';
import { renderMenuModalHtml } from '../src/ui/modals/MenuModal';
import { UserProfileModalController } from '../src/ui/modals/UserProfileModal';

beforeEach(() => {
  memoryStorage.clear();
});

describe('Sincronização Monotônica, Preservação de Moedas e Recuperação de Fases', () => {
  test('recoverGameRecordsFromSources recupera fases e pontuações perdidas a partir do cache, ranking e histórico', () => {
    const cloudZeros = createDefaultGameRecords();
    const cached = createDefaultGameRecords();
    cached.fish = {
      highScore: 420,
      maxStage: 4,
      bestTimeSec: 55,
      totalCoins: 38,
      plays: 3,
    };

    const remoteRanking: RankingEntry = {
      id: 'uid_email_1',
      playerName: 'Clara',
      petName: 'Miau',
      schooling: 'fundamental_1',
      totalScore: 1520,
      bestStage: 5,
      coinsEarned: 580,
      gameScores: { pacmiau: 900, maze: 200 },
      gameStages: { pacmiau: 5, maze: 3 },
      updatedAtMs: 1700000000000,
    };

    const matchHistory: GameMatchHistoryItem[] = [
      {
        id: 'm1',
        gameId: 'galaxy',
        gameName: 'Miau Galáxia vs. Ratos ETs',
        score: 780,
        stageReached: 6,
        durationSec: 72,
        coinsEarned: 45,
        performanceTier: 'gold',
        playedAtMs: 1700000100000,
      },
    ];

    const { mergedRecords, changedFromCloud } = recoverGameRecordsFromSources({
      cloudRecords: cloudZeros,
      cachedRecords: cached,
      rankingEntry: remoteRanking,
      matchHistory,
    });

    assert.equal(changedFromCloud, true);
    assert.equal(mergedRecords.fish.highScore, 420);
    assert.equal(mergedRecords.fish.maxStage, 4);
    assert.equal(mergedRecords.pacmiau.highScore, 900);
    assert.equal(mergedRecords.pacmiau.maxStage, 5);
    assert.equal(mergedRecords.maze.highScore, 200);
    assert.equal(mergedRecords.maze.maxStage, 3);
    assert.equal(mergedRecords.galaxy.highScore, 780);
    assert.equal(mergedRecords.galaxy.maxStage, 6);
    assert.equal(mergedRecords.galaxy.totalCoins, 45);
  });

  test('reconcileAuthenticatedProfile mantém moedas existentes, aplica delta offline e evita dupla migração de demo', () => {
    const uid = 'uid_email_preserve';
    const cloudProfile = createDefaultProfile(uid);
    cloudProfile.coins = 840;
    cloudProfile.level = 4;
    cloudProfile.xp = 120;
    cloudProfile.progress.gamesPlayed = 0;

    const cachedProfile = createDefaultProfile(uid);
    cachedProfile.coins = 500; // menor que cloud (840) — não deve diminuir
    cachedProfile.gameRecords!.pacmiau = {
      highScore: 1100,
      maxStage: 4,
      bestTimeSec: 90,
      totalCoins: 60,
      plays: 2,
    };

    const demoProfile = createDefaultProfile('guest_demo');
    demoProfile.coins = DEFAULT_COINS + 75; // +75 extras no modo local
    demoProfile.progress.gamesPlayed = 2;
    demoProfile.gameRecords!.maze = {
      highScore: 310,
      maxStage: 3,
      bestTimeSec: 40,
      totalCoins: 25,
      plays: 2,
    };

    // Primeira sincronização com delta pendente (+40 moedas offline) e demo ainda não migrado
    const first = reconcileAuthenticatedProfile({
      uid,
      cloudProfile,
      cloudIsNewDoc: false,
      cachedProfile,
      demoProfile,
      demoAlreadyMigrated: false,
      remoteRanking: null,
      mergedMatchHistory: [],
      pendingUnsyncedCoinDelta: 40,
    });

    // 840 existentes + 40 delta offline + 75 extras do demo = 955 moedas preservadas
    assert.equal(first.profile.coins, 840 + 40 + 75);
    assert.equal(first.profile.gameRecords!.pacmiau.maxStage, 4);
    assert.equal(first.profile.gameRecords!.maze.maxStage, 3);
    assert.equal(first.migratedDemo, true);
    assert.equal(first.shouldPersistToCloud, true);
    assert.equal(first.shouldSyncRanking, true);

    // Segunda sincronização com demoAlreadyMigrated = true não soma demo de novo
    const second = reconcileAuthenticatedProfile({
      uid,
      cloudProfile: first.profile,
      cloudIsNewDoc: false,
      cachedProfile: first.profile,
      demoProfile,
      demoAlreadyMigrated: true,
      remoteRanking: null,
      mergedMatchHistory: [],
      pendingUnsyncedCoinDelta: 0,
    });
    assert.equal(second.profile.coins, 955);
    assert.equal(second.migratedDemo, false);
  });

  test('mergeMatchHistoryLists consolida partidas de Web, PWA e Cloud sem duplicar', () => {
    const webItem: GameMatchHistoryItem = {
      id: 'match_100_pacmiau',
      gameId: 'pacmiau',
      gameName: 'Pac-Miau',
      score: 650,
      stageReached: 3,
      durationSec: 60,
      coinsEarned: 32,
      performanceTier: 'gold',
      playedAtMs: 1700000001000,
    };
    const appItem: GameMatchHistoryItem = {
      id: 'match_200_maze',
      gameId: 'maze',
      gameName: 'Labirinto do Leitinho',
      score: 480,
      stageReached: 4,
      durationSec: 45,
      coinsEarned: 28,
      performanceTier: 'silver',
      playedAtMs: 1700000002000,
    };
    const dupWebItem: GameMatchHistoryItem = {
      ...webItem,
      id: 'alt_id_same_fp',
    };

    const merged = mergeMatchHistoryLists([[webItem], [appItem, dupWebItem]]);
    assert.equal(merged.length, 2);
    assert.equal(merged[0].gameId, 'maze');
    assert.equal(merged[1].gameId, 'pacmiau');
  });
});

describe('Ranking Top 3 (Geral e por Jogo), Parabéns e Premiação em Moedas', () => {
  test('mergeRankingEntriesMonotonic preserva maiores pontuações e fases entre fontes', () => {
    const merged = mergeRankingEntriesMonotonic(
      [
        {
          id: 'u1',
          playerName: 'Ana',
          petName: 'Miau',
          totalScore: 0,
          bestStage: 1,
          coinsEarned: 100,
          gameScores: { fish: 0 },
          gameStages: { fish: 1 },
          updatedAtMs: 2000,
        },
        {
          id: 'u1',
          playerName: 'Ana',
          petName: 'Miau',
          totalScore: 950,
          bestStage: 5,
          coinsEarned: 350,
          gameScores: { fish: 450, pacmiau: 500 },
          gameStages: { fish: 4, pacmiau: 5 },
          updatedAtMs: 1000,
        },
      ],
      'u1'
    );

    assert.equal(merged.length, 1);
    assert.equal(merged[0].totalScore, 950);
    assert.equal(merged[0].bestStage, 5);
    assert.equal(merged[0].coinsEarned, 350);
    assert.equal(merged[0].gameScores?.fish, 450);
    assert.equal(merged[0].gameStages?.pacmiau, 5);
    assert.equal(merged[0].isCurrentUser, true);
  });

  test('evaluateTop3RewardsAndMessages premia Top 3 Geral e por Jogo com idempotência e upgrade ao subir de posição', () => {
    const rivals: RankingEntry[] = [
      {
        id: 'rival_1',
        playerName: 'Beto',
        petName: 'Bola',
        totalScore: 1000,
        bestStage: 4,
        coinsEarned: 300,
        gameScores: { pacmiau: 600, maze: 400 },
        gameStages: { pacmiau: 4, maze: 3 },
        updatedAtMs: 1000,
      },
      {
        id: 'rival_2',
        playerName: 'Lia',
        petName: 'Luna',
        totalScore: 800,
        bestStage: 3,
        coinsEarned: 220,
        gameScores: { pacmiau: 500, maze: 300 },
        gameStages: { pacmiau: 3, maze: 2 },
        updatedAtMs: 1000,
      },
    ];

    const player3rd: RankingEntry = {
      id: 'me_1',
      playerName: 'Pedro',
      petName: 'Miau',
      totalScore: 700,
      bestStage: 3,
      coinsEarned: 180,
      gameScores: { pacmiau: 450, maze: 250 },
      gameStages: { pacmiau: 3, maze: 2 },
      isCurrentUser: true,
      updatedAtMs: 2000,
    };

    const initial = createEmptyRankingRewardsState('me_1');
    const step1 = evaluateTop3RewardsAndMessages({
      uid: 'me_1',
      playerName: 'Pedro',
      petName: 'Miau',
      entries: [...rivals, player3rd],
      currentState: initial,
      nowMs: 5000,
    });

    // 3º no Geral (120) + 3º em Pac-Miau (60) + 3º em Labirinto (60) = 240 moedas
    const expectedStep1Coins =
      OVERALL_PODIUM_PRIZES[3] + GAME_PODIUM_PRIZES[3] + GAME_PODIUM_PRIZES[3];
    assert.equal(step1.coinsAwarded, expectedStep1Coins);
    assert.equal(step1.newAwards.length, 3);
    assert.ok(step1.newAwards.some((n) => n.category === 'all' && /Parabéns, Pedro!/.test(n.message)));
    assert.ok(step1.newAwards.some((n) => n.category === 'pacmiau' && /Pac-Miau/.test(n.message)));
    assert.ok(step1.newAwards.some((n) => n.category === 'maze' && /Labirinto/.test(n.message)));

    // Repetição imediata não duplica moedas
    const repeat = evaluateTop3RewardsAndMessages({
      uid: 'me_1',
      playerName: 'Pedro',
      petName: 'Miau',
      entries: [...rivals, player3rd],
      currentState: step1.nextState,
      nowMs: 6000,
    });
    assert.equal(repeat.coinsAwarded, 0);
    assert.equal(repeat.newAwards.length, 0);
    assert.equal(repeat.hasUpdates, false);

    // Jogador sobe para 1º lugar no Geral e no Pac-Miau: recebe apenas a diferença de upgrade
    const player1st: RankingEntry = {
      ...player3rd,
      totalScore: 2000,
      bestStage: 7,
      gameScores: { pacmiau: 1500, maze: 250 },
      gameStages: { pacmiau: 7, maze: 2 },
    };
    const step2 = evaluateTop3RewardsAndMessages({
      uid: 'me_1',
      playerName: 'Pedro',
      petName: 'Miau',
      entries: [...rivals, player1st],
      currentState: step1.nextState,
      nowMs: 7000,
    });
    const expectedUpgradeDelta =
      OVERALL_PODIUM_PRIZES[1] -
      OVERALL_PODIUM_PRIZES[3] +
      (GAME_PODIUM_PRIZES[1] - GAME_PODIUM_PRIZES[3]);
    assert.equal(step2.coinsAwarded, expectedUpgradeDelta);
    assert.equal(step2.nextState.totalPrizeCoins, expectedStep1Coins + expectedUpgradeDelta);

    // Persistência local e merge de estado de premiação
    saveRankingRewardsLocal(step2.nextState);
    const reloaded = loadRankingRewardsLocal('me_1');
    const mergedState = mergeRankingRewardsStates('me_1', step1.nextState, reloaded);
    assert.equal(mergedState.claimedTiers.all, 1);
    assert.equal(mergedState.claimedTiers.pacmiau, 1);
    assert.equal(mergedState.claimedTiers.maze, 3);
  });

  test('computeCategoryPosition gera saudação para os 3 primeiros colocados', () => {
    const pos = computeCategoryPosition(SEED_RANKING_ENTRIES, 'all', 'unknown_user');
    assert.equal(pos.top3Leaders.length, 3);
    assert.match(pos.podiumShoutoutMessage, /Parabéns ao Top 3/);
  });
});

describe('UI de Perfil, Menu e Ranking 2.0 (Moedas, Posição e Loja)', () => {
  test('UserProfileModalController exibe moedas, e-mail, posição no ranking e botões de Ranking/Loja', () => {
    const humanProfile = createEmptyHumanProfile('uid_ui');
    humanProfile.fullName = 'Marina Silva';
    humanProfile.schooling = 'fundamental_1';

    const controller = new UserProfileModalController({
      getProfile: () => humanProfile,
      getGameProgressSummary: () => ({
        accountEmail: 'marina@exemplo.com',
        authLabel: 'Conta E-mail',
        platformLabel: 'Web',
        coins: 640,
        level: 5,
        totalScore: 2150,
        bestStage: 6,
        overallRank: 2,
        totalPlayers: 10,
        totalPrizeCoins: 260,
        gameRows: [
          {
            gameId: 'pacmiau',
            emoji: '🟡',
            shortName: 'Pac-Miau',
            highScore: 1200,
            maxStage: 6,
            plays: 4,
            totalCoins: 95,
            rank: 1,
          },
          {
            gameId: 'maze',
            emoji: '🥛',
            shortName: 'Labirinto',
            highScore: 950,
            maxStage: 5,
            plays: 3,
            totalCoins: 70,
            rank: 2,
          },
        ],
      }),
      onSave: async () => {},
      onDelete: async () => {},
      onBackToMenu: () => {},
      onOpenLearn: () => {},
      onOpenRanking: () => {},
      onOpenShop: () => {},
      onRequestRerender: () => {},
      onToast: () => {},
    });

    const html = controller.render();
    assert.match(html, /marina@exemplo\.com/);
    assert.match(html, /640/);
    assert.match(html, /#2 de 10/);
    assert.match(html, /Pac-Miau/);
    assert.match(html, /Fase 6/);
    assert.match(html, /id="btn-profile-open-ranking"/);
    assert.match(html, /id="btn-profile-open-shop"/);
  });

  test('renderRankingModalHtml e renderMenuModalHtml exibem premiações Top 3, parabéns, moedas e botão da Loja', () => {
    const profile = createDefaultProfile('uid_rank_ui');
    profile.coins = 777;
    const currentEntry: RankingEntry = {
      id: 'uid_rank_ui',
      playerName: 'Lucas',
      petName: 'Miau',
      schooling: 'fundamental_1',
      totalScore: 1800,
      bestStage: 5,
      coinsEarned: 777,
      gameScores: { pacmiau: 1100, fish: 700 },
      gameStages: { pacmiau: 5, fish: 4 },
      isCurrentUser: true,
      updatedAtMs: Date.now(),
    };
    const board = [currentEntry, ...SEED_RANKING_ENTRIES];
    const evalRes = evaluateTop3RewardsAndMessages({
      uid: 'uid_rank_ui',
      playerName: 'Lucas',
      petName: 'Miau',
      entries: board,
      currentState: createEmptyRankingRewardsState('uid_rank_ui'),
      nowMs: Date.now(),
    });

    const rankingHtml = renderRankingModalHtml({
      currentEntry,
      leaderboard: board,
      rankingLoading: false,
      activeTab: 'all',
      gameRecords: profile.gameRecords!,
      matchHistory: [],
      positionsByCategory: evalRes.positionsByCategory,
      rankingRewards: evalRes.nextState,
      userCoins: profile.coins,
    });

    assert.match(rankingHtml, /Parabéns aos 3 Primeiros/);
    assert.match(rankingHtml, /\+300 🪙/);
    assert.match(rankingHtml, /\+150 🪙/);
    assert.match(rankingHtml, /id="btn-ranking-open-shop"/);
    assert.match(rankingHtml, /777/);
    assert.match(rankingHtml, /Suas Mensagens de Parabéns do Pódio/);

    const menuHtml = renderMenuModalHtml({
      accountLabel: 'Lucas',
      isFirebaseAccount: true,
      humanProfile: createEmptyHumanProfile('uid_rank_ui'),
      unlockedCount: 2,
      routineDoneCount: 1,
      visibleHudCount: 4,
      coins: 777,
      overallRank: 1,
    });
    assert.match(menuHtml, />#1<\/span>/);
  });
});
