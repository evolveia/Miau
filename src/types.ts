export type MiauMood =
  | 'happy'
  | 'playful'
  | 'hungry'
  | 'sleepy'
  | 'affectionate'
  | 'eating'
  | 'bathing';

export type MiauVisualEffect =
  | 'none'
  | 'chewing'
  | 'bath_foam'
  | 'bath_shake'
  | 'yawning'
  | 'celebrating'
  | 'scratching';

export type HouseRoomId =
  | 'living'
  | 'kitchen'
  | 'bathroom'
  | 'bedroom'
  | 'playroom';

export type AppScreen = 'preloader' | 'login' | 'game';

export type ActiveModal =
  | 'none'
  | 'feed'
  | 'clean'
  | 'games'
  | 'customize'
  | 'chat'
  | 'achievements'
  | 'ranking'
  | 'routine'
  | 'menu'
  | 'profile'
  | 'learn'
  | 'smart_review'
  | 'progress_report'
  | 'parental'
  | 'support'
  | 'ar'
  | 'settings'
  | 'music'
  | 'agenda'
  | 'legal'
  | 'wallet';

export type AccessPlatform = 'web' | 'pwa_app';

export type AuthAccessMethod =
  | 'google'
  | 'email_password'
  | 'email_register'
  | 'local';

export type CoinLedgerKind = 'earn' | 'spend';

export type CoinLedgerCategory =
  | 'minigame'
  | 'education'
  | 'care'
  | 'bath'
  | 'routine'
  | 'mission'
  | 'achievement'
  | 'level_up'
  | 'ranking_prize'
  | 'shop_item'
  | 'food'
  | 'consumable'
  | 'migration';

export interface CoinLedgerEntry {
  id: string;
  ownerId: string;
  kind: CoinLedgerKind;
  category: CoinLedgerCategory;
  amount: number;
  balanceAfter: number;
  description: string;
  platform: AccessPlatform;
  authMethod: AuthAccessMethod;
  createdAtMs: number;
}

export type ProgressionLogKind =
  | 'level_up'
  | 'score_record'
  | 'stage_up'
  | 'ranking_milestone';

export interface ProgressionLogEntry {
  id: string;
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
  createdAtMs: number;
}

export interface AccountWalletSummary {
  ownerId: string;
  playerName: string;
  email: string;
  currentCoins: number;
  baselineCoins: number;
  totalEarned: number;
  totalSpent: number;
  highestCoins: number;
  level: number;
  xp: number;
  totalScore: number;
  bestStage: number;
  overallRank: number;
  lastPlatform: AccessPlatform;
  lastAuthMethod: AuthAccessMethod;
  updatedAtMs: number;
}

export interface AccountEmailVault {
  verifiedEmail: string;
  authEmail?: string;
  primaryOwnerId: string;
  playerName: string;
  petName: string;
  coins: number;
  baselineCoins: number;
  totalEarned: number;
  totalSpent: number;
  level: number;
  xp: number;
  ownedItems: string[];
  unlockedAchievements: string[];
  progress: AchievementProgress;
  gameRecords: Record<GameId, GameStatsRecord>;
  lastPlatform: AccessPlatform;
  lastAuthMethod: AuthAccessMethod;
  updatedAtMs: number;
}

export type SchoolingLevel =
  | 'educacao_infantil'
  | 'fundamental_1'
  | 'fundamental_2'
  | 'medio'
  | 'superior_outro';

export interface UserHumanProfile {
  ownerId: string;
  fullName: string;
  birthDate: string;
  schooling: SchoolingLevel | '';
  state: string;
  country: string;
  photoDataUrl: string;
  updatedAtMs: number;
}

export interface EducationTrackDef {
  id: string;
  title: string;
  description: string;
  emoji: string;
  tags: string[];
  accentBg: string;
  statusLabel: string;
}

export type EducationTrackId =
  | 'infantil_letras'
  | 'infantil_escrita'
  | 'infantil_escrita_consoantes'
  | 'infantil_consoantes'
  | 'infantil_cores_numeros'
  | 'infantil_soma_subtracao'
  | 'infantil_matematica_desafios'
  | 'infantil_natureza'
  | 'infantil_comidas_bebidas'
  | 'fund1_leitura'
  | 'fund1_matematica'
  | 'fund1_ciencias'
  | 'fund2_logica'
  | 'fund2_ciencias'
  | 'fund2_historia';

export type ActiveLearnTrack = 'none' | EducationTrackId;

export type GameId = 'fish' | 'memory' | 'escape' | 'galaxy' | 'pacmiau' | 'maze';

export interface GameStatsRecord {
  highScore: number;
  maxStage: number;
  bestTimeSec: number;
  totalCoins: number;
  plays: number;
}

export interface GameMatchHistoryItem {
  id: string;
  gameId: GameId;
  gameName: string;
  score: number;
  stageReached: number;
  durationSec: number;
  coinsEarned: number;
  performanceTier: 'bronze' | 'silver' | 'gold';
  playedAtMs: number;
}

export interface RankingEntry {
  id: string;
  playerName: string;
  petName: string;
  totalScore: number;
  bestStage: number;
  coinsEarned: number;
  schooling?: SchoolingLevel | '';
  gameScores?: Partial<Record<GameId, number>>;
  gameStages?: Partial<Record<GameId, number>>;
  isCurrentUser?: boolean;
  updatedAtMs: number;
}

export type RankingCategoryId = 'all' | GameId;

export interface RankingCongratulationNotice {
  id: string;
  category: RankingCategoryId;
  categoryLabel: string;
  rank: 1 | 2 | 3;
  medal: '🥇' | '🥈' | '🥉';
  score: number;
  stage: number;
  coinsAwarded: number;
  message: string;
  createdAtMs: number;
}

export interface RankingRewardsState {
  ownerId: string;
  claimedTiers: Partial<Record<RankingCategoryId, 1 | 2 | 3>>;
  totalPrizeCoins: number;
  congratulatedNotices: RankingCongratulationNotice[];
  updatedAtMs: number;
}

export type DailyMissionId =
  | 'daily_math_lesson'
  | 'daily_bath'
  | 'daily_pacmiau_500';

export interface DailyMissionItem {
  id: DailyMissionId;
  title: string;
  description: string;
  emoji: string;
  coinReward: number;
  xpReward: number;
  target: number;
  progress: number;
  completed: boolean;
  completedAtMs: number | null;
}

export interface DailyMissionsSnapshot {
  ownerId: string;
  dateKey: string;
  missions: DailyMissionItem[];
  allCompletedBonusClaimed: boolean;
  allCompletedBonusCoins: number;
  currentStreak: number;
  bestStreak: number;
  lastActiveDateKey: string;
  lastStreakBonusDateKey: string;
}

export type RoutineCategory = 'food' | 'bath' | 'sleep';

export interface RoutineSlotDef {
  id: string;
  category: RoutineCategory;
  label: string;
  timeLabel: string;
  targetHour: number;
  targetMinute: number;
  windowMinutes: number;
  bonusCoins: number;
  bonusXp: number;
  emoji: string;
}

export interface DailyRoutineState {
  dateKey: string;
  completedSlots: string[];
}

export interface ScreenVisibilityPrefs {
  showStatusBars: boolean;
  showStatusBadges: boolean;
  showSpeechAndChat: boolean;
  showCoinsBadge: boolean;
  easyReadMode: boolean;
  collapseStatusPanel: boolean;
  collapseSpeechBox: boolean;
  collapseChatBox: boolean;
  collapseBottomNav: boolean;
}

export interface PetStats {
  hunger: number;
  hygiene: number;
  fun: number;
  sleep: number;
  happiness: number;
}

export interface EquippedItems {
  hat: string;
  accessory: string;
  background: string;
}

export interface AchievementProgress {
  mealsFed: number;
  gamesPlayed: number;
  cleanCount: number;
  petsCount: number;
  chatsCount: number;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  emoji: string;
  coinReward: number;
  target: number;
  progressKey: keyof AchievementProgress | 'shopBought';
}

export interface UserPetProfile {
  ownerId: string;
  petName: string;
  coins: number;
  level: number;
  xp: number;
  stats: PetStats;
  equipped: EquippedItems;
  ownedItems: string[];
  soundEnabled: boolean;
  unlockedAchievements: string[];
  progress: AchievementProgress;
  gameRecords?: Record<GameId, GameStatsRecord>;
  dailyRoutine?: DailyRoutineState;
}

export interface ChatMessage {
  id: string;
  ownerId: string;
  sender: 'user' | 'miau';
  meowPrefix: string;
  text: string;
  mood: MiauMood;
  createdAtMs: number;
  /** Mantido apenas localmente para reproduzir áudios gravados sem enviar campos extras ao Firestore. */
  audioDataUrl?: string;
  audioDurationMs?: number;
}

export interface ChatTemporalContext {
  weekdayIndex: number;
  weekdayName: string;
  isWeekend: boolean;
  periodOfDay: 'madrugada' | 'manhã' | 'tarde' | 'noite';
  timeStr: string;
  dateKey: string;
}

export interface ChatUserContext {
  firstName: string;
  age: number | null;
  schooling: SchoolingLevel | '';
  schoolingLabel: string;
}

export type PlayTimePreference = 'morning' | 'afternoon' | 'night' | 'any';

export interface AffectiveMemoryActivityCounts {
  morning: number;
  afternoon: number;
  night: number;
}

export interface AffectiveMemoryProfile {
  ownerId: string;
  favoriteTopics: string[];
  recentMilestones: string[];
  playTimePreference: PlayTimePreference;
  activityCounts: AffectiveMemoryActivityCounts;
  preferredRoom: HouseRoomId;
  lastConversationSummary: string;
  updatedAtMs: number;
}

export interface AffectiveMemoryContext {
  favoriteTopics: string[];
  recentMilestones: string[];
  playTimePreference: PlayTimePreference;
  preferredRoom: HouseRoomId;
  lastConversationSummary: string;
}

export interface FoodItem {
  id: string;
  name: string;
  emoji: string;
  hungerBoost: number;
  funBoost: number;
  happinessBoost?: number;
  cost: number;
  xpReward: number;
  description: string;
}

export type ShopTab = 'hat' | 'accessory' | 'background' | 'consumable';

export interface ShopItem {
  id: string;
  category: 'hat' | 'accessory' | 'background';
  name: string;
  emoji: string;
  price: number;
  previewColor: string;
}

export interface ConsumableShopItem {
  id: string;
  category: 'consumable';
  name: string;
  emoji: string;
  price: number;
  previewColor: string;
  hungerBoost: number;
  funBoost: number;
  happinessBoost: number;
  sleepBoost?: number;
  xpReward: number;
  description: string;
}
