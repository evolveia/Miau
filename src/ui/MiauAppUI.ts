import type { User } from 'firebase/auth';
import {
  ACHIEVEMENTS,
  DEFAULT_OWNED_ITEMS,
  FOOD_ITEMS,
  INITIAL_GREETING,
  MIAU_AVATAR_URL,
  ROUTINE_SCHEDULE,
  SEED_RANKING_ENTRIES,
  SHOP_CONSUMABLES,
  SHOP_ITEMS,
  SUPPORT_WHATSAPP_NUMBER,
  XP_PER_LEVEL,
  createDefaultGameRecords,
  createDefaultProfile,
  getTodayDateKey,
} from '../constants';
import {
  formatFirebaseAuthError,
  getAuthProviderSummary,
  linkEmailPasswordToCurrentUser,
  linkGoogleToCurrentUser,
  loadAccountEmailVaultCloud,
  loadAffectiveMemoryCloud,
  loadCoinLedgerCloud,
  loadMatchHistoryCloud,
  loadMessages,
  loadOrCreatePetProfileWithMeta,
  loadParentalControlCloud,
  loadProgressionLogCloud,
  loadRankingRewardsCloud,
  loadTopRankings,
  loadUserRankingEntryCloud,
  loadWalletSummaryCloud,
  logoutUser,
  registerWithEmail,
  resetPassword,
  saveAccountEmailVaultCloud,
  saveAffectiveMemoryCloud,
  saveCoinLedgerEntryCloud,
  saveMatchHistoryItemCloud,
  saveMessage,
  saveParentalControlCloud,
  saveProgressionLogEntryCloud,
  saveRankingRewardsCloud,
  saveSettings,
  saveShopAction,
  saveStatsProgress,
  saveWalletSummaryCloud,
  signInWithEmail,
  signInWithGoogle,
  subscribeAuth,
  upsertRankingEntry,
} from '../services/firebaseService';
import {
  GAME_DISPLAY_META,
  GAME_IDS,
  mergeMatchHistoryLists,
  reconcileAuthenticatedProfile,
  recoverGameRecordsFromSources,
} from '../services/playerProgressSyncService';
import {
  computeAllCategoryPositions,
  createEmptyRankingRewardsState,
  evaluateTop3RewardsAndMessages,
  loadRankingRewardsLocal,
  mergeRankingEntriesMonotonic,
  mergeRankingRewardsStates,
  saveRankingRewardsLocal,
} from '../services/rankingRewardService';
import {
  buildAffectiveMemoryContext,
  createEmptyAffectiveMemory,
  formatAffectiveMemorySummary,
  loadAffectiveMemoryLocal,
  mergeAffectiveMemories,
  recordMemoryActivityTime,
  recordMemoryChatMessage,
  recordMemoryMilestone,
  saveAffectiveMemoryLocal,
} from '../services/affectiveMemoryService';
import { EDUCATION_MODULES_BY_SCHOOLING } from '../data/educationModules';
import {
  GeminiApiError,
  askMiau,
  transcribeUserAudioDetailed,
} from '../services/geminiClient';
import {
  MINOR_REFUSAL_TEXT,
  isUnsafeTopicForMinorClient,
  shouldApplyMinorSafety,
} from '../data/minorSafety';
import { hapticService } from '../services/hapticService';
import { miauSpeechService } from '../services/miauSpeechService';
import {
  pwaService,
  type CameraPermissionState,
} from '../services/pwaService';
import {
  pushNotificationService,
  type CareNeedKey,
  type NotificationActionType,
} from '../services/pushNotificationService';
import {
  setEasyReadEnabled,
  shouldUseNightModalTheme,
  syncEasyReadBodyClass,
} from '../services/accessibilityService';
import {
  advanceBathFoamProgress,
  getHouseRoomDef,
  renderRoomInteractiveOverlayHtml,
  renderRoomSwitcherHtml,
} from '../services/interactiveRoomsService';
import {
  hasCompletedOnboarding,
  markOnboardingCompleted,
  renderOnboardingOverlayHtml,
  resetOnboarding,
  type OnboardingStep,
} from '../services/onboardingService';
import { LiveVoiceSession, soundService } from '../services/soundService';
import type {
  AccessPlatform,
  AccountWalletSummary,
  AchievementDef,
  ActiveLearnTrack,
  ActiveModal,
  AffectiveMemoryProfile,
  AppScreen,
  AuthAccessMethod,
  ChatMessage,
  CoinLedgerCategory,
  CoinLedgerEntry,
  EquippedItems,
  GameId,
  GameMatchHistoryItem,
  HouseRoomId,
  MiauMood,
  MiauVisualEffect,
  ProgressionLogEntry,
  RankingEntry,
  RankingRewardsState,
  RoutineCategory,
  RoutineSlotDef,
  ScreenVisibilityPrefs,
  ShopTab,
  UserPetProfile,
} from '../types';
import {
  buildConversationContextSnapshot,
  buildFriendGreeting,
  buildLowNeedAlert,
  buildPeriodGreeting,
  getDailyGreetingBucket,
  type DailyGreetingBucket,
} from '../data/chatContext';
import {
  mountInteractiveBall,
  type InteractiveBallController,
} from './InteractiveBall';
import type { MiauARCamera } from './MiauARCamera';
import { renderMiauSvg } from './MiauIllustration';
import type { MiniGameResult } from './MiniGames';
import {
  BATH_NEED_HYGIENE_MAX,
  claimBallCoins,
  claimBathCoins,
  claimMinigameCoins,
  claimPetCoins,
  formatMinutesCountdown,
  getCoinEconomySnapshot,
} from '../services/coinEconomyService';
import {
  createInitialParentalDashboardState,
  clearParentalPin,
  generateAdultMathChallenge,
  getScreenLimitStatus,
  loadParentalControlConfig,
  mergeParentalControlConfigs,
  recordActiveSeconds,
  recordCompletedLesson,
  registerParentalSaveListener,
  saveParentalControlConfig,
  setParentalPin,
  unlockScreenLimitTemporarily,
  verifyParentalPin,
  type ParentalControlConfig,
  type ParentalDashboardState,
} from '../services/parentalControlService';
import { renderRoomScenerySvg } from './RoomScenery';
import {
  createEmptyHumanProfile,
  deleteUserHumanProfile,
  loadUserHumanProfile,
  saveUserHumanProfile,
} from '../services/userProfileService';
import type { SchoolingLevel, UserHumanProfile } from '../types';
import { escapeHtml } from '../utils/html';
import {
  renderAchievementsModalHtml,
  renderCleanModalHtml,
  renderCustomizeModalHtml,
  renderFeedModalHtml,
  renderGamesHubModalHtml,
  renderRankingModalHtml,
  renderRoutineModalHtml,
  type RankingSchoolingFilter,
} from './modals/CareAndGamesModals';
import {
  isMathEducationTrack,
  loadDailyMissionsSnapshot,
  recordDailyMissionEvent,
  type DailyMissionEvent,
} from '../services/dailyMissionsService';
import {
  renderChatHistoryItemsHtml,
  renderChatModalHtml,
  renderInstallGuideModalHtml,
  renderSettingsModalHtml,
  renderSupportModalHtml,
} from './modals/CommunicationModals';
import {
  patchSpeechBubbleDom,
  patchStatusBarsAndHeaderDom,
} from '../services/hudPatchService';
import type { LearnTrackControllers } from '../services/learnTrackFactory';
import {
  getRoomThemeClasses,
  isNightRoomBackground,
} from '../services/roomThemeService';
import {
  renderCollapsibleBottomNavHtml,
  renderCollapsibleSpeechAndChatHtml,
  renderCollapsibleStatusSectionHtml,
} from '../services/roomHudLayoutService';
import {
  bindLoginScreenEvents,
  renderLoginScreenHtml,
} from './modals/LoginScreen';
import { renderMenuModalHtml } from './modals/MenuModal';
import {
  renderPreloaderHtml,
  updatePreloaderProgressDom,
} from './modals/PreloaderScreen';
import type { ProgressReportFilter } from './modals/ProgressReportModal';
import type { SmartReviewModalState } from './modals/SmartReviewModal';
import { UserProfileModalController } from './modals/UserProfileModal';
import { spotifyMusicService } from '../services/spotifyMusicService';
import {
  ALARM_CATEGORY_META,
  agendaAlarmService,
  buildFriendlyAlarmCareMessage,
  type AgendaAlarmItem,
  type AlarmCategory,
} from '../services/agendaAlarmService';
import {
  bindSpotifyMusicModalEvents,
  renderSpotifyMusicModalHtml,
  type SpotifyLibraryTab,
} from './modals/SpotifyMusicModal';
import {
  bindTopAudioDropdownEvents,
  renderTopAudioDropdownHtml,
} from './components/TopAudioMenu';
import {
  bindActiveAlarmOverlayEvents,
  bindAgendaAlarmModalEvents,
  createInitialAgendaFormDraft,
  renderActiveAlarmOverlayHtml,
  renderAgendaAlarmModalHtml,
  type AgendaFormDraft,
} from './modals/AgendaAlarmModal';
import {
  createCoinLedgerEntry,
  createProgressionLogEntry,
  detectAccessPlatform,
  loadCoinLedgerLocal,
  loadProgressionLogLocal,
  loadWalletSummaryLocal,
  mergeProgressionLogs,
  normalizeAccountEmailVault,
  normalizeWalletSummary,
  reconcileWalletAndLedgers,
  saveCoinLedgerLocal,
  saveProgressionLogLocal,
  saveWalletSummaryLocal,
} from '../services/walletLedgerService';
import {
  bindWalletEvolutionModalEvents,
  renderWalletEvolutionModalHtml,
  type WalletEvolutionTab,
} from './modals/WalletEvolutionModal';

const LOCAL_DEMO_KEY = 'miau_demo_profile_v1';
const LOCAL_DEMO_MSGS_KEY = 'miau_demo_msgs_v1';
const AUTH_PROFILE_CACHE_PREFIX = 'miau_pet_cache_v1_';
const AUTH_MSGS_CACHE_PREFIX = 'miau_msgs_cache_v1_';
const LOCAL_RANKING_KEY = 'miau_local_rankings_v1';
const LOCAL_MATCH_HISTORY_PREFIX = 'miau_game_history_v1_';
const PENDING_COINS_DELTA_PREFIX = 'miau_pending_coins_v1_';
const DEMO_MIGRATED_PREFIX = 'miau_demo_migrated_v1_';
const SCREEN_PREFS_KEY = 'miau_screen_prefs_v1';
const CAM_PROMPTED_SESSION_KEY = 'miau_cam_prompted_v1';
const PERIOD_GREETINGS_STORAGE_PREFIX = 'miau_period_greetings_v1_';

const DEFAULT_SCREEN_PREFS: ScreenVisibilityPrefs = {
  showStatusBars: true,
  showStatusBadges: true,
  showSpeechAndChat: true,
  showCoinsBadge: true,
  easyReadMode: false,
  collapseStatusPanel: false,
  collapseSpeechBox: false,
  collapseChatBox: false,
  collapseBottomNav: false,
};

export interface MiauUIXRBridge {
  syncState: (
    stats: UserPetProfile['stats'],
    equipped: UserPetProfile['equipped'],
    speech: string,
    isSleeping?: boolean,
    petName?: string
  ) => void;
  triggerBounce: () => void;
  enterXRMode: () => void;
}

export class MiauAppUI {
  private root: HTMLElement;
  private screen: AppScreen = 'preloader';
  private authMode: 'login' | 'register' | 'forgot' = 'login';
  private showPassword = false;
  private preloaderProgress = 25;

  private firebaseUser: User | null = null;
  private isDemoSession = false;
  private profile: UserPetProfile = createDefaultProfile('guest');
  private messages: ChatMessage[] = [];
  private mood: MiauMood = 'playful';
  private isSleeping = false;
  private isCleaningMode = false;
  private activeModal: ActiveModal = 'none';
  private legalDoc: 'terms' | 'privacy' = 'terms';
  private shopTab: ShopTab = 'hat';
  private previewEquipped: Partial<EquippedItems> | null = null;
  private activeMiniGame: 'none' | GameId = 'none';
  private miniGameCleanup: (() => void) | null = null;
  private leaderboard: RankingEntry[] = [];
  private rankingLoading = false;
  private rankingTab: 'all' | GameId = 'all';
  private rankingSchoolingFilter: RankingSchoolingFilter = 'all';
  private progressReportTab: ProgressReportFilter = 'all';
  private decayTickCount = 0;
  private lastSleepRewardAtMs = 0;

  private currentSpeech = {
    meowPrefix: INITIAL_GREETING.meowPrefix,
    text: INITIAL_GREETING.text,
  };
  private isThinking = false;
  private isSpeaking = false;
  private isRecordingMic = false;
  private isHoldPressed = false;
  private activeHoldCleanup: (() => void) | null = null;
  private activePlayingUserAudioBtn: HTMLElement | null = null;
  private liveSession: LiveVoiceSession | null = null;
  private liveStatus = '';
  private liveTranscript = '';
  private liveInputBuffer = '';
  private liveOutputBuffer = '';

  private authError = '';
  private authNotice = '';
  private toastMessage = '';
  private toastTimer: number | null = null;

  private decayTimer: number | null = null;
  private sleepTimer: number | null = null;
  private proactiveTimer: number | null = null;
  private lastUserInteractionAt = Date.now();
  private lastProactivePromptAt = 0;
  private lastNeedAlertAt = 0;
  private alertedLowNeeds: Set<'hunger' | 'sleep' | 'hygiene'> = new Set();
  private hasUserGesture = false;
  private lastFriendModalGreetAt = 0;
  private supportDraft = '';
  private arCamera: MiauARCamera | null = null;
  private screenPrefs: ScreenVisibilityPrefs = { ...DEFAULT_SCREEN_PREFS };
  private cameraPermission: CameraPermissionState = 'unknown';
  private showInstallGuideModal = false;
  private pushTestPreview: { title: string; body: string } | null = null;
  private humanProfile: UserHumanProfile = createEmptyHumanProfile('guest');
  private learnPreviewLevel: SchoolingLevel | null = null;
  private activeLearnTrack: ActiveLearnTrack = 'none';
  private learnTracks: LearnTrackControllers | null = null;
  private educationBundle: typeof import('../services/educationBundle') | null = null;
  private educationBundlePromise: Promise<typeof import('../services/educationBundle')> | null = null;
  private pendingEducationTrack: string | null = null;
  private pendingOpenSmartReview = false;
  private profileModal: UserProfileModalController;
  private ballController: InteractiveBallController | null = null;
  private activeRoom: HouseRoomId = 'living';
  private activeMiauEffect: MiauVisualEffect = 'none';
  private miauEffectTimer: number | null = null;
  private kitchenFridgeOpen = false;
  private bathFoamPct = 0;
  private bathScrubStartedDirty = false;
  private lastBathPointer: { x: number; y: number } | null = null;
  private lastBathFeedbackAt = 0;
  private onboardingActive = false;
  private onboardingStep: OnboardingStep = 1;
  private onboardingStep2Done = false;
  private smartReviewState: SmartReviewModalState | null = null;
  private parentalConfig: ParentalControlConfig = loadParentalControlConfig('guest');
  private parentalDashboardState: ParentalDashboardState =
    createInitialParentalDashboardState();
  private parentalScreenLockChallenge = generateAdultMathChallenge();
  private parentalScreenLockError = '';
  private screenTimeTimer: number | null = null;
  private pendingParentalUnlockMinutes = 30;
  private affectiveMemory: AffectiveMemoryProfile =
    createEmptyAffectiveMemory('guest');
  private musicFormError = '';
  private musicDraftInput = '';
  private musicDraftLabel = '';
  private musicLibraryTab: SpotifyLibraryTab = 'liked';
  private musicSearchQuery = '';
  private topAudioMenuOpen = false;
  private agendaDraft: AgendaFormDraft = createInitialAgendaFormDraft();
  private activeTriggeredAlarm: AgendaAlarmItem | null = null;
  private agendaCheckTimer: number | null = null;
  private rankingRewards: RankingRewardsState =
    createEmptyRankingRewardsState('guest');
  private lastCloudSyncedCoins: number | null = null;
  private coinLedger: CoinLedgerEntry[] = [];
  private progressionLog: ProgressionLogEntry[] = [];
  private walletSummary: AccountWalletSummary = normalizeWalletSummary('guest');
  private walletTab: WalletEvolutionTab = 'all';
  private walletSyncing = false;
  private lastWalletSyncAtMs: number | null = null;
  private cloudSyncCompletedForUid: string | null = null;
  private lastForegroundCloudResyncAt = 0;
  private pendingRegistrationFullName = '';
  private activeAuthMethod: AuthAccessMethod = 'local';
  private triggerCloudResyncNow: ((showToast?: boolean) => Promise<void>) | null =
    null;
  private lastWalletVaultCloudSyncAt = 0;

  constructor(
    container: HTMLElement,
    private xrBridge?: MiauUIXRBridge
  ) {
    this.root = document.createElement('div');
    this.root.id = 'miau-2d-shell';
    this.root.className = 'fixed inset-0 z-20 flex items-center justify-center';
    container.appendChild(this.root);
    const markInteraction = () => {
      const wasFirstGesture = !this.hasUserGesture;
      this.lastUserInteractionAt = Date.now();
      this.hasUserGesture = true;
      if (wasFirstGesture && this.profile.soundEnabled && soundService.enabled) {
        soundService.unlockAudio();
      }
    };
    this.root.addEventListener('pointerdown', markInteraction, { passive: true });
    this.root.addEventListener('keydown', markInteraction, { passive: true });
    this.root.addEventListener('input', markInteraction, { passive: true });
    miauSpeechService.setSpeakingListener((speaking) => {
      this.isSpeaking = speaking;
      this.updateSpeakerButtonDOM();
    });
    pushNotificationService.registerNotificationActionHandler((action) => {
      this.handleNotificationDeepLink(action);
    });
    spotifyMusicService.setDockCallbacks({
      onOpenMusicSettings: () => {
        if (this.screen !== 'game') return;
        this.topAudioMenuOpen = false;
        const cfg = spotifyMusicService.getConfig();
        this.musicDraftInput = cfg.spotifyInput;
        this.musicDraftLabel = cfg.spotifyLabel;
        this.musicFormError = '';
        this.activeModal = 'music';
        void spotifyMusicService.fetchAuthStatus();
        this.render();
      },
      onStateChanged: () => {
        if (this.screen !== 'game') return;
        if (this.topAudioMenuOpen && this.activeModal === 'none') {
          this.refreshTopAudioDropdownDOM();
        }
        if (this.activeModal === 'music') {
          const activeEl = document.activeElement as HTMLInputElement | null;
          const activeId = activeEl?.id || '';
          if (activeId === 'spotify-url-input' || activeId === 'spotify-label-input') {
            return;
          }
          const selStart = activeEl?.selectionStart ?? null;
          const selEnd = activeEl?.selectionEnd ?? null;
          this.render();
          if (activeId === 'spotify-search-input') {
            const restored = this.root.querySelector(
              '#spotify-search-input'
            ) as HTMLInputElement | null;
            if (restored) {
              restored.focus();
              if (selStart !== null && selEnd !== null) {
                try {
                  restored.setSelectionRange(selStart, selEnd);
                } catch {
                  // Ignore non-selectable input types
                }
              }
            }
          }
        } else if (this.activeModal === 'menu') {
          this.render();
        }
      },
    });
    document.addEventListener('pointerdown', (e) => {
      if (!this.topAudioMenuOpen || this.screen !== 'game') return;
      const target = e.target as HTMLElement | null;
      if (!target?.closest('#top-audio-menu-wrap')) {
        this.closeTopAudioMenu();
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.topAudioMenuOpen) {
        this.closeTopAudioMenu();
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (this.screen !== 'game') return;
      const statsSnap = {
        hunger: this.profile.stats.hunger,
        hygiene: this.profile.stats.hygiene,
        sleep: this.profile.stats.sleep,
        isSleeping: this.isSleeping,
      };
      if (document.hidden) {
        pushNotificationService.syncWithServerOnHide(
          this.profile.petName,
          statsSnap
        );
      } else {
        pushNotificationService.clearServiceWorkerFallbackReminders();
        pushNotificationService.updateAppBadgeAndTitle(
          this.profile.petName,
          statsSnap
        );
        void pushNotificationService.syncCareSnapshotToServiceWorker(
          this.profile.petName,
          statsSnap
        );
        void pushNotificationService.syncWithServer(
          this.profile.petName,
          statsSnap,
          true
        );
        if (
          this.firebaseUser &&
          !this.isDemoSession &&
          Date.now() - this.lastForegroundCloudResyncAt > 20_000
        ) {
          this.lastForegroundCloudResyncAt = Date.now();
          void this.triggerCloudResyncNow?.(false);
        }
      }
    });
    window.addEventListener('pagehide', () => {
      if (this.screen !== 'game') return;
      pushNotificationService.syncWithServerOnHide(this.profile.petName, {
        hunger: this.profile.stats.hunger,
        hygiene: this.profile.stats.hygiene,
        sleep: this.profile.stats.sleep,
        isSleeping: this.isSleeping,
      });
    });
    this.profileModal = new UserProfileModalController({
      getProfile: () => this.humanProfile,
      getGameProgressSummary: () => this.buildUserGameProgressSummary(),
      getAuthLinkState: () => {
        if (!this.firebaseUser || this.isDemoSession) return null;
        const summary = getAuthProviderSummary(this.firebaseUser);
        return {
          isAuthenticated: true,
          email: summary.email || this.firebaseUser.email || '',
          hasGoogle: summary.hasGoogle,
          hasPassword: summary.hasPassword,
          platformLabel: pwaService.isInstalled
            ? 'App Instalado (PWA)'
            : 'Navegador Web',
        };
      },
      onSave: async (draft) => {
        const ownerId =
          this.firebaseUser?.uid || (this.isDemoSession ? 'demo' : 'guest');
        const saved = await saveUserHumanProfile(this.firebaseUser, {
          ...draft,
          ownerId,
        });
        this.humanProfile = saved;
        this.persistWalletAndVaultCloudSafe(true);
        this.showToast('Perfil do usuário salvo com sucesso!');
        void this.syncRankingEntry();
      },
      onDelete: async () => {
        const ownerId =
          this.firebaseUser?.uid || (this.isDemoSession ? 'demo' : 'guest');
        this.humanProfile = await deleteUserHumanProfile(
          this.firebaseUser,
          ownerId
        );
        this.showToast('Perfil do usuário limpo.');
        void this.syncRankingEntry();
      },
      onBackToMenu: () => {
        this.activeModal = 'menu';
        this.render();
      },
      onOpenLearn: () => {
        this.profileModal.disposeCameraStream();
        this.learnPreviewLevel = null;
        this.resetAllLearnTracks();
        this.activeModal = 'learn';
        this.render();
      },
      onOpenRanking: () => {
        void this.openRankingModal();
      },
      onOpenShop: () => {
        this.activeModal = 'customize';
        this.shopTab = 'hat';
        this.render();
      },
      onOpenWallet: () => {
        this.profileModal.disposeCameraStream();
        this.activeModal = 'wallet';
        this.render();
      },
      onLinkEmailPassword: async (email, password) => {
        await linkEmailPasswordToCurrentUser(email, password);
        this.activeAuthMethod = this.resolveAuthMethod(this.firebaseUser);
        this.persistWalletAndVaultCloudSafe(true);
        this.showToast('Login por e-mail e senha vinculado à sua conta!');
      },
      onLinkGoogle: async () => {
        await linkGoogleToCurrentUser();
        this.activeAuthMethod = this.resolveAuthMethod(this.firebaseUser);
        this.persistWalletAndVaultCloudSafe(true);
        this.showToast('Conta Google vinculada com sucesso!');
      },
      onRequestRerender: () => {
        if (this.screen === 'game' && this.activeModal === 'profile') {
          this.render();
        }
      },
      onToast: (msg) => this.showToast(msg),
    });
    registerParentalSaveListener((ownerId, cfg) => {
      const currentOwner =
        this.firebaseUser?.uid || (this.isDemoSession ? 'demo' : 'guest');
      if (ownerId === currentOwner) {
        this.parentalConfig = cfg;
      }
      if (this.firebaseUser && ownerId === this.firebaseUser.uid) {
        void saveParentalControlCloud(ownerId, cfg).catch((err) => {
          console.warn('Falha ao sincronizar controle parental na nuvem:', err);
        });
      }
    });
    this.loadScreenPrefs();
    pwaService.subscribe(() => {
      if (
        this.screen === 'login' ||
        this.activeModal === 'menu' ||
        this.activeModal === 'settings' ||
        !pwaService.isOnline
      ) {
        this.render();
      }
    });
    void this.refreshCameraPermissionState();
    this.initLifecycle();
  }

  private ensureEducationBundle(): Promise<typeof import('../services/educationBundle')> {
    if (this.educationBundle) return Promise.resolve(this.educationBundle);
    if (!this.educationBundlePromise) {
      this.educationBundlePromise = import('../services/educationBundle')
        .then((bundle) => {
          this.educationBundle = bundle;
          bundle.initCloudProgressSyncListeners();
          this.learnTracks = bundle.createLearnTrackControllers({
            getOwnerId: () =>
              this.firebaseUser?.uid || (this.isDemoSession ? 'demo' : 'guest'),
            getHumanProfile: () => this.humanProfile,
            getEquipped: () => this.profile.equipped,
            isSoundEnabled: () => this.profile.soundEnabled,
            onToggleSoundMute: () => this.toggleSoundMute(),
            onGrantRewards: (coinsDelta, xpDelta) => {
              this.ensureProfileDefaults();
              this.addRewards(coinsDelta, xpDelta, {
                category: 'education',
                description: 'Lição concluída no Vamos Aprender',
              });
              this.updateStatusBarsDOM();
              void this.persistStats();
            },
            onExitToLearnHub: () => {
              this.activeLearnTrack = 'none';
              this.render();
            },
            onExitToMainMenu: () => {
              this.activeLearnTrack = 'none';
              this.activeModal = 'menu';
              this.render();
            },
            onRequestTrackRerender: (trackId) => {
              if (
                this.screen === 'game' &&
                this.activeModal === 'learn' &&
                this.activeLearnTrack === trackId
              ) {
                this.render();
              }
            },
            onLessonCompleted: ({ trackId, unitId, stars }) => {
              this.recordMissionProgress({ type: 'math_lesson', trackId });
              const allTracks = Object.values(EDUCATION_MODULES_BY_SCHOOLING).flat();
              const foundTrack = allTracks.find((t) => t.id === trackId);
              const trackTitle = foundTrack?.title || trackId;
              const milestone = unitId
                ? `Concluiu ${trackTitle} (${unitId}, ${stars}★)`
                : `Concluiu ${trackTitle} (${stars}★)`;
              this.recordAffectiveMilestone(milestone);
            },
            onToast: (msg) => this.showToast(msg),
          });
          if (this.pendingEducationTrack && this.learnTracks.hasTrack(this.pendingEducationTrack)) {
            this.learnTracks.resetTrack(this.pendingEducationTrack);
            this.activeLearnTrack = this.pendingEducationTrack;
            this.pendingEducationTrack = null;
          }
          if (this.pendingOpenSmartReview) {
            const ownerId =
              this.firebaseUser?.uid || (this.isDemoSession ? 'demo' : 'guest');
            const session = bundle.buildSmartReviewSession({
              ownerId,
              schooling: this.humanProfile.schooling,
            });
            this.smartReviewState = bundle.createInitialSmartReviewState(session);
            this.pendingOpenSmartReview = false;
          }
          return bundle;
        })
        .catch((err) => {
          this.educationBundlePromise = null;
          throw err;
        });
    }
    return this.educationBundlePromise;
  }

  private resetAllLearnTracks(): void {
    this.activeLearnTrack = 'none';
    this.pendingEducationTrack = null;
    this.learnTracks?.resetAll();
  }

  private loadScreenPrefs(): void {
    try {
      const raw = localStorage.getItem(SCREEN_PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ScreenVisibilityPrefs>;
        this.screenPrefs = { ...DEFAULT_SCREEN_PREFS, ...parsed };
      }
    } catch {
      this.screenPrefs = { ...DEFAULT_SCREEN_PREFS };
    }
    syncEasyReadBodyClass(this.screenPrefs.easyReadMode);
  }

  private saveScreenPrefs(): void {
    try {
      localStorage.setItem(SCREEN_PREFS_KEY, JSON.stringify(this.screenPrefs));
    } catch {
      // Ignore storage quota errors
    }
    syncEasyReadBodyClass(this.screenPrefs.easyReadMode);
  }

  private getEffectiveMiauEffect(): MiauVisualEffect {
    if (
      this.activeRoom === 'bathroom' &&
      this.bathFoamPct >= 20 &&
      this.activeMiauEffect === 'none'
    ) {
      return 'bath_foam';
    }
    return this.activeMiauEffect;
  }

  private setTemporaryMiauEffect(
    effect: MiauVisualEffect,
    durationMs = 1700
  ): void {
    if (this.miauEffectTimer !== null) {
      clearTimeout(this.miauEffectTimer);
      this.miauEffectTimer = null;
    }
    this.activeMiauEffect = effect;
    this.updateCharacterSvgDOM();
    if (effect !== 'none' && durationMs > 0) {
      this.miauEffectTimer = window.setTimeout(() => {
        this.miauEffectTimer = null;
        if (this.activeMiauEffect === effect) {
          this.activeMiauEffect = 'none';
          this.updateCharacterSvgDOM();
        }
      }, durationMs);
    }
  }

  private maybeActivateFirstTimeOnboarding(ownerId: string): void {
    if (!hasCompletedOnboarding(ownerId)) {
      this.onboardingActive = true;
      this.onboardingStep = 1;
      this.onboardingStep2Done = false;
    } else {
      this.onboardingActive = false;
    }
  }

  private async refreshCameraPermissionState(): Promise<void> {
    this.cameraPermission = await pwaService.getCameraPermissionState();
    if (this.activeModal === 'settings') {
      this.render();
    }
  }

  private async requestCameraPermissionOnStart(): Promise<void> {
    if (sessionStorage.getItem(CAM_PROMPTED_SESSION_KEY) === '1') return;
    const state = await pwaService.getCameraPermissionState();
    this.cameraPermission = state;
    if (state === 'granted' || state === 'denied' || state === 'unsupported') {
      return;
    }
    sessionStorage.setItem(CAM_PROMPTED_SESSION_KEY, '1');
    const result = await pwaService.requestCameraAuthorization();
    this.cameraPermission = result;
  }

  private loadCachedAuthProfile(uid: string): UserPetProfile | null {
    try {
      const raw = localStorage.getItem(`${AUTH_PROFILE_CACHE_PREFIX}${uid}`);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as UserPetProfile;
      if (!parsed || typeof parsed !== 'object' || !parsed.stats) return null;
      return { ...parsed, ownerId: uid };
    } catch {
      return null;
    }
  }

  private saveCachedAuthProfile(uid: string, profile: UserPetProfile): void {
    if (!uid) return;
    try {
      localStorage.setItem(
        `${AUTH_PROFILE_CACHE_PREFIX}${uid}`,
        JSON.stringify(profile)
      );
    } catch {
      // Ignore storage quota errors
    }
  }

  private loadCachedAuthMessages(uid: string): ChatMessage[] | null {
    try {
      const raw = localStorage.getItem(`${AUTH_MSGS_CACHE_PREFIX}${uid}`);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as ChatMessage[]) : null;
    } catch {
      return null;
    }
  }

  private saveCachedAuthMessages(uid: string, msgs: ChatMessage[]): void {
    if (!uid) return;
    try {
      const recent = msgs.slice(-30).map((m) =>
        m.audioDataUrl ? { ...m, audioDataUrl: undefined } : m
      );
      localStorage.setItem(
        `${AUTH_MSGS_CACHE_PREFIX}${uid}`,
        JSON.stringify(recent)
      );
    } catch {
      // Ignore storage quota errors
    }
  }

  private initLifecycle(): void {
    this.render();
    let preloaderFinished = false;
    let authResolved = false;

    const tryAdvanceFromPreloader = () => {
      if (!preloaderFinished || !authResolved) return;
      this.screen = this.firebaseUser || this.isDemoSession ? 'game' : 'login';
      this.render();
    };

    const interval = window.setInterval(() => {
      const step = authResolved ? 20 : 6;
      const cap = authResolved ? 100 : 88;
      this.preloaderProgress = Math.min(cap, this.preloaderProgress + step);
      updatePreloaderProgressDom(this.root, this.preloaderProgress);
      if (this.preloaderProgress >= 100 && authResolved) {
        clearInterval(interval);
        window.setTimeout(() => {
          preloaderFinished = true;
          tryAdvanceFromPreloader();
        }, 70);
      }
    }, 30);

    const applyMessagesAndGreeting = (uid: string, msgs: ChatMessage[]) => {
      this.messages =
        msgs.length > 0
          ? msgs
          : [
              {
                id: 'welcome',
                ownerId: uid,
                sender: 'miau',
                meowPrefix: INITIAL_GREETING.meowPrefix,
                text: INITIAL_GREETING.text,
                mood: 'playful',
                createdAtMs: Date.now(),
              },
            ];
      const lastMiau = [...this.messages]
        .reverse()
        .find((m) => m.sender === 'miau');
      if (lastMiau) {
        this.currentSpeech = {
          meowPrefix: lastMiau.meowPrefix || 'Miau!',
          text: lastMiau.text,
        };
        this.mood = lastMiau.mood;
      }
    };

    const syncAuthenticatedUserFromCloud = async (
      user: User,
      startedFromCache: boolean,
      syncInteractionBaseline: number,
      notifyToastOnComplete = false
    ) => {
      this.walletSyncing = true;
      if (this.screen === 'game' && this.activeModal === 'wallet') {
        this.render();
      }
      try {
        const [
          cloudProfileRes,
          msgs,
          humanProf,
          cloudParental,
          cloudMemory,
          remoteRanking,
          cloudMatchHistory,
          cloudRankingRewards,
          cloudWalletSummary,
          cloudCoinLedger,
          cloudProgressionLog,
          emailVault,
        ] = await Promise.all([
          loadOrCreatePetProfileWithMeta(user),
          loadMessages(user.uid),
          loadUserHumanProfile(user, user.uid),
          loadParentalControlCloud(user.uid).catch((err) => {
            console.warn('Falha ao carregar controle parental da nuvem:', err);
            return null;
          }),
          loadAffectiveMemoryCloud(user.uid).catch((err) => {
            console.warn('Falha ao carregar memória afetiva da nuvem:', err);
            return null;
          }),
          loadUserRankingEntryCloud(user.uid).catch(() => null),
          loadMatchHistoryCloud(user.uid).catch((err) => {
            console.warn('Falha ao carregar histórico de partidas da nuvem:', err);
            return [] as GameMatchHistoryItem[];
          }),
          loadRankingRewardsCloud(user.uid).catch((err) => {
            console.warn('Falha ao carregar prêmios de ranking da nuvem:', err);
            return null;
          }),
          loadWalletSummaryCloud(user.uid).catch((err) => {
            console.warn('Falha ao carregar carteira da nuvem:', err);
            return null;
          }),
          loadCoinLedgerCloud(user.uid).catch((err) => {
            console.warn('Falha ao carregar extrato de moedas da nuvem:', err);
            return [] as CoinLedgerEntry[];
          }),
          loadProgressionLogCloud(user.uid).catch((err) => {
            console.warn('Falha ao carregar linha do tempo da nuvem:', err);
            return [] as ProgressionLogEntry[];
          }),
          user.email
            ? loadAccountEmailVaultCloud(user.email).catch((err) => {
                console.warn('Falha ao consultar cofre da conta por e-mail:', err);
                return null;
              })
            : Promise.resolve(null),
        ]);

        if (this.firebaseUser?.uid !== user.uid || this.isDemoSession) return;

        let effectiveHumanProf = humanProf;
        if (this.pendingRegistrationFullName) {
          const pendingName = this.pendingRegistrationFullName;
          this.pendingRegistrationFullName = '';
          if (!effectiveHumanProf.fullName) {
            effectiveHumanProf = await saveUserHumanProfile(user, {
              ...effectiveHumanProf,
              ownerId: user.uid,
              fullName: pendingName,
            }).catch(() => ({
              ...effectiveHumanProf,
              fullName: pendingName,
            }));
          }
        }
        this.humanProfile = effectiveHumanProf;

        const { profile: cloudProfile, isNewDoc: cloudIsNewDoc } = cloudProfileRes;
        const cachedProfile = this.loadCachedAuthProfile(user.uid);
        const demoAlreadyMigrated = this.isDemoMigratedForUser(user.uid);
        let demoProfile: UserPetProfile | null = null;
        let demoMatchHistory: GameMatchHistoryItem[] = [];
        if (!demoAlreadyMigrated) {
          try {
            const rawDemo = localStorage.getItem(LOCAL_DEMO_KEY);
            if (rawDemo) {
              demoProfile = JSON.parse(rawDemo) as UserPetProfile;
            }
          } catch {
            demoProfile = null;
          }
          try {
            const rawDemoHist = localStorage.getItem(`${LOCAL_MATCH_HISTORY_PREFIX}demo`);
            if (rawDemoHist) {
              const parsed = JSON.parse(rawDemoHist);
              if (Array.isArray(parsed)) {
                demoMatchHistory = parsed as GameMatchHistoryItem[];
              }
            }
          } catch {
            demoMatchHistory = [];
          }
        }

        const localMatchHistory = this.loadGameMatchHistoryForOwner(user.uid);
        const mergedMatchHistory = mergeMatchHistoryLists([
          localMatchHistory,
          cloudMatchHistory,
          demoMatchHistory,
        ]);
        this.saveGameMatchHistoryForOwner(user.uid, mergedMatchHistory);

        // Backfill missing matchHistory items to Firestore for cross-platform parity
        const cloudMatchIds = new Set(cloudMatchHistory.map((m) => m.id));
        const missingCloudMatches = mergedMatchHistory.filter(
          (m) => !cloudMatchIds.has(m.id)
        );
        if (missingCloudMatches.length > 0) {
          void Promise.all(
            missingCloudMatches
              .slice(0, 15)
              .map((item) =>
                saveMatchHistoryItemCloud(user.uid, item).catch(() => undefined)
              )
          );
        }

        const userInteractedDuringSync =
          startedFromCache &&
          this.lastUserInteractionAt > syncInteractionBaseline;
        const pendingCoinDelta = this.getPendingCoinDelta(user.uid);

        const reconciled = reconcileAuthenticatedProfile({
          uid: user.uid,
          cloudProfile,
          cloudIsNewDoc,
          cachedProfile,
          demoProfile,
          demoAlreadyMigrated,
          remoteRanking,
          emailVault,
          mergedMatchHistory,
          pendingUnsyncedCoinDelta: pendingCoinDelta,
          userInteractedDuringSync,
          liveProfile: startedFromCache ? this.profile : null,
        });

        this.profile = reconciled.profile;
        if (reconciled.migratedDemo) {
          this.markDemoMigratedForUser(user.uid);
        }
        this.ensureProfileDefaults();

        const authMethod = this.resolveAuthMethod(user);
        this.activeAuthMethod = authMethod;
        const platform = this.getActivePlatform();
        const currentEntryForWallet = this.buildCurrentRankingEntry();
        const poolForWallet = this.buildCombinedRankingPool(
          remoteRanking ? [remoteRanking] : undefined
        );
        const positionsForWallet = computeAllCategoryPositions(
          poolForWallet,
          currentEntryForWallet.id
        );

        const localWallet = loadWalletSummaryLocal(user.uid);
        const localLedger = loadCoinLedgerLocal(user.uid);
        const walletRes = reconcileWalletAndLedgers({
          ownerId: user.uid,
          localSummary: localWallet,
          cloudSummary: cloudWalletSummary,
          localLedger,
          cloudLedger: cloudCoinLedger,
          profileCoins: this.profile.coins,
          profileLevel: this.profile.level,
          profileXp: this.profile.xp,
          totalScore: currentEntryForWallet.totalScore,
          bestStage: currentEntryForWallet.bestStage,
          overallRank: positionsForWallet.all.rank ?? 0,
          playerName: this.getPlayerDisplayName(),
          email: user.email || '',
          platform,
          authMethod,
        });

        this.profile.coins = walletRes.reconciledCoins;
        this.coinLedger = saveCoinLedgerLocal(user.uid, walletRes.mergedLedger);
        this.walletSummary = saveWalletSummaryLocal(user.uid, walletRes.summary);

        const localProgression = loadProgressionLogLocal(user.uid);
        const mergedProgression = mergeProgressionLogs(user.uid, [
          localProgression,
          cloudProgressionLog,
        ]);
        this.progressionLog = saveProgressionLogLocal(user.uid, mergedProgression);

        // Backfill missing local ledger and progression entries to Firestore
        if (walletRes.unsyncedLocalEntries.length > 0) {
          void Promise.all(
            walletRes.unsyncedLocalEntries
              .slice(0, 15)
              .map((entry) =>
                saveCoinLedgerEntryCloud(user.uid, entry).catch(() => undefined)
              )
          );
        }
        const cloudProgIds = new Set(cloudProgressionLog.map((p) => p.id));
        const missingProgression = mergedProgression.filter(
          (p) => !cloudProgIds.has(p.id)
        );
        if (missingProgression.length > 0) {
          void Promise.all(
            missingProgression
              .slice(0, 12)
              .map((entry) =>
                saveProgressionLogEntryCloud(user.uid, entry).catch(() => undefined)
              )
          );
        }

        this.lastCloudSyncedCoins = cloudProfile.coins;
        this.saveCachedAuthProfile(user.uid, this.profile);
        soundService.setEnabled(this.profile.soundEnabled);

        const localRewards = loadRankingRewardsLocal(user.uid);
        this.rankingRewards = saveRankingRewardsLocal(
          mergeRankingRewardsStates(user.uid, localRewards, cloudRankingRewards)
        );

        const coinsAdjustedByWallet =
          walletRes.reconciledCoins !== cloudProfile.coins;
        if (reconciled.shouldPersistToCloud || coinsAdjustedByWallet) {
          try {
            await saveStatsProgress(user.uid, this.profile);
            this.lastCloudSyncedCoins = this.profile.coins;
            this.clearPendingCoinDelta(user.uid);
          } catch (err) {
            console.warn('Falha ao persistir progresso recuperado no Firestore:', err);
          }
        } else if (pendingCoinDelta !== 0) {
          this.clearPendingCoinDelta(user.uid);
        }

        this.cloudSyncCompletedForUid = user.uid;
        this.lastWalletSyncAtMs = Date.now();
        this.persistWalletAndVaultCloudSafe(true);

        const localParental = loadParentalControlConfig(user.uid);
        const mergedParental = mergeParentalControlConfigs(
          localParental,
          cloudParental
        );
        this.parentalConfig = saveParentalControlConfig(mergedParental, {
          notifyListener: false,
        });
        if (
          !cloudParental ||
          (localParental.updatedAtMs || 0) > (cloudParental.updatedAtMs || 0)
        ) {
          void saveParentalControlCloud(user.uid, this.parentalConfig).catch(
            (err) => {
              console.warn(
                'Falha ao enviar controle parental inicial para a nuvem:',
                err
              );
            }
          );
        }

        const localMemory = loadAffectiveMemoryLocal(user.uid);
        const mergedMemory = mergeAffectiveMemories(localMemory, cloudMemory);
        const { memory: timedMemory } = recordMemoryActivityTime(
          mergedMemory,
          new Date(),
          this.activeRoom
        );
        this.affectiveMemory = saveAffectiveMemoryLocal(timedMemory);
        this.persistAffectiveMemoryCloudSafe();

        if (!userInteractedDuringSync || this.messages.length === 0) {
          applyMessagesAndGreeting(user.uid, msgs);
          this.saveCachedAuthMessages(user.uid, this.messages);
        } else if (msgs.length > 0) {
          this.saveCachedAuthMessages(user.uid, msgs);
        }

        if (reconciled.shouldSyncRanking) {
          void this.syncRankingEntry();
        }
        void this.refreshRankingsAndEvaluateTop3();

        this.syncXR();
        window.setTimeout(() => {
          if (this.firebaseUser?.uid !== user.uid || this.isDemoSession) return;
          void this.ensureEducationBundle()
            .then((bundle) => bundle.hydrateUserCloudProgress(user.uid))
            .then(() => {
              if (
                this.screen === 'game' &&
                (this.activeModal === 'progress_report' ||
                  this.activeModal === 'learn' ||
                  this.activeModal === 'routine' ||
                  this.activeModal === 'parental')
              ) {
                this.render();
              }
            })
            .catch(() => {});
        }, 2200);
        void pushNotificationService
          .initializeRuntime(user.uid, this.profile.petName, {
            hunger: this.profile.stats.hunger,
            hygiene: this.profile.stats.hygiene,
            sleep: this.profile.stats.sleep,
            isSleeping: this.isSleeping,
          })
          .then(() => {
            const urlAct = pushNotificationService.consumeInitialUrlAction();
            if (urlAct) this.handleNotificationDeepLink(urlAct);
          });

        if (notifyToastOnComplete) {
          this.showToast('Carteira, moedas e ranking sincronizados com a nuvem!');
        }

        if (startedFromCache && this.screen === 'game') {
          if (this.activeModal === 'none') {
            this.updateStatusBarsDOM();
            this.updateCharacterSvgDOM();
            if (!userInteractedDuringSync) {
              this.updateSpeechDOM();
            }
          } else if (
            this.activeModal === 'menu' ||
            this.activeModal === 'profile' ||
            this.activeModal === 'ranking' ||
            this.activeModal === 'wallet' ||
            this.activeModal === 'learn' ||
            this.activeModal === 'parental' ||
            this.activeModal === 'customize'
          ) {
            this.render();
          }
        }
      } catch (err) {
        console.error('Erro ao carregar perfil no Firestore:', err);
        if (!startedFromCache) {
          this.humanProfile = await loadUserHumanProfile(null, user.uid);
          this.parentalConfig = loadParentalControlConfig(user.uid);
          this.rankingRewards = loadRankingRewardsLocal(user.uid);
          this.coinLedger = loadCoinLedgerLocal(user.uid);
          this.progressionLog = loadProgressionLogLocal(user.uid);
          this.walletSummary =
            loadWalletSummaryLocal(user.uid) || normalizeWalletSummary(user.uid);
          this.showToast('Conectado! Usando cache local enquanto sincroniza.');
        }
      } finally {
        this.walletSyncing = false;
        if (this.screen === 'game' && this.activeModal === 'wallet') {
          this.render();
        }
      }
    };

    this.triggerCloudResyncNow = async (showToast = false) => {
      const user = this.firebaseUser;
      if (!user || this.isDemoSession) return;
      await syncAuthenticatedUserFromCloud(
        user,
        true,
        this.lastUserInteractionAt,
        showToast
      );
    };

    subscribeAuth(async (user) => {
      this.firebaseUser = user;
      if (user) {
        this.isDemoSession = false;
        this.cloudSyncCompletedForUid = null;
        this.alertedLowNeeds.clear();
        this.lastNeedAlertAt = 0;

        const cachedProfile = this.loadCachedAuthProfile(user.uid);
        if (cachedProfile) {
          // Instant boot from local cache while Firestore syncs in parallel
          this.profile = cachedProfile;
          this.lastCloudSyncedCoins = cachedProfile.coins;
          this.rankingRewards = loadRankingRewardsLocal(user.uid);
          this.coinLedger = loadCoinLedgerLocal(user.uid);
          this.progressionLog = loadProgressionLogLocal(user.uid);
          this.walletSummary =
            loadWalletSummaryLocal(user.uid) ||
            normalizeWalletSummary(user.uid, {
              ownerId: user.uid,
              email: user.email || '',
              currentCoins: cachedProfile.coins,
              level: cachedProfile.level,
              xp: cachedProfile.xp,
            });
          this.ensureProfileDefaults();
          soundService.setEnabled(this.profile.soundEnabled);
          this.humanProfile = await loadUserHumanProfile(null, user.uid);
          this.parentalConfig = loadParentalControlConfig(user.uid);
          const localMem = loadAffectiveMemoryLocal(user.uid);
          this.affectiveMemory = recordMemoryActivityTime(
            localMem,
            new Date(),
            this.activeRoom
          ).memory;
          const cachedMsgs = this.loadCachedAuthMessages(user.uid) || [];
          applyMessagesAndGreeting(user.uid, cachedMsgs);
          this.syncXR();
          const syncBaseline = this.lastUserInteractionAt;
          void syncAuthenticatedUserFromCloud(user, true, syncBaseline);
        } else {
          await syncAuthenticatedUserFromCloud(
            user,
            false,
            this.lastUserInteractionAt
          );
        }

        if (this.screen === 'login') {
          this.maybeActivateFirstTimeOnboarding(user.uid);
          this.screen = 'game';
          this.render();
          void this.requestCameraPermissionOnStart();
        } else if (
          this.screen === 'game' &&
          (this.activeModal === 'menu' ||
            this.activeModal === 'profile' ||
            this.activeModal === 'ranking' ||
            this.activeModal === 'wallet' ||
            this.activeModal === 'learn' ||
            this.activeModal === 'parental')
        ) {
          this.render();
        }
      } else if (!this.isDemoSession) {
        this.profileModal.disposeCameraStream();
        this.cloudSyncCompletedForUid = null;
        this.humanProfile = createEmptyHumanProfile('guest');
        this.parentalConfig = loadParentalControlConfig('guest');
        this.affectiveMemory = createEmptyAffectiveMemory('guest');
        this.rankingRewards = createEmptyRankingRewardsState('guest');
        this.coinLedger = [];
        this.progressionLog = [];
        this.walletSummary = normalizeWalletSummary('guest');
        this.lastWalletSyncAtMs = null;
        this.lastCloudSyncedCoins = null;
        this.leaderboard = [];
        this.learnPreviewLevel = null;
        this.syncModularServicesOwner('guest');
        if (preloaderFinished) {
          this.screen = 'login';
          this.render();
        }
      }
      authResolved = true;
      const wasPreloader = this.screen === 'preloader';
      if (user) {
        this.syncModularServicesOwner(user.uid);
      }
      if (user && wasPreloader) {
        this.maybeActivateFirstTimeOnboarding(user.uid);
      }
      tryAdvanceFromPreloader();
      if (wasPreloader && this.screen === 'game') {
        void this.requestCameraPermissionOnStart();
      }
    });

    this.decayTimer = window.setInterval(() => {
      if (this.screen !== 'game') return;
      if (this.isSleeping) return;
      this.ensureProfileDefaults();
      this.decayTickCount += 1;
      // Ritmo organizado e realista: Fome a cada ciclo (~35s), Sono/Diversão a cada 2 ciclos (~70s), Banho/Higiene a cada 3 ciclos (~105s)
      this.profile.stats.hunger = Math.max(5, this.profile.stats.hunger - 1);
      if (this.decayTickCount % 3 === 0) {
        this.profile.stats.hygiene = Math.max(8, this.profile.stats.hygiene - 1);
      }
      if (this.decayTickCount % 2 === 0) {
        this.profile.stats.fun = Math.max(5, this.profile.stats.fun - 1);
        this.profile.stats.sleep = Math.max(5, this.profile.stats.sleep - 1);
      }
      const anyLow =
        this.profile.stats.hunger < 30 ||
        this.profile.stats.hygiene < 30 ||
        this.profile.stats.fun < 30 ||
        this.profile.stats.sleep < 30;
      if (anyLow || this.decayTickCount % 2 === 0) {
        this.profile.stats.happiness = Math.max(
          5,
          this.profile.stats.happiness - (anyLow ? 2 : 1)
        );
      }
      this.updateStatusBarsDOM();
      if (
        !this.firebaseUser ||
        this.cloudSyncCompletedForUid === this.firebaseUser.uid
      ) {
        void this.persistStats();
      }
      const ownerId =
        this.firebaseUser?.uid || (this.isDemoSession ? 'demo' : 'guest');
      void pushNotificationService
        .evaluateAndNotifyLowNeeds({
          ownerId,
          petName: this.profile.petName,
          stats: {
            hunger: this.profile.stats.hunger,
            hygiene: this.profile.stats.hygiene,
            sleep: this.profile.stats.sleep,
            isSleeping: this.isSleeping,
          },
          soundEnabled: this.profile.soundEnabled,
        })
        .then((alertedNeed) => {
          if (
            alertedNeed &&
            pushNotificationService.getPermission() !== 'granted'
          ) {
            const label =
              alertedNeed === 'hunger'
                ? 'com muita fome 🐟'
                : alertedNeed === 'hygiene'
                  ? 'precisando de banho 🛁'
                  : 'com muito sono 🌙';
            this.showToast(`${this.profile.petName} está ${label}!`);
          }
        });
    }, 35000);

    this.proactiveTimer = window.setInterval(() => {
      this.evaluateProactiveInteraction();
    }, 5000);

    this.screenTimeTimer = window.setInterval(() => {
      if (this.screen !== 'game' || document.hidden) return;
      const ownerId =
        this.firebaseUser?.uid || (this.isDemoSession ? 'demo' : 'guest');
      const wasLocked = getScreenLimitStatus(this.parentalConfig).locked;
      const res = recordActiveSeconds(ownerId, 30);
      this.parentalConfig = res.config;
      const nowLocked = getScreenLimitStatus(this.parentalConfig).locked;
      if (!wasLocked && nowLocked && this.activeModal !== 'parental') {
        this.parentalScreenLockChallenge = generateAdultMathChallenge();
        this.parentalScreenLockError = '';
        this.render();
      }
    }, 30000);

    this.agendaCheckTimer = window.setInterval(() => {
      this.checkDueAgendaAlarms();
    }, 10000);
  }

  private getCurrentOwnerId(): string {
    return this.firebaseUser?.uid || (this.isDemoSession ? 'demo' : 'guest');
  }

  private syncModularServicesOwner(explicitOwnerId?: string): void {
    const ownerId = explicitOwnerId || this.getCurrentOwnerId();
    spotifyMusicService.setOwner(ownerId);
    agendaAlarmService.setOwner(ownerId);
  }

  private checkDueAgendaAlarms(): void {
    if (this.screen !== 'game' || this.activeTriggeredAlarm) return;
    agendaAlarmService.setOwner(this.getCurrentOwnerId());
    const due = agendaAlarmService.evaluateDueAlarm(new Date());
    if (due) {
      this.triggerAgendaAlarm(due);
    }
  }

  private triggerAgendaAlarm(alarm: AgendaAlarmItem): void {
    this.activeTriggeredAlarm = alarm;
    const petName = (this.profile.petName || 'Miau').trim() || 'Miau';
    const message = buildFriendlyAlarmCareMessage(alarm, petName);
    const meta = ALARM_CATEGORY_META[alarm.category];

    if (this.profile.soundEnabled && soundService.enabled) {
      if (alarm.soundType === 'soft_tone') {
        soundService.playAlarmTone();
      } else if (alarm.soundType === 'meow') {
        soundService.playMeow(1.08);
      } else {
        void miauSpeechService.speakPhrase('Miau!', message, {
          withLeadingMeow: true,
        });
      }
    }

    if (
      typeof Notification !== 'undefined' &&
      Notification.permission === 'granted'
    ) {
      const title = `${meta.emoji} ${alarm.title} (${alarm.time})`;
      if (typeof navigator !== 'undefined' && navigator.serviceWorker?.ready) {
        void navigator.serviceWorker.ready
          .then((reg) =>
            reg.showNotification(title, {
              body: message,
              tag: `miau-agenda-${alarm.id}`,
            })
          )
          .catch(() => {
            try {
              new Notification(title, { body: message });
            } catch {
              // Ignore browser notification errors
            }
          });
      } else {
        try {
          new Notification(title, { body: message });
        } catch {
          // Ignore browser notification errors
        }
      }
    }

    this.render();
  }

  private getPeriodGreetingStorageKey(): string {
    const ownerId =
      this.firebaseUser?.uid || (this.isDemoSession ? 'demo' : 'guest');
    return `${PERIOD_GREETINGS_STORAGE_PREFIX}${ownerId}`;
  }

  private hasSentPeriodGreetingToday(
    dateKey: string,
    period: DailyGreetingBucket
  ): boolean {
    try {
      const raw = localStorage.getItem(this.getPeriodGreetingStorageKey());
      if (!raw) return false;
      const parsed = JSON.parse(raw) as {
        dateKey?: string;
        sent?: Partial<Record<DailyGreetingBucket, boolean>>;
      };
      if (parsed.dateKey !== dateKey) return false;
      return Boolean(parsed.sent?.[period]);
    } catch {
      return false;
    }
  }

  private markPeriodGreetingSentToday(
    dateKey: string,
    period: DailyGreetingBucket
  ): void {
    try {
      const key = this.getPeriodGreetingStorageKey();
      let sent: Partial<Record<DailyGreetingBucket, boolean>> = {};
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          dateKey?: string;
          sent?: Partial<Record<DailyGreetingBucket, boolean>>;
        };
        if (parsed.dateKey === dateKey && parsed.sent) {
          sent = { ...parsed.sent };
        }
      }
      sent[period] = true;
      localStorage.setItem(key, JSON.stringify({ dateKey, sent }));
    } catch {
      // Ignore storage quota errors
    }
  }

  private refreshNeedAlertHysteresis(): void {
    if (this.profile.stats.hunger >= 45) this.alertedLowNeeds.delete('hunger');
    if (this.profile.stats.sleep >= 45) this.alertedLowNeeds.delete('sleep');
    if (this.profile.stats.hygiene >= 45) this.alertedLowNeeds.delete('hygiene');
  }

  private evaluateProactiveInteraction(): void {
    if (this.screen === 'game') {
      this.ensureProfileDefaults();
      this.refreshNeedAlertHysteresis();
    }

    if (
      this.screen !== 'game' ||
      this.activeModal !== 'none' ||
      this.isSleeping ||
      this.isCleaningMode ||
      this.isThinking ||
      this.isSpeaking ||
      this.isRecordingMic ||
      this.liveSession
    ) {
      return;
    }
    const activeEl = document.activeElement as HTMLElement | null;
    if (activeEl?.id === 'quick-chat-input') return;

    const now = Date.now();
    const dateKey = getTodayDateKey();
    const period = getDailyGreetingBucket(new Date().getHours());

    // 1. Mensagem padrão de manhã, tarde e noite (apenas 1 vez por período por dia)
    if (!this.hasSentPeriodGreetingToday(dateKey, period)) {
      if (
        now - this.lastUserInteractionAt >= 3500 &&
        now - this.lastProactivePromptAt >= 5000
      ) {
        this.markPeriodGreetingSentToday(dateKey, period);
        const snapshot = buildConversationContextSnapshot(this.humanProfile);
        const greeting = buildPeriodGreeting(
          snapshot,
          this.profile.petName,
          period
        );
        const particle =
          period === 'manhã' ? '☀️' : period === 'tarde' ? '🌤️' : '🌙';
        this.deliverProactiveSpeech(greeting, particle);
      }
      return;
    }

    // 2. Avisar apenas quando estiver com fome, sono ou sujo (com intervalo calmo, sem incomodar)
    if (
      now - this.lastUserInteractionAt < 25000 ||
      now - this.lastProactivePromptAt < 60000 ||
      now - this.lastNeedAlertAt < 180000
    ) {
      return;
    }

    const lowNeedOrder: Array<'hunger' | 'sleep' | 'hygiene'> = [
      'hunger',
      'sleep',
      'hygiene',
    ];
    const pendingNeed = lowNeedOrder.find(
      (need) =>
        this.profile.stats[need] < 30 && !this.alertedLowNeeds.has(need)
    );
    if (!pendingNeed) return;

    this.alertedLowNeeds.add(pendingNeed);
    this.lastNeedAlertAt = now;
    const snapshot = buildConversationContextSnapshot(this.humanProfile);
    const alert = buildLowNeedAlert(
      pendingNeed,
      snapshot,
      this.profile.petName
    );
    const particle =
      pendingNeed === 'hunger' ? '🐟' : pendingNeed === 'sleep' ? '💤' : '🫧';
    this.deliverProactiveSpeech(alert, particle);
  }

  private deliverProactiveSpeech(
    payload: { meowPrefix: string; text: string; mood: MiauMood },
    particle: string
  ): void {
    this.ensureProfileDefaults();
    this.lastProactivePromptAt = Date.now();
    this.currentSpeech = {
      meowPrefix: payload.meowPrefix,
      text: payload.text,
    };
    this.mood = payload.mood;
    this.updateSpeechDOM();
    this.updateCharacterSvgDOM();
    this.triggerMiauReaction('bounce');
    this.spawnFloatingParticle(particle);
    if (this.hasUserGesture && this.profile.soundEnabled) {
      void this.speakCurrentCaption({
        withLeadingMeow: false,
        pitchMultiplier: 1.05,
      });
    }
  }

  private syncXR(): void {
    this.xrBridge?.syncState(
      this.profile.stats,
      this.profile.equipped,
      `${this.currentSpeech.meowPrefix} ${this.currentSpeech.text}`.trim(),
      this.isSleeping,
      this.profile.petName
    );
  }

  public notifyStatus(msg: string): void {
    this.showToast(msg);
  }

  private showToast(msg: string): void {
    this.toastMessage = msg;
    const el = this.root.querySelector('#miau-toast') as HTMLElement | null;
    if (el) {
      el.textContent = msg;
      el.classList.remove('opacity-0', 'pointer-events-none');
      el.classList.add('opacity-100');
    }
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastMessage = '';
      if (el) {
        el.classList.add('opacity-0', 'pointer-events-none');
        el.classList.remove('opacity-100');
      }
    }, 3200);
  }

  private ensureProfileDefaults(): void {
    const defaults = createDefaultProfile(this.profile.ownerId || 'guest');
    if (typeof this.profile.stats.happiness !== 'number') {
      this.profile.stats.happiness = defaults.stats.happiness;
    }
    if (!Array.isArray(this.profile.unlockedAchievements)) {
      this.profile.unlockedAchievements = [];
    }
    this.profile.progress = {
      ...defaults.progress,
      ...(this.profile.progress || {}),
    };
    const defaultRecords = createDefaultGameRecords();
    const currentRecords = this.profile.gameRecords || defaultRecords;
    this.profile.gameRecords = {
      fish: { ...defaultRecords.fish, ...(currentRecords.fish || {}) },
      memory: { ...defaultRecords.memory, ...(currentRecords.memory || {}) },
      escape: { ...defaultRecords.escape, ...(currentRecords.escape || {}) },
      galaxy: { ...defaultRecords.galaxy, ...(currentRecords.galaxy || {}) },
      pacmiau: { ...defaultRecords.pacmiau, ...(currentRecords.pacmiau || {}) },
      maze: { ...defaultRecords.maze, ...(currentRecords.maze || {}) },
    };
    const todayKey = getTodayDateKey();
    if (
      !this.profile.dailyRoutine ||
      this.profile.dailyRoutine.dateKey !== todayKey ||
      !Array.isArray(this.profile.dailyRoutine.completedSlots)
    ) {
      this.profile.dailyRoutine = {
        dateKey: todayKey,
        completedSlots: [],
      };
    }
  }

  private isSlotInWindow(slot: RoutineSlotDef, now = new Date()): boolean {
    const nowMins = now.getHours() * 60 + now.getMinutes();
    const targetMins = slot.targetHour * 60 + slot.targetMinute;
    const rawDiff = Math.abs(nowMins - targetMins);
    const circularDiff = Math.min(rawDiff, 1440 - rawDiff);
    return circularDiff <= slot.windowMinutes;
  }

  private getActiveWindowSlots(): RoutineSlotDef[] {
    this.ensureProfileDefaults();
    const completed = this.profile.dailyRoutine?.completedSlots || [];
    const now = new Date();
    return ROUTINE_SCHEDULE.filter(
      (slot) => !completed.includes(slot.id) && this.isSlotInWindow(slot, now)
    );
  }

  private claimRoutineSlot(category: RoutineCategory): RoutineSlotDef | null {
    this.ensureProfileDefaults();
    const routine = this.profile.dailyRoutine!;
    const now = new Date();
    const slot = ROUTINE_SCHEDULE.find(
      (s) =>
        s.category === category &&
        !routine.completedSlots.includes(s.id) &&
        this.isSlotInWindow(s, now)
    );
    if (!slot) return null;
    routine.completedSlots.push(slot.id);
    this.addRewards(slot.bonusCoins, slot.bonusXp, {
      category: 'routine',
      description: `Rotina diária: ${slot.label}`,
    });
    soundService.playCoin();
    hapticService.coin();
    this.spawnFloatingParticle('⏰');
    this.showToast(
      `⏰ Rotina no horário! ${slot.label} (+${slot.bonusCoins} moedas)`
    );
    return slot;
  }

  private getPlayerDisplayName(): string {
    const raw =
      this.humanProfile.fullName.trim() ||
      this.firebaseUser?.displayName ||
      this.firebaseUser?.email?.split('@')[0] ||
      'Jogador Local';
    return raw.slice(0, 36);
  }

  private getPendingCoinDelta(uid: string): number {
    try {
      const raw = localStorage.getItem(`${PENDING_COINS_DELTA_PREFIX}${uid}`);
      if (!raw) return 0;
      const val = Number(raw);
      return Number.isFinite(val) ? Math.max(0, Math.round(val)) : 0;
    } catch {
      return 0;
    }
  }

  private setPendingCoinDelta(uid: string, delta: number): void {
    if (!uid) return;
    try {
      const safe = Math.max(0, Math.round(delta));
      if (safe === 0) {
        localStorage.removeItem(`${PENDING_COINS_DELTA_PREFIX}${uid}`);
      } else {
        localStorage.setItem(`${PENDING_COINS_DELTA_PREFIX}${uid}`, String(safe));
      }
    } catch {
      // Ignore storage errors
    }
  }

  private clearPendingCoinDelta(uid: string): void {
    if (!uid) return;
    try {
      localStorage.removeItem(`${PENDING_COINS_DELTA_PREFIX}${uid}`);
    } catch {
      // Ignore storage errors
    }
  }

  private isDemoMigratedForUser(uid: string): boolean {
    if (!uid) return true;
    try {
      return localStorage.getItem(`${DEMO_MIGRATED_PREFIX}${uid}`) === '1';
    } catch {
      return false;
    }
  }

  private markDemoMigratedForUser(uid: string): void {
    if (!uid) return;
    try {
      localStorage.setItem(`${DEMO_MIGRATED_PREFIX}${uid}`, '1');
    } catch {
      // Ignore storage errors
    }
  }

  private getMatchHistoryStorageKey(explicitOwnerId?: string): string {
    const ownerId =
      explicitOwnerId ||
      this.firebaseUser?.uid ||
      (this.isDemoSession ? 'demo' : 'local_player');
    return `${LOCAL_MATCH_HISTORY_PREFIX}${ownerId}`;
  }

  private loadGameMatchHistoryForOwner(ownerId: string): GameMatchHistoryItem[] {
    try {
      const raw = localStorage.getItem(this.getMatchHistoryStorageKey(ownerId));
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as GameMatchHistoryItem[]) : [];
    } catch {
      return [];
    }
  }

  private saveGameMatchHistoryForOwner(
    ownerId: string,
    items: GameMatchHistoryItem[]
  ): void {
    try {
      localStorage.setItem(
        this.getMatchHistoryStorageKey(ownerId),
        JSON.stringify(items.slice(0, 30))
      );
    } catch {
      // ignore storage quota errors
    }
  }

  private loadGameMatchHistory(): GameMatchHistoryItem[] {
    const ownerId =
      this.firebaseUser?.uid || (this.isDemoSession ? 'demo' : 'local_player');
    return this.loadGameMatchHistoryForOwner(ownerId);
  }

  private appendGameMatchHistory(
    res: MiniGameResult,
    coinsEarned: number
  ): void {
    const ownerId =
      this.firebaseUser?.uid || (this.isDemoSession ? 'demo' : 'local_player');
    const item: GameMatchHistoryItem = {
      id: `match_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      gameId: res.gameId,
      gameName: res.gameName,
      score: res.score,
      stageReached: res.stageReached || 1,
      durationSec: res.durationSec,
      coinsEarned,
      performanceTier: res.performanceTier,
      playedAtMs: Date.now(),
    };
    try {
      const prev = this.loadGameMatchHistoryForOwner(ownerId);
      const next = mergeMatchHistoryLists([[item], prev], 30);
      this.saveGameMatchHistoryForOwner(ownerId, next);
    } catch {
      // ignore storage quota errors
    }
    if (this.firebaseUser && !this.isDemoSession) {
      void saveMatchHistoryItemCloud(this.firebaseUser.uid, item).catch((err) => {
        console.warn('Falha ao salvar partida no Firestore:', err);
      });
    }
  }

  private loadLocalSavedRankings(): RankingEntry[] {
    try {
      const raw = localStorage.getItem(LOCAL_RANKING_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as RankingEntry[]) : [];
    } catch {
      return [];
    }
  }

  private buildCombinedRankingPool(remote?: RankingEntry[]): RankingEntry[] {
    const currentEntry = this.buildCurrentRankingEntry();
    const localSaved = this.loadLocalSavedRankings();
    return mergeRankingEntriesMonotonic(
      [
        ...SEED_RANKING_ENTRIES,
        ...localSaved,
        ...(remote ?? this.leaderboard),
        currentEntry,
      ],
      currentEntry.id
    ).sort((a, b) => b.totalScore - a.totalScore || b.bestStage - a.bestStage);
  }

  private buildUserGameProgressSummary() {
    this.ensureProfileDefaults();
    const currentEntry = this.buildCurrentRankingEntry();
    const pool = this.buildCombinedRankingPool();
    const positions = computeAllCategoryPositions(pool, currentEntry.id);
    const recs = this.profile.gameRecords!;
    const authLabel = this.firebaseUser
      ? this.firebaseUser.providerData?.some((p) => p.providerId === 'google.com')
        ? 'Conta Google'
        : 'Conta por E-mail'
      : 'Conta Local';
    const platformLabel = pwaService.isInstalled
      ? 'Aplicativo Instalado (PWA)'
      : 'Navegador Web';

    return {
      accountEmail: this.firebaseUser?.email || undefined,
      authLabel,
      platformLabel,
      coins: this.profile.coins,
      level: this.profile.level,
      totalScore: currentEntry.totalScore,
      bestStage: currentEntry.bestStage,
      overallRank: positions.all.rank,
      totalPlayers: positions.all.totalPlayers,
      totalPrizeCoins: this.rankingRewards.totalPrizeCoins,
      gameRows: GAME_IDS.map((gameId) => ({
        gameId,
        emoji: GAME_DISPLAY_META[gameId].emoji,
        shortName: GAME_DISPLAY_META[gameId].shortName,
        highScore: recs[gameId]?.highScore || 0,
        maxStage: recs[gameId]?.maxStage || 1,
        plays: recs[gameId]?.plays || 0,
        totalCoins: recs[gameId]?.totalCoins || 0,
        rank: positions[gameId].rank,
      })),
    };
  }

  private buildCurrentRankingEntry(): RankingEntry {
    this.ensureProfileDefaults();
    const recs = this.profile.gameRecords!;
    const totalScore = GAME_IDS.reduce(
      (sum, id) => sum + (recs[id]?.highScore || 0),
      0
    );
    const bestStage = GAME_IDS.reduce(
      (max, id) => Math.max(max, recs[id]?.maxStage || 1),
      1
    );
    const coinsEarned = GAME_IDS.reduce(
      (sum, id) => sum + (recs[id]?.totalCoins || 0),
      0
    );
    const gameScores: Partial<Record<GameId, number>> = {
      fish: recs.fish?.highScore || 0,
      memory: recs.memory?.highScore || 0,
      escape: recs.escape?.highScore || 0,
      galaxy: recs.galaxy?.highScore || 0,
      pacmiau: recs.pacmiau?.highScore || 0,
      maze: recs.maze?.highScore || 0,
    };
    const gameStages: Partial<Record<GameId, number>> = {
      fish: recs.fish?.maxStage || 1,
      memory: recs.memory?.maxStage || 1,
      escape: recs.escape?.maxStage || 1,
      galaxy: recs.galaxy?.maxStage || 1,
      pacmiau: recs.pacmiau?.maxStage || 1,
      maze: recs.maze?.maxStage || 1,
    };
    const id = this.firebaseUser?.uid || 'local_player';
    return {
      id,
      playerName: this.getPlayerDisplayName(),
      petName: this.profile.petName || 'Miau',
      schooling: this.humanProfile.schooling || '',
      totalScore,
      bestStage,
      coinsEarned,
      gameScores,
      gameStages,
      isCurrentUser: true,
      updatedAtMs: Date.now(),
    };
  }

  private async syncRankingEntry(): Promise<void> {
    const entry = this.buildCurrentRankingEntry();
    try {
      const saved = this.loadLocalSavedRankings();
      const merged = mergeRankingEntriesMonotonic([...saved, entry], entry.id);
      localStorage.setItem(
        LOCAL_RANKING_KEY,
        JSON.stringify(merged.slice(0, 25))
      );
    } catch {
      // ignore storage errors
    }
    if (this.firebaseUser) {
      await upsertRankingEntry(this.firebaseUser.uid, {
        playerName: entry.playerName,
        petName: entry.petName,
        schooling: entry.schooling || '',
        totalScore: entry.totalScore,
        bestStage: entry.bestStage,
        coinsEarned: entry.coinsEarned,
        gameScores: entry.gameScores,
        gameStages: entry.gameStages,
      });
    }
  }

  private async evaluateAndAwardTop3Rankings(
    boardPool?: RankingEntry[]
  ): Promise<void> {
    const currentEntry = this.buildCurrentRankingEntry();
    const ownerId =
      this.firebaseUser?.uid || (this.isDemoSession ? 'demo' : 'local_player');
    const pool = boardPool ?? this.buildCombinedRankingPool();

    const evalRes = evaluateTop3RewardsAndMessages({
      uid: currentEntry.id,
      playerName: currentEntry.playerName,
      petName: this.profile.petName || 'Miau',
      entries: pool,
      currentState: {
        ...this.rankingRewards,
        ownerId,
      },
    });

    if (!evalRes.hasUpdates) return;

    this.rankingRewards = saveRankingRewardsLocal({
      ...evalRes.nextState,
      ownerId,
    });

    if (evalRes.coinsAwarded > 0) {
      this.ensureProfileDefaults();
      this.addRewards(evalRes.coinsAwarded, 0, {
        category: 'ranking_prize',
        description: `Prêmio Pódio Top 3 (${evalRes.newAwards[0]?.categoryLabel || 'Ranking'})`,
      });
      this.updateStatusBarsDOM();
      void this.persistStats();
    }

    if (this.firebaseUser && !this.isDemoSession) {
      void saveRankingRewardsCloud(this.firebaseUser.uid, this.rankingRewards).catch(
        (err) => {
          console.warn('Falha ao salvar prêmios de ranking no Firestore:', err);
        }
      );
    }

    const latestAward = evalRes.newAwards[0];
    if (latestAward) {
      this.recordProgressionMilestone({
        kind: 'ranking_milestone',
        title: `${latestAward.medal} ${latestAward.rank}º lugar em ${latestAward.categoryLabel}`,
        detail: `Prêmio de +🪙 ${evalRes.coinsAwarded} moedas para a loja do Miau`,
        overallRank: latestAward.rank,
      });
      soundService.playCoin();
      hapticService.achievement();
      this.spawnFloatingParticle(latestAward.medal);
      this.setTemporaryMiauEffect('celebrating', 2000);
      this.mood = 'affectionate';
      this.currentSpeech = {
        meowPrefix: `Parabéns ${latestAward.medal}`,
        text: latestAward.message,
      };
      this.updateSpeechDOM();
      this.updateCharacterSvgDOM();
      this.showToast(
        `🏆 ${latestAward.medal} Top 3 em ${latestAward.categoryLabel}! +🪙 ${evalRes.coinsAwarded} moedas para a loja do Miau!`
      );
      for (const award of evalRes.newAwards) {
        void this.persistMessage(
          {
            sender: 'miau',
            meowPrefix: `Parabéns ${award.medal}`,
            text: award.message,
            mood: 'affectionate',
          },
          true
        ).then(() => this.refreshChatModalIfOpen());
      }
    }
  }

  private async refreshRankingsAndEvaluateTop3(): Promise<void> {
    let remote: RankingEntry[] = [];
    try {
      remote = await loadTopRankings(25);
    } catch {
      remote = [];
    }
    const pool = this.buildCombinedRankingPool(remote);
    this.leaderboard = pool.slice(0, 25);
    await this.evaluateAndAwardTop3Rankings(pool);
  }

  private async openRankingModal(): Promise<void> {
    this.activeModal = 'ranking';
    this.rankingLoading = true;
    this.render();

    const currentEntry = this.buildCurrentRankingEntry();
    let remote: RankingEntry[] = [];
    try {
      remote = await loadTopRankings(25);
    } catch {
      remote = [];
    }

    // Recover any higher remote ranking stats into user's profile if local missed them
    const remoteMe = remote.find((r) => r.id === currentEntry.id) ?? null;
    if (remoteMe) {
      const recovered = recoverGameRecordsFromSources({
        cloudRecords: this.profile.gameRecords,
        rankingEntry: remoteMe,
        matchHistory: this.loadGameMatchHistory(),
      });
      if (recovered.changedFromCloud) {
        this.profile.gameRecords = recovered.mergedRecords;
        void this.persistStats();
      }
    }

    const pool = this.buildCombinedRankingPool(remote);
    this.leaderboard = pool.slice(0, 25);
    await this.evaluateAndAwardTop3Rankings(pool);
    this.rankingLoading = false;
    if (this.activeModal === 'ranking') {
      this.render();
    }
  }

  private recordMissionProgress(event: DailyMissionEvent): void {
    const ownerId =
      this.firebaseUser?.uid || (this.isDemoSession ? 'demo' : 'guest');
    const res = recordDailyMissionEvent(ownerId, event);
    if (res.coinsAwarded > 0 || res.xpAwarded > 0) {
      this.ensureProfileDefaults();
      this.addRewards(res.coinsAwarded, res.xpAwarded, {
        category: 'mission',
        description: 'Missão diária concluída',
      });
      this.evaluateAchievements();
      soundService.playCoin();
      hapticService.achievement();
      this.updateStatusBarsDOM();
      void this.persistStats();
      const titles = res.newlyCompleted
        .map((m) => `${m.emoji} ${m.title}`)
        .join(' + ');
      const extras: string[] = [];
      if (res.allCompletedBonusCoins > 0) {
        extras.push(`Bônus 3/3 (+🪙 ${res.allCompletedBonusCoins})`);
      }
      if (res.streakBonusCoins > 0) {
        extras.push(
          `Sequência ${res.snapshot.currentStreak} dias (+🪙 ${res.streakBonusCoins})`
        );
      }
      const extraSuffix = extras.length > 0 ? ` • ${extras.join(' • ')}` : '';
      this.showToast(
        `Missão diária concluída: ${titles}! +🪙 ${res.coinsAwarded}${extraSuffix}`
      );
    }
  }

  private getAchievementProgressValue(
    key: AchievementDef['progressKey']
  ): number {
    this.ensureProfileDefaults();
    if (key === 'shopBought') {
      return this.profile.ownedItems.some(
        (id) => !DEFAULT_OWNED_ITEMS.includes(id)
      )
        ? 1
        : 0;
    }
    return this.profile.progress[key] ?? 0;
  }

  private getActivePlatform(): AccessPlatform {
    return detectAccessPlatform(pwaService.isInstalled);
  }

  private resolveAuthMethod(user: User | null): AuthAccessMethod {
    if (!user) return 'local';
    if (
      this.activeAuthMethod === 'email_register' ||
      this.activeAuthMethod === 'email_password' ||
      this.activeAuthMethod === 'google'
    ) {
      return this.activeAuthMethod;
    }
    const providers = user.providerData || [];
    if (providers.some((p) => p.providerId === 'google.com')) return 'google';
    if (providers.some((p) => p.providerId === 'password')) return 'email_password';
    return 'local';
  }

  private recordCoinTransaction(
    kind: 'earn' | 'spend',
    category: CoinLedgerCategory,
    amount: number,
    description: string,
    balanceAfter: number
  ): void {
    const cleanAmount = Math.max(0, Math.round(amount));
    if (cleanAmount <= 0) return;
    const ownerId = this.getCurrentOwnerId();
    const entry = createCoinLedgerEntry({
      ownerId,
      kind,
      category,
      amount: cleanAmount,
      balanceAfter,
      description,
      platform: this.getActivePlatform(),
      authMethod: this.resolveAuthMethod(this.firebaseUser),
    });
    this.coinLedger = saveCoinLedgerLocal(ownerId, [entry, ...this.coinLedger]);
    this.walletSummary = saveWalletSummaryLocal(ownerId, {
      ...this.walletSummary,
      ownerId,
      playerName: this.getPlayerDisplayName(),
      email: this.firebaseUser?.email || this.walletSummary.email || '',
      currentCoins: this.profile.coins,
      totalEarned:
        this.walletSummary.totalEarned + (kind === 'earn' ? cleanAmount : 0),
      totalSpent:
        this.walletSummary.totalSpent + (kind === 'spend' ? cleanAmount : 0),
      highestCoins: Math.max(this.walletSummary.highestCoins, this.profile.coins),
      level: this.profile.level,
      xp: this.profile.xp,
      lastPlatform: entry.platform,
      lastAuthMethod: entry.authMethod,
      updatedAtMs: Date.now(),
    });
    if (this.firebaseUser && !this.isDemoSession) {
      void saveCoinLedgerEntryCloud(this.firebaseUser.uid, entry).catch((err) => {
        console.warn('Falha ao registrar transação no extrato da nuvem:', err);
      });
    }
  }

  private recordProgressionMilestone(params: {
    kind: ProgressionLogEntry['kind'];
    title: string;
    detail: string;
    gameId?: GameId;
    score?: number;
    stage?: number;
    overallRank?: number;
  }): void {
    const ownerId = this.getCurrentOwnerId();
    const entry = createProgressionLogEntry({
      ownerId,
      kind: params.kind,
      title: params.title,
      detail: params.detail,
      level: this.profile.level,
      xp: this.profile.xp,
      gameId: params.gameId,
      score: params.score,
      stage: params.stage,
      overallRank: params.overallRank,
      platform: this.getActivePlatform(),
      authMethod: this.resolveAuthMethod(this.firebaseUser),
    });
    this.progressionLog = saveProgressionLogLocal(ownerId, [
      entry,
      ...this.progressionLog,
    ]);
    if (this.firebaseUser && !this.isDemoSession) {
      void saveProgressionLogEntryCloud(this.firebaseUser.uid, entry).catch(
        (err) => {
          console.warn('Falha ao registrar marco de evolução na nuvem:', err);
        }
      );
    }
  }

  private spendCoins(
    cost: number,
    category: CoinLedgerCategory,
    description: string
  ): boolean {
    const cleanCost = Math.max(0, Math.round(cost));
    if (this.profile.coins < cleanCost) return false;
    this.profile.coins = Math.max(0, this.profile.coins - cleanCost);
    if (cleanCost > 0) {
      this.recordCoinTransaction(
        'spend',
        category,
        cleanCost,
        description,
        this.profile.coins
      );
    }
    return true;
  }

  private persistWalletAndVaultCloudSafe(forceImmediate = false): void {
    const ownerId = this.getCurrentOwnerId();
    const currentEntry = this.buildCurrentRankingEntry();
    const pool = this.buildCombinedRankingPool();
    const positions = computeAllCategoryPositions(pool, currentEntry.id);
    const platform = this.getActivePlatform();
    const authMethod = this.resolveAuthMethod(this.firebaseUser);

    const summary = normalizeWalletSummary(ownerId, {
      ...this.walletSummary,
      ownerId,
      playerName: this.getPlayerDisplayName(),
      email: this.firebaseUser?.email || this.walletSummary.email || '',
      currentCoins: this.profile.coins,
      highestCoins: Math.max(
        this.walletSummary.highestCoins,
        this.profile.coins
      ),
      level: this.profile.level,
      xp: this.profile.xp,
      totalScore: Math.max(
        this.walletSummary.totalScore,
        currentEntry.totalScore
      ),
      bestStage: Math.max(this.walletSummary.bestStage, currentEntry.bestStage),
      overallRank: positions.all.rank || this.walletSummary.overallRank,
      lastPlatform: platform,
      lastAuthMethod: authMethod,
      updatedAtMs: Date.now(),
    });
    this.walletSummary = saveWalletSummaryLocal(ownerId, summary);

    if (!this.firebaseUser || this.isDemoSession) return;
    if (this.cloudSyncCompletedForUid !== this.firebaseUser.uid) return;

    const nowMs = Date.now();
    if (!forceImmediate && nowMs - this.lastWalletVaultCloudSyncAt < 8_000) {
      return;
    }
    this.lastWalletVaultCloudSyncAt = nowMs;

    const uid = this.firebaseUser.uid;
    void saveWalletSummaryCloud(uid, summary).catch((err) => {
      console.warn('Falha ao atualizar carteira na nuvem:', err);
    });

    const userEmail = this.firebaseUser.email;
    if (userEmail) {
      const vault = normalizeAccountEmailVault({
        verifiedEmail: userEmail,
        primaryOwnerId: uid,
        playerName: this.getPlayerDisplayName(),
        petName: this.profile.petName || 'Miau',
        coins: this.profile.coins,
        baselineCoins: summary.baselineCoins,
        totalEarned: summary.totalEarned,
        totalSpent: summary.totalSpent,
        level: this.profile.level,
        xp: this.profile.xp,
        ownedItems: this.profile.ownedItems,
        unlockedAchievements: this.profile.unlockedAchievements,
        progress: this.profile.progress,
        gameRecords: this.profile.gameRecords,
        lastPlatform: platform,
        lastAuthMethod: authMethod,
        updatedAtMs: nowMs,
      });
      void saveAccountEmailVaultCloud(vault).catch((err) => {
        console.warn('Falha ao atualizar cofre da conta por e-mail:', err);
      });
    }
  }

  private evaluateAchievements(): boolean {
    this.ensureProfileDefaults();
    const unlockedNow: AchievementDef[] = [];
    for (const ach of ACHIEVEMENTS) {
      if (this.profile.unlockedAchievements.includes(ach.id)) continue;
      if (this.getAchievementProgressValue(ach.progressKey) >= ach.target) {
        this.profile.unlockedAchievements.push(ach.id);
        this.profile.coins += ach.coinReward;
        this.recordCoinTransaction(
          'earn',
          'achievement',
          ach.coinReward,
          `Conquista: ${ach.title}`,
          this.profile.coins
        );
        unlockedNow.push(ach);
      }
    }
    if (unlockedNow.length > 0) {
      soundService.playCoin();
      hapticService.achievement();
      this.spawnFloatingParticle('🏆');
      this.setTemporaryMiauEffect('celebrating', 1800);
      const totalBonus = unlockedNow.reduce((acc, a) => acc + a.coinReward, 0);
      const label =
        unlockedNow.length === 1
          ? `🏆 Conquista: ${unlockedNow[0].title}! (+${totalBonus} moedas)`
          : `🏆 ${unlockedNow.length} conquistas desbloqueadas! (+${totalBonus} moedas)`;
      this.showToast(label);
      this.updateStatusBarsDOM();
      return true;
    }
    return false;
  }

  private addRewards(
    coinsDelta: number,
    xpDelta: number,
    rewardMeta?: { category: CoinLedgerCategory; description: string }
  ): void {
    const cleanCoins = Math.max(0, Math.round(coinsDelta));
    if (cleanCoins > 0) {
      this.profile.coins = Math.min(10000000, this.profile.coins + cleanCoins);
      this.recordCoinTransaction(
        'earn',
        rewardMeta?.category ?? 'care',
        cleanCoins,
        rewardMeta?.description ?? 'Recompensa no Miau',
        this.profile.coins
      );
    }
    this.profile.xp += xpDelta;
    while (this.profile.xp >= XP_PER_LEVEL) {
      this.profile.xp -= XP_PER_LEVEL;
      this.profile.level += 1;
      this.profile.coins = Math.min(10000000, this.profile.coins + 100);
      this.recordCoinTransaction(
        'earn',
        'level_up',
        100,
        `Subiu para o Nível ${this.profile.level}`,
        this.profile.coins
      );
      this.recordProgressionMilestone({
        kind: 'level_up',
        title: `Nível ${this.profile.level} alcançado!`,
        detail: '+100 moedas bônus de evolução de nível',
      });
      soundService.playCoin();
      hapticService.levelUp();
      this.showToast(`Parabéns! Você alcançou o Nível ${this.profile.level}! (+100 moedas)`);
    }
  }

  private handleNotificationDeepLink(action: NotificationActionType): void {
    if (this.screen !== 'game') return;
    if (action === 'feed') {
      this.activeRoom = 'kitchen';
      this.kitchenFridgeOpen = true;
      this.activeModal = 'none';
      this.render();
    } else if (action === 'clean') {
      this.activeRoom = 'bathroom';
      this.activeModal = 'none';
      this.render();
    } else if (action === 'sleep') {
      this.activeRoom = 'bedroom';
      this.activeModal = 'none';
      if (!this.isSleeping) {
        this.toggleSleep();
      } else {
        this.render();
      }
    } else {
      this.activeModal = 'none';
      this.render();
    }
  }

  private async activatePushFromUI(): Promise<void> {
    const ownerId =
      this.firebaseUser?.uid || (this.isDemoSession ? 'demo' : 'guest');
    const res = await pushNotificationService.enablePushNotifications({
      ownerId,
      petName: this.profile.petName,
      stats: {
        hunger: this.profile.stats.hunger,
        hygiene: this.profile.stats.hygiene,
        sleep: this.profile.stats.sleep,
        isSleeping: this.isSleeping,
      },
    });
    this.pushTestPreview = null;
    if (res.permission === 'granted') {
      soundService.playCoin();
      this.showToast(
        res.webPushActive
          ? 'Notificações Push ativadas! Avisaremos em 2º plano quando o Miau precisar.'
          : 'Notificações ativadas via Service Worker e navegador!'
      );
    } else if (res.inAppActive) {
      soundService.playCoin();
      this.showToast(
        res.permission === 'denied'
          ? 'Alertas no App ativados (barra e badge)! Para pop-ups do sistema, libere no navegador.'
          : 'Alertas no App ativados para fome, banho e sono!'
      );
    }
    this.render();
  }

  private async persistStats(): Promise<void> {
    this.syncXR();
    if (this.screen === 'game') {
      const statsSnap = {
        hunger: this.profile.stats.hunger,
        hygiene: this.profile.stats.hygiene,
        sleep: this.profile.stats.sleep,
        isSleeping: this.isSleeping,
      };
      pushNotificationService.updateAppBadgeAndTitle(
        this.profile.petName,
        statsSnap
      );
      void pushNotificationService.syncCareSnapshotToServiceWorker(
        this.profile.petName,
        statsSnap
      );
      void pushNotificationService.syncWithServer(
        this.profile.petName,
        statsSnap,
        !document.hidden
      );
    }
    if (this.firebaseUser) {
      this.saveCachedAuthProfile(this.firebaseUser.uid, this.profile);
      try {
        await saveStatsProgress(this.firebaseUser.uid, this.profile);
        this.lastCloudSyncedCoins = this.profile.coins;
        this.clearPendingCoinDelta(this.firebaseUser.uid);
        this.persistWalletAndVaultCloudSafe();
      } catch (e) {
        if (this.lastCloudSyncedCoins !== null) {
          this.setPendingCoinDelta(
            this.firebaseUser.uid,
            this.profile.coins - this.lastCloudSyncedCoins
          );
        }
        console.warn('Falha ao salvar progresso no Firestore:', e);
      }
    } else if (this.isDemoSession) {
      localStorage.setItem(LOCAL_DEMO_KEY, JSON.stringify(this.profile));
      this.persistWalletAndVaultCloudSafe();
    }
  }

  private async persistShop(): Promise<void> {
    this.syncXR();
    if (this.firebaseUser) {
      this.saveCachedAuthProfile(this.firebaseUser.uid, this.profile);
      try {
        await saveShopAction(this.firebaseUser.uid, this.profile);
        this.lastCloudSyncedCoins = this.profile.coins;
        this.clearPendingCoinDelta(this.firebaseUser.uid);
        this.persistWalletAndVaultCloudSafe(true);
      } catch (e) {
        if (this.lastCloudSyncedCoins !== null) {
          this.setPendingCoinDelta(
            this.firebaseUser.uid,
            this.profile.coins - this.lastCloudSyncedCoins
          );
        }
        console.warn('Falha ao salvar personalização no Firestore:', e);
      }
    } else if (this.isDemoSession) {
      localStorage.setItem(LOCAL_DEMO_KEY, JSON.stringify(this.profile));
      this.persistWalletAndVaultCloudSafe();
    }
  }

  private async persistSettings(): Promise<void> {
    if (this.firebaseUser) {
      this.saveCachedAuthProfile(this.firebaseUser.uid, this.profile);
      try {
        await saveSettings(this.firebaseUser.uid, this.profile);
      } catch (e) {
        console.warn('Falha ao salvar configurações:', e);
      }
    } else if (this.isDemoSession) {
      localStorage.setItem(LOCAL_DEMO_KEY, JSON.stringify(this.profile));
    }
  }

  private saveDemoMessagesTrimmed(): void {
    if (!this.isDemoSession) return;
    try {
      const recent = this.messages.slice(-30);
      const compact = recent.map((m, idx) =>
        idx >= recent.length - 6 || !m.audioDataUrl
          ? m
          : { ...m, audioDataUrl: undefined }
      );
      localStorage.setItem(LOCAL_DEMO_MSGS_KEY, JSON.stringify(compact));
    } catch {
      try {
        const noAudio = this.messages
          .slice(-20)
          .map((m) => ({ ...m, audioDataUrl: undefined }));
        localStorage.setItem(LOCAL_DEMO_MSGS_KEY, JSON.stringify(noAudio));
      } catch {
        // Ignore storage quota exceeded
      }
    }
  }

  private async persistMessage(
    msg: {
      sender: 'user' | 'miau';
      meowPrefix: string;
      text: string;
      mood: MiauMood;
      audioDataUrl?: string;
      audioDurationMs?: number;
    },
    optimistic = false
  ): Promise<void> {
    const tempId = `local_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const localMsg: ChatMessage = {
      id: tempId,
      ownerId: this.profile.ownerId,
      sender: msg.sender,
      meowPrefix: msg.meowPrefix,
      text: msg.text,
      mood: msg.mood,
      createdAtMs: Date.now(),
      audioDataUrl: msg.audioDataUrl,
      audioDurationMs: msg.audioDurationMs,
    };
    if (optimistic) {
      this.messages.push(localMsg);
    }

    if (this.firebaseUser) {
      try {
        const saved = await saveMessage(this.firebaseUser.uid, {
          sender: msg.sender,
          meowPrefix: msg.meowPrefix,
          text: msg.text,
          mood: msg.mood,
        });
        const hydrated: ChatMessage = {
          ...saved,
          audioDataUrl: msg.audioDataUrl,
          audioDurationMs: msg.audioDurationMs,
        };
        if (optimistic) {
          const idx = this.messages.findIndex((m) => m.id === tempId);
          if (idx >= 0) {
            this.messages[idx] = hydrated;
          } else {
            this.messages.push(hydrated);
          }
        } else {
          this.messages.push(hydrated);
        }
        this.saveCachedAuthMessages(this.firebaseUser.uid, this.messages);
        return;
      } catch (e) {
        console.warn('Falha ao salvar mensagem no Firestore:', e);
      }
    }

    if (!optimistic) {
      this.messages.push(localMsg);
    }
    this.saveDemoMessagesTrimmed();
  }

  private enterDemoMode(nameHint?: string): void {
    this.isDemoSession = true;
    this.alertedLowNeeds.clear();
    this.lastNeedAlertAt = 0;
    const saved = localStorage.getItem(LOCAL_DEMO_KEY);
    if (saved) {
      try {
        this.profile = JSON.parse(saved) as UserPetProfile;
      } catch {
        this.profile = createDefaultProfile('demo');
      }
    } else {
      this.profile = createDefaultProfile('demo');
      if (nameHint && nameHint.trim()) {
        this.profile.petName = 'Miau';
      }
    }
    this.ensureProfileDefaults();
    this.rankingRewards = loadRankingRewardsLocal('demo');
    this.coinLedger = loadCoinLedgerLocal('demo');
    this.progressionLog = loadProgressionLogLocal('demo');
    this.walletSummary =
      loadWalletSummaryLocal('demo') ||
      normalizeWalletSummary('demo', {
        ownerId: 'demo',
        currentCoins: this.profile.coins,
        level: this.profile.level,
        xp: this.profile.xp,
        lastPlatform: this.getActivePlatform(),
        lastAuthMethod: 'local',
      });
    this.lastCloudSyncedCoins = null;
    this.parentalConfig = loadParentalControlConfig('demo');
    const demoMem = loadAffectiveMemoryLocal('demo');
    this.affectiveMemory = recordMemoryActivityTime(
      demoMem,
      new Date(),
      this.activeRoom
    ).memory;
    this.humanProfile = createEmptyHumanProfile('demo');
    void loadUserHumanProfile(null, 'demo').then((hp) => {
      this.humanProfile = hp;
      if (
        !hp.fullName &&
        nameHint &&
        nameHint.trim() &&
        !nameHint.includes('@')
      ) {
        this.humanProfile.fullName = nameHint.trim().slice(0, 100);
      }
      if (
        this.activeModal === 'menu' ||
        this.activeModal === 'profile' ||
        this.activeModal === 'learn'
      ) {
        this.render();
      }
    });
    soundService.setEnabled(this.profile.soundEnabled);
    this.syncModularServicesOwner('demo');
    const savedMsgs = localStorage.getItem(LOCAL_DEMO_MSGS_KEY);
    if (savedMsgs) {
      try {
        this.messages = JSON.parse(savedMsgs) as ChatMessage[];
      } catch {
        this.messages = [];
      }
    }
    if (this.messages.length === 0) {
      this.messages = [
        {
          id: 'welcome',
          ownerId: 'demo',
          sender: 'miau',
          meowPrefix: INITIAL_GREETING.meowPrefix,
          text: INITIAL_GREETING.text,
          mood: 'playful',
          createdAtMs: Date.now(),
        },
      ];
    }
    this.maybeActivateFirstTimeOnboarding('demo');
    this.screen = 'game';
    this.syncXR();
    this.render();
    void this.requestCameraPermissionOnStart();
    void pushNotificationService
      .initializeRuntime('demo', this.profile.petName, {
        hunger: this.profile.stats.hunger,
        hygiene: this.profile.stats.hygiene,
        sleep: this.profile.stats.sleep,
        isSleeping: this.isSleeping,
      })
      .then(() => {
        const urlAct = pushNotificationService.consumeInitialUrlAction();
        if (urlAct) this.handleNotificationDeepLink(urlAct);
      });
  }

  // Public actions usable from XR scene too
  public handlePetInteraction(): void {
    if (this.isSleeping) {
      this.toggleSleep();
    }
    this.ensureProfileDefaults();
    soundService.playPurr();
    hapticService.purr();
    this.mood = 'affectionate';
    this.profile.stats.fun = Math.min(100, this.profile.stats.fun + 6);
    this.profile.stats.happiness = Math.min(
      100,
      this.profile.stats.happiness + 8
    );
    this.profile.progress.petsCount += 1;
    const petClaim = claimPetCoins(this.profile.ownerId || 'guest', 6);
    this.addRewards(petClaim.coinsGranted, 5, {
      category: 'care',
      description: 'Carinho no Miau',
    });
    this.evaluateAchievements();
    this.triggerMiauReaction('jump');
    this.spawnFloatingParticle('💖');
    this.currentSpeech = {
      meowPrefix: 'Purrr~ 💖',
      text:
        petClaim.coinsGranted > 0
          ? `(Obrigado pelo carinho gostoso! +🪙 ${petClaim.coinsGranted} moedas!)`
          : '(Obrigado pelo carinho gostoso! Estude nas lições para ganhar mais moedas!)',
    };
    this.updateStatusBarsDOM();
    this.updateSpeechDOM();
    this.updateCharacterSvgDOM();
    this.speakCurrentCaption({ pitchMultiplier: 1.05 });
    void this.persistStats();
  }

  public handleMeowInteraction(): void {
    if (this.isSleeping) {
      this.toggleSleep();
    }
    this.ensureProfileDefaults();
    const lines: Array<[string, string]> = [
      ['Miau! 😺', '(Que alegria ter você aqui comigo!)'],
      ['Miauuu~ ✨', '(Adoro passar esse tempinho com você!)'],
      ['Purrr~ 🐾', '(Estou cheio de energia e carinho!)'],
      ['Miau! 💕', '(Você é o melhor amigo do mundo!)'],
    ];
    const [prefix, msg] = lines[Math.floor(Math.random() * lines.length)];
    soundService.playMeow(1.08 + Math.random() * 0.22);
    hapticService.tap();
    this.mood = 'happy';
    this.profile.stats.fun = Math.min(100, this.profile.stats.fun + 5);
    this.profile.stats.happiness = Math.min(
      100,
      this.profile.stats.happiness + 6
    );
    const meowClaim = claimPetCoins(this.profile.ownerId || 'guest', 4);
    this.addRewards(meowClaim.coinsGranted, 4, {
      category: 'care',
      description: 'Conversa e miado com o Miau',
    });
    this.triggerMiauReaction('jump');
    this.spawnFloatingParticle('🎵');
    this.currentSpeech = { meowPrefix: prefix, text: msg };
    this.updateStatusBarsDOM();
    this.updateSpeechDOM();
    this.updateCharacterSvgDOM();
    this.speakCurrentCaption();
    void this.persistStats();
  }

  public handleQuickFeed(): void {
    this.ensureProfileDefaults();
    const fish = FOOD_ITEMS[0];
    const neededFood = this.profile.stats.hunger < 85;
    this.profile.stats.hunger = Math.min(
      100,
      this.profile.stats.hunger + fish.hungerBoost
    );
    this.profile.stats.fun = Math.min(
      100,
      this.profile.stats.fun + fish.funBoost
    );
    this.profile.stats.happiness = Math.min(
      100,
      this.profile.stats.happiness + 6
    );
    this.profile.progress.mealsFed += 1;
    this.addRewards(neededFood ? 6 : 0, fish.xpReward, {
      category: 'care',
      description: 'Refeição na cozinha',
    });
    const claimedRoutine = this.claimRoutineSlot('food');
    this.evaluateAchievements();
    soundService.playCrunch();
    hapticService.chomp();
    this.mood = 'eating';
    this.setTemporaryMiauEffect('chewing', 1700);
    this.triggerMiauReaction('jump');
    this.spawnFloatingParticle('🐟');
    if (!claimedRoutine) {
      this.currentSpeech = {
        meowPrefix: 'Nham nham! 🐟',
        text: '(Obrigado pela comida! Que peixinho delicioso!)',
      };
    } else {
      this.currentSpeech = {
        meowPrefix: 'Nham nham! ⏰',
        text: `(Obrigado pela refeição no horário! +${claimedRoutine.bonusCoins} moedas bônus!)`,
      };
    }
    this.updateStatusBarsDOM();
    this.updateSpeechDOM();
    this.updateCharacterSvgDOM();
    this.speakCurrentCaption();
    void this.persistStats();
    window.setTimeout(() => {
      if (this.mood === 'eating') {
        this.mood = 'happy';
        this.updateCharacterSvgDOM();
      }
    }, 1500);
  }

  public handleQuickClean(): void {
    this.ensureProfileDefaults();
    const ownerId = this.profile.ownerId || 'guest';
    const hygieneBeforeBath = this.profile.stats.hygiene;
    const effectiveHygiene = this.bathScrubStartedDirty
      ? Math.min(hygieneBeforeBath, BATH_NEED_HYGIENE_MAX - 1)
      : hygieneBeforeBath;
    this.bathFoamPct = 0;
    this.bathScrubStartedDirty = false;
    soundService.playBubble();
    const bathClaim = claimBathCoins(ownerId, 12, effectiveHygiene);
    const earnedCoins = bathClaim.coinsGranted;
    if (earnedCoins > 0) {
      hapticService.coin();
    } else {
      hapticService.bubbles();
    }
    const neededHygiene = hygieneBeforeBath < 95;
    this.profile.stats.hygiene = Math.min(100, this.profile.stats.hygiene + 22);
    this.profile.stats.happiness = Math.min(
      100,
      this.profile.stats.happiness + 8
    );
    if (effectiveHygiene < BATH_NEED_HYGIENE_MAX || hygieneBeforeBath < 92) {
      this.profile.progress.cleanCount += 1;
      this.recordMissionProgress({ type: 'bath' });
    }
    this.addRewards(earnedCoins, earnedCoins > 0 ? 10 : neededHygiene ? 4 : 0, {
      category: 'bath',
      description: 'Banho do Miau',
    });
    const claimedRoutine = this.claimRoutineSlot('bath');
    this.evaluateAchievements();
    this.mood = 'happy';
    this.triggerMiauReaction('spin');
    this.spawnFloatingParticle('🫧');
    this.currentSpeech = claimedRoutine
      ? {
          meowPrefix: 'Purrr~ ⏰',
          text: `(Obrigado pelo banho no horário! +${claimedRoutine.bonusCoins + earnedCoins} moedas!)`,
        }
      : earnedCoins > 0
        ? {
            meowPrefix: 'Purrr~ 🫧',
            text: `(Obrigado pelo banho! Fiquei limpinho e cheiroso! +🪙 ${earnedCoins})`,
          }
        : bathClaim.reason === 'not_needed'
          ? {
              meowPrefix: 'Purrr~ 🫧',
              text: '(Já estou limpinho! Moedas do banho liberam abaixo de 80% de higiene.)',
            }
          : bathClaim.reason === 'cooldown'
            ? {
                meowPrefix: 'Purrr~ 🫧',
                text: `(Acabei de tomar banho! Novo bônus em ${formatMinutesCountdown(Math.ceil(bathClaim.cooldownRemainingSec / 60))}.)`,
              }
            : {
                meowPrefix: 'Purrr~ 🫧',
                text: '(Cota diária de moedas do banho concluída! Estude no Vamos Aprender para +🪙!)',
              };
    this.updateStatusBarsDOM();
    this.updateSpeechDOM();
    this.updateCharacterSvgDOM();
    this.speakCurrentCaption();
    void this.persistStats();
  }

  public handleQuickPlay(source: 'yarn' | 'ball' = 'yarn'): void {
    if (this.isSleeping) {
      this.toggleSleep();
    }
    this.ensureProfileDefaults();
    soundService.playMeow(1.22);
    hapticService.play();
    this.profile.stats.fun = Math.min(100, this.profile.stats.fun + 18);
    this.profile.stats.happiness = Math.min(
      100,
      this.profile.stats.happiness + 12
    );
    const ballClaim = claimBallCoins(this.profile.ownerId || 'guest', 8);
    this.addRewards(ballClaim.coinsGranted, 8, {
      category: 'care',
      description: source === 'ball' ? 'Brincadeira com bolinha' : 'Brincadeira com novelo',
    });
    this.evaluateAchievements();
    this.mood = 'playful';
    this.triggerMiauReaction('spin');
    this.spawnFloatingParticle(source === 'ball' ? '⚽' : '🧶');
    if (ballClaim.coinsGranted > 0) {
      this.currentSpeech =
        source === 'ball'
          ? {
              meowPrefix: 'Miau!! ⚽',
              text: `(Peguei a bolinha! +🪙 ${ballClaim.coinsGranted} moedas! Estude no Vamos Aprender para ganhar ainda mais!)`,
            }
          : {
              meowPrefix: 'Miau!! 🧶',
              text: `(Adorei o novelo! +🪙 ${ballClaim.coinsGranted} moedas!)`,
            };
    } else {
      this.currentSpeech =
        source === 'ball'
          ? {
              meowPrefix: 'Miau!! ⚽',
              text: '(Que brincadeira legal! Para ganhar mais moedas agora, pratique nas lições educativas!)',
            }
          : {
              meowPrefix: 'Miau!! 🧶',
              text: '(Obrigado por brincar com o novelo! Ganhe mais moedas estudando com o Miau!)',
            };
    }
    this.updateStatusBarsDOM();
    this.updateSpeechDOM();
    this.updateCharacterSvgDOM();
    this.speakCurrentCaption({ pitchMultiplier: 1.12 });
    void this.persistStats();
  }

  public handleToggleSleepFromXR(): void {
    this.toggleSleep();
  }

  private toggleSleep(): void {
    this.isSleeping = !this.isSleeping;
    if (this.sleepTimer) {
      clearInterval(this.sleepTimer);
      this.sleepTimer = null;
    }
    if (this.isSleeping) {
      this.ensureProfileDefaults();
      soundService.playPurr();
      hapticService.purr();
      const nowMs = Date.now();
      let sleepBonusCoins = 0;
      if (
        this.profile.stats.sleep < 90 &&
        nowMs - this.lastSleepRewardAtMs > 60_000
      ) {
        this.lastSleepRewardAtMs = nowMs;
        sleepBonusCoins = 10;
        this.addRewards(10, 8, {
          category: 'care',
          description: 'Soneca merecida do Miau',
        });
      }
      const claimedRoutine = this.claimRoutineSlot('sleep');
      this.currentSpeech = claimedRoutine
        ? {
            meowPrefix: 'Zzz... ⏰',
            text: `(Soneca no horário! +${claimedRoutine.bonusCoins} moedas bônus!)`,
          }
        : sleepBonusCoins > 0
          ? {
              meowPrefix: 'Zzz...',
              text: '(Hora da soneca gostosa... +10 moedas!)',
            }
          : {
              meowPrefix: 'Zzz...',
              text: '(Hora da soneca gostosa...)',
            };
      this.speakCurrentCaption();
      void this.persistStats();
      this.sleepTimer = window.setInterval(() => {
        if (!this.isSleeping) return;
        this.ensureProfileDefaults();
        this.profile.stats.sleep = Math.min(100, this.profile.stats.sleep + 4);
        this.profile.stats.happiness = Math.min(
          100,
          this.profile.stats.happiness + 1
        );
        this.spawnFloatingParticle('💤');
        this.updateStatusBarsDOM();
        void this.persistStats();
        if (this.profile.stats.sleep >= 100) {
          this.toggleSleep();
        }
      }, 2200);
    } else {
      soundService.stopLullaby();
      soundService.playMeow(1.1);
      hapticService.play();
      this.currentSpeech = {
        meowPrefix: 'Miau!',
        text: '(Acordei cheio de energia!)',
      };
      this.speakCurrentCaption();
    }
    this.render();
    if (!this.isSleeping) {
      this.triggerMiauReaction('jump');
    }
  }

  private triggerMiauReaction(
    kind: 'jump' | 'spin' | 'bounce' = 'jump'
  ): void {
    this.xrBridge?.triggerBounce();
    const wrap = this.root.querySelector('#miau-character-wrap');
    if (!wrap) return;
    wrap.classList.remove(
      'animate-miau-bounce',
      'animate-miau-jump',
      'animate-miau-spin'
    );
    void (wrap as HTMLElement).offsetWidth;
    const cls =
      kind === 'spin'
        ? 'animate-miau-spin'
        : kind === 'bounce'
          ? 'animate-miau-bounce'
          : 'animate-miau-jump';
    wrap.classList.add(cls);
  }

  private handleStatPillClick(
    statKey: 'hunger' | 'hygiene' | 'fun' | 'sleep' | 'happiness'
  ): void {
    if (statKey === 'sleep') {
      this.toggleSleep();
      return;
    }
    if (this.isSleeping) {
      this.toggleSleep();
    }
    this.ensureProfileDefaults();
    const val = Math.round(this.profile.stats[statKey]);
    this.profile.stats.happiness = Math.min(
      100,
      this.profile.stats.happiness + 2
    );

    const isLow = val < 30;
    const reactionMap: Record<
      'hunger' | 'hygiene' | 'fun' | 'happiness',
      {
        anim: 'jump' | 'spin';
        emoji: string;
        lowSpeech: { meowPrefix: string; text: string; mood: MiauMood };
        okSpeech: { meowPrefix: string; text: string; mood: MiauMood };
      }
    > = {
      hunger: {
        anim: 'jump',
        emoji: '🐟',
        lowSpeech: {
          meowPrefix: 'Miau... 😿',
          text: '(Minha barriguinha está roncando! Que tal um peixinho?)',
          mood: 'hungry',
        },
        okSpeech: {
          meowPrefix: 'Nham!',
          text: `(Estou bem alimentado com ${val}% de fome!)`,
          mood: 'happy',
        },
      },
      hygiene: {
        anim: 'spin',
        emoji: '🧼',
        lowSpeech: {
          meowPrefix: 'Mrrrow!',
          text: '(Preciso de um banho de espumas bem cheiroso!)',
          mood: 'playful',
        },
        okSpeech: {
          meowPrefix: 'Purrr~ ✨',
          text: `(Meu pelo está brilhando com ${val}% de higiene!)`,
          mood: 'happy',
        },
      },
      fun: {
        anim: 'spin',
        emoji: '🧶',
        lowSpeech: {
          meowPrefix: 'Miau!',
          text: '(Quero brincar! Vamos jogar um minijogo juntos?)',
          mood: 'playful',
        },
        okSpeech: {
          meowPrefix: 'Miau!! 🎉',
          text: `(Estou me divertindo muito! Diversão em ${val}%!)`,
          mood: 'playful',
        },
      },
      happiness: {
        anim: 'spin',
        emoji: '💖',
        lowSpeech: {
          meowPrefix: 'Miau... 💕',
          text: '(Senti sua falta! Faz um carinho ou conversa comigo?)',
          mood: 'affectionate',
        },
        okSpeech: {
          meowPrefix: 'Purrr~ 💖',
          text: '(Estou radiante de alegria com você cuidando de mim!)',
          mood: 'affectionate',
        },
      },
    };

    const cfg = reactionMap[statKey];
    const picked = isLow ? cfg.lowSpeech : cfg.okSpeech;
    this.mood = picked.mood;
    this.currentSpeech = {
      meowPrefix: picked.meowPrefix,
      text: picked.text,
    };
    soundService.playMeow(isLow ? 0.92 : 1.15);
    if (isLow) {
      hapticService.warning();
    } else {
      hapticService.tap();
    }
    this.triggerMiauReaction(cfg.anim);
    this.spawnFloatingParticle(cfg.emoji);
    this.updateStatusBarsDOM();
    this.updateSpeechDOM();
    this.updateCharacterSvgDOM();
    this.speakCurrentCaption();
    void this.persistStats();
  }

  private spawnFloatingParticle(emoji: string): void {
    const stage = this.root.querySelector('#miau-stage');
    if (!stage) return;
    const el = document.createElement('div');
    el.className =
      'absolute text-3xl pointer-events-none animate-float-up z-20 select-none';
    el.style.left = `${35 + Math.random() * 30}%`;
    el.style.top = `${28 + Math.random() * 20}%`;
    el.textContent = emoji;
    stage.appendChild(el);
    window.setTimeout(() => el.remove(), 1250);
  }

  private speakCurrentCaption(options?: {
    withLeadingMeow?: boolean;
    pitchMultiplier?: number;
    fallbackMeowOnError?: boolean;
  }): void {
    void miauSpeechService.speakPhrase(
      this.currentSpeech.meowPrefix,
      this.currentSpeech.text,
      options
    );
  }

  private toggleSoundMute = (): boolean => {
    hapticService.tap();
    this.profile.soundEnabled = !this.profile.soundEnabled;
    soundService.setEnabled(this.profile.soundEnabled);
    if (this.profile.soundEnabled) {
      soundService.unlockAudio();
    }
    miauSpeechService.cancel();
    this.liveSession?.setMuted(!this.profile.soundEnabled);
    this.updateMuteButtonsDOM();
    void this.persistSettings();
    return this.profile.soundEnabled;
  };

  private closeTopAudioMenu(): void {
    if (!this.topAudioMenuOpen) return;
    this.topAudioMenuOpen = false;
    this.refreshTopAudioDropdownDOM();
  }

  private renderTopAudioDropdownMarkup(): string {
    return renderTopAudioDropdownHtml({
      soundEnabled: this.profile.soundEnabled,
      config: spotifyMusicService.getConfig(),
      effective: spotifyMusicService.getEffectivePlayback(),
      authState: spotifyMusicService.getAuthState(),
      library: spotifyMusicService.getLibraryState(),
    });
  }

  private refreshTopAudioDropdownDOM(): void {
    const topBtn = this.root.querySelector('#btn-top-sound') as HTMLButtonElement | null;
    if (topBtn) {
      topBtn.setAttribute('aria-expanded', String(this.topAudioMenuOpen));
    }
    const host = this.root.querySelector('#top-audio-dropdown-host') as HTMLElement | null;
    if (!host) return;
    if (!this.topAudioMenuOpen) {
      host.innerHTML = '';
      return;
    }
    host.innerHTML = this.renderTopAudioDropdownMarkup();
    this.bindTopAudioDropdown();
  }

  private bindTopAudioDropdown(): void {
    const host = this.root.querySelector('#top-audio-dropdown-host');
    if (!host) return;
    bindTopAudioDropdownEvents(host, spotifyMusicService.getLibraryState(), {
      onClose: () => this.closeTopAudioMenu(),
      onToggleAmbientAudio: () => {
        const nextEnabled = this.toggleSoundMute();
        this.showToast(
          nextEnabled
            ? 'Áudio ambiente e voz do Miau ativados.'
            : 'Áudio ambiente bloqueado.'
        );
        this.refreshTopAudioDropdownDOM();
      },
      onUseSpotifyMode: () => {
        spotifyMusicService.setSourceMode('spotify');
        const auth = spotifyMusicService.getAuthState();
        if (!auth.connected) {
          this.showToast('Modo Spotify ativado! Conecte sua conta para escolher suas faixas.');
        } else {
          this.showToast('Modo Spotify ativado!');
        }
        this.refreshTopAudioDropdownDOM();
      },
      onUseMiauAmbientMode: () => {
        spotifyMusicService.setSourceMode('ambient');
        spotifyMusicService.setPlaying(true);
        this.showToast('Música ambiente do Miau ativada.');
        this.refreshTopAudioDropdownDOM();
      },
      onConnectSpotify: () => {
        void spotifyMusicService.connectWithSpotify().then((res) => {
          if (!res.started && res.error) {
            this.showToast(res.error);
          }
          this.refreshTopAudioDropdownDOM();
        });
      },
      onToggleMusicPlayPause: () => {
        const nextCfg = spotifyMusicService.togglePlayPause();
        this.showToast(nextCfg.isPlaying ? 'Música tocando ▶' : 'Música pausada ⏸');
        this.refreshTopAudioDropdownDOM();
      },
      onToggleMusicMute: () => {
        const nextCfg = spotifyMusicService.toggleMusicMute();
        this.showToast(nextCfg.isMuted ? 'Música silenciada.' : 'Som da música ativado.');
        this.refreshTopAudioDropdownDOM();
      },
      onPlayTrack: (track) => {
        void spotifyMusicService.playSpotifyTrack(track);
        this.showToast(`Tocando "${track.name}"`);
        this.refreshTopAudioDropdownDOM();
      },
      onPlayPlaylist: (playlist) => {
        void spotifyMusicService.playSpotifyPlaylist(playlist);
        this.showToast(`Playlist "${playlist.name}" selecionada!`);
        this.refreshTopAudioDropdownDOM();
      },
      onSelectPreset: (presetId) => {
        const cfg = spotifyMusicService.selectPreset(presetId);
        this.showToast(`Preset "${cfg.spotifyLabel}" tocando!`);
        this.refreshTopAudioDropdownDOM();
      },
      onOpenFullMusicModal: () => {
        this.topAudioMenuOpen = false;
        const cfg = spotifyMusicService.getConfig();
        this.musicDraftInput = cfg.spotifyInput;
        this.musicDraftLabel = cfg.spotifyLabel;
        this.musicFormError = '';
        this.activeModal = 'music';
        void spotifyMusicService.fetchAuthStatus();
        this.render();
      },
    });
  }

  private updateMuteButtonsDOM(): void {
    const enabled = this.profile.soundEnabled;
    const musicActive = spotifyMusicService.getEffectivePlayback().shouldPlay;
    const topBtn = this.root.querySelector('#btn-top-sound') as HTMLButtonElement | null;
    if (topBtn) {
      topBtn.textContent = enabled ? '🔊' : '🔇';
      topBtn.setAttribute('aria-pressed', String(!enabled));
      topBtn.setAttribute('aria-expanded', String(this.topAudioMenuOpen));
      topBtn.setAttribute('aria-label', 'Menu de áudio e Spotify');
      topBtn.className = `w-9 h-9 rounded-full backdrop-blur border flex items-center justify-center text-base shadow-sm hover:scale-105 transition ${
        enabled
          ? 'bg-white/75 border-white/80 text-[#3b1f6e]'
          : 'bg-rose-100/95 border-rose-300 text-rose-700'
      } ${musicActive ? 'ring-2 ring-emerald-400' : ''}`;
    }
    const chatMuteBtn = this.root.querySelector('#btn-chat-mute') as HTMLButtonElement | null;
    if (chatMuteBtn) {
      chatMuteBtn.textContent = enabled ? '🔊 Som' : '🔇 Mudo';
      chatMuteBtn.setAttribute('aria-pressed', String(!enabled));
      chatMuteBtn.setAttribute('aria-label', enabled ? 'Silenciar áudio' : 'Ativar áudio');
      chatMuteBtn.className = `px-3 py-1.5 rounded-full text-xs font-extrabold shadow-sm border transition ${
        enabled
          ? 'bg-white/95 border-purple-200 text-[#4c2a85] hover:bg-purple-50'
          : 'bg-rose-100 border-rose-300 text-rose-800 hover:bg-rose-200'
      }`;
    }
    if (this.topAudioMenuOpen) {
      this.refreshTopAudioDropdownDOM();
    }
  }

  private async playCurrentMiauSpeech(
    autoSpeakTTS = true,
    notifyIfTextOnly = false
  ): Promise<void> {
    if (!this.profile.soundEnabled) return;
    soundService.unlockAudio();
    if (!autoSpeakTTS) {
      soundService.playMeow(1.05);
      return;
    }
    if (notifyIfTextOnly && miauSpeechService.isTextOnlyFallbackActive()) {
      this.showToast('Voz por IA pausada momentaneamente — mantendo texto e miados!');
    }
    await miauSpeechService.speakPhrase(
      this.currentSpeech.meowPrefix,
      this.currentSpeech.text,
      { withLeadingMeow: true, pitchMultiplier: 1.05, fallbackMeowOnError: true }
    );
  }

  private async sendChatToMiau(
    userText: string,
    voiceClip?: { audioDataUrl?: string; audioDurationMs?: number }
  ): Promise<void> {
    const trimmed = userText.trim();
    if (!trimmed || this.isThinking) return;

    this.ensureProfileDefaults();
    soundService.unlockAudio();
    this.lastUserInteractionAt = Date.now();
    this.lastProactivePromptAt = Date.now();
    this.hasUserGesture = true;
    this.isThinking = true;
    this.currentSpeech = {
      meowPrefix: 'Miau...',
      text: '(Ouvindo você com carinho...)',
    };
    this.updateSpeechDOM();

    const recentHistory = this.messages.slice(-4);
    const contextSnapshot = buildConversationContextSnapshot(this.humanProfile);
    const userPersistPromise = this.persistMessage(
      {
        sender: 'user',
        meowPrefix: '',
        text: trimmed,
        mood: 'happy',
        audioDataUrl: voiceClip?.audioDataUrl,
        audioDurationMs: voiceClip?.audioDurationMs,
      },
      true
    );
    this.refreshChatModalIfOpen();

    const shouldSafetyFilter = shouldApplyMinorSafety(
      contextSnapshot.user.age,
      this.parentalConfig.strictAiFilter
    );
    if (shouldSafetyFilter && isUnsafeTopicForMinorClient(trimmed)) {
      this.currentSpeech = {
        meowPrefix: 'Miau!',
        text: MINOR_REFUSAL_TEXT,
      };
      this.mood = 'happy';
      this.isThinking = false;
      this.lastUserInteractionAt = Date.now();
      this.lastProactivePromptAt = Date.now();
      this.updateSpeechDOM();
      this.updateCharacterSvgDOM();
      void this.playCurrentMiauSpeech(true);
      await userPersistPromise;
      await this.persistMessage(
        {
          sender: 'miau',
          meowPrefix: 'Miau!',
          text: MINOR_REFUSAL_TEXT,
          mood: 'happy',
        },
        true
      );
      this.refreshChatModalIfOpen();
      return;
    }

    const memChatRes = recordMemoryChatMessage(
      this.affectiveMemory,
      trimmed,
      shouldSafetyFilter
    );
    if (memChatRes.changed) {
      this.affectiveMemory = memChatRes.memory;
      this.persistAffectiveMemoryCloudSafe();
    }

    try {
      const reply = await askMiau({
        message: trimmed,
        history: recentHistory,
        stats: this.profile.stats,
        equipped: this.profile.equipped,
        petName: this.profile.petName,
        temporalContext: contextSnapshot.temporal,
        userContext: contextSnapshot.user,
        affectiveMemory: buildAffectiveMemoryContext(
          this.affectiveMemory,
          shouldSafetyFilter
        ),
        strictFilter: this.parentalConfig.strictAiFilter,
      });

      this.currentSpeech = {
        meowPrefix: reply.meowPrefix,
        text: reply.text,
      };
      this.mood = reply.mood;
      this.profile.stats.fun = Math.min(100, this.profile.stats.fun + 5);
      this.profile.stats.happiness = Math.min(
        100,
        this.profile.stats.happiness + 7
      );
      this.profile.progress.chatsCount += 1;
      this.addRewards(5, 8, {
        category: 'care',
        description: 'Bate-papo com o Miau',
      });
      this.evaluateAchievements();

      this.isThinking = false;
      this.lastUserInteractionAt = Date.now();
      this.lastProactivePromptAt = Date.now();
      this.triggerMiauReaction('jump');
      hapticService.coin();
      this.updateSpeechDOM();
      this.updateStatusBarsDOM();
      this.updateCharacterSvgDOM();
      void this.playCurrentMiauSpeech(true);

      const miauPersistPromise = (async () => {
        await userPersistPromise;
        await this.persistMessage(
          {
            sender: 'miau',
            meowPrefix: reply.meowPrefix,
            text: reply.text,
            mood: reply.mood,
          },
          true
        );
        this.refreshChatModalIfOpen();
        await this.persistStats();
      })();
      this.refreshChatModalIfOpen();
      await miauPersistPromise;
    } catch (error) {
      this.isThinking = false;
      hapticService.warning();
      if (
        error instanceof GeminiApiError &&
        error.code === 'MISSING_GEMINI_API_KEY'
      ) {
        this.currentSpeech = {
          meowPrefix: 'Miau!',
          text: '(Falta configurar a chave GEMINI_API_KEY nas configurações do servidor para ativar minha IA.)',
        };
        this.showToast('Configure GEMINI_API_KEY nas Environment Variables.');
      } else if (
        error instanceof GeminiApiError &&
        (error.code === 'MODEL_UNAVAILABLE' || error.code === 'QUOTA_EXHAUSTED')
      ) {
        this.currentSpeech = {
          meowPrefix: 'Miau...',
          text: '(Os servidores de IA estão bem cheios agora, tente enviar de novo em alguns segundinhos!)',
        };
        this.showToast('Alta demanda na IA no momento — tentando restabelecer...');
      } else {
        const msg =
          error instanceof Error
            ? error.message
            : 'Não consegui responder agora. Tente novamente!';
        this.currentSpeech = {
          meowPrefix: 'Miau?',
          text: `(${msg})`,
        };
      }
      this.updateSpeechDOM();
      this.refreshChatModalIfOpen();
    } finally {
      this.isThinking = false;
      if (this.currentSpeech.text === '(Ouvindo você com carinho...)') {
        this.currentSpeech = {
          meowPrefix: 'Miau!',
          text: '(Estou aqui com você! Pode mandar outra mensagem.)',
        };
        this.updateSpeechDOM();
        this.refreshChatModalIfOpen();
      }
    }
  }

  private async handleMiniGameComplete(res: MiniGameResult): Promise<void> {
    this.ensureProfileDefaults();
    this.lastUserInteractionAt = Date.now();
    this.lastProactivePromptAt = Date.now();
    this.activeMiniGame = 'none';
    this.activeModal = 'none';
    this.profile.stats.fun = Math.min(100, this.profile.stats.fun + res.funBoost);
    this.profile.stats.happiness = Math.min(
      100,
      this.profile.stats.happiness +
        Math.min(18, Math.max(6, Math.round(res.funBoost * 0.8)))
    );
    this.profile.progress.gamesPlayed += 1;

    const recs = this.profile.gameRecords!;
    const prevRec = recs[res.gameId];
    const isNewRecord = res.score > prevRec.highScore && prevRec.highScore > 0;
    const recordBonus = isNewRecord ? 20 : 0;
    const rawCoins = res.coinsEarned + recordBonus;
    const ecoClaim = claimMinigameCoins(this.profile.ownerId || 'guest', rawCoins);
    const totalCoinsGained = ecoClaim.coinsGranted;

    const nextStage = Math.max(prevRec.maxStage, res.stageReached || 1);
    const beatStage = (res.stageReached || 1) > prevRec.maxStage;
    recs[res.gameId] = {
      highScore: Math.max(prevRec.highScore, res.score),
      maxStage: nextStage,
      bestTimeSec:
        prevRec.bestTimeSec === 0
          ? res.durationSec
          : Math.max(prevRec.bestTimeSec, res.durationSec),
      totalCoins: prevRec.totalCoins + totalCoinsGained,
      plays: prevRec.plays + 1,
    };
    this.appendGameMatchHistory(res, totalCoinsGained);

    if (isNewRecord) {
      this.recordProgressionMilestone({
        kind: 'score_record',
        title: `Novo recorde em ${res.gameName}`,
        detail: `${res.score.toLocaleString('pt-BR')} pts • Fase ${res.stageReached || 1}`,
        gameId: res.gameId,
        score: res.score,
        stage: res.stageReached || 1,
      });
    } else if (beatStage) {
      this.recordProgressionMilestone({
        kind: 'stage_up',
        title: `Fase ${nextStage} alcançada em ${res.gameName}`,
        detail: `Pontuação: ${res.score.toLocaleString('pt-BR')} pts`,
        gameId: res.gameId,
        score: res.score,
        stage: nextStage,
      });
    }

    this.addRewards(totalCoinsGained, res.xpEarned, {
      category: 'minigame',
      description: `${res.gameName} (${res.score} pts • Fase ${res.stageReached || 1})`,
    });
    const unlockedNew = this.evaluateAchievements();
    if (res.gameId === 'pacmiau') {
      this.recordMissionProgress({ type: 'pacmiau_score', score: res.score });
    }
    soundService.playCoin();
    if (res.performanceTier === 'gold' || isNewRecord) {
      hapticService.achievement();
    } else {
      hapticService.coin();
    }

    this.mood =
      res.performanceTier === 'gold'
        ? 'affectionate'
        : res.performanceTier === 'silver'
          ? 'playful'
          : 'happy';

    const coinSuffix =
      totalCoinsGained > 0
        ? `+${totalCoinsGained} moedas!`
        : 'cota diária de jogos atingida — ganhe mais moedas estudando!';

    if (isNewRecord) {
      this.currentSpeech = {
        meowPrefix: 'NOVO RECORDE!! 🏆',
        text: `(${res.gameName}: ${res.score} pts • Fase ${res.stageReached}! ${coinSuffix})`,
      };
    } else if (res.performanceTier === 'gold') {
      this.currentSpeech = {
        meowPrefix: 'Miau!! 🏆',
        text: `(${res.gameName}: ${res.summaryText}! ${coinSuffix})`,
      };
    } else if (res.performanceTier === 'silver') {
      this.currentSpeech = {
        meowPrefix: 'Miau! ✨',
        text: `(${res.gameName}: ${res.summaryText}! ${coinSuffix})`,
      };
    } else {
      this.currentSpeech = {
        meowPrefix: 'Purrr~ 🐾',
        text: `(${res.gameName}: ${res.summaryText}! ${coinSuffix})`,
      };
    }

    this.render();
    this.triggerMiauReaction('spin');
    this.spawnFloatingParticle(res.performanceTier === 'gold' ? '🏆' : '🎮');
    if (!unlockedNew) {
      this.showToast(
        totalCoinsGained === 0
          ? `${res.gameName}: +${res.xpEarned} XP! (Cota diária de jogos completa; estude para +🪙)`
          : isNewRecord
            ? `🏆 Novo Recorde em ${res.gameName}! +${totalCoinsGained} moedas`
            : `${res.gameName}: +${totalCoinsGained} moedas e +${res.xpEarned} XP!`
      );
    }
    if (isNewRecord) {
      this.recordAffectiveMilestone(
        `Novo recorde em ${res.gameName} (${res.score} pts)`
      );
    } else if (res.performanceTier === 'gold') {
      this.recordAffectiveMilestone(
        `Medalha de Ouro em ${res.gameName} (${res.score} pts)`
      );
    }
    void this.persistStats();
    void (async () => {
      try {
        await this.syncRankingEntry();
        await this.refreshRankingsAndEvaluateTop3();
      } catch {
        // Ignore non-blocking ranking refresh error
      }
    })();
    void this.reactToMiniGamePerformance(res);
  }

  private async reactToMiniGamePerformance(res: MiniGameResult): Promise<void> {
    const tierDesc =
      res.performanceTier === 'gold'
        ? 'excelente (medalha de ouro)'
        : res.performanceTier === 'silver'
          ? 'muito bom (medalha de prata)'
          : 'divertido (iniciante/bronze)';
    const prompt = `Acabamos de jogar o minijogo "${res.gameName}" juntos! Meu resultado foi: ${res.summaryText}, desempenho ${tierDesc}, e ganhamos ${res.coinsEarned} moedas. Reaja e comente de forma carinhosa e divertida sobre o meu desempenho!`;

    const contextSnapshot = buildConversationContextSnapshot(this.humanProfile);
    try {
      const reply = await askMiau({
        message: prompt,
        history: this.messages,
        stats: this.profile.stats,
        equipped: this.profile.equipped,
        petName: this.profile.petName,
        temporalContext: contextSnapshot.temporal,
        userContext: contextSnapshot.user,
      });
      if (this.isThinking || this.activeModal === 'chat') return;
      this.lastProactivePromptAt = Date.now();
      this.currentSpeech = {
        meowPrefix: reply.meowPrefix,
        text: reply.text,
      };
      this.mood = reply.mood;
      await this.persistMessage({
        sender: 'miau',
        meowPrefix: reply.meowPrefix,
        text: reply.text,
        mood: reply.mood,
      });
      this.updateSpeechDOM();
      this.updateCharacterSvgDOM();
      this.refreshChatModalIfOpen();
      void this.playCurrentMiauSpeech(true);
    } catch (err) {
      console.warn('Não foi possível gerar comentário de IA do minijogo:', err);
      this.speakCurrentCaption();
    }
  }

  private updateStatusBarsDOM(): void {
    this.ensureProfileDefaults();
    patchStatusBarsAndHeaderDom(this.root, this.profile);
    this.syncXR();
  }

  private updateSpeechDOM(): void {
    patchSpeechBubbleDom(this.root, this.currentSpeech);
    this.syncXR();
  }

  private updateCharacterSvgDOM(): void {
    const svgWrap = this.root.querySelector('#miau-svg-container');
    if (svgWrap) {
      svgWrap.innerHTML = renderMiauSvg(
        this.mood,
        this.profile.equipped,
        this.isSleeping,
        this.getEffectiveMiauEffect()
      );
    }
  }

  private updateSpeakerButtonDOM(): void {
    const btn = this.root.querySelector('#btn-speaker');
    if (!btn) return;
    btn.classList.toggle('ring-4', this.isSpeaking);
    btn.classList.toggle('ring-purple-300', this.isSpeaking);
    btn.classList.toggle('animate-pulse', this.isSpeaking);
  }

  private refreshChatModalIfOpen(): void {
    if (this.activeModal !== 'chat') return;
    const listEl = this.root.querySelector('#chat-history-list');
    if (!listEl) return;
    listEl.innerHTML = renderChatHistoryItemsHtml(
      this.messages,
      this.isThinking
    );
    listEl.scrollTop = listEl.scrollHeight;
    this.bindChatHistorySpeakButtons();
  }

  private bindChatHistorySpeakButtons(): void {
    this.root.querySelectorAll('[data-speak-msg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rawIdx = btn.getAttribute('data-speak-msg');
        const idx = rawIdx ? Number(rawIdx) : -1;
        const msg = this.messages[idx];
        if (!msg) return;
        soundService.unlockAudio();
        if (!this.profile.soundEnabled) {
          this.showToast('Som silenciado! Ative o áudio para ouvir o Miau.');
          return;
        }
        if (miauSpeechService.isTextOnlyFallbackActive()) {
          this.showToast('Voz por IA pausada momentaneamente — mantendo texto e miados!');
        }
        void miauSpeechService.speakPhrase(msg.meowPrefix, msg.text, {
          withLeadingMeow: true,
          pitchMultiplier: 1.05,
          fallbackMeowOnError: true,
        });
      });
    });

    this.root.querySelectorAll('[data-play-user-audio]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rawIdx = btn.getAttribute('data-play-user-audio');
        const idx = rawIdx ? Number(rawIdx) : -1;
        const msg = this.messages[idx];
        if (!msg?.audioDataUrl) return;
        soundService.unlockAudio();
        if (!this.profile.soundEnabled) {
          this.showToast('Som silenciado! Ative o áudio para ouvir sua gravação.');
          return;
        }
        miauSpeechService.cancel();
        if (this.activePlayingUserAudioBtn && this.activePlayingUserAudioBtn !== btn) {
          const prevDur = this.activePlayingUserAudioBtn.getAttribute('data-audio-label') || '🎙️ Ouvir áudio';
          this.activePlayingUserAudioBtn.textContent = prevDur;
        }
        const buttonEl = btn as HTMLElement;
        if (!buttonEl.getAttribute('data-audio-label')) {
          buttonEl.setAttribute('data-audio-label', buttonEl.textContent?.trim() || '🎙️ Ouvir áudio');
        }
        const originalLabel = buttonEl.getAttribute('data-audio-label') || '🎙️ Ouvir áudio';
        this.activePlayingUserAudioBtn = buttonEl;
        void soundService
          .playAudioDataUrl(
            msg.audioDataUrl,
            () => {
              buttonEl.textContent = '🔊 Tocando...';
            },
            () => {
              if (this.activePlayingUserAudioBtn === buttonEl) {
                this.activePlayingUserAudioBtn = null;
              }
              buttonEl.textContent = originalLabel;
            }
          )
          .catch(() => {
            if (this.activePlayingUserAudioBtn === buttonEl) {
              this.activePlayingUserAudioBtn = null;
            }
            buttonEl.textContent = originalLabel;
            this.showToast('Não foi possível reproduzir este áudio no navegador.');
          });
      });
    });
  }

  private updateMicButtonsDOM(): void {
    const applyState = (btn: Element | null) => {
      if (!btn) return;
      btn.classList.toggle('bg-rose-500', this.isRecordingMic);
      btn.classList.toggle('animate-pulse', this.isRecordingMic);
      btn.classList.toggle('scale-110', this.isRecordingMic);
      btn.classList.toggle('bg-[#7b52b8]', !this.isRecordingMic);
      btn.setAttribute(
        'aria-label',
        this.isRecordingMic
          ? 'Solte para enviar áudio'
          : 'Segure para gravar mensagem de áudio'
      );
    };
    applyState(this.root.querySelector('#btn-mic'));
    applyState(this.root.querySelector('#btn-modal-mic'));

    const quickInput = this.root.querySelector(
      '#quick-chat-input'
    ) as HTMLInputElement | null;
    if (quickInput) {
      quickInput.placeholder = this.isRecordingMic
        ? '🔴 Gravando... solte para enviar!'
        : 'Fale com o Miau...';
    }
    const modalInput = this.root.querySelector(
      '#modal-chat-input'
    ) as HTMLInputElement | null;
    if (modalInput) {
      modalInput.placeholder = this.isRecordingMic
        ? '🔴 Gravando... solte para enviar!'
        : 'Digite ou segure 🎙️ para falar...';
    }
    const banner = this.root.querySelector('#modal-mic-holding-banner');
    if (banner) {
      banner.classList.toggle('hidden', !this.isRecordingMic);
    }
  }

  private bindHoldMicButtons(): void {
    this.activeHoldCleanup?.();
    this.activeHoldCleanup = null;

    const attachHoldHandlers = (btn: HTMLElement | null) => {
      if (!btn) return;
      btn.addEventListener('contextmenu', (e) => {
        e.preventDefault();
      });
      btn.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (this.isHoldPressed) return;
        e.preventDefault();
        soundService.unlockAudio();
        this.hasUserGesture = true;
        this.lastUserInteractionAt = Date.now();
        this.isHoldPressed = true;
        this.isRecordingMic = true;
        this.updateMicButtonsDOM();
        this.showToast('🎙️ Gravando... solte para enviar!');

        let permissionError = false;
        const startPromise = soundService.startRecording().catch((err) => {
          const msg = err instanceof Error ? err.message : '';
          if (!msg.includes('cancelada antes de iniciar')) {
            permissionError = true;
          }
          throw err;
        });

        let released = false;
        const finishHold = async () => {
          if (released) return;
          released = true;
          window.removeEventListener('pointerup', onRelease);
          window.removeEventListener('pointercancel', onRelease);
          window.removeEventListener('blur', onRelease);
          this.activeHoldCleanup = null;
          this.isHoldPressed = false;
          this.isRecordingMic = false;
          this.updateMicButtonsDOM();

          if (!soundService.isRecordingActive()) {
            soundService.cancelRecording();
            try {
              await startPromise;
            } catch {
              // Handled via permissionError check below
            }
            if (permissionError) {
              this.showToast('Permissão de microfone necessária para falar.');
            } else {
              this.showToast('Segure o botão do microfone enquanto fala e solte para enviar!');
            }
            return;
          }

          try {
            const rec = await soundService.stopRecording();
            if (rec.durationMs < 240 || !rec.audioBase64) {
              this.showToast('Segure o microfone enquanto fala e solte para enviar!');
              return;
            }
            if (rec.peakRms < 0.0012) {
              this.showToast('Fale um pouquinho mais perto do microfone para o Miau ouvir!');
              return;
            }
            await this.processRecordedVoiceClip(rec);
          } catch (err) {
            this.showToast(
              err instanceof Error ? err.message : 'Erro ao enviar áudio.'
            );
          }
        };

        const onRelease = () => {
          void finishHold();
        };

        this.activeHoldCleanup = () => {
          window.removeEventListener('pointerup', onRelease);
          window.removeEventListener('pointercancel', onRelease);
          window.removeEventListener('blur', onRelease);
          this.isHoldPressed = false;
          this.isRecordingMic = false;
          soundService.cancelRecording();
        };

        window.addEventListener('pointerup', onRelease, { once: true });
        window.addEventListener('pointercancel', onRelease, { once: true });
        window.addEventListener('blur', onRelease, { once: true });
      });
    };

    attachHoldHandlers(this.root.querySelector('#btn-mic') as HTMLElement | null);
    attachHoldHandlers(this.root.querySelector('#btn-modal-mic') as HTMLElement | null);
  }

  private async processRecordedVoiceClip(rec: {
    audioBase64: string;
    dataUrl: string;
    mimeType: string;
    durationMs: number;
  }): Promise<void> {
    this.showToast('Ouvindo e entendendo sua voz...');
    this.currentSpeech = {
      meowPrefix: 'Miau...',
      text: '(Ouvindo seu áudio com carinho...)',
    };
    this.updateSpeechDOM();

    const userAge = buildConversationContextSnapshot(this.humanProfile).user.age;
    let res: { transcript: string; safetyBlocked?: boolean; safeReply?: string };
    try {
      res = await transcribeUserAudioDetailed(rec.audioBase64, rec.mimeType, {
        mode: 'conversation',
        userAge,
        strictFilter: this.parentalConfig.strictAiFilter,
      });
    } catch (err) {
      await this.persistMessage(
        {
          sender: 'user',
          meowPrefix: '',
          text: '🎙️ Mensagem de voz',
          mood: 'happy',
          audioDataUrl: rec.dataUrl,
          audioDurationMs: rec.durationMs,
        },
        true
      );
      const fallbackMsg =
        err instanceof Error && err.message
          ? err.message
          : 'Não consegui entender o áudio agora, mas você pode ouvir sua gravação ou enviar por texto!';
      this.currentSpeech = { meowPrefix: 'Miau?', text: `(${fallbackMsg})` };
      this.updateSpeechDOM();
      this.refreshChatModalIfOpen();
      this.showToast(fallbackMsg);
      return;
    }

    if (res.safetyBlocked) {
      const safeText = res.safeReply || MINOR_REFUSAL_TEXT;
      await this.persistMessage(
        {
          sender: 'user',
          meowPrefix: '',
          text: res.transcript || '🎙️ Mensagem de voz',
          mood: 'happy',
          audioDataUrl: rec.dataUrl,
          audioDurationMs: rec.durationMs,
        },
        true
      );
      this.currentSpeech = { meowPrefix: 'Miau!', text: safeText };
      this.mood = 'happy';
      this.updateSpeechDOM();
      this.updateCharacterSvgDOM();
      void this.playCurrentMiauSpeech(true);
      await this.persistMessage(
        {
          sender: 'miau',
          meowPrefix: 'Miau!',
          text: safeText,
          mood: 'happy',
        },
        true
      );
      this.refreshChatModalIfOpen();
      return;
    }

    if (res.transcript.trim()) {
      await this.sendChatToMiau(res.transcript, {
        audioDataUrl: rec.dataUrl,
        audioDurationMs: rec.durationMs,
      });
      return;
    }

    // Caso o áudio tenha som mas as palavras tenham ficado muito baixinhas, ainda salva para ambos ouvirem
    await this.persistMessage(
      {
        sender: 'user',
        meowPrefix: '',
        text: '🎙️ Mensagem de voz',
        mood: 'happy',
        audioDataUrl: rec.dataUrl,
        audioDurationMs: rec.durationMs,
      },
      true
    );
    const gentleRetry =
      'Ouvi seu áudio, mas ficou bem baixinho! Pode falar um pouquinho mais perto do microfone?';
    this.currentSpeech = { meowPrefix: 'Miau?', text: `(${gentleRetry})` };
    this.mood = 'playful';
    this.updateSpeechDOM();
    this.updateCharacterSvgDOM();
    void this.playCurrentMiauSpeech(true);
    await this.persistMessage(
      {
        sender: 'miau',
        meowPrefix: 'Miau?',
        text: gentleRetry,
        mood: 'playful',
      },
      true
    );
    this.refreshChatModalIfOpen();
    this.showToast('Áudio enviado! Fale pertinho do microfone na próxima.');
  }

  public render(): void {
    if (this.screen === 'preloader') {
      spotifyMusicService.setDockGameVisibility(false);
      this.renderPreloader();
    } else if (this.screen === 'login') {
      spotifyMusicService.setDockGameVisibility(false);
      this.renderLogin();
    } else {
      const musicContext =
        this.activeMiniGame !== 'none' || this.activeModal === 'games'
          ? 'games'
          : this.activeModal === 'learn' || this.activeModal === 'smart_review'
            ? 'learn'
            : 'room';
      spotifyMusicService.setActiveContext(musicContext);
      spotifyMusicService.setDockGameVisibility(true);
      this.renderGame();
    }
  }

  private renderPreloader(): void {
    this.root.innerHTML = renderPreloaderHtml(this.preloaderProgress);
  }

  private renderLogin(): void {
    this.root.innerHTML = renderLoginScreenHtml({
      authMode: this.authMode,
      showPassword: this.showPassword,
      authError: this.authError,
      authNotice: this.authNotice,
      showLegalModal: this.activeModal === 'legal',
      legalDoc: this.legalDoc,
      installGuideHtml: this.showInstallGuideModal
        ? renderInstallGuideModalHtml()
        : '',
    });

    bindLoginScreenEvents(this.root, this.authMode, {
      onTogglePassword: (savedEmail, savedPw, savedName) => {
        this.showPassword = !this.showPassword;
        this.renderLogin();
        const newName = this.root.querySelector(
          '#login-fullname'
        ) as HTMLInputElement | null;
        const newEmail = this.root.querySelector(
          '#login-email'
        ) as HTMLInputElement | null;
        const newPw = this.root.querySelector(
          '#login-password'
        ) as HTMLInputElement | null;
        if (newName && savedName) newName.value = savedName;
        if (newEmail) newEmail.value = savedEmail;
        if (newPw) newPw.value = savedPw;
      },
      onSwitchMode: (nextMode) => {
        this.authError = '';
        this.authNotice = '';
        this.authMode = nextMode;
        this.renderLogin();
      },
      onGoogleSignIn: async () => {
        this.authError = '';
        this.authNotice = '';
        this.activeAuthMethod = 'google';
        try {
          await signInWithGoogle();
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          if (msg.includes('popup-closed')) {
            this.authError = 'Login com Google cancelado.';
          } else if (msg.includes('unauthorized-domain')) {
            this.authError = `Domínio (${window.location.hostname}) não autorizado no Firebase Authentication. Adicione este domínio em Authentication > Settings > Authorized domains no projeto Firebase.`;
          } else if (msg.includes('popup-blocked')) {
            this.authError =
              'O navegador bloqueou a janela do Google. Permita pop-ups para este site e tente novamente.';
          } else {
            this.authError = `Não foi possível entrar com o Google: ${msg}`;
          }
          this.renderLogin();
        }
      },
      onSubmitCredentials: async (emailOrUser, password, fullName) => {
        this.authError = '';
        this.authNotice = '';
        if (this.authMode === 'forgot') {
          if (!emailOrUser.includes('@')) {
            this.authError = 'Informe um e-mail válido para recuperar a senha.';
            this.renderLogin();
            return;
          }
          try {
            await resetPassword(emailOrUser);
            this.authNotice =
              'E-mail de recuperação enviado! Confira sua caixa de entrada.';
          } catch (err) {
            this.authError =
              err instanceof Error
                ? err.message
                : 'Erro ao enviar recuperação.';
          }
          this.renderLogin();
          return;
        }

        if (emailOrUser.includes('@')) {
          try {
            if (this.authMode === 'register') {
              this.pendingRegistrationFullName = (fullName || '')
                .trim()
                .slice(0, 80);
              this.activeAuthMethod = 'email_register';
              await registerWithEmail(emailOrUser, password, fullName);
            } else {
              this.activeAuthMethod = 'email_password';
              await signInWithEmail(emailOrUser, password);
            }
            return;
          } catch (err) {
            this.pendingRegistrationFullName = '';
            this.authError = formatFirebaseAuthError(err);
            this.renderLogin();
            return;
          }
        } else {
          this.activeAuthMethod = 'local';
          this.enterDemoMode(fullName || emailOrUser);
        }
      },
      onOpenLegal: (doc) => {
        this.legalDoc = doc;
        this.activeModal = 'legal';
        this.renderLogin();
      },
      onCloseLegal: () => {
        this.activeModal = 'none';
        this.renderLogin();
      },
      onInstallApp: () => {
        void this.handleInstallAppClick();
      },
      onCloseInstallGuide: () => {
        this.showInstallGuideModal = false;
        this.render();
      },
    });
  }

  private renderGame(): void {
    this.ensureProfileDefaults();
    syncEasyReadBodyClass(this.screenPrefs.easyReadMode);
    const s = this.profile.stats;
    const bgId = this.profile.equipped.background;
    const theme = getRoomThemeClasses(bgId, this.isSleeping);
    const isNight = isNightRoomBackground(bgId, this.isSleeping);
    const petName = (this.profile.petName || 'Miau').trim() || 'Miau';
    const routineDone = this.profile.dailyRoutine?.completedSlots.length || 0;
    const activeRoutineCount = this.getActiveWindowSlots().length;
    const activeRoomDef = getHouseRoomDef(this.activeRoom);
    const effectiveEffect = this.getEffectiveMiauEffect();
    const screenLimit = getScreenLimitStatus(this.parentalConfig);
    const showScreenLockOverlay =
      screenLimit.locked && this.activeModal !== 'parental';
    const hasParentalPin = Boolean(this.parentalConfig.pinHash);

    this.root.innerHTML = `
      <div class="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#dfd0ff] via-[#cbb1fb] to-[#b896f5] md:p-4">
        <div class="relative w-full h-full md:max-w-[440px] md:max-h-[860px] md:rounded-[42px] md:border-[6px] md:border-white/80 md:shadow-[0_24px_70px_rgba(64,33,117,0.3)] overflow-hidden flex flex-col bg-gradient-to-b ${theme.wall}">
          ${theme.useWallpaper ? '<div class="pointer-events-none absolute inset-0 miau-wallpaper z-0"></div>' : ''}

          <!-- Night / Sleep Dimmer -->
          <div class="pointer-events-none absolute inset-0 transition-opacity duration-500 bg-indigo-950/35 z-10 ${this.isSleeping ? 'opacity-100' : 'opacity-0'}"></div>

          <!-- Top Header -->
          <header class="relative z-20 px-4 pt-3.5 pb-1.5 flex items-center justify-between gap-2">
            <button id="btn-menu" aria-label="Abrir menu" class="w-10 h-10 rounded-full bg-white/60 backdrop-blur border border-white/80 flex items-center justify-center text-[#3b1f6e] shadow-sm hover:scale-105 transition shrink-0">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
                <path stroke-linecap="round" d="M4 7h16M4 12h16M4 17h16"/>
              </svg>
            </button>

            <div class="min-w-0 flex-1 text-center px-1">
              <h1 id="hud-pet-name" class="font-display text-xl sm:text-2xl font-bold ${isNight ? 'text-white' : 'text-[#2d1b4e]'} tracking-tight truncate">🐾 ${escapeHtml(petName)}</h1>
              <p id="hud-room-name" class="text-[10px] font-extrabold uppercase tracking-wider ${isNight ? 'text-purple-200/85' : 'text-[#5b468f]/85'} leading-none mt-0.5">${activeRoomDef.emoji} ${escapeHtml(activeRoomDef.label)}</p>
            </div>

            <div class="flex items-center gap-1.5 shrink-0">
              <div id="top-audio-menu-wrap" class="relative">
                <button
                  id="btn-top-sound"
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded="${this.topAudioMenuOpen}"
                  aria-pressed="${!this.profile.soundEnabled}"
                  aria-label="Menu de áudio e Spotify"
                  class="w-9 h-9 rounded-full backdrop-blur border flex items-center justify-center text-base shadow-sm hover:scale-105 transition ${
                    this.profile.soundEnabled
                      ? 'bg-white/75 border-white/80 text-[#3b1f6e]'
                      : 'bg-rose-100/95 border-rose-300 text-rose-700'
                  } ${spotifyMusicService.getEffectivePlayback().shouldPlay ? 'ring-2 ring-emerald-400' : ''}"
                >${this.profile.soundEnabled ? '🔊' : '🔇'}</button>
                <div id="top-audio-dropdown-host">${
                  this.topAudioMenuOpen ? this.renderTopAudioDropdownMarkup() : ''
                }</div>
              </div>
              ${
                this.screenPrefs.showCoinsBadge
                  ? `<button id="btn-open-wallet" type="button" title="Ver extrato de moedas e evolução" class="flex items-center gap-1.5 bg-[#4a3566]/85 hover:bg-[#5c3691] active:scale-95 text-white rounded-full pl-1.5 pr-3 py-1 shadow-md border border-white/30 transition cursor-pointer">
                       <span class="w-6 h-6 rounded-full bg-gradient-to-br from-yellow-300 to-amber-500 border border-yellow-100 flex items-center justify-center text-xs font-extrabold text-amber-900 shadow-inner">$</span>
                       <span id="miau-coins" class="text-sm font-extrabold">${this.profile.coins.toLocaleString('pt-BR')}</span>
                     </button>`
                  : ''
              }
            </div>
          </header>

          <!-- Interactive House Room Switcher -->
          ${renderRoomSwitcherHtml(this.activeRoom, isNight)}

          ${
            !pwaService.isOnline
              ? `<div class="relative z-20 mx-auto mb-1 px-3 py-0.5 rounded-full bg-amber-500/90 text-white text-[10px] font-extrabold shadow">
                   📡 Modo Offline — dados salvos localmente
                 </div>`
              : ''
          }

          <!-- Status Bars & Quick Badges (Collapsible & Configurable Visibility) -->
          ${renderCollapsibleStatusSectionHtml({
            showStatusBars: this.screenPrefs.showStatusBars,
            showStatusBadges: this.screenPrefs.showStatusBadges,
            collapsed: this.screenPrefs.collapseStatusPanel,
            stats: s,
            unlockedCount: (this.profile.unlockedAchievements || []).length,
            totalAchievements: ACHIEVEMENTS.length,
            routineDone,
            routineTotal: ROUTINE_SCHEDULE.length,
            activeRoutineCount,
            isSleeping: this.isSleeping,
            level: this.profile.level,
          })}

          <!-- House Room Stage, Themed Scenery, Room Props & Miau -->
          <main id="miau-stage" class="relative flex-1 flex flex-col items-center justify-center overflow-hidden ${activeRoomDef.backdropTintClass}">
            ${
              theme.showFloor
                ? `<div class="absolute inset-x-0 bottom-0 h-[44%] bg-gradient-to-b ${theme.floor} border-t border-white/35"></div>`
                : ''
            }
            <div id="miau-room-scenery" class="absolute inset-0 pointer-events-none z-0">
              ${renderRoomScenerySvg(this.profile.equipped.background, this.isSleeping)}
            </div>

            <!-- Room-Specific Interactive Props & Controls -->
            ${renderRoomInteractiveOverlayHtml({
              activeRoom: this.activeRoom,
              petName,
              isSleeping: this.isSleeping,
              isNight,
              fridgeOpen: this.kitchenFridgeOpen,
              bathFoamPct: this.bathFoamPct,
              lullabyPlaying: soundService.isLullabyPlaying(),
              coins: this.profile.coins,
              hygiene: this.profile.stats.hygiene,
              bathCoinsRemaining: (() => {
                const snap = getCoinEconomySnapshot(this.profile.ownerId || 'guest');
                return Math.max(0, snap.bathDailyCap - snap.bathCoinsToday);
              })(),
            })}

            <!-- Cleaning / Push Opt-in Banner -->
            ${
              this.isCleaningMode && this.activeRoom !== 'bathroom'
                ? `<div class="absolute top-2 z-20 glass-pill px-4 py-1.5 rounded-full text-xs font-extrabold text-cyan-800 animate-bounce">
                     🫧 Esfregue ou toque no Miau para ensaboar!
                   </div>`
                : this.activeRoom !== 'bathroom' &&
                    (this.profile.stats.hunger < 35 ||
                      this.profile.stats.hygiene < 35 ||
                      this.profile.stats.sleep < 35) &&
                    pushNotificationService.shouldOfferRoomPrompt()
                  ? `<div class="absolute top-2 z-20 glass-pill px-3 py-1.5 rounded-full flex items-center gap-2 shadow-md max-w-[92%]">
                       <span class="text-[11px] font-extrabold text-[#3b1f6e] truncate">🔔 Avisar quando Miau precisar?</span>
                       <button id="btn-room-enable-push" type="button" class="px-2.5 py-0.5 rounded-full bg-[#6e45a5] text-white text-[10px] font-extrabold shrink-0 hover:brightness-110">Ativar</button>
                       <button id="btn-room-dismiss-push" type="button" aria-label="Dispensar aviso" class="text-[11px] font-bold text-[#7a60a8] px-1 shrink-0">✕</button>
                     </div>`
                  : ''
            }

            <!-- Interactive Miau Character -->
            <div
              id="miau-character-wrap"
              role="button"
              tabindex="0"
              aria-label="${this.activeRoom === 'bathroom' ? `Esfregar sabonete em ${escapeHtml(petName)}` : `Fazer carinho em ${escapeHtml(petName)}`}"
              style="${this.activeRoom === 'bathroom' || this.isCleaningMode ? 'touch-action:none;' : ''}"
              class="relative z-10 w-[235px] h-[210px] sm:w-[260px] sm:h-[230px] cursor-pointer active:scale-95 transition-transform"
            >
              <div id="miau-svg-container" class="w-full h-full">
                ${renderMiauSvg(this.mood, this.profile.equipped, this.isSleeping, effectiveEffect)}
              </div>
            </div>
          </main>

          <!-- AI Speech Bubble + Input Area (Collapsible) -->
          ${renderCollapsibleSpeechAndChatHtml({
            showSpeechAndChat: this.screenPrefs.showSpeechAndChat,
            collapseSpeechBox: this.screenPrefs.collapseSpeechBox,
            collapseChatBox: this.screenPrefs.collapseChatBox,
            petName,
            meowPrefix: this.currentSpeech.meowPrefix,
            speechText: this.currentSpeech.text,
            avatarUrl: MIAU_AVATAR_URL,
            isRecordingMic: this.isRecordingMic,
          })}

          <!-- Bottom Navigation Bar (Collapsible) -->
          ${renderCollapsibleBottomNavHtml({
            collapsed: this.screenPrefs.collapseBottomNav,
            activeModal: this.activeModal,
            isCleaningMode: this.isCleaningMode,
          })}

          <!-- Toast Notification -->
          <div
            id="miau-toast"
            class="pointer-events-none ${this.toastMessage ? 'opacity-100' : 'opacity-0'} transition-opacity duration-300 absolute top-16 left-1/2 -translate-x-1/2 z-40 bg-[#3b1f6e]/95 text-white text-xs font-bold px-4 py-2 rounded-full shadow-lg whitespace-nowrap max-w-[90%] truncate"
          >${escapeHtml(this.toastMessage)}</div>

          <!-- Active Drawer / Modal -->
          ${this.activeModal !== 'none' ? this.renderModal() : ''}
          ${
            this.onboardingActive && this.activeModal === 'none'
              ? renderOnboardingOverlayHtml({
                  step: this.onboardingStep,
                  petName,
                  step2ActionDone: this.onboardingStep2Done,
                  isNight,
                })
              : ''
          }
          ${this.showInstallGuideModal ? renderInstallGuideModalHtml() : ''}
          ${
            showScreenLockOverlay
              ? `
                <div id="parental-screen-lock-overlay" class="fixed inset-0 z-40 flex items-center justify-center bg-indigo-950/80 backdrop-blur-md p-4">
                  <div class="w-full max-w-sm rounded-3xl p-5 bg-white border-2 border-purple-200 shadow-2xl text-center flex flex-col gap-3.5">
                    <div class="w-16 h-16 mx-auto rounded-2xl bg-amber-100 border border-amber-200 flex items-center justify-center text-3xl">⏰</div>
                    <div>
                      <h2 class="font-display text-xl font-bold text-[#3b1f6e]">Tempo de tela de hoje concluído!</h2>
                      <p class="text-xs font-semibold text-[#6b4d9e] mt-1">
                        O ${escapeHtml(petName)} descansou após ${screenLimit.usedMinutes} min de diversão e estudo (limite: ${screenLimit.limitMinutes} min).
                      </p>
                    </div>
                    <form id="parental-lock-form" class="flex flex-col gap-2.5 text-left">
                      <label class="text-[11px] font-extrabold text-[#4c2a85] text-center">
                        ${
                          hasParentalPin
                            ? 'Responsável: digite o PIN de 4 dígitos para liberar'
                            : `Responsável: ${escapeHtml(this.parentalScreenLockChallenge.question)}`
                        }
                      </label>
                      <input
                        id="parental-lock-input"
                        type="${hasParentalPin ? 'password' : 'text'}"
                        inputmode="numeric"
                        maxlength="${hasParentalPin ? 4 : 6}"
                        autocomplete="off"
                        placeholder="${hasParentalPin ? 'PIN (4 dígitos)' : 'Resposta'}"
                        class="w-full rounded-2xl border-2 border-purple-200 bg-purple-50/70 px-4 py-2.5 text-center font-display text-base font-bold text-[#3b1f6e]"
                      />
                      ${
                        this.parentalScreenLockError
                          ? `<p class="text-xs font-extrabold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-1.5 text-center">${escapeHtml(this.parentalScreenLockError)}</p>`
                          : ''
                      }
                      <div class="grid grid-cols-2 gap-2 pt-1">
                        <button
                          type="submit"
                          data-lock-extra="30"
                          class="min-h-[42px] py-2 px-3 rounded-xl bg-[#6e45a5] hover:bg-[#5c3691] text-white font-extrabold text-xs shadow-sm transition"
                        >
                          +30 min extras
                        </button>
                        <button
                          type="submit"
                          data-lock-extra="0"
                          class="min-h-[42px] py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-sm transition"
                        >
                          Liberar por hoje
                        </button>
                      </div>
                    </form>
                    <button
                      id="btn-lock-open-parental"
                      type="button"
                      class="text-xs font-extrabold text-[#6e45a5] hover:underline"
                    >
                      🛡️ Abrir Área dos Responsáveis
                    </button>
                  </div>
                </div>
              `
              : ''
          }
          ${
            this.activeTriggeredAlarm
              ? renderActiveAlarmOverlayHtml({
                  alarm: this.activeTriggeredAlarm,
                  petName,
                  avatarUrl: MIAU_AVATAR_URL,
                  isNight,
                })
              : ''
          }
        </div>
      </div>
    `;

    this.bindGameEvents();
  }

  private renderModal(): string {
    this.ensureProfileDefaults();
    let body = '';
    if (this.activeModal === 'feed') {
      body = renderFeedModalHtml();
    } else if (this.activeModal === 'clean') {
      body = renderCleanModalHtml(
        this.profile.stats.hygiene,
        getCoinEconomySnapshot(this.profile.ownerId || 'guest')
      );
    } else if (this.activeModal === 'games') {
      body = renderGamesHubModalHtml(this.profile, this.activeMiniGame);
    } else if (this.activeModal === 'customize') {
      body = renderCustomizeModalHtml(this.profile, this.shopTab, {
        previewEquipped: this.previewEquipped,
        mood: this.mood,
      });
    } else if (this.activeModal === 'chat') {
      const chatUserAge = buildConversationContextSnapshot(this.humanProfile).user
        .age;
      const shouldFilterMem = shouldApplyMinorSafety(
        chatUserAge,
        this.parentalConfig.strictAiFilter
      );
      body = renderChatModalHtml({
        petName: this.profile.petName,
        liveStatus: this.liveStatus,
        hasLiveSession: Boolean(this.liveSession),
        liveTranscript: this.liveTranscript,
        messages: this.messages,
        soundEnabled: this.profile.soundEnabled,
        isRecordingMic: this.isRecordingMic,
        isThinking: this.isThinking,
        memorySummary: formatAffectiveMemorySummary(
          this.affectiveMemory,
          shouldFilterMem
        ),
      });
    } else if (this.activeModal === 'achievements') {
      body = renderAchievementsModalHtml(this.profile);
    } else if (this.activeModal === 'ranking') {
      const currentEntry = this.buildCurrentRankingEntry();
      const pool = this.buildCombinedRankingPool();
      body = renderRankingModalHtml({
        currentEntry,
        leaderboard: pool,
        rankingLoading: this.rankingLoading,
        activeTab: this.rankingTab,
        schoolingFilter: this.rankingSchoolingFilter,
        gameRecords: this.profile.gameRecords!,
        matchHistory: this.loadGameMatchHistory(),
        positionsByCategory: computeAllCategoryPositions(pool, currentEntry.id),
        rankingRewards: this.rankingRewards,
        userCoins: this.profile.coins,
      });
    } else if (this.activeModal === 'routine') {
      const ownerId =
        this.firebaseUser?.uid || (this.isDemoSession ? 'demo' : 'guest');
      pushNotificationService.setOwner(ownerId);
      const pushPrefs = pushNotificationService.getPrefs(ownerId);
      const dailyMissions = loadDailyMissionsSnapshot(ownerId);
      const writingProg = this.educationBundle
        ? this.educationBundle.loadWritingProgress(ownerId)
        : undefined;
      if (!this.educationBundle) {
        void this.ensureEducationBundle().then(() => {
          if (this.screen === 'game' && this.activeModal === 'routine') {
            this.render();
          }
        });
      }
      body = renderRoutineModalHtml(
        this.profile,
        this.isSleeping,
        (slot, now) => this.isSlotInWindow(slot, now),
        writingProg,
        {
          supported: pushNotificationService.isSupported(),
          enabled: pushPrefs.enabled,
          permission: pushNotificationService.getPermission(),
          threshold: pushPrefs.threshold,
        },
        dailyMissions
      );
    } else if (this.activeModal === 'menu') {
      const ownerId =
        this.firebaseUser?.uid || (this.isDemoSession ? 'demo' : 'guest');
      const dailyMissionsSnap = loadDailyMissionsSnapshot(ownerId);
      const unlockedCount = (this.profile.unlockedAchievements || []).length;
      const routineDone = this.profile.dailyRoutine?.completedSlots.length || 0;
      const visibleHudCount = [
        this.screenPrefs.showStatusBars,
        this.screenPrefs.showStatusBadges,
        this.screenPrefs.showSpeechAndChat,
        this.screenPrefs.showCoinsBadge,
      ].filter(Boolean).length;
      const musicCfg = spotifyMusicService.getConfig();
      const musicEff = spotifyMusicService.getEffectivePlayback();
      const agendaSnap = agendaAlarmService.getSnapshot();
      const activeAlarms = agendaSnap.alarms.filter((a) => a.enabled);
      const currentEntry = this.buildCurrentRankingEntry();
      const menuPositions = computeAllCategoryPositions(
        this.buildCombinedRankingPool(),
        currentEntry.id
      );
      body = renderMenuModalHtml({
        accountLabel:
          this.firebaseUser?.displayName ||
          this.firebaseUser?.email ||
          'Modo Demonstração Local',
        isFirebaseAccount: Boolean(this.firebaseUser),
        humanProfile: this.humanProfile,
        unlockedCount,
        routineDoneCount: routineDone,
        coins: this.profile.coins,
        overallRank: menuPositions.all.rank,
        dailyMissions: {
          completedCount: dailyMissionsSnap.missions.filter((m) => m.completed)
            .length,
          totalCount: dailyMissionsSnap.missions.length,
          currentStreak: dailyMissionsSnap.currentStreak,
        },
        musicSummary: {
          isPlaying: musicEff.shouldPlay,
          label: musicCfg.spotifyLabel || 'Spotify e Ambiente Miau',
          statusLabel: musicEff.shouldPlay
            ? 'Tocando'
            : musicCfg.isMuted
              ? 'Silenciada'
              : musicCfg.isPlaying
                ? musicEff.label
                : 'Configurar',
        },
        agendaSummary: {
          activeCount: activeAlarms.length,
          nextAlarmLabel:
            activeAlarms.length > 0
              ? `Próximo: ${activeAlarms[0].time} • ${activeAlarms[0].title}`
              : undefined,
        },
        visibleHudCount,
      });
    } else if (this.activeModal === 'profile') {
      body = this.profileModal.render();
    } else if (
      this.activeModal === 'learn' ||
      this.activeModal === 'progress_report' ||
      this.activeModal === 'smart_review' ||
      this.activeModal === 'parental'
    ) {
      const edu = this.educationBundle;
      if (!edu || !this.learnTracks) {
        void this.ensureEducationBundle().then(() => {
          if (
            this.screen === 'game' &&
            (this.activeModal === 'learn' ||
              this.activeModal === 'progress_report' ||
              this.activeModal === 'smart_review' ||
              this.activeModal === 'parental')
          ) {
            this.render();
          }
        });
        body = `
          <div class="flex-1 flex flex-col items-center justify-center gap-3 text-[#4c2a85] py-12">
            <div class="w-11 h-11 rounded-full border-4 border-purple-200 border-t-purple-700 animate-spin"></div>
            <p class="font-extrabold text-sm">Carregando módulos educativos...</p>
          </div>
        `;
      } else if (this.activeModal === 'learn') {
        body =
          this.activeLearnTrack !== 'none' &&
          this.learnTracks.hasTrack(this.activeLearnTrack)
            ? this.learnTracks.renderTrack(this.activeLearnTrack)
            : edu.renderLearnModalHtml(this.humanProfile, this.learnPreviewLevel);
      } else if (this.activeModal === 'progress_report') {
        const ownerId =
          this.firebaseUser?.uid || (this.isDemoSession ? 'demo' : 'guest');
        body = edu.renderProgressReportModalHtml(
          edu.buildEducationProgressReport(ownerId),
          this.progressReportTab
        );
      } else if (this.activeModal === 'smart_review' && this.smartReviewState) {
        body = edu.renderSmartReviewModalHtml({
          state: this.smartReviewState,
          equipped: this.profile.equipped,
          petName: this.profile.petName,
        });
      } else if (this.activeModal === 'parental') {
        const ownerId =
          this.firebaseUser?.uid || (this.isDemoSession ? 'demo' : 'guest');
        body = edu.renderParentalDashboardModalHtml({
          state: this.parentalDashboardState,
          config: this.parentalConfig,
          report: edu.buildEducationProgressReport(ownerId),
          isFirebaseAccount: Boolean(this.firebaseUser),
          petName: this.profile.petName,
        });
      }
    } else if (this.activeModal === 'settings') {
      const ownerId =
        this.firebaseUser?.uid || (this.isDemoSession ? 'demo' : 'guest');
      pushNotificationService.setOwner(ownerId);
      body = renderSettingsModalHtml({
        petName: this.profile.petName,
        screenPrefs: this.screenPrefs,
        soundEnabled: this.profile.soundEnabled,
        cameraPermission: this.cameraPermission,
        pushState: {
          supported: pushNotificationService.isSupported(),
          permission: pushNotificationService.getPermission(),
          prefs: pushNotificationService.getPrefs(ownerId),
          webPushActive: pushNotificationService.hasActiveWebPushSubscription(),
        },
        pushTestPreview: this.pushTestPreview,
      });
    } else if (this.activeModal === 'music') {
      const musicCfg = spotifyMusicService.getConfig();
      if (!this.musicDraftInput) {
        this.musicDraftInput = musicCfg.spotifyInput;
        this.musicDraftLabel = musicCfg.spotifyLabel;
      }
      body = renderSpotifyMusicModalHtml({
        config: musicCfg,
        effective: spotifyMusicService.getEffectivePlayback(),
        authState: spotifyMusicService.getAuthState(),
        library: spotifyMusicService.getLibraryState(),
        libraryTab: this.musicLibraryTab,
        sfxVolume: soundService.getSfxVolume(),
        soundEnabled: this.profile.soundEnabled,
        formError: this.musicFormError,
        draftSpotifyInput: this.musicDraftInput,
        draftLabel: this.musicDraftLabel,
        draftSearchQuery: this.musicSearchQuery,
      });
    } else if (this.activeModal === 'agenda') {
      const snap = agendaAlarmService.getSnapshot();
      const notifSupported = typeof Notification !== 'undefined';
      const notifPerm = notifSupported ? Notification.permission : 'unsupported';
      body = renderAgendaAlarmModalHtml({
        alarms: snap.alarms,
        completionLogs: snap.completionLogs,
        draft: this.agendaDraft,
        notificationSupported: notifSupported,
        notificationPermission: notifPerm,
        soundEnabled: this.profile.soundEnabled,
        petName: this.profile.petName,
      });
    } else if (this.activeModal === 'wallet') {
      const ownerId = this.getCurrentOwnerId();
      const currentEntry = this.buildCurrentRankingEntry();
      const pool = this.buildCombinedRankingPool();
      const positions = computeAllCategoryPositions(pool, currentEntry.id);
      const refreshedSummary = normalizeWalletSummary(ownerId, {
        ...this.walletSummary,
        ownerId,
        playerName: this.getPlayerDisplayName(),
        email: this.firebaseUser?.email || this.walletSummary.email || '',
        currentCoins: this.profile.coins,
        highestCoins: Math.max(
          this.walletSummary.highestCoins,
          this.profile.coins
        ),
        level: this.profile.level,
        xp: this.profile.xp,
        totalScore: Math.max(
          this.walletSummary.totalScore,
          currentEntry.totalScore
        ),
        bestStage: Math.max(
          this.walletSummary.bestStage,
          currentEntry.bestStage
        ),
        overallRank: positions.all.rank || this.walletSummary.overallRank,
        lastPlatform: this.getActivePlatform(),
        lastAuthMethod: this.resolveAuthMethod(this.firebaseUser),
      });
      this.walletSummary = refreshedSummary;
      body = renderWalletEvolutionModalHtml({
        petName: this.profile.petName || 'Miau',
        summary: refreshedSummary,
        leaderboardRank: positions.all.rank,
        totalPlayers: positions.all.totalPlayers,
        ledger: this.coinLedger,
        progressionLog: this.progressionLog,
        gameRecords: this.profile.gameRecords!,
        activeTab: this.walletTab,
        isSyncing: this.walletSyncing,
        lastSyncAtMs: this.lastWalletSyncAtMs,
        isAuthenticated: Boolean(this.firebaseUser && !this.isDemoSession),
      });
    } else if (this.activeModal === 'support') {
      body = renderSupportModalHtml(
        this.supportDraft,
        this.buildSupportWhatsAppUrl(this.supportDraft)
      );
    }

    const useNightModal = shouldUseNightModalTheme(
      this.profile.equipped.background,
      this.isSleeping
    );
    return `
      <div id="modal-fullscreen" class="fixed inset-0 z-30 flex flex-col bg-gradient-to-b from-[#ede4ff] via-[#e4d5fc] to-[#d9c4fa] overflow-hidden ${useNightModal ? 'miau-night-modal' : ''}">
        <div class="w-full max-w-4xl mx-auto h-full flex flex-col p-4 md:p-6 min-h-0">
          ${body}
        </div>
      </div>
    `;
  }

  private openConversarModal(): void {
    this.activeModal = 'chat';
    this.lastUserInteractionAt = Date.now();
    this.hasUserGesture = true;
    const ctx = buildConversationContextSnapshot(this.humanProfile);
    const now = Date.now();
    const lastMsg = this.messages[this.messages.length - 1];
    const hasRecentMiauCheckIn =
      lastMsg?.sender === 'miau' &&
      now - lastMsg.createdAtMs < 90_000 &&
      now - this.lastFriendModalGreetAt < 120_000;

    if (!hasRecentMiauCheckIn) {
      this.lastFriendModalGreetAt = now;
      const greeting = buildFriendGreeting(ctx, this.profile.petName);
      this.currentSpeech = {
        meowPrefix: greeting.meowPrefix,
        text: greeting.text,
      };
      this.mood = greeting.mood;
      this.render();
      void this.playCurrentMiauSpeech(true);
      void this.persistMessage(
        {
          sender: 'miau',
          meowPrefix: greeting.meowPrefix,
          text: greeting.text,
          mood: greeting.mood,
        },
        true
      ).then(() => this.refreshChatModalIfOpen());
    } else {
      this.render();
      if (lastMsg) {
        this.currentSpeech = {
          meowPrefix: lastMsg.meowPrefix || 'Miau!',
          text: lastMsg.text,
        };
        void this.playCurrentMiauSpeech(true);
      }
    }
  }

  private bindGameEvents(): void {
    this.ballController?.dispose();
    this.ballController = null;
    if (
      this.screen === 'game' &&
      this.activeModal === 'none' &&
      !this.isSleeping &&
      !this.isCleaningMode &&
      (this.activeRoom === 'living' || this.activeRoom === 'playroom')
    ) {
      const stageEl = this.root.querySelector('#miau-stage') as HTMLElement | null;
      const charWrapEl = this.root.querySelector('#miau-character-wrap') as HTMLElement | null;
      if (stageEl) {
        this.ballController = mountInteractiveBall(stageEl, charWrapEl, () => {
          this.handleQuickPlay('ball');
        });
      }
    }

    // House room switcher
    this.root.querySelectorAll('[data-room-switch]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextRoom = btn.getAttribute('data-room-switch') as HouseRoomId | null;
        if (!nextRoom || nextRoom === this.activeRoom) return;
        this.activeRoom = nextRoom;
        this.kitchenFridgeOpen = false;
        this.isCleaningMode = false;
        if (nextRoom !== 'bathroom' && this.bathFoamPct === 0) {
          this.bathScrubStartedDirty = false;
        }
        const { memory: roomMem } = recordMemoryActivityTime(
          this.affectiveMemory,
          new Date(),
          nextRoom
        );
        this.affectiveMemory = roomMem;
        this.persistAffectiveMemoryCloudSafe();
        hapticService.tap();
        this.render();
      });
    });

    // Kitchen interactive props (fridge & bowl)
    this.root.querySelector('#btn-room-fridge')?.addEventListener('click', () => {
      hapticService.tap();
      this.kitchenFridgeOpen = !this.kitchenFridgeOpen;
      this.render();
    });
    this.root.querySelector('#btn-room-close-fridge')?.addEventListener('click', () => {
      this.kitchenFridgeOpen = false;
      this.render();
    });
    this.root.querySelector('#btn-room-all-foods')?.addEventListener('click', () => {
      this.kitchenFridgeOpen = false;
      this.activeModal = 'feed';
      this.render();
    });
    this.root.querySelector('#btn-room-bowl')?.addEventListener('click', () => {
      this.kitchenFridgeOpen = false;
      this.handleQuickFeed();
    });

    // Bathroom interactive props (soap scrub + showerhead rinse)
    const updateFoamDom = (nextPct: number) => {
      const prevHasFoam = this.bathFoamPct >= 20;
      this.bathFoamPct = nextPct;
      const pctEl = this.root.querySelector('#bath-foam-pct');
      const barEl = this.root.querySelector('#bath-foam-bar') as HTMLElement | null;
      if (pctEl) pctEl.textContent = `${Math.round(nextPct)}%`;
      if (barEl) barEl.style.width = `${Math.round(nextPct)}%`;
      if (!prevHasFoam && nextPct >= 20) {
        this.updateCharacterSvgDOM();
      }
    };

    const applyBathScrubDelta = (deltaPx: number) => {
      if (this.profile.stats.hygiene < BATH_NEED_HYGIENE_MAX) {
        this.bathScrubStartedDirty = true;
      }
      const nextPct = advanceBathFoamProgress(this.bathFoamPct, deltaPx);
      updateFoamDom(nextPct);
      const now = performance.now();
      if (now - this.lastBathFeedbackAt >= 180) {
        this.lastBathFeedbackAt = now;
        soundService.playBubble();
        hapticService.bubbles();
        this.spawnFloatingParticle('🫧');
        if (this.profile.stats.hygiene < 100) {
          this.profile.stats.hygiene = Math.min(100, this.profile.stats.hygiene + 3);
        }
        this.profile.stats.happiness = Math.min(100, this.profile.stats.happiness + 1);
        this.updateStatusBarsDOM();
      }
    };

    this.root.querySelector('#btn-room-soap')?.addEventListener('click', () => {
      const firstSoapWhileClean =
        this.bathFoamPct < 20 &&
        this.profile.stats.hygiene >= BATH_NEED_HYGIENE_MAX &&
        !this.bathScrubStartedDirty;
      applyBathScrubDelta(120);
      this.triggerMiauReaction('bounce');
      if (firstSoapWhileClean) {
        this.showToast(
          `Miau já está limpinho (${Math.round(this.profile.stats.hygiene)}%)! Moedas do banho liberam abaixo de ${BATH_NEED_HYGIENE_MAX}%.`
        );
      } else if (this.bathFoamPct >= 80) {
        this.showToast('Agora toque no 🚿 Chuveirinho para enxaguar!');
      }
    });

    this.root.querySelector('#btn-room-showerhead')?.addEventListener('click', () => {
      this.ensureProfileDefaults();
      const ownerId = this.profile.ownerId || 'guest';
      const hygieneBeforeRinse = this.profile.stats.hygiene;
      const effectiveHygiene = this.bathScrubStartedDirty
        ? Math.min(hygieneBeforeRinse, BATH_NEED_HYGIENE_MAX - 1)
        : hygieneBeforeRinse;
      const hadSoapFoam = this.bathFoamPct >= 20;
      const foamBonus = this.bathFoamPct >= 40 ? 15 : 8;
      this.bathFoamPct = 0;
      this.bathScrubStartedDirty = false;
      this.isCleaningMode = false;
      soundService.playShakeDrops();

      const bathClaim = claimBathCoins(ownerId, 14, effectiveHygiene);
      const earnedCoins = bathClaim.coinsGranted;
      const neededHygieneIncrease = hygieneBeforeRinse < 100 || hadSoapFoam;

      if (earnedCoins > 0) {
        hapticService.coin();
      } else {
        hapticService.bubbles();
      }

      this.profile.stats.hygiene = Math.min(
        100,
        this.profile.stats.hygiene + (hadSoapFoam ? 30 + foamBonus : 22)
      );
      this.profile.stats.happiness = Math.min(100, this.profile.stats.happiness + 12);
      if (effectiveHygiene < BATH_NEED_HYGIENE_MAX || hygieneBeforeRinse < 92) {
        this.profile.progress.cleanCount += 1;
        this.recordMissionProgress({ type: 'bath' });
      }
      this.addRewards(
        earnedCoins,
        earnedCoins > 0 ? 12 : neededHygieneIncrease ? 4 : 0,
        { category: 'bath', description: 'Banho com chuveirinho' }
      );
      const claimedRoutine = this.claimRoutineSlot('bath');
      this.evaluateAchievements();
      this.mood = 'happy';
      this.currentSpeech = claimedRoutine
        ? {
            meowPrefix: 'Brrr! 🚿⏰',
            text: `(Banho completo no horário! Sacudi as gotinhas! +${claimedRoutine.bonusCoins + earnedCoins} moedas!)`,
          }
        : earnedCoins > 0
          ? {
              meowPrefix: 'Brrr! 🚿✨',
              text: `(Chuveirinho gostoso! Sacudi toda a água e estou cheiroso! +🪙 ${earnedCoins} moedas!)`,
            }
          : bathClaim.reason === 'not_needed'
            ? {
                meowPrefix: 'Brrr! 🚿✨',
                text: `(Já estou limpinho! Moedas do banho só liberam quando a higiene estiver abaixo de ${BATH_NEED_HYGIENE_MAX}%.)`,
              }
            : bathClaim.reason === 'cooldown'
              ? {
                  meowPrefix: 'Brrr! 🚿✨',
                  text: `(Acabei de tomar banho! Novo bônus em ${formatMinutesCountdown(Math.ceil(bathClaim.cooldownRemainingSec / 60))}.)`,
                }
              : {
                  meowPrefix: 'Brrr! 🚿✨',
                  text: '(Cota diária de moedas do banho completa! Estude nas lições para ganhar mais!)',
                };
      this.render();
      this.setTemporaryMiauEffect('bath_shake', 1900);
      this.spawnFloatingParticle('💧');
      this.spawnFloatingParticle('✨');
      this.speakCurrentCaption();
      void this.persistStats();
    });

    // Bedroom interactive props (lamp & lullaby)
    this.root.querySelector('#btn-room-lamp')?.addEventListener('click', () => {
      hapticService.tap();
      if (!this.isSleeping) {
        this.setTemporaryMiauEffect('yawning', 600);
        window.setTimeout(() => {
          if (!this.isSleeping) {
            this.activeMiauEffect = 'none';
            this.toggleSleep();
          }
        }, 420);
      } else {
        this.toggleSleep();
      }
    });
    this.root.querySelector('#btn-room-lullaby')?.addEventListener('click', () => {
      hapticService.tap();
      if (soundService.isLullabyPlaying()) {
        soundService.stopLullaby();
        this.showToast('Música de ninar pausada.');
      } else {
        soundService.unlockAudio();
        soundService.startLullaby();
        this.spawnFloatingParticle('🎶');
        this.showToast('🎶 Tocando música de ninar suave...');
      }
      this.render();
    });

    // Playroom interactive props (scratcher & toybox)
    this.root.querySelector('#btn-room-scratcher')?.addEventListener('click', () => {
      if (this.isSleeping) this.toggleSleep();
      this.ensureProfileDefaults();
      soundService.playScratch();
      hapticService.play();
      this.profile.stats.fun = Math.min(100, this.profile.stats.fun + 14);
      this.profile.stats.happiness = Math.min(100, this.profile.stats.happiness + 10);
      const claim = claimBallCoins(this.profile.ownerId || 'guest', 6);
      this.addRewards(claim.coinsGranted, 6, {
        category: 'care',
        description: 'Brincadeira no arranhador',
      });
      this.evaluateAchievements();
      this.mood = 'playful';
      this.currentSpeech = {
        meowPrefix: 'Scratch! 🐾',
        text:
          claim.coinsGranted > 0
            ? `(Adoro o arranhador! Minhas garras ficaram afiadas! +🪙 ${claim.coinsGranted})`
            : '(Que arranhador gostoso! Estude no Vamos Aprender para ganhar mais moedas!)',
      };
      this.updateStatusBarsDOM();
      this.updateSpeechDOM();
      this.setTemporaryMiauEffect('scratching', 1500);
      this.spawnFloatingParticle('🐾');
      this.speakCurrentCaption();
      void this.persistStats();
    });
    this.root.querySelector('#btn-room-toybox')?.addEventListener('click', () => {
      hapticService.tap();
      this.activeModal = 'games';
      this.render();
    });

    // Pet Miau or rub soap bubbles in bathroom / cleaning mode
    const miauWrap = this.root.querySelector('#miau-character-wrap');
    miauWrap?.addEventListener('pointerdown', (e) => {
      if (this.activeRoom !== 'bathroom' && !this.isCleaningMode) return;
      const pe = e as PointerEvent;
      this.lastBathPointer = { x: pe.clientX, y: pe.clientY };
    });
    miauWrap?.addEventListener('pointermove', (e) => {
      if (this.activeRoom !== 'bathroom' && !this.isCleaningMode) return;
      if (!this.lastBathPointer) return;
      const pe = e as PointerEvent;
      const dist = Math.hypot(
        pe.clientX - this.lastBathPointer.x,
        pe.clientY - this.lastBathPointer.y
      );
      if (dist >= 12) {
        this.lastBathPointer = { x: pe.clientX, y: pe.clientY };
        applyBathScrubDelta(dist);
      }
    });
    const clearBathPointer = () => {
      this.lastBathPointer = null;
    };
    miauWrap?.addEventListener('pointerup', clearBathPointer);
    miauWrap?.addEventListener('pointercancel', clearBathPointer);

    miauWrap?.addEventListener('click', () => {
      if (this.activeRoom === 'bathroom') {
        applyBathScrubDelta(75);
        this.triggerMiauReaction('bounce');
        void this.persistStats();
        return;
      }
      if (this.isCleaningMode) {
        this.ensureProfileDefaults();
        const ownerId = this.profile.ownerId || 'guest';
        const hygieneBeforeTap = this.profile.stats.hygiene;
        if (hygieneBeforeTap < BATH_NEED_HYGIENE_MAX) {
          this.bathScrubStartedDirty = true;
        }
        const neededWash = hygieneBeforeTap < 98;
        soundService.playBubble();
        hapticService.bubbles();
        this.profile.stats.hygiene = Math.min(100, this.profile.stats.hygiene + 8);
        this.profile.stats.happiness = Math.min(
          100,
          this.profile.stats.happiness + 3
        );
        this.addRewards(0, neededWash ? 2 : 0);
        this.spawnFloatingParticle('🫧');
        this.updateStatusBarsDOM();
        this.triggerMiauReaction('bounce');
        if (this.profile.stats.hygiene >= 98) {
          this.isCleaningMode = false;
          const effectiveHygiene = this.bathScrubStartedDirty
            ? Math.min(hygieneBeforeTap, BATH_NEED_HYGIENE_MAX - 1)
            : hygieneBeforeTap;
          this.bathScrubStartedDirty = false;
          const bathClaim = claimBathCoins(ownerId, 12, effectiveHygiene);
          const earnedCoins = bathClaim.coinsGranted;
          if (effectiveHygiene < BATH_NEED_HYGIENE_MAX || hygieneBeforeTap < 92) {
            this.profile.progress.cleanCount += 1;
            this.recordMissionProgress({ type: 'bath' });
          }
          this.addRewards(earnedCoins, earnedCoins > 0 ? 10 : 0, {
            category: 'bath',
            description: 'Banho de espuma do Miau',
          });
          const claimedRoutine = this.claimRoutineSlot('bath');
          this.evaluateAchievements();
          if (earnedCoins > 0 || claimedRoutine) {
            hapticService.coin();
          }
          this.currentSpeech = claimedRoutine
            ? {
                meowPrefix: 'Purrr~ ⏰',
                text: `(Obrigado pelo banho no horário! +${claimedRoutine.bonusCoins + earnedCoins} moedas de bônus!)`,
              }
            : earnedCoins > 0
              ? {
                  meowPrefix: 'Purrr~ ✨',
                  text: `(Obrigado pelo banho de espuma! Estou limpinho e reluzente! +🪙 ${earnedCoins})`,
                }
              : bathClaim.reason === 'not_needed'
                ? {
                    meowPrefix: 'Purrr~ ✨',
                    text: `(Já estava limpinho! Moedas do banho liberam abaixo de ${BATH_NEED_HYGIENE_MAX}% de higiene.)`,
                  }
                : bathClaim.reason === 'cooldown'
                  ? {
                      meowPrefix: 'Purrr~ ✨',
                      text: `(Banho fresquinho! Novo bônus em ${formatMinutesCountdown(Math.ceil(bathClaim.cooldownRemainingSec / 60))}.)`,
                    }
                  : {
                      meowPrefix: 'Purrr~ ✨',
                      text: '(Cota diária de moedas do banho completa! Estude nas lições para ganhar mais!)',
                    };
          this.render();
          this.setTemporaryMiauEffect('bath_shake', 1800);
          this.speakCurrentCaption();
        }
        void this.persistStats();
      } else {
        this.handlePetInteraction();
      }
    });

    this.root
      .querySelector('#btn-top-sound')
      ?.addEventListener('click', (e) => {
        e.stopPropagation();
        hapticService.tap();
        this.topAudioMenuOpen = !this.topAudioMenuOpen;
        if (this.topAudioMenuOpen && !spotifyMusicService.getAuthState().checked) {
          void spotifyMusicService.fetchAuthStatus();
        }
        this.refreshTopAudioDropdownDOM();
      });
    if (this.topAudioMenuOpen) {
      this.bindTopAudioDropdown();
    }

    // Speaker button & speech bubble tap
    this.root.querySelector('#btn-speaker')?.addEventListener('click', (e) => {
      e.stopPropagation();
      soundService.unlockAudio();
      void this.playCurrentMiauSpeech(true, true);
    });
    this.root
      .querySelector('#speech-bubble-card')
      ?.addEventListener('click', (e) => {
        const target = e.target as HTMLElement | null;
        if (target?.closest('#btn-speaker, #btn-toggle-speech-box')) return;
        soundService.unlockAudio();
        hapticService.tap();
        this.openConversarModal();
      });

    // Collapsible HUD panel toggles (free up space for the room & pet)
    this.root
      .querySelector('#btn-toggle-status-panel')
      ?.addEventListener('click', () => {
        this.screenPrefs.collapseStatusPanel =
          !this.screenPrefs.collapseStatusPanel;
        hapticService.tap();
        this.saveScreenPrefs();
        this.render();
      });
    this.root
      .querySelector('#btn-toggle-speech-box')
      ?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.screenPrefs.collapseSpeechBox =
          !this.screenPrefs.collapseSpeechBox;
        hapticService.tap();
        this.saveScreenPrefs();
        this.render();
      });
    this.root
      .querySelector('#btn-toggle-chat-box')
      ?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.screenPrefs.collapseChatBox = !this.screenPrefs.collapseChatBox;
        hapticService.tap();
        this.saveScreenPrefs();
        this.render();
      });
    this.root
      .querySelector('#btn-toggle-bottom-nav')
      ?.addEventListener('click', () => {
        this.screenPrefs.collapseBottomNav =
          !this.screenPrefs.collapseBottomNav;
        hapticService.tap();
        this.saveScreenPrefs();
        this.render();
      });

    // Quick chat form
    const chatForm = this.root.querySelector(
      '#quick-chat-form'
    ) as HTMLFormElement | null;
    const chatInput = this.root.querySelector(
      '#quick-chat-input'
    ) as HTMLInputElement | null;
    chatForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      soundService.unlockAudio();
      const val = chatInput?.value || '';
      if (!val.trim()) return;
      if (chatInput) chatInput.value = '';
      void this.sendChatToMiau(val);
    });

    // Mic hold-to-record buttons (main screen + Conversar modal)
    this.bindHoldMicButtons();

    // Sleep toggle & interactive status pills
    this.root
      .querySelector('#btn-sleep-toggle')
      ?.addEventListener('click', () => this.toggleSleep());
    this.root.querySelectorAll('[data-stat]').forEach((el) => {
      el.addEventListener('click', () => {
        const key = el.getAttribute('data-stat') as
          | 'hunger'
          | 'hygiene'
          | 'fun'
          | 'sleep'
          | 'happiness';
        if (key) this.handleStatPillClick(key);
      });
    });

    // Top menu & wallet & achievements
    this.root.querySelector('#btn-menu')?.addEventListener('click', () => {
      this.topAudioMenuOpen = false;
      this.activeModal = 'menu';
      this.render();
    });

    this.root.querySelector('#btn-open-wallet')?.addEventListener('click', () => {
      this.topAudioMenuOpen = false;
      this.activeModal = 'wallet';
      this.render();
    });

    this.root
      .querySelector('#btn-achievements')
      ?.addEventListener('click', () => {
        this.activeModal =
          this.activeModal === 'achievements' ? 'none' : 'achievements';
        this.render();
      });

    this.root.querySelector('#btn-routine')?.addEventListener('click', () => {
      this.activeModal = this.activeModal === 'routine' ? 'none' : 'routine';
      this.render();
    });

    // Bottom Navigation
    this.root.querySelectorAll('[data-nav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        hapticService.tap();
        const target = btn.getAttribute('data-nav') as ActiveModal;
        this.previewEquipped = null;
        this.profileModal.disposeCameraStream();
        this.isCleaningMode = false;
        this.activeMiniGame = 'none';
        this.miniGameCleanup?.();
        this.miniGameCleanup = null;
        if (target === 'chat' && this.activeModal !== 'chat') {
          this.openConversarModal();
          return;
        }
        this.activeModal = this.activeModal === target ? 'none' : target;
        this.render();
      });
    });

    // Full-screen close / back controls
    this.root.querySelectorAll('[data-modal-close]').forEach((btn) => {
      btn.addEventListener('click', () => this.closeActiveModal());
    });
    this.root
      .querySelector('#modal-close')
      ?.addEventListener('click', () => this.closeActiveModal());
    this.root
      .querySelector('#btn-chat-mute')
      ?.addEventListener('click', () => void this.toggleSoundMute());

    // Food actions
    this.root.querySelectorAll('[data-food]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-food');
        const food = FOOD_ITEMS.find((f) => f.id === id);
        if (!food) return;
        if (this.profile.coins < food.cost) {
          hapticService.warning();
          this.showToast('Moedas insuficientes! Brinque nos Minijogos para ganhar.');
          return;
        }
        this.ensureProfileDefaults();
        const neededFood = this.profile.stats.hunger < 85;
        if (!this.spendCoins(food.cost, 'food', `Alimentação: ${food.name}`)) {
          hapticService.warning();
          this.showToast('Moedas insuficientes! Brinque nos Minijogos para ganhar.');
          return;
        }
        this.profile.stats.hunger = Math.min(
          100,
          this.profile.stats.hunger + food.hungerBoost
        );
        this.profile.stats.fun = Math.min(
          100,
          this.profile.stats.fun + food.funBoost
        );
        const happyGain =
          food.happinessBoost ?? Math.max(4, Math.round(food.funBoost * 0.8));
        this.profile.stats.happiness = Math.min(
          100,
          this.profile.stats.happiness + happyGain
        );
        this.profile.progress.mealsFed += 1;
        this.addRewards(neededFood ? 6 : 0, food.xpReward, {
          category: 'care',
          description: `Carinho ao alimentar (${food.name})`,
        });
        const claimedRoutine = this.claimRoutineSlot('food');
        this.evaluateAchievements();
        soundService.playCrunch();
        hapticService.chomp();
        this.kitchenFridgeOpen = false;
        this.mood = 'eating';
        this.currentSpeech = claimedRoutine
          ? {
              meowPrefix: 'Nham nham! ⏰',
              text: `(Obrigado pelo ${food.name} no horário! +${claimedRoutine.bonusCoins} moedas bônus!)`,
            }
          : {
              meowPrefix: 'Nham nham! 😋',
              text: `(Obrigado pelo ${food.name}! Que delícia!)`,
            };
        this.activeModal = 'none';
        this.render();
        this.setTemporaryMiauEffect('chewing', 1700);
        this.triggerMiauReaction(
          food.id === 'food_salmon' || food.id === 'food_catnip'
            ? 'spin'
            : 'jump'
        );
        this.spawnFloatingParticle(food.emoji);
        this.speakCurrentCaption();
        void this.persistStats();
        window.setTimeout(() => {
          if (this.mood === 'eating') {
            this.mood = 'happy';
            this.updateCharacterSvgDOM();
          }
        }, 1600);
      });
    });

    // Clean modal buttons
    this.root.querySelector('#btn-instant-bath')?.addEventListener('click', () => {
      this.ensureProfileDefaults();
      const ownerId = this.profile.ownerId || 'guest';
      const hygieneBeforeBath = this.profile.stats.hygiene;
      const effectiveHygiene = this.bathScrubStartedDirty
        ? Math.min(hygieneBeforeBath, BATH_NEED_HYGIENE_MAX - 1)
        : hygieneBeforeBath;
      this.bathFoamPct = 0;
      this.bathScrubStartedDirty = false;
      soundService.playShakeDrops();
      const bathClaim = claimBathCoins(ownerId, 15, effectiveHygiene);
      const earnedCoins = bathClaim.coinsGranted;
      if (earnedCoins > 0) {
        hapticService.coin();
      } else {
        hapticService.bubbles();
      }
      const neededHygiene = hygieneBeforeBath < 95;
      this.profile.stats.hygiene = Math.min(100, this.profile.stats.hygiene + 35);
      this.profile.stats.happiness = Math.min(
        100,
        this.profile.stats.happiness + 10
      );
      if (effectiveHygiene < BATH_NEED_HYGIENE_MAX || hygieneBeforeBath < 92) {
        this.profile.progress.cleanCount += 1;
        this.recordMissionProgress({ type: 'bath' });
      }
      this.addRewards(earnedCoins, earnedCoins > 0 ? 12 : neededHygiene ? 4 : 0, {
        category: 'bath',
        description: 'Banho completo do Miau',
      });
      const claimedRoutine = this.claimRoutineSlot('bath');
      this.evaluateAchievements();
      this.currentSpeech = claimedRoutine
        ? {
            meowPrefix: 'Purrr~ ⏰',
            text: `(Obrigado pelo banho no horário! +${claimedRoutine.bonusCoins + earnedCoins} moedas!)`,
          }
        : earnedCoins > 0
          ? {
              meowPrefix: 'Purrr~ 🫧',
              text: `(Obrigado pelo banho quentinho! Estou cheiroso demais! +🪙 ${earnedCoins})`,
            }
          : bathClaim.reason === 'not_needed'
            ? {
                meowPrefix: 'Purrr~ 🫧',
                text: `(Já estou limpinho! Moedas do banho só liberam abaixo de ${BATH_NEED_HYGIENE_MAX}% de higiene.)`,
              }
            : bathClaim.reason === 'cooldown'
              ? {
                  meowPrefix: 'Purrr~ 🫧',
                  text: `(Banho fresquinho! Novo bônus em ${formatMinutesCountdown(Math.ceil(bathClaim.cooldownRemainingSec / 60))}.)`,
                }
              : {
                  meowPrefix: 'Purrr~ 🫧',
                  text: '(Cota diária de moedas do banho completa! Estude nas lições para ganhar mais!)',
                };
      this.activeModal = 'none';
      this.render();
      this.setTemporaryMiauEffect('bath_shake', 1900);
      this.spawnFloatingParticle('🫧');
      this.spawnFloatingParticle('✨');
      this.speakCurrentCaption();
      void this.persistStats();
    });

    this.root.querySelector('#btn-sponge-mode')?.addEventListener('click', () => {
      hapticService.tap();
      this.isCleaningMode = true;
      this.activeModal = 'none';
      this.render();
    });

    // Mini games launch & ranking
    this.root.querySelector('#btn-open-ranking')?.addEventListener('click', () => {
      void this.openRankingModal();
    });
    this.root.querySelector('#btn-ranking-back')?.addEventListener('click', () => {
      this.activeModal = 'games';
      this.render();
    });
    this.root
      .querySelector('#btn-ranking-open-shop')
      ?.addEventListener('click', () => {
        this.activeModal = 'customize';
        this.shopTab = 'hat';
        this.render();
      });
    this.root.querySelectorAll('[data-ranking-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.getAttribute('data-ranking-tab') as 'all' | GameId | null;
        if (!tab) return;
        this.rankingTab = tab;
        this.render();
      });
    });
    this.root.querySelectorAll('[data-ranking-schooling]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.getAttribute(
          'data-ranking-schooling'
        ) as RankingSchoolingFilter | null;
        if (!filter) return;
        this.rankingSchoolingFilter = filter;
        this.render();
      });
    });

    const launchGame = async (id: GameId) => {
      this.ensureProfileDefaults();
      const high = this.profile.gameRecords![id].highScore;
      this.activeMiniGame = id;
      this.render();
      const host = this.root.querySelector('#minigame-host') as HTMLElement | null;
      if (!host) return;
      host.innerHTML = `
        <div class="w-full h-full min-h-[260px] flex flex-col items-center justify-center gap-3 text-[#4c2a85]">
          <div class="w-10 h-10 rounded-full border-4 border-purple-200 border-t-purple-700 animate-spin"></div>
          <p class="font-bold text-sm">Carregando minijogo...</p>
        </div>
      `;
      let games: typeof import('./MiniGames');
      try {
        games = await import('./MiniGames');
      } catch (err) {
        console.error('Erro ao carregar minijogos:', err);
        this.activeMiniGame = 'none';
        this.showToast('Não foi possível abrir o minijogo agora.');
        this.render();
        return;
      }
      if (this.activeMiniGame !== id) return;
      const activeHost = this.root.querySelector('#minigame-host') as HTMLElement | null;
      if (!activeHost) return;
      activeHost.innerHTML = '';

      const onDone = (res: MiniGameResult) => void this.handleMiniGameComplete(res);
      const onExit = () => {
        this.miniGameCleanup?.();
        this.miniGameCleanup = null;
        this.activeMiniGame = 'none';
        this.render();
      };
      if (id === 'fish') {
        this.miniGameCleanup = games.mountFishCatchGame(
          activeHost,
          onDone,
          onExit,
          high,
          this.toggleSoundMute
        );
      } else if (id === 'memory') {
        this.miniGameCleanup = games.mountMemoryGame(
          activeHost,
          onDone,
          onExit,
          high,
          this.toggleSoundMute
        );
      } else if (id === 'escape') {
        this.miniGameCleanup = games.mountEscapeRunGame(
          activeHost,
          onDone,
          onExit,
          high,
          this.toggleSoundMute
        );
      } else if (id === 'pacmiau') {
        this.miniGameCleanup = games.mountPacMiauGame(
          activeHost,
          onDone,
          onExit,
          high,
          this.toggleSoundMute
        );
      } else if (id === 'maze') {
        this.miniGameCleanup = games.mountMilkMazeGame(
          activeHost,
          onDone,
          onExit,
          high,
          this.toggleSoundMute
        );
      } else {
        this.miniGameCleanup = games.mountGalaxyRatGame(
          activeHost,
          onDone,
          onExit,
          high,
          this.toggleSoundMute
        );
      }
    };

    this.root.querySelector('#start-fish-game')?.addEventListener('click', () => void launchGame('fish'));
    this.root.querySelector('#start-memory-game')?.addEventListener('click', () => void launchGame('memory'));
    this.root.querySelector('#start-escape-game')?.addEventListener('click', () => void launchGame('escape'));
    this.root.querySelector('#start-galaxy-game')?.addEventListener('click', () => void launchGame('galaxy'));
    this.root.querySelector('#start-pacmiau-game')?.addEventListener('click', () => void launchGame('pacmiau'));
    this.root.querySelector('#start-maze-game')?.addEventListener('click', () => void launchGame('maze'));

    // Routine modal quick actions
    this.root.querySelector('#btn-routine-feed')?.addEventListener('click', () => {
      this.activeModal = 'feed';
      this.render();
    });
    this.root.querySelector('#btn-routine-bath')?.addEventListener('click', () => {
      this.activeModal = 'clean';
      this.render();
    });
    this.root.querySelector('#btn-routine-sleep')?.addEventListener('click', () => {
      this.activeModal = 'none';
      if (!this.isSleeping) {
        this.toggleSleep();
      } else {
        this.render();
      }
    });
    this.root
      .querySelector('#btn-routine-open-writing')
      ?.addEventListener('click', () => {
        this.learnPreviewLevel = null;
        if (this.learnTracks) {
          this.learnTracks.resetTrack('infantil_escrita');
          this.activeLearnTrack = 'infantil_escrita';
        } else {
          this.pendingEducationTrack = 'infantil_escrita';
        }
        this.activeModal = 'learn';
        this.render();
      });
    this.root
      .querySelector('#btn-routine-push-action')
      ?.addEventListener('click', async () => {
        const ownerId =
          this.firebaseUser?.uid || (this.isDemoSession ? 'demo' : 'guest');
        const prefs = pushNotificationService.getPrefs(ownerId);
        if (prefs.enabled) {
          this.activeModal = 'settings';
          this.render();
          return;
        }
        await this.activatePushFromUI();
      });

    this.root
      .querySelector('#btn-room-enable-push')
      ?.addEventListener('click', () => {
        void this.activatePushFromUI();
      });
    this.root
      .querySelector('#btn-room-dismiss-push')
      ?.addEventListener('click', () => {
        pushNotificationService.dismissPromptTemporarily(3);
        this.render();
      });

    // Customize tabs & items (Loja 2.0: Chapéus, Acessórios, Fundos, Comidas & Experimentar)
    this.root.querySelectorAll('[data-shoptab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextTab = btn.getAttribute('data-shoptab') as ShopTab | null;
        if (!nextTab) return;
        this.shopTab = nextTab;
        this.render();
      });
    });

    this.root.querySelectorAll('[data-shop-try]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-shop-try');
        const item = SHOP_ITEMS.find((s) => s.id === id);
        if (!item) return;
        hapticService.tap();
        const currentlyPreviewed =
          this.previewEquipped?.[item.category] === item.id;
        if (currentlyPreviewed) {
          const nextPreview = { ...(this.previewEquipped ?? {}) };
          delete nextPreview[item.category];
          this.previewEquipped =
            Object.keys(nextPreview).length > 0 ? nextPreview : null;
        } else {
          this.previewEquipped = {
            ...(this.previewEquipped ?? {}),
            [item.category]: item.id,
          };
        }
        this.render();
      });
    });

    this.root
      .querySelectorAll('[data-shop-try-stop]')
      .forEach((btn) => {
        btn.addEventListener('click', () => {
          hapticService.tap();
          this.previewEquipped = null;
          this.render();
        });
      });

    this.root.querySelectorAll('[data-shop-consumable]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-shop-consumable');
        const food = SHOP_CONSUMABLES.find((f) => f.id === id);
        if (!food) return;
        if (this.profile.coins < food.price) {
          hapticService.warning();
          this.showToast(
            'Moedas insuficientes! Brinque nos Minijogos ou estude para ganhar.'
          );
          return;
        }
        if (this.isSleeping) {
          this.toggleSleep();
        }
        this.ensureProfileDefaults();
        if (
          !this.spendCoins(
            food.price,
            'consumable',
            `Lanchinho especial: ${food.name}`
          )
        ) {
          hapticService.warning();
          this.showToast(
            'Moedas insuficientes! Brinque nos Minijogos ou estude para ganhar.'
          );
          return;
        }
        this.profile.stats.hunger = Math.min(
          100,
          this.profile.stats.hunger + food.hungerBoost
        );
        this.profile.stats.fun = Math.min(
          100,
          this.profile.stats.fun + food.funBoost
        );
        this.profile.stats.happiness = Math.min(
          100,
          this.profile.stats.happiness + food.happinessBoost
        );
        if (food.sleepBoost) {
          this.profile.stats.sleep = Math.min(
            100,
            this.profile.stats.sleep + food.sleepBoost
          );
        }
        this.profile.progress.mealsFed += 1;
        this.addRewards(0, food.xpReward);
        const claimedRoutine = this.claimRoutineSlot('food');
        this.evaluateAchievements();
        soundService.playCrunch();
        hapticService.chomp();
        this.kitchenFridgeOpen = false;
        this.previewEquipped = null;
        this.mood = 'eating';
        this.currentSpeech = claimedRoutine
          ? {
              meowPrefix: `Nham nham! ${food.emoji}⏰`,
              text: `(Adorei o ${food.name} no horário! +${claimedRoutine.bonusCoins} moedas bônus!)`,
            }
          : {
              meowPrefix: `Nham nham! ${food.emoji}`,
              text: `(Que delícia de ${food.name}! Estou me sentindo super bem!)`,
            };
        this.activeModal = 'none';
        this.render();
        this.setTemporaryMiauEffect('chewing', 1700);
        this.triggerMiauReaction('spin');
        this.spawnFloatingParticle(food.emoji);
        this.speakCurrentCaption();
        void this.persistStats();
        window.setTimeout(() => {
          if (this.mood === 'eating') {
            this.mood = 'happy';
            this.updateCharacterSvgDOM();
          }
        }, 1600);
      });
    });

    this.root.querySelectorAll('[data-shopitem]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-shopitem');
        const item = SHOP_ITEMS.find((s) => s.id === id);
        if (!item) return;

        const owned = this.profile.ownedItems.includes(item.id);
        if (!owned) {
          if (
            !this.spendCoins(
              item.price,
              'shop_item',
              `Compra na loja: ${item.name}`
            )
          ) {
            hapticService.warning();
            this.showToast('Moedas insuficientes! Jogue minijogos para ganhar.');
            return;
          }
          this.profile.ownedItems.push(item.id);
          soundService.playCoin();
          hapticService.coin();
          this.evaluateAchievements();
        } else {
          soundService.playMeow(1.18);
          hapticService.tap();
        }

        if (item.category === 'hat') this.profile.equipped.hat = item.id;
        if (item.category === 'accessory')
          this.profile.equipped.accessory = item.id;
        if (item.category === 'background')
          this.profile.equipped.background = item.id;
        if (this.previewEquipped) {
          const nextPreview = { ...this.previewEquipped };
          delete nextPreview[item.category];
          this.previewEquipped =
            Object.keys(nextPreview).length > 0 ? nextPreview : null;
        }

        const actionSpeech: Record<
          'hat' | 'accessory' | 'background',
          { prefix: string; text: string }
        > = {
          hat: {
            prefix: owned ? 'Miau! 🎩' : 'Uau!! 🎩✨',
            text: owned
              ? `(Coloquei o chapéu ${item.name}! Fiquei estiloso?)`
              : `(Comprei e equipei ${item.name}! Estou muito chique!)`,
          },
          accessory: {
            prefix: owned ? 'Purrr~ 🎀' : 'Miau!! 🎀✨',
            text: owned
              ? `(Adorei usar ${item.name}! Combinou comigo?)`
              : `(Novo visual com ${item.name}! Obrigado por me mimar!)`,
          },
          background: {
            prefix: owned ? 'Miau~ 🏡' : 'Uau!! 🌈✨',
            text: owned
              ? `(Mudei meu cantinho para ${item.name}! Ficou aconchegante!)`
              : `(Novo cenário ${item.name} desbloqueado! Que lindo!)`,
          },
        };
        const picked = actionSpeech[item.category];
        this.mood = 'happy';
        this.currentSpeech = { meowPrefix: picked.prefix, text: picked.text };

        this.render();
        this.triggerMiauReaction('spin');
        this.spawnFloatingParticle(item.emoji);
        this.speakCurrentCaption();
        void this.persistShop();
      });
    });

    // Chat modal events
    const modalChatForm = this.root.querySelector(
      '#modal-chat-form'
    ) as HTMLFormElement | null;
    const modalChatInput = this.root.querySelector(
      '#modal-chat-input'
    ) as HTMLInputElement | null;
    modalChatForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      soundService.unlockAudio();
      const txt = modalChatInput?.value || '';
      if (!txt.trim()) return;
      if (modalChatInput) modalChatInput.value = '';
      void this.sendChatToMiau(txt);
    });

    this.root.querySelectorAll('[data-chat-quick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundService.unlockAudio();
        const prompt = btn.getAttribute('data-chat-quick') || '';
        if (prompt.trim()) {
          void this.sendChatToMiau(prompt);
        }
      });
    });

    this.bindChatHistorySpeakButtons();

    const listEl = this.root.querySelector('#chat-history-list');
    if (listEl) listEl.scrollTop = listEl.scrollHeight;

    // Live Voice Toggle
    this.root
      .querySelector('#btn-live-toggle')
      ?.addEventListener('click', async () => {
        if (this.liveSession) {
          this.liveSession.stop();
          this.liveSession = null;
          this.liveStatus = '';
          hapticService.tap();
          this.render();
          return;
        }
        hapticService.tap();
        this.liveStatus = 'Conectando ao Gemini Live...';
        this.liveTranscript = '';
        this.liveInputBuffer = '';
        this.liveOutputBuffer = '';
        this.render();
        let hadLiveError = false;
        const session = new LiveVoiceSession({
          onStatus: (status) => {
            this.liveStatus = status;
            const el = this.root.querySelector('#live-status-text');
            if (el) el.textContent = status;
          },
          onInputTranscript: (txt) => {
            this.liveInputBuffer += txt;
            this.liveTranscript += `Você: ${txt}\n`;
            this.render();
          },
          onOutputTranscript: (txt) => {
            this.liveOutputBuffer += txt;
            this.liveTranscript += `Miau: ${txt}\n`;
            this.currentSpeech = { meowPrefix: 'Miau!', text: txt };
            this.updateSpeechDOM();
            this.render();
          },
          onTurnComplete: () => {
            soundService.playPurr();
            const userSay = this.liveInputBuffer.trim();
            const miauSay = this.liveOutputBuffer.trim();
            this.liveInputBuffer = '';
            this.liveOutputBuffer = '';
            if (userSay || miauSay) {
              void (async () => {
                if (userSay) {
                  const liveAge = buildConversationContextSnapshot(
                    this.humanProfile
                  ).user.age;
                  const memLive = recordMemoryChatMessage(
                    this.affectiveMemory,
                    userSay,
                    shouldApplyMinorSafety(
                      liveAge,
                      this.parentalConfig.strictAiFilter
                    )
                  );
                  if (memLive.changed) {
                    this.affectiveMemory = memLive.memory;
                    this.persistAffectiveMemoryCloudSafe();
                  }
                  await this.persistMessage(
                    {
                      sender: 'user',
                      meowPrefix: '',
                      text: userSay,
                      mood: 'happy',
                    },
                    true
                  );
                }
                if (miauSay) {
                  await this.persistMessage(
                    {
                      sender: 'miau',
                      meowPrefix: 'Miau! 🎙️',
                      text: miauSay,
                      mood: 'affectionate',
                    },
                    true
                  );
                }
                this.refreshChatModalIfOpen();
              })();
            }
          },
          onError: (err) => {
            hadLiveError = true;
            this.liveStatus =
              err ||
              'Voz ao vivo pausada temporariamente — continue conversando por texto ou 🎤!';
            this.liveSession = null;
            hapticService.warning();
            this.showToast('Continuando a conversa por texto!');
            this.render();
          },
          onClosed: () => {
            this.liveSession = null;
            if (!hadLiveError) {
              this.liveStatus = 'Sessão de voz encerrada. Continue por texto ou 🎤!';
            }
            this.render();
          },
        });
        this.liveSession = session;
        session.setMuted(!this.profile.soundEnabled);
        try {
          const liveUserAge = buildConversationContextSnapshot(
            this.humanProfile
          ).user.age;
          const liveMemorySummary = formatAffectiveMemorySummary(
            this.affectiveMemory,
            shouldApplyMinorSafety(
              liveUserAge,
              this.parentalConfig.strictAiFilter
            )
          );
          await session.start(
            liveUserAge,
            this.parentalConfig.strictAiFilter,
            liveMemorySummary
          );
        } catch (err) {
          hadLiveError = true;
          this.liveSession = null;
          this.liveStatus =
            err instanceof Error
              ? err.message
              : 'Voz ao vivo indisponível agora — continue conversando por texto!';
          hapticService.warning();
          this.render();
        }
      });

    // Menu, Profile, Learn & Settings actions
    this.root
      .querySelector('#btn-menu-profile')
      ?.addEventListener('click', () => {
        this.profileModal.open(this.humanProfile);
        this.activeModal = 'profile';
        this.render();
      });

    this.root
      .querySelector('#btn-menu-learn')
      ?.addEventListener('click', () => {
        this.learnPreviewLevel = null;
        this.resetAllLearnTracks();
        this.activeModal = 'learn';
        this.render();
      });

    this.root
      .querySelector('#btn-menu-progress-report')
      ?.addEventListener('click', () => {
        this.activeModal = 'progress_report';
        this.render();
      });

    const openEducationTrack = (trackId: string) => {
      this.activeModal = 'learn';
      if (this.learnTracks?.hasTrack(trackId)) {
        this.learnTracks.resetTrack(trackId);
        this.activeLearnTrack = trackId;
      } else {
        this.pendingEducationTrack = trackId;
      }
      this.render();
    };

    this.root
      .querySelector('#btn-menu-wallet')
      ?.addEventListener('click', () => {
        this.activeModal = 'wallet';
        this.render();
      });

    if (this.activeModal === 'profile') {
      this.profileModal.bind(this.root);
    }

    if (this.activeModal === 'wallet') {
      bindWalletEvolutionModalEvents(this.root, {
        onBack: () => {
          this.activeModal = 'menu';
          this.render();
        },
        onSelectTab: (tab) => {
          this.walletTab = tab;
          this.render();
        },
        onSyncNow: async () => {
          if (!this.firebaseUser || this.isDemoSession) {
            this.persistWalletAndVaultCloudSafe(true);
            this.lastWalletSyncAtMs = Date.now();
            this.showToast('Carteira salva localmente!');
            this.render();
            return;
          }
          await this.triggerCloudResyncNow?.(true);
        },
        onOpenShop: () => {
          this.activeModal = 'customize';
          this.shopTab = 'hat';
          this.render();
        },
        onOpenRanking: () => {
          void this.openRankingModal();
        },
      });
    }

    if (this.activeModal === 'progress_report' && this.educationBundle) {
      this.root
        .querySelector('#btn-report-back')
        ?.addEventListener('click', () => {
          this.activeModal = 'menu';
          this.render();
        });
      this.root
        .querySelector('#btn-report-open-shop')
        ?.addEventListener('click', () => {
          this.activeModal = 'customize';
          this.render();
        });
      this.root.querySelectorAll('[data-report-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const tab = btn.getAttribute('data-report-tab') as ProgressReportFilter | null;
          if (!tab) return;
          this.progressReportTab = tab;
          this.render();
        });
      });
      this.root.querySelectorAll('[data-report-open-track]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const trackId = btn.getAttribute('data-report-open-track');
          if (trackId) openEducationTrack(trackId);
        });
      });
    }

    if (this.activeModal === 'learn' && this.educationBundle && this.learnTracks) {
      const edu = this.educationBundle;
      if (
        this.activeLearnTrack !== 'none' &&
        this.learnTracks.hasTrack(this.activeLearnTrack)
      ) {
        this.learnTracks.bindTrack(this.activeLearnTrack, this.root);
      } else {
        edu.bindLearnModalEvents(this.root, {
          onBackToMenu: () => {
            this.activeModal = 'menu';
            this.render();
          },
          onGoToProfile: () => {
            this.profileModal.open(this.humanProfile);
            this.activeModal = 'profile';
            this.render();
          },
          onOpenProgressReport: () => {
            this.activeModal = 'progress_report';
            this.render();
          },
          onOpenSmartReview: () => {
            const ownerId =
              this.firebaseUser?.uid || (this.isDemoSession ? 'demo' : 'guest');
            const session = edu.buildSmartReviewSession({
              ownerId,
              schooling: this.humanProfile.schooling,
            });
            this.smartReviewState = edu.createInitialSmartReviewState(session);
            this.activeModal = 'smart_review';
            this.render();
          },
          onSelectPreviewLevel: (level) => {
            this.learnPreviewLevel = level;
            this.render();
          },
          onOpenTrack: openEducationTrack,
        });
      }
    }

    if (
      this.activeModal === 'smart_review' &&
      this.smartReviewState &&
      this.educationBundle
    ) {
      const edu = this.educationBundle;
      const srState = this.smartReviewState;
      edu.bindSmartReviewModalEvents(this.root, srState, {
        onBack: () => {
          this.activeModal = 'learn';
          this.render();
        },
        onRerender: () => {
          if (this.screen === 'game' && this.activeModal === 'smart_review') {
            this.render();
          }
        },
        onCompleteSession: (score, total) => {
          const ownerId =
            this.firebaseUser?.uid || (this.isDemoSession ? 'demo' : 'guest');
          const res = edu.markSmartReviewCompleted(ownerId, score, total);
          this.parentalConfig = recordCompletedLesson(ownerId);
          this.ensureProfileDefaults();
          this.addRewards(res.coinsReward, res.xpReward, {
            category: 'education',
            description: 'Revisão Inteligente concluída',
          });
          if (srState.session.questions.some((q) => isMathEducationTrack(q.trackId))) {
            this.recordMissionProgress({
              type: 'math_lesson',
              trackId: 'fund1_matematica',
            });
          }
          this.updateStatusBarsDOM();
          void this.persistStats();
          return res;
        },
        onRestartSession: () => {
          const ownerId =
            this.firebaseUser?.uid || (this.isDemoSession ? 'demo' : 'guest');
          const session = edu.buildSmartReviewSession({
            ownerId,
            schooling: this.humanProfile.schooling,
          });
          this.smartReviewState = edu.createInitialSmartReviewState(session);
          this.render();
        },
      });
    }

    if (this.activeModal === 'parental' && this.educationBundle) {
      const ownerId =
        this.firebaseUser?.uid || (this.isDemoSession ? 'demo' : 'guest');
      this.educationBundle.bindParentalDashboardModalEvents(
        this.root,
        this.parentalDashboardState,
        this.parentalConfig,
        {
          onBack: () => {
            this.activeModal = 'menu';
            this.render();
          },
          onRerender: () => {
            if (this.screen === 'game' && this.activeModal === 'parental') {
              this.render();
            }
          },
          onOpenTrack: (trackId) => {
            openEducationTrack(trackId);
          },
          onUpdateConfig: (next, opts) => {
            this.parentalConfig = saveParentalControlConfig(next);
            if (opts?.syncPush) {
              const statsSnap = {
                hunger: this.profile.stats.hunger,
                hygiene: this.profile.stats.hygiene,
                sleep: this.profile.stats.sleep,
                isSleeping: this.isSleeping,
              };
              pushNotificationService.scheduleServiceWorkerFallbackReminders(
                this.profile.petName,
                statsSnap
              );
              void pushNotificationService.syncWithServer(
                this.profile.petName,
                statsSnap,
                true
              );
            }
            if (opts?.toast) this.showToast(opts.toast);
            this.render();
          },
          onSetPin: (rawPin) => {
            const res = setParentalPin(ownerId, rawPin);
            this.parentalConfig = res.config;
            return res;
          },
          onClearPin: () => {
            this.parentalConfig = clearParentalPin(ownerId);
            return this.parentalConfig;
          },
        }
      );
    }

    this.root
      .querySelector('#btn-menu-routine')
      ?.addEventListener('click', () => {
        this.activeModal = 'routine';
        this.render();
      });

    this.root
      .querySelector('#btn-menu-ranking')
      ?.addEventListener('click', () => {
        void this.openRankingModal();
      });

    this.root
      .querySelector('#btn-menu-achievements')
      ?.addEventListener('click', () => {
        this.activeModal = 'achievements';
        this.render();
      });

    this.root
      .querySelector('#btn-menu-music')
      ?.addEventListener('click', () => {
        const cfg = spotifyMusicService.getConfig();
        this.musicDraftInput = cfg.spotifyInput;
        this.musicDraftLabel = cfg.spotifyLabel;
        this.musicFormError = '';
        this.activeModal = 'music';
        void spotifyMusicService.fetchAuthStatus();
        this.render();
      });

    this.root
      .querySelector('#btn-menu-agenda')
      ?.addEventListener('click', () => {
        this.agendaDraft = createInitialAgendaFormDraft();
        this.activeModal = 'agenda';
        this.render();
      });

    if (this.activeModal === 'music') {
      const musicLibrary = spotifyMusicService.getLibraryState();
      bindSpotifyMusicModalEvents(
        this.root,
        {
          onBackToMenu: () => {
            this.activeModal = 'menu';
            this.render();
          },
          onTogglePlayPause: () => {
            spotifyMusicService.togglePlayPause();
            this.render();
          },
          onToggleMusicMute: () => {
            spotifyMusicService.toggleMusicMute();
            this.render();
          },
          onSetSourceMode: (mode) => {
            spotifyMusicService.setSourceMode(mode);
            this.musicFormError = '';
            this.render();
          },
          onSelectPreset: (presetId) => {
            const cfg = spotifyMusicService.selectPreset(presetId);
            this.musicDraftInput = cfg.spotifyInput;
            this.musicDraftLabel = cfg.spotifyLabel;
            this.musicFormError = '';
            this.showToast(`Preset "${cfg.spotifyLabel}" selecionado!`);
            this.render();
          },
          onSubmitSpotifyUrl: (urlOrUri, customLabel) => {
            this.musicDraftInput = urlOrUri;
            this.musicDraftLabel = customLabel;
            const res = spotifyMusicService.setCustomSpotifyResource(
              urlOrUri,
              customLabel
            );
            if (!res.ok) {
              this.musicFormError = res.error || 'Link do Spotify inválido.';
              this.render();
              return;
            }
            this.musicFormError = '';
            this.musicDraftInput = res.config.spotifyInput;
            this.musicDraftLabel = res.config.spotifyLabel;
            this.showToast('Link do Spotify aplicado! Mini-player disponível.');
            this.render();
          },
          onSetAmbientMood: (mood) => {
            spotifyMusicService.setAmbientMood(mood);
            this.render();
          },
          onToggleContextRule: (target) => {
            const cfg = spotifyMusicService.getConfig();
            const current =
              target === 'games' ? cfg.playInGames : cfg.playInLearn;
            spotifyMusicService.setContextRule(target, !current);
            this.render();
          },
          onChangeMusicVolume: (volume) => {
            spotifyMusicService.setMusicVolume(volume);
          },
          onChangeSfxVolume: (volume) => {
            soundService.setSfxVolume(volume);
          },
          onTestMiauSfx: () => {
            if (!this.profile.soundEnabled || !soundService.enabled) {
              this.showToast('Voz e efeitos do Miau estão no mudo.');
              return;
            }
            soundService.unlockAudio();
            soundService.playMeow(1.05);
          },
          onToggleMiniPlayerVisible: () => {
            const cfg = spotifyMusicService.getConfig();
            spotifyMusicService.setMiniPlayerVisible(!cfg.miniPlayerVisible);
            this.render();
          },
          onToggleMiniPlayerExpanded: () => {
            const cfg = spotifyMusicService.getConfig();
            spotifyMusicService.setMiniPlayerExpanded(!cfg.miniPlayerExpanded);
            this.render();
          },
          onToggleGlobalMiauSound: () => {
            this.toggleSoundMute();
            this.render();
          },
          onConnectSpotify: () => {
            void spotifyMusicService.connectWithSpotify().then((res) => {
              if (!res.started && res.error) {
                this.showToast(res.error);
              }
              this.render();
            });
          },
          onDisconnectSpotify: () => {
            void spotifyMusicService.disconnectSpotify().then(() => {
              this.showToast('Conta Spotify desconectada.');
              this.render();
            });
          },
          onRefreshLibrary: () => {
            void spotifyMusicService.loadLibrary();
          },
          onSelectLibraryTab: (tab) => {
            this.musicLibraryTab = tab;
            this.render();
          },
          onOpenSpotifyPlaylist: (playlistId) => {
            this.musicLibraryTab = 'playlists';
            void spotifyMusicService.loadPlaylistTracks(playlistId);
          },
          onBackToPlaylistsList: () => {
            spotifyMusicService.clearActivePlaylist();
            this.render();
          },
          onPlaySpotifyTrack: (track) => {
            void spotifyMusicService.playSpotifyTrack(track);
            this.musicDraftInput = track.externalUrl || track.uri;
            this.musicDraftLabel = track.name;
            this.showToast(`Tocando "${track.name}"!`);
          },
          onPlaySpotifyPlaylist: (playlist) => {
            void spotifyMusicService.playSpotifyPlaylist(playlist);
            this.musicDraftInput = playlist.externalUrl || playlist.uri;
            this.musicDraftLabel = playlist.name;
            this.showToast(`Tocando playlist "${playlist.name}"!`);
          },
          onSearchSpotify: (query) => {
            this.musicSearchQuery = query;
            this.musicLibraryTab = 'search';
            void spotifyMusicService.searchCatalog(query);
          },
          onDraftUrlChange: (url, label) => {
            this.musicDraftInput = url;
            this.musicDraftLabel = label;
          },
          onDraftSearchChange: (query) => {
            this.musicSearchQuery = query;
          },
        },
        musicLibrary
      );
    }

    if (this.activeModal === 'agenda') {
      bindAgendaAlarmModalEvents(this.root, this.agendaDraft, {
        onBackToMenu: () => {
          this.activeModal = 'menu';
          this.render();
        },
        onRequestNotificationPermission: async () => {
          if (typeof Notification === 'undefined') return;
          try {
            const perm = await Notification.requestPermission();
            if (perm === 'granted') {
              this.showToast('Notificações ativadas para seus alarmes!');
            } else {
              this.showToast('Permissão de notificação não concedida.');
            }
          } catch {
            this.showToast('Não foi possível solicitar permissão agora.');
          }
          this.render();
        },
        onSelectCategoryTemplate: (category: AlarmCategory) => {
          const meta = ALARM_CATEGORY_META[category];
          this.agendaDraft = {
            ...this.agendaDraft,
            editingId: null,
            category,
            title: meta.defaultTitle,
            time: meta.defaultTime,
            error: '',
          };
          this.render();
        },
        onSubmitAlarm: (payload) => {
          const res = agendaAlarmService.upsertAlarm({
            id: payload.editingId || undefined,
            title: payload.title,
            category: payload.category,
            time: payload.time,
            repeatMode: payload.repeatMode,
            weekdays: payload.weekdays,
            soundType: payload.soundType,
            enabled: payload.enabled,
          });
          if (!res.ok) {
            this.agendaDraft = {
              ...this.agendaDraft,
              ...payload,
              error: res.error || 'Revise os campos do alarme.',
            };
            this.render();
            return;
          }
          this.agendaDraft = createInitialAgendaFormDraft();
          this.showToast(
            payload.editingId
              ? 'Lembrete atualizado na agenda!'
              : 'Lembrete adicionado à agenda!'
          );
          this.render();
        },
        onCancelEdit: () => {
          this.agendaDraft = createInitialAgendaFormDraft();
          this.render();
        },
        onToggleAlarm: (id) => {
          const toggled = agendaAlarmService.toggleAlarmEnabled(id);
          if (toggled) {
            this.showToast(
              toggled.enabled ? 'Alarme ativado!' : 'Alarme pausado.'
            );
          }
          this.render();
        },
        onEditAlarm: (id) => {
          const item = agendaAlarmService.getAlarmById(id);
          if (!item) return;
          this.agendaDraft = {
            editingId: item.id,
            title: item.title,
            category: item.category,
            time: item.time,
            repeatMode: item.repeatMode,
            weekdays: [...item.weekdays],
            soundType: item.soundType,
            enabled: item.enabled,
            error: '',
          };
          this.render();
        },
        onDeleteAlarm: (id) => {
          agendaAlarmService.deleteAlarm(id);
          if (this.agendaDraft.editingId === id) {
            this.agendaDraft = createInitialAgendaFormDraft();
          }
          this.showToast('Alarme removido.');
          this.render();
        },
        onTestAlarm: (id) => {
          const item = agendaAlarmService.getAlarmById(id);
          if (!item) return;
          this.triggerAgendaAlarm(item);
        },
        onDraftChange: (partial) => {
          const shouldRerender =
            partial.category !== undefined ||
            partial.repeatMode !== undefined ||
            partial.weekdays !== undefined ||
            partial.soundType !== undefined;
          this.agendaDraft = { ...this.agendaDraft, ...partial };
          if (shouldRerender) {
            this.render();
          }
        },
      });
    }

    if (this.activeTriggeredAlarm) {
      const triggered = this.activeTriggeredAlarm;
      bindActiveAlarmOverlayEvents(this.root, {
        onComplete: () => {
          const { log } = agendaAlarmService.completeAlarm(triggered.id);
          this.activeTriggeredAlarm = null;
          miauSpeechService.cancel();
          this.showToast(log?.actionLabel || 'Lembrete concluído!');
          this.render();
        },
        onSnooze: (minutes) => {
          agendaAlarmService.snoozeAlarm(triggered.id, minutes);
          this.activeTriggeredAlarm = null;
          miauSpeechService.cancel();
          this.showToast(`Alarme adiado por ${minutes} minutos!`);
          this.render();
        },
      });
    }

    this.root
      .querySelector('#btn-open-settings')
      ?.addEventListener('click', () => {
        this.activeModal = 'settings';
        void this.refreshCameraPermissionState();
        this.render();
      });

    this.root
      .querySelector('#btn-menu-parental')
      ?.addEventListener('click', () => {
        this.parentalDashboardState = createInitialParentalDashboardState();
        this.activeModal = 'parental';
        this.render();
      });

    this.root.querySelectorAll('[data-lock-extra]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const extra = Number(btn.getAttribute('data-lock-extra') || 30);
        this.pendingParentalUnlockMinutes = Number.isFinite(extra) ? extra : 30;
      });
    });

    this.root
      .querySelector('#btn-lock-open-parental')
      ?.addEventListener('click', () => {
        this.parentalDashboardState = createInitialParentalDashboardState();
        this.activeModal = 'parental';
        this.render();
      });

    this.root
      .querySelector('#parental-lock-form')
      ?.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = this.root.querySelector(
          '#parental-lock-input'
        ) as HTMLInputElement | null;
        const val = (input?.value || '').trim();
        const ownerId =
          this.firebaseUser?.uid || (this.isDemoSession ? 'demo' : 'guest');
        const hasPin = Boolean(this.parentalConfig.pinHash);
        const valid = hasPin
          ? verifyParentalPin(val, this.parentalConfig.pinHash)
          : Boolean(val) &&
            Number(val) === this.parentalScreenLockChallenge.answer;

        if (!valid) {
          this.parentalScreenLockError = hasPin
            ? 'PIN incorreto. Tente novamente.'
            : 'Resposta incorreta. Confira a conta e tente novamente.';
          if (!hasPin) {
            this.parentalScreenLockChallenge = generateAdultMathChallenge();
          }
          this.render();
          return;
        }

        const extra = this.pendingParentalUnlockMinutes;
        this.parentalConfig = unlockScreenLimitTemporarily(ownerId, extra);
        this.parentalScreenLockError = '';
        this.showToast(
          extra > 0
            ? `Tempo de tela liberado por mais ${extra} min!`
            : 'Tempo de tela liberado por hoje!'
        );
        this.render();
      });

    this.root
      .querySelector('#btn-settings-back')
      ?.addEventListener('click', () => {
        this.activeModal = 'menu';
        this.render();
      });

    this.root
      .querySelector('#settings-pet-name-form')
      ?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const input = this.root.querySelector(
          '#settings-pet-name-input'
        ) as HTMLInputElement | null;
        if (!input) return;
        const cleanName = input.value.replace(/\s+/g, ' ').trim().slice(0, 32);
        if (!cleanName) {
          this.showToast('Digite um nome válido para o seu bichinho!');
          input.focus();
          return;
        }
        this.profile.petName = cleanName;
        this.syncXR();
        const statsSnap = {
          hunger: this.profile.stats.hunger,
          hygiene: this.profile.stats.hygiene,
          sleep: this.profile.stats.sleep,
          isSleeping: this.isSleeping,
        };
        pushNotificationService.updateAppBadgeAndTitle(cleanName, statsSnap);
        void pushNotificationService.syncCareSnapshotToServiceWorker(
          cleanName,
          statsSnap
        );
        void pushNotificationService.syncWithServer(
          cleanName,
          statsSnap,
          !document.hidden
        );
        await this.persistSettings();
        void this.syncRankingEntry();
        if (this.profile.soundEnabled) soundService.playCoin();
        this.showToast(`🐾 Nome salvo! Agora seu bichinho se chama ${cleanName}!`);
        this.render();
      });

    this.root
      .querySelector('#btn-menu-install')
      ?.addEventListener('click', () => {
        void this.handleInstallAppClick();
      });

    this.root
      .querySelector('#btn-settings-install')
      ?.addEventListener('click', () => {
        void this.handleInstallAppClick();
      });

    this.root
      .querySelector('#close-install-guide')
      ?.addEventListener('click', () => {
        this.showInstallGuideModal = false;
        this.render();
      });

    this.root.querySelectorAll('[data-screen-pref]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute(
          'data-screen-pref'
        ) as keyof ScreenVisibilityPrefs | null;
        if (!key) return;
        this.screenPrefs[key] = !this.screenPrefs[key];
        if (key === 'easyReadMode') {
          setEasyReadEnabled(this.screenPrefs.easyReadMode);
        }
        this.saveScreenPrefs();
        this.render();
      });
    });

    this.root
      .querySelector('#btn-settings-replay-onboarding')
      ?.addEventListener('click', () => {
        const ownerId =
          this.firebaseUser?.uid || (this.isDemoSession ? 'demo' : 'guest');
        resetOnboarding(ownerId);
        this.onboardingActive = true;
        this.onboardingStep = 1;
        this.onboardingStep2Done = false;
        this.activeModal = 'none';
        hapticService.tap();
        this.render();
      });

    // Onboarding overlay events
    this.root
      .querySelector('#onboarding-name-form')
      ?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const input = this.root.querySelector(
          '#onboarding-pet-name-input'
        ) as HTMLInputElement | null;
        const cleanName = (input?.value || 'Miau')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 32);
        if (!cleanName) {
          this.showToast('Digite um nome válido para o seu bichinho!');
          input?.focus();
          return;
        }
        this.profile.petName = cleanName;
        this.syncXR();
        soundService.playCoin();
        hapticService.coin();
        void this.persistSettings();
        this.onboardingStep = 2;
        this.render();
      });

    this.root
      .querySelector('#btn-onboarding-pet')
      ?.addEventListener('click', () => {
        this.onboardingStep2Done = true;
        this.handlePetInteraction();
        this.render();
      });

    this.root
      .querySelector('#btn-onboarding-treat')
      ?.addEventListener('click', () => {
        this.onboardingStep2Done = true;
        this.handleQuickFeed();
        this.render();
      });

    this.root
      .querySelector('#btn-onboarding-next-2')
      ?.addEventListener('click', () => {
        hapticService.tap();
        this.onboardingStep = 3;
        this.render();
      });

    this.root
      .querySelector('#btn-onboarding-open-learn')
      ?.addEventListener('click', () => {
        const ownerId =
          this.firebaseUser?.uid || (this.isDemoSession ? 'demo' : 'guest');
        markOnboardingCompleted(ownerId);
        this.onboardingActive = false;
        this.learnPreviewLevel = null;
        this.resetAllLearnTracks();
        this.activeModal = 'learn';
        hapticService.tap();
        this.render();
      });

    const closeOnboarding = () => {
      const ownerId =
        this.firebaseUser?.uid || (this.isDemoSession ? 'demo' : 'guest');
      markOnboardingCompleted(ownerId);
      this.onboardingActive = false;
      hapticService.tap();
      this.render();
    };
    this.root
      .querySelector('#btn-onboarding-finish')
      ?.addEventListener('click', closeOnboarding);
    this.root
      .querySelector('#btn-onboarding-skip')
      ?.addEventListener('click', closeOnboarding);

    this.root
      .querySelector('#btn-preset-full')
      ?.addEventListener('click', () => {
        this.screenPrefs = {
          showStatusBars: true,
          showStatusBadges: true,
          showSpeechAndChat: true,
          showCoinsBadge: true,
          easyReadMode: this.screenPrefs.easyReadMode,
          collapseStatusPanel: false,
          collapseSpeechBox: false,
          collapseChatBox: false,
          collapseBottomNav: false,
        };
        this.saveScreenPrefs();
        this.render();
      });

    this.root
      .querySelector('#btn-preset-clean')
      ?.addEventListener('click', () => {
        this.screenPrefs = {
          showStatusBars: true,
          showStatusBadges: true,
          showSpeechAndChat: true,
          showCoinsBadge: true,
          easyReadMode: this.screenPrefs.easyReadMode,
          collapseStatusPanel: true,
          collapseSpeechBox: true,
          collapseChatBox: true,
          collapseBottomNav: true,
        };
        this.saveScreenPrefs();
        this.render();
      });

    this.root
      .querySelector('#btn-auth-camera')
      ?.addEventListener('click', async () => {
        const res = await pwaService.requestCameraAuthorization();
        this.cameraPermission = res;
        this.render();
        if (res === 'granted') {
          this.showToast('Câmera autorizada para Realidade Aumentada!');
        } else if (res === 'denied') {
          this.showToast(
            'Permissão negada. Libere a câmera nas configurações do navegador.'
          );
        } else {
          this.showToast('Câmera não suportada neste dispositivo.');
        }
      });

    this.root
      .querySelector('#btn-toggle-push')
      ?.addEventListener('click', async () => {
        const ownerId =
          this.firebaseUser?.uid || (this.isDemoSession ? 'demo' : 'guest');
        const prefs = pushNotificationService.getPrefs(ownerId);
        if (prefs.enabled) {
          this.pushTestPreview = null;
          await pushNotificationService.disablePushNotifications(
            this.profile.petName,
            {
              hunger: this.profile.stats.hunger,
              hygiene: this.profile.stats.hygiene,
              sleep: this.profile.stats.sleep,
              isSleeping: this.isSleeping,
            }
          );
          this.showToast('Notificações de cuidado desativadas.');
          this.render();
        } else {
          await this.activatePushFromUI();
        }
      });

    this.root.querySelectorAll('[data-push-need]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const need = btn.getAttribute('data-push-need') as CareNeedKey | null;
        if (!need) return;
        const next = pushNotificationService.toggleNeedEnabled(
          need,
          this.profile.petName,
          {
            hunger: this.profile.stats.hunger,
            hygiene: this.profile.stats.hygiene,
            sleep: this.profile.stats.sleep,
            isSleeping: this.isSleeping,
          }
        );
        this.showToast(
          next
            ? 'Alerta ativado para essa necessidade!'
            : 'Alerta pausado para essa necessidade.'
        );
        this.render();
      });
    });

    this.root.querySelectorAll('[data-push-threshold]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = Number(btn.getAttribute('data-push-threshold'));
        if (!Number.isFinite(val)) return;
        pushNotificationService.updateThreshold(val, this.profile.petName, {
          hunger: this.profile.stats.hunger,
          hygiene: this.profile.stats.hygiene,
          sleep: this.profile.stats.sleep,
          isSleeping: this.isSleeping,
        });
        this.showToast(`Aviso ajustado para quando cair para ≤ ${val}%!`);
        this.render();
      });
    });

    this.root
      .querySelector('#btn-test-push')
      ?.addEventListener('click', async () => {
        if (this.profile.soundEnabled && soundService.enabled) {
          soundService.playMeow(1.12);
        }
        const result = await pushNotificationService.sendTestNotification(
          this.profile.petName
        );
        this.pushTestPreview =
          result.previewTitle && result.previewBody
            ? { title: result.previewTitle, body: result.previewBody }
            : null;
        this.showToast(result.message);
        this.render();
      });

    this.root
      .querySelector('#btn-toggle-sound')
      ?.addEventListener('click', () => {
        this.toggleSoundMute();
        this.render();
      });

    this.root
      .querySelector('#btn-toggle-haptics')
      ?.addEventListener('click', () => {
        const next = !hapticService.enabled;
        hapticService.enabled = next;
        if (next) {
          hapticService.purr();
          if (!hapticService.isSupported) {
            this.showToast('Preferência salva (aparelho atual sem motor de vibração).');
          }
        }
        this.render();
      });

    this.root.querySelector('#btn-enter-xr')?.addEventListener('click', () => {
      this.activeModal = 'none';
      this.render();
      this.showToast('Preparando Sala 3D e WebXR...');
      this.xrBridge?.enterXRMode();
    });

    this.root.querySelector('#btn-open-ar')?.addEventListener('click', () => {
      this.activeModal = 'none';
      this.render();
      void this.openARCamera();
    });

    this.root.querySelector('#btn-open-support')?.addEventListener('click', () => {
      this.activeModal = 'support';
      this.render();
    });

    // Support modal events
    const supportInput = this.root.querySelector(
      '#support-message-input'
    ) as HTMLTextAreaElement | null;
    const whatsappLink = this.root.querySelector(
      '#btn-send-whatsapp'
    ) as HTMLAnchorElement | null;
    supportInput?.addEventListener('input', () => {
      this.supportDraft = supportInput.value;
      if (whatsappLink) {
        whatsappLink.href = this.buildSupportWhatsAppUrl(this.supportDraft);
      }
    });
    this.root.querySelectorAll('[data-support-topic]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const topic = btn.getAttribute('data-support-topic') || '';
        const prefix = `[${topic}] `;
        if (!this.supportDraft.startsWith(prefix)) {
          this.supportDraft = `${prefix}${this.supportDraft}`.trimStart();
          if (supportInput) {
            supportInput.value = this.supportDraft;
            supportInput.focus();
          }
          if (whatsappLink) {
            whatsappLink.href = this.buildSupportWhatsAppUrl(this.supportDraft);
          }
        }
      });
    });
    this.root
      .querySelector('#btn-copy-support')
      ?.addEventListener('click', async () => {
        const textToCopy = this.buildSupportMessageText(this.supportDraft);
        try {
          await navigator.clipboard.writeText(textToCopy);
          this.showToast('Mensagem copiada para a área de transferência!');
        } catch {
          this.showToast('Toque em Enviar no WhatsApp para falar com o suporte.');
        }
      });

    this.root.querySelector('#btn-logout')?.addEventListener('click', async () => {
      this.ballController?.dispose();
      this.ballController = null;
      soundService.stopLullaby();
      if (this.miauEffectTimer !== null) {
        clearTimeout(this.miauEffectTimer);
        this.miauEffectTimer = null;
      }
      this.activeMiauEffect = 'none';
      this.onboardingActive = false;
      this.activeRoom = 'living';
      miauSpeechService.cancel();
      this.profileModal.disposeCameraStream();
      this.liveSession?.stop();
      this.liveSession = null;
      this.previewEquipped = null;
      this.activeModal = 'none';
      this.activeTriggeredAlarm = null;
      spotifyMusicService.setPlaying(false);
      spotifyMusicService.setDockGameVisibility(false);
      this.syncModularServicesOwner('guest');
      this.isDemoSession = false;
      this.alertedLowNeeds.clear();
      this.lastNeedAlertAt = 0;
      this.humanProfile = createEmptyHumanProfile('guest');
      this.smartReviewState = null;
      this.parentalConfig = loadParentalControlConfig('guest');
      this.affectiveMemory = createEmptyAffectiveMemory('guest');
      this.rankingRewards = createEmptyRankingRewardsState('guest');
      this.coinLedger = [];
      this.progressionLog = [];
      this.walletSummary = normalizeWalletSummary('guest');
      this.lastWalletSyncAtMs = null;
      this.cloudSyncCompletedForUid = null;
      this.lastCloudSyncedCoins = null;
      this.leaderboard = [];
      this.parentalDashboardState = createInitialParentalDashboardState();
      this.learnPreviewLevel = null;
      this.resetAllLearnTracks();
      if (this.firebaseUser) {
        await logoutUser();
      }
      this.screen = 'login';
      this.render();
    });
  }

  private recordAffectiveMilestone(milestoneLabel: string): void {
    const age = buildConversationContextSnapshot(this.humanProfile).user.age;
    const applySafety = shouldApplyMinorSafety(
      age,
      this.parentalConfig.strictAiFilter
    );
    const { memory, changed } = recordMemoryMilestone(
      this.affectiveMemory,
      milestoneLabel,
      applySafety
    );
    if (changed) {
      this.affectiveMemory = memory;
      this.persistAffectiveMemoryCloudSafe();
    }
  }

  private persistAffectiveMemoryCloudSafe(): void {
    const uid = this.firebaseUser?.uid;
    if (!uid || this.isDemoSession) return;
    void saveAffectiveMemoryCloud(uid, this.affectiveMemory).catch((err) => {
      console.warn('Falha ao salvar memória afetiva na nuvem:', err);
    });
  }

  private buildSupportMessageText(draft: string): string {
    const player =
      this.humanProfile.fullName.trim() ||
      this.firebaseUser?.displayName ||
      this.firebaseUser?.email ||
      'Jogador Miau';
    const trimmed = draft.trim();
    const question =
      trimmed || 'Olá! Tenho uma dúvida sobre o jogo Miau.';
    return `Olá, Suporte Miau! (${player} • Nível ${this.profile.level})\n\n${question}`;
  }

  private buildSupportWhatsAppUrl(draft: string): string {
    const encoded = encodeURIComponent(this.buildSupportMessageText(draft));
    return `https://wa.me/${SUPPORT_WHATSAPP_NUMBER}?text=${encoded}`;
  }

  private async handleInstallAppClick(): Promise<void> {
    if (pwaService.canPromptInstall()) {
      const outcome = await pwaService.promptInstall();
      if (outcome === 'accepted') {
        this.showToast('Miau instalado com sucesso!');
        this.render();
      }
      return;
    }
    this.showInstallGuideModal = true;
    this.render();
  }

  private async openARCamera(): Promise<void> {
    this.arCamera?.destroy();
    try {
      const { MiauARCamera } = await import('./MiauARCamera');
      this.arCamera = new MiauARCamera({
        petName: this.profile.petName,
        initialMood: this.mood,
        initialEquipped: this.profile.equipped,
        ownedItems: this.profile.ownedItems,
        onPetReward: () => {
          this.handlePetInteraction();
        },
        onEquipChange: (newEquipped) => {
          this.profile.equipped = { ...newEquipped };
          this.render();
          void this.persistShop();
        },
        onClose: () => {
          this.arCamera = null;
          void this.refreshCameraPermissionState();
        },
      });
    } catch (err) {
      console.error('Erro ao carregar câmera AR:', err);
      this.showToast('Não foi possível abrir a câmera AR agora.');
    }
  }

  private closeActiveModal(): void {
    this.profileModal.disposeCameraStream();
    this.resetAllLearnTracks();
    this.miniGameCleanup?.();
    this.miniGameCleanup = null;
    this.activeMiniGame = 'none';
    this.previewEquipped = null;
    this.activeModal = 'none';
    this.render();
  }
}
