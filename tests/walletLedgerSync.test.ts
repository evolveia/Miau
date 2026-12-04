import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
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
  createDefaultGameRecords,
  createDefaultProfile,
} from '../src/constants';
import { reconcileAuthenticatedProfile } from '../src/services/playerProgressSyncService';
import { createEmptyHumanProfile } from '../src/services/userProfileService';
import {
  computeEmailVaultId,
  createCoinLedgerEntry,
  createProgressionLogEntry,
  loadCoinLedgerLocal,
  loadProgressionLogLocal,
  loadWalletSummaryLocal,
  mergeCoinLedgerLists,
  mergeProgressionLogs,
  normalizeAccountEmailVault,
  normalizeWalletSummary,
  reconcileWalletAndLedgers,
  saveCoinLedgerLocal,
  saveProgressionLogLocal,
  saveWalletSummaryLocal,
} from '../src/services/walletLedgerService';
import { renderLoginScreenHtml } from '../src/ui/modals/LoginScreen';
import { renderMenuModalHtml } from '../src/ui/modals/MenuModal';
import { UserProfileModalController } from '../src/ui/modals/UserProfileModal';
import { renderWalletEvolutionModalHtml } from '../src/ui/modals/WalletEvolutionModal';

beforeEach(() => {
  memoryStorage.clear();
});

describe('Carteira Persistente, Extrato de Moedas, Cofre por E-mail e Evolução', () => {
  test('computeEmailVaultId gera SHA-256 canônico idêntico ao crypto.createHash independente de maiúsculas/espaços', () => {
    const email = '  Evolve.EIA@Gmail.com ';
    const expected = createHash('sha256')
      .update('evolve.eia@gmail.com')
      .digest('hex');

    assert.equal(computeEmailVaultId(email), expected);
    assert.equal(computeEmailVaultId('evolve.eia@gmail.com'), expected);
    assert.match(expected, /^[0-9a-f]{64}$/);
  });

  test('Preserva mais de 1.000 moedas (ex: Sandro Monteiro / evolve.eia@gmail.com) via cofre de e-mail e gera lançamento de migração segura', () => {
    const uid = 'OJp5dWnQC4ZM4mldQ8orhREt1rv1';
    const freshProfile = createDefaultProfile(uid);
    freshProfile.coins = 50;

    const vaultRecords = createDefaultGameRecords();
    vaultRecords.pacmiau = {
      highScore: 1450,
      maxStage: 7,
      bestTimeSec: 120,
      totalCoins: 185,
      plays: 6,
    };

    const emailVault = normalizeAccountEmailVault({
      verifiedEmail: 'evolve.eia@gmail.com',
      primaryOwnerId: uid,
      playerName: 'Sandro Monteiro',
      petName: 'Miau',
      coins: 1245,
      baselineCoins: 1245,
      totalEarned: 1245,
      totalSpent: 0,
      level: 5,
      xp: 45,
      ownedItems: ['hat_none', 'acc_none', 'bg_lilac', 'hat_crown'],
      unlockedAchievements: ['ach_first_game'],
      gameRecords: vaultRecords,
      lastPlatform: 'pwa_app',
      lastAuthMethod: 'google',
      updatedAtMs: 1700000000000,
    });

    const reconciled = reconcileAuthenticatedProfile({
      uid,
      cloudProfile: freshProfile,
      cloudIsNewDoc: true,
      cachedProfile: null,
      demoProfile: null,
      demoAlreadyMigrated: true,
      remoteRanking: null,
      emailVault,
      mergedMatchHistory: [],
      pendingUnsyncedCoinDelta: 0,
    });

    assert.equal(reconciled.profile.coins, 1245);
    assert.equal(reconciled.profile.level, 5);
    assert.equal(reconciled.profile.gameRecords?.pacmiau.highScore, 1450);
    assert.equal(reconciled.profile.gameRecords?.pacmiau.maxStage, 7);
    assert.ok(reconciled.profile.ownedItems.includes('hat_crown'));

    const walletRes = reconcileWalletAndLedgers({
      ownerId: uid,
      localSummary: null,
      cloudSummary: null,
      localLedger: [],
      cloudLedger: [],
      profileCoins: reconciled.profile.coins,
      profileLevel: reconciled.profile.level,
      profileXp: reconciled.profile.xp,
      totalScore: 1450,
      bestStage: 7,
      overallRank: 1,
      playerName: 'Sandro Monteiro',
      email: 'evolve.eia@gmail.com',
      platform: 'web',
      authMethod: 'email_password',
    });

    assert.equal(walletRes.reconciledCoins, 1245);
    assert.equal(walletRes.summary.currentCoins, 1245);
    assert.equal(walletRes.summary.totalEarned, 1245);
    assert.ok(walletRes.migrationEntry);
    assert.equal(walletRes.migrationEntry?.category, 'migration');
    assert.equal(walletRes.migrationEntry?.amount, 1245);
    assert.equal(walletRes.unsyncedLocalEntries.length, 1);
  });

  test('Gastos no Web e ganhos no App PWA convergem no extrato sem ressuscitar moedas gastas', () => {
    const uid = 'user_cross_device';
    const baseEntry = createCoinLedgerEntry({
      ownerId: uid,
      kind: 'earn',
      category: 'migration',
      amount: 1100,
      balanceAfter: 1100,
      description: 'Saldo preservado',
      platform: 'web',
      authMethod: 'google',
      createdAtMs: 1000,
    });
    const spendEntry = createCoinLedgerEntry({
      ownerId: uid,
      kind: 'spend',
      category: 'shop_item',
      amount: 200,
      balanceAfter: 900,
      description: 'Compra na loja: Coroa Real',
      platform: 'web',
      authMethod: 'google',
      createdAtMs: 2000,
    });
    const offlineEarnPwa = createCoinLedgerEntry({
      ownerId: uid,
      kind: 'earn',
      category: 'minigame',
      amount: 60,
      balanceAfter: 960,
      description: 'Pac-Miau (950 pts • Fase 4)',
      platform: 'pwa_app',
      authMethod: 'email_password',
      createdAtMs: 3000,
    });

    const cloudSummary = normalizeWalletSummary(uid, {
      ownerId: uid,
      currentCoins: 900,
      baselineCoins: 0,
      totalEarned: 1100,
      totalSpent: 200,
      highestCoins: 1100,
      level: 4,
      xp: 30,
      totalScore: 950,
      bestStage: 4,
      overallRank: 2,
      lastPlatform: 'web',
      lastAuthMethod: 'google',
    });

    const localSummary = normalizeWalletSummary(uid, {
      ...cloudSummary,
      currentCoins: 1160,
      lastPlatform: 'pwa_app',
    });

    // Cloud scalar profile already reflects spend (900) + PWA had +60 unsynced delta -> 960
    const res = reconcileWalletAndLedgers({
      ownerId: uid,
      localSummary,
      cloudSummary,
      localLedger: [baseEntry, offlineEarnPwa],
      cloudLedger: [baseEntry, spendEntry],
      profileCoins: 960,
      profileLevel: 4,
      profileXp: 30,
      totalScore: 950,
      bestStage: 4,
      overallRank: 2,
      playerName: 'Sandro Monteiro',
      email: 'evolve.eia@gmail.com',
      platform: 'pwa_app',
      authMethod: 'email_password',
    });

    assert.equal(res.reconciledCoins, 960);
    assert.equal(res.summary.totalEarned, 1160);
    assert.equal(res.summary.totalSpent, 200);
    assert.equal(res.summary.highestCoins, 1160);
    assert.equal(res.unsyncedLocalEntries.length, 1);
    assert.equal(res.unsyncedLocalEntries[0].id, offlineEarnPwa.id);
    assert.equal(res.migrationEntry, null);
  });

  test('mergeCoinLedgerLists e mergeProgressionLogs deduplicam e persistem em localStorage', () => {
    const uid = 'uid_local_test';
    const tx1 = createCoinLedgerEntry({
      ownerId: uid,
      kind: 'earn',
      category: 'education',
      amount: 35,
      balanceAfter: 1035,
      description: 'Lição de Matemática',
      platform: 'pwa_app',
      authMethod: 'email_register',
      createdAtMs: 5000,
    });
    const tx2 = createCoinLedgerEntry({
      ownerId: uid,
      kind: 'spend',
      category: 'food',
      amount: 15,
      balanceAfter: 1020,
      description: 'Alimentação: Salmão',
      platform: 'web',
      authMethod: 'email_password',
      createdAtMs: 6000,
    });

    const mergedTx = mergeCoinLedgerLists(uid, [[tx1], [tx1, tx2]]);
    assert.equal(mergedTx.length, 2);
    assert.equal(mergedTx[0].id, tx2.id);

    saveCoinLedgerLocal(uid, mergedTx);
    assert.equal(loadCoinLedgerLocal(uid).length, 2);

    const p1 = createProgressionLogEntry({
      ownerId: uid,
      kind: 'level_up',
      title: 'Nível 6 alcançado!',
      detail: '+100 moedas bônus de evolução',
      level: 6,
      xp: 0,
      platform: 'pwa_app',
      authMethod: 'google',
      createdAtMs: 7000,
    });
    const p2 = createProgressionLogEntry({
      ownerId: uid,
      kind: 'ranking_milestone',
      title: '🥇 1º lugar no Ranking Geral',
      detail: '+120 moedas para a loja',
      level: 6,
      xp: 10,
      overallRank: 1,
      platform: 'web',
      authMethod: 'google',
      createdAtMs: 8000,
    });

    const mergedProg = mergeProgressionLogs(uid, [[p1], [p1, p2]]);
    assert.equal(mergedProg.length, 2);
    assert.equal(mergedProg[0].kind, 'ranking_milestone');
    saveProgressionLogLocal(uid, mergedProg);
    assert.equal(loadProgressionLogLocal(uid).length, 2);

    const savedSummary = saveWalletSummaryLocal(
      uid,
      normalizeWalletSummary(uid, {
        ownerId: uid,
        playerName: 'Sandro Monteiro',
        currentCoins: 1020,
        totalEarned: 1035,
        totalSpent: 15,
      })
    );
    assert.equal(loadWalletSummaryLocal(uid)?.currentCoins, 1020);
    assert.equal(savedSummary.playerName, 'Sandro Monteiro');
  });

  test('UI de Carteira/Extrato, Menu, Login (cadastro com nome) e Perfil renderizam todos os controles esperados', () => {
    const loginHtml = renderLoginScreenHtml({
      authMode: 'register',
      showPassword: false,
      authError: '',
      authNotice: '',
      showLegalModal: false,
      legalDoc: 'terms',
      installGuideHtml: '',
    });
    assert.ok(loginHtml.includes('id="login-fullname"'));
    assert.ok(loginHtml.includes('Cadastrar'));

    const human = createEmptyHumanProfile('uid1');
    human.fullName = 'Sandro Monteiro';
    const menuHtml = renderMenuModalHtml({
      accountLabel: 'evolve.eia@gmail.com',
      isFirebaseAccount: true,
      humanProfile: human,
      unlockedCount: 3,
      routineDoneCount: 2,
      coins: 1245,
      overallRank: 1,
      visibleHudCount: 4,
    });
    assert.ok(menuHtml.includes('id="btn-menu-wallet"'));
    assert.ok(menuHtml.includes('1.245'));

    const summary = normalizeWalletSummary('uid1', {
      ownerId: 'uid1',
      playerName: 'Sandro Monteiro',
      email: 'evolve.eia@gmail.com',
      currentCoins: 1245,
      totalEarned: 1345,
      totalSpent: 100,
      highestCoins: 1245,
      level: 5,
      xp: 60,
      totalScore: 1850,
      bestStage: 8,
      overallRank: 1,
      lastPlatform: 'pwa_app',
      lastAuthMethod: 'google',
    });

    const walletHtml = renderWalletEvolutionModalHtml({
      petName: 'Miau',
      summary,
      leaderboardRank: 1,
      totalPlayers: 10,
      ledger: [
        createCoinLedgerEntry({
          ownerId: 'uid1',
          kind: 'earn',
          category: 'ranking_prize',
          amount: 120,
          balanceAfter: 1245,
          description: 'Prêmio 1º lugar Geral',
          platform: 'web',
          authMethod: 'google',
        }),
      ],
      progressionLog: [
        createProgressionLogEntry({
          ownerId: 'uid1',
          kind: 'level_up',
          title: 'Nível 5 alcançado!',
          detail: '+100 moedas bônus',
          level: 5,
          xp: 60,
          platform: 'pwa_app',
          authMethod: 'google',
        }),
      ],
      gameRecords: createDefaultGameRecords(),
      activeTab: 'all',
      isSyncing: false,
      lastSyncAtMs: Date.now(),
      isAuthenticated: true,
    });
    assert.ok(walletHtml.includes('1.245'));
    assert.ok(walletHtml.includes('Sandro Monteiro'));
    assert.ok(walletHtml.includes('id="btn-wallet-sync-cloud"'));
    assert.ok(walletHtml.includes('Prêmio 1º lugar Geral'));

    const profileCtrl = new UserProfileModalController({
      getProfile: () => human,
      getGameProgressSummary: () => ({
        accountEmail: 'evolve.eia@gmail.com',
        authLabel: 'Conta Google',
        platformLabel: 'Navegador Web',
        coins: 1245,
        level: 5,
        totalScore: 1850,
        bestStage: 8,
        overallRank: 1,
        totalPlayers: 10,
        totalPrizeCoins: 120,
        gameRows: [],
      }),
      getAuthLinkState: () => ({
        isAuthenticated: true,
        email: 'evolve.eia@gmail.com',
        hasGoogle: true,
        hasPassword: false,
        platformLabel: 'Navegador Web',
      }),
      onSave: async (d) => d as never,
      onDelete: async () => human,
      onBackToMenu: () => undefined,
      onOpenLearn: () => undefined,
      onOpenWallet: () => undefined,
      onRequestRerender: () => undefined,
      onToast: () => undefined,
    });
    profileCtrl.open(human);
    const profileHtml = profileCtrl.render();
    assert.ok(profileHtml.includes('id="btn-profile-open-wallet"'));
    assert.ok(profileHtml.includes('id="profile-link-email-form"'));
  });
});
