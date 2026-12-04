import { escapeHtml } from '../utils/html';

export type MusicSourceMode = 'spotify' | 'ambient';
export type MusicPresetId = 'focus' | 'play' | 'calm' | 'custom';
export type MusicContext = 'room' | 'games' | 'learn';
export type AmbientMood = 'focus' | 'play' | 'calm';
export type SpotifyResourceType =
  | 'playlist'
  | 'album'
  | 'track'
  | 'episode'
  | 'show';

export interface MusicPresetDef {
  id: Exclude<MusicPresetId, 'custom'>;
  title: string;
  subtitle: string;
  emoji: string;
  ambientMood: AmbientMood;
  spotifyUri: string;
  spotifyUrl: string;
  spotifyEmbedUrl: string;
}

export interface SpotifyParseResult {
  valid: boolean;
  resourceType?: SpotifyResourceType;
  resourceId?: string;
  embedUrl?: string;
  openUrl?: string;
  label?: string;
  error?: string;
}

export interface SpotifyMusicConfig {
  ownerId: string;
  sourceMode: MusicSourceMode;
  presetId: MusicPresetId;
  spotifyInput: string;
  spotifyEmbedUrl: string;
  spotifyLabel: string;
  ambientMood: AmbientMood;
  isPlaying: boolean;
  isMuted: boolean;
  musicVolume: number; // 0..1
  playInGames: boolean;
  playInLearn: boolean;
  miniPlayerVisible: boolean;
  miniPlayerExpanded: boolean;
  selectedTrackArtist?: string;
  selectedTrackImageUrl?: string;
  selectedTrackUri?: string;
  updatedAtMs: number;
}

export interface EffectivePlaybackState {
  shouldPlay: boolean;
  reason: 'playing' | 'paused' | 'muted' | 'paused_games' | 'paused_learn';
  label: string;
}

export interface SpotifyOAuthProfile {
  id: string;
  displayName: string;
  email: string;
  product: string;
  avatarUrl: string;
}

export interface SpotifyTrackItem {
  id: string;
  uri: string;
  name: string;
  artist: string;
  album: string;
  imageUrl: string;
  durationMs: number;
  previewUrl: string | null;
  externalUrl: string;
}

export interface SpotifyPlaylistItem {
  id: string;
  uri: string;
  name: string;
  ownerName: string;
  trackCount: number;
  imageUrl: string;
  externalUrl: string;
}

export interface SpotifyAuthState {
  checked: boolean;
  configured: boolean;
  connected: boolean;
  connecting: boolean;
  loadingLibrary: boolean;
  redirectUri: string;
  profile: SpotifyOAuthProfile | null;
  authError: string;
  sdkReady: boolean;
  sdkDeviceId: string;
  playbackNotice: string;
}

export interface SpotifyLibraryState {
  playlists: SpotifyPlaylistItem[];
  likedTracks: SpotifyTrackItem[];
  recentTracks: SpotifyTrackItem[];
  activePlaylistId: string;
  activePlaylistTracks: SpotifyTrackItem[];
  searchQuery: string;
  searchTracks: SpotifyTrackItem[];
  searchPlaylists: SpotifyPlaylistItem[];
  searching: boolean;
}

interface SpotifySdkPlayer {
  connect: () => Promise<boolean>;
  disconnect: () => void;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  setVolume: (vol: number) => Promise<void>;
  addListener: (event: string, cb: (payload: unknown) => void) => void;
}

const STORAGE_KEY_PREFIX = 'miau_spotify_music_v1_';
const VALID_TYPES = new Set<SpotifyResourceType>([
  'playlist',
  'album',
  'track',
  'episode',
  'show',
]);
const TYPE_LABELS_PT: Record<SpotifyResourceType, string> = {
  playlist: 'Playlist do Spotify',
  album: 'Álbum do Spotify',
  track: 'Faixa do Spotify',
  episode: 'Episódio no Spotify',
  show: 'Podcast no Spotify',
};

export const MUSIC_PRESETS: MusicPresetDef[] = [
  {
    id: 'focus',
    title: 'Foco e Estudo',
    subtitle: 'Batidas suaves e lo-fi para concentração',
    emoji: '🎧',
    ambientMood: 'focus',
    spotifyUri: 'spotify:playlist:37i9dQZF1DX8Uebhn9wzrS',
    spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX8Uebhn9wzrS',
    spotifyEmbedUrl:
      'https://open.spotify.com/embed/playlist/37i9dQZF1DX8Uebhn9wzrS?utm_source=generator',
  },
  {
    id: 'play',
    title: 'Brincar e Minijogos',
    subtitle: 'Clima alegre e animado para se divertir',
    emoji: '🎮',
    ambientMood: 'play',
    spotifyUri: 'spotify:playlist:37i9dQZF1DXdPec7aLTmlC',
    spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZF1DXdPec7aLTmlC',
    spotifyEmbedUrl:
      'https://open.spotify.com/embed/playlist/37i9dQZF1DXdPec7aLTmlC?utm_source=generator',
  },
  {
    id: 'calm',
    title: 'Calma e Descanso',
    subtitle: 'Acordes serenos para relaxar com o Miau',
    emoji: '🌙',
    ambientMood: 'calm',
    spotifyUri: 'spotify:playlist:37i9dQZF1DWZd79rJ6a7lp',
    spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZF1DWZd79rJ6a7lp',
    spotifyEmbedUrl:
      'https://open.spotify.com/embed/playlist/37i9dQZF1DWZd79rJ6a7lp?utm_source=generator',
  },
];

export function getMusicPresetById(id: MusicPresetId): MusicPresetDef {
  return MUSIC_PRESETS.find((p) => p.id === id) || MUSIC_PRESETS[0];
}

export function isAllowedOAuthMessageOrigin(origin: string): boolean {
  if (!origin) return false;
  if (typeof window !== 'undefined' && origin === window.location.origin) {
    return true;
  }
  return (
    /^https:\/\/[a-z0-9.-]+\.run\.app$/i.test(origin) ||
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)
  );
}

export function parseSpotifyResource(rawInput: string): SpotifyParseResult {
  const trimmed = (rawInput || '').trim();
  if (!trimmed) {
    return {
      valid: false,
      error:
        'Cole um link ou URI do Spotify (ex.: https://open.spotify.com/playlist/... ou spotify:playlist:...).',
    };
  }

  const uriMatch =
    /^spotify:(playlist|album|track|episode|show):([A-Za-z0-9]{10,40})$/i.exec(
      trimmed
    );
  if (uriMatch) {
    const resourceType = uriMatch[1].toLowerCase() as SpotifyResourceType;
    const resourceId = uriMatch[2];
    return {
      valid: true,
      resourceType,
      resourceId,
      embedUrl: `https://open.spotify.com/embed/${resourceType}/${resourceId}?utm_source=generator`,
      openUrl: `https://open.spotify.com/${resourceType}/${resourceId}`,
      label: TYPE_LABELS_PT[resourceType],
    };
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(trimmed);
  } catch {
    return {
      valid: false,
      error:
        'Formato inválido. Use um link https://open.spotify.com/... ou URI spotify:playlist:...',
    };
  }

  if (
    parsedUrl.protocol !== 'https:' ||
    parsedUrl.hostname.toLowerCase() !== 'open.spotify.com'
  ) {
    return {
      valid: false,
      error: 'O link precisa ser do domínio oficial https://open.spotify.com.',
    };
  }

  const segments = parsedUrl.pathname
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean);

  while (
    segments.length > 0 &&
    (/^intl-[a-z0-9-]+$/i.test(segments[0]) || segments[0].toLowerCase() === 'embed')
  ) {
    segments.shift();
  }

  const rawType = (segments[0] || '').toLowerCase() as SpotifyResourceType;
  const resourceId = segments[1] || '';

  if (!VALID_TYPES.has(rawType) || !/^[A-Za-z0-9]{10,40}$/.test(resourceId)) {
    return {
      valid: false,
      error:
        'Não encontramos uma faixa, álbum, playlist, show ou episódio válido nesse link do Spotify.',
    };
  }

  return {
    valid: true,
    resourceType: rawType,
    resourceId,
    embedUrl: `https://open.spotify.com/embed/${rawType}/${resourceId}?utm_source=generator`,
    openUrl: `https://open.spotify.com/${rawType}/${resourceId}`,
    label: TYPE_LABELS_PT[rawType],
  };
}

export function createDefaultSpotifyMusicConfig(
  ownerId = 'guest'
): SpotifyMusicConfig {
  const preset = MUSIC_PRESETS[0];
  return {
    ownerId,
    sourceMode: 'spotify',
    presetId: preset.id,
    spotifyInput: preset.spotifyUrl,
    spotifyEmbedUrl: preset.spotifyEmbedUrl,
    spotifyLabel: preset.title,
    ambientMood: preset.ambientMood,
    isPlaying: false,
    isMuted: false,
    musicVolume: 0.45,
    playInGames: true,
    playInLearn: true,
    miniPlayerVisible: true,
    miniPlayerExpanded: false,
    selectedTrackArtist: '',
    selectedTrackImageUrl: '',
    selectedTrackUri: preset.spotifyUri,
    updatedAtMs: Date.now(),
  };
}

export function evaluateEffectivePlayback(
  config: SpotifyMusicConfig,
  context: MusicContext
): EffectivePlaybackState {
  if (!config.isPlaying) {
    return { shouldPlay: false, reason: 'paused', label: 'Pausada' };
  }
  if (context === 'games' && !config.playInGames) {
    return {
      shouldPlay: false,
      reason: 'paused_games',
      label: 'Pausada nos Jogos',
    };
  }
  if (context === 'learn' && !config.playInLearn) {
    return {
      shouldPlay: false,
      reason: 'paused_learn',
      label: 'Pausada no Estudo',
    };
  }
  if (config.isMuted || config.musicVolume <= 0.005) {
    return { shouldPlay: false, reason: 'muted', label: 'Música Silenciada' };
  }
  return {
    shouldPlay: true,
    reason: 'playing',
    label:
      config.sourceMode === 'spotify'
        ? `Spotify • ${config.spotifyLabel || 'Tocando'}`
        : `Ambiente Miau • ${getMusicPresetById(config.presetId === 'custom' ? config.ambientMood : config.presetId).title}`,
  };
}

interface AmbientProfile {
  intervalMs: number;
  notes: number[];
  waveform: OscillatorType;
  attack: number;
  decay: number;
  maxGain: number;
}

const AMBIENT_PROFILES: Record<AmbientMood, AmbientProfile> = {
  focus: {
    intervalMs: 720,
    notes: [261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 293.66, 349.23],
    waveform: 'triangle',
    attack: 0.08,
    decay: 0.9,
    maxGain: 0.12,
  },
  play: {
    intervalMs: 460,
    notes: [523.25, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33, 659.25],
    waveform: 'sine',
    attack: 0.025,
    decay: 0.42,
    maxGain: 0.13,
  },
  calm: {
    intervalMs: 1100,
    notes: [220.0, 261.63, 329.63, 392.0, 329.63, 261.63, 196.0, 246.94],
    waveform: 'sine',
    attack: 0.16,
    decay: 1.4,
    maxGain: 0.11,
  },
};

export interface DockUiCallbacks {
  onOpenMusicSettings: () => void;
  onStateChanged: () => void;
}

class SpotifyMusicService {
  private ownerId = 'guest';
  private config: SpotifyMusicConfig = createDefaultSpotifyMusicConfig('guest');
  private activeContext: MusicContext = 'room';

  // OAuth & API session kept strictly in memory (cookie fallback on server handles reloads safely)
  private sessionToken = '';
  private authState: SpotifyAuthState = {
    checked: false,
    configured: true,
    connected: false,
    connecting: false,
    loadingLibrary: false,
    redirectUri: '',
    profile: null,
    authError: '',
    sdkReady: false,
    sdkDeviceId: '',
    playbackNotice: '',
  };
  private libraryState: SpotifyLibraryState = {
    playlists: [],
    likedTracks: [],
    recentTracks: [],
    activePlaylistId: '',
    activePlaylistTracks: [],
    searchQuery: '',
    searchTracks: [],
    searchPlaylists: [],
    searching: false,
  };
  private oauthListenerAttached = false;
  private oauthPopupWindow: Window | null = null;
  private oauthPopupMonitor: number | null = null;

  // Spotify Web Playback SDK & preview audio fallback
  private sdkPlayer: SpotifySdkPlayer | null = null;
  private sdkInitializing = false;
  private previewAudio: HTMLAudioElement | null = null;
  private activePreviewUrl: string | null = null;

  // Web Audio Ambient Engine (independent from SFX)
  private ambientCtx: AudioContext | null = null;
  private ambientMasterGain: GainNode | null = null;
  private ambientTimer: number | null = null;
  private ambientStep = 0;

  // Persistent Spotify Embed Dock
  private dockHostEl: HTMLElement | null = null;
  private dockVisibleForGame = false;
  private mountedEmbedUrl = '';
  private spotifyEmbedErrored = false;
  private dockCallbacks: DockUiCallbacks | null = null;
  private stateListeners: Set<() => void> = new Set();

  constructor() {
    this.config = this.loadConfig('guest');
    if (typeof window !== 'undefined') {
      this.attachOAuthMessageListener();
      window.setTimeout(() => {
        void this.fetchAuthStatus();
      }, 250);
    }
  }

  public onChange(listener: () => void): () => void {
    this.stateListeners.add(listener);
    return () => this.stateListeners.delete(listener);
  }

  private notifyListeners(): void {
    this.stateListeners.forEach((fn) => {
      try {
        fn();
      } catch {
        // Ignore subscriber errors
      }
    });
    this.dockCallbacks?.onStateChanged();
  }

  private getApiHeaders(isMutation = false): Record<string, string> {
    const headers: Record<string, string> = {};
    if (this.sessionToken) {
      headers.Authorization = `Bearer ${this.sessionToken}`;
    }
    if (isMutation) {
      headers['Content-Type'] = 'application/json';
      headers['X-Requested-With'] = 'XMLHttpRequest';
    }
    return headers;
  }

  private attachOAuthMessageListener(): void {
    if (this.oauthListenerAttached || typeof window === 'undefined') return;
    this.oauthListenerAttached = true;

    window.addEventListener('message', (event: MessageEvent) => {
      if (!isAllowedOAuthMessageOrigin(event.origin)) return;
      const data = event.data as
        | {
            type?: string;
            sessionToken?: string;
            profile?: SpotifyOAuthProfile;
            error?: string;
          }
        | undefined;
      if (!data || typeof data.type !== 'string') return;

      if (data.type === 'SPOTIFY_OAUTH_SUCCESS') {
        this.clearPopupMonitor();
        this.sessionToken =
          typeof data.sessionToken === 'string' ? data.sessionToken : '';
        this.authState = {
          ...this.authState,
          checked: true,
          connected: true,
          connecting: false,
          profile: data.profile || null,
          authError: '',
          playbackNotice: '',
        };
        this.config.sourceMode = 'spotify';
        this.saveConfig();
        void this.loadLibrary();
        if (this.authState.profile?.product === 'premium') {
          void this.initWebPlaybackSdk();
        }
        this.notifyListeners();
      } else if (data.type === 'SPOTIFY_OAUTH_ERROR') {
        this.clearPopupMonitor();
        this.authState = {
          ...this.authState,
          connecting: false,
          authError:
            typeof data.error === 'string' && data.error
              ? data.error
              : 'Não foi possível conectar ao Spotify.',
        };
        this.notifyListeners();
      }
    });
  }

  private clearPopupMonitor(): void {
    if (this.oauthPopupMonitor !== null && typeof window !== 'undefined') {
      window.clearInterval(this.oauthPopupMonitor);
      this.oauthPopupMonitor = null;
    }
    this.oauthPopupWindow = null;
  }

  public getAuthState(): SpotifyAuthState {
    return { ...this.authState };
  }

  public getLibraryState(): SpotifyLibraryState {
    return {
      ...this.libraryState,
      playlists: [...this.libraryState.playlists],
      likedTracks: [...this.libraryState.likedTracks],
      recentTracks: [...this.libraryState.recentTracks],
      activePlaylistTracks: [...this.libraryState.activePlaylistTracks],
      searchTracks: [...this.libraryState.searchTracks],
      searchPlaylists: [...this.libraryState.searchPlaylists],
    };
  }

  public async fetchAuthStatus(): Promise<SpotifyAuthState> {
    if (typeof window === 'undefined') return this.getAuthState();
    try {
      const url = `/api/spotify/status?origin=${encodeURIComponent(window.location.origin)}`;
      const res = await fetch(url, {
        credentials: 'include',
        headers: this.getApiHeaders(),
      });
      if (!res.ok) throw new Error('status_failed');
      const data = (await res.json()) as {
        configured?: boolean;
        connected?: boolean;
        profile?: SpotifyOAuthProfile | null;
        redirectUri?: string;
      };
      this.authState = {
        ...this.authState,
        checked: true,
        configured: Boolean(data.configured),
        connected: Boolean(data.connected),
        redirectUri: data.redirectUri || '',
        profile: data.profile || null,
      };
      if (this.authState.connected) {
        if (this.libraryState.playlists.length === 0 && this.libraryState.likedTracks.length === 0) {
          void this.loadLibrary();
        }
        if (this.authState.profile?.product === 'premium' && !this.sdkPlayer) {
          void this.initWebPlaybackSdk();
        }
      }
      this.notifyListeners();
    } catch {
      this.authState = { ...this.authState, checked: true };
    }
    return this.getAuthState();
  }

  public async connectWithSpotify(): Promise<{
    started: boolean;
    error?: string;
  }> {
    if (typeof window === 'undefined') {
      return { started: false, error: 'Ambiente sem navegador.' };
    }
    this.authState = {
      ...this.authState,
      connecting: true,
      authError: '',
    };
    this.notifyListeners();

    try {
      const res = await fetch(
        `/api/spotify/auth/url?origin=${encodeURIComponent(window.location.origin)}`,
        {
          credentials: 'include',
          headers: this.getApiHeaders(),
        }
      );
      const data = (await res.json()) as {
        configured?: boolean;
        url?: string;
        redirectUri?: string;
        error?: string;
      };

      this.authState.configured = Boolean(data.configured);
      this.authState.redirectUri = data.redirectUri || this.authState.redirectUri;

      if (!data.configured || !data.url) {
        const msg =
          data.error ||
          'Integração OAuth Spotify aguardando SPOTIFY_CLIENT_ID e SPOTIFY_CLIENT_SECRET no servidor.';
        this.authState.connecting = false;
        this.authState.authError = msg;
        this.notifyListeners();
        return { started: false, error: msg };
      }

      const width = 500;
      const height = 720;
      const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - width) / 2));
      const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - height) / 2));
      const popup = window.open(
        data.url,
        'miau_spotify_oauth',
        `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`
      );
      if (!popup) {
        const msg =
          'O navegador bloqueou a janela de login do Spotify. Permita pop-ups para este site e tente novamente.';
        this.authState.connecting = false;
        this.authState.authError = msg;
        this.notifyListeners();
        return { started: false, error: msg };
      }
      this.oauthPopupWindow = popup;
      this.clearPopupMonitor();
      this.oauthPopupWindow = popup;
      this.oauthPopupMonitor = window.setInterval(() => {
        if (!this.oauthPopupWindow || this.oauthPopupWindow.closed) {
          this.clearPopupMonitor();
          if (this.authState.connecting) {
            this.authState.connecting = false;
            void this.fetchAuthStatus();
            this.notifyListeners();
          }
        }
      }, 600);
      return { started: true };
    } catch {
      const msg = 'Não foi possível iniciar a conexão com o Spotify.';
      this.authState.connecting = false;
      this.authState.authError = msg;
      this.notifyListeners();
      return { started: false, error: msg };
    }
  }

  public async disconnectSpotify(): Promise<void> {
    this.stopPreviewAudio();
    this.disconnectSdkPlayer();
    this.sessionToken = '';
    this.authState = {
      ...this.authState,
      connected: false,
      connecting: false,
      profile: null,
      sdkReady: false,
      sdkDeviceId: '',
      authError: '',
      playbackNotice: '',
    };
    this.libraryState = {
      playlists: [],
      likedTracks: [],
      recentTracks: [],
      activePlaylistId: '',
      activePlaylistTracks: [],
      searchQuery: '',
      searchTracks: [],
      searchPlaylists: [],
      searching: false,
    };
    try {
      await fetch('/api/spotify/logout', {
        method: 'POST',
        credentials: 'include',
        headers: this.getApiHeaders(true),
      });
    } catch {
      // Ignore network errors on logout
    }
    this.notifyListeners();
  }

  public async loadLibrary(): Promise<void> {
    if (!this.authState.connected || typeof window === 'undefined') return;
    this.authState.loadingLibrary = true;
    this.notifyListeners();
    try {
      const res = await fetch('/api/spotify/library', {
        credentials: 'include',
        headers: this.getApiHeaders(),
      });
      if (res.status === 401) {
        this.authState.connected = false;
        this.authState.profile = null;
        this.authState.loadingLibrary = false;
        this.notifyListeners();
        return;
      }
      if (!res.ok) throw new Error('library_error');
      const data = (await res.json()) as {
        profile?: SpotifyOAuthProfile;
        playlists?: SpotifyPlaylistItem[];
        likedTracks?: SpotifyTrackItem[];
        recentTracks?: SpotifyTrackItem[];
      };
      if (data.profile) {
        this.authState.profile = data.profile;
      }
      this.libraryState.playlists = Array.isArray(data.playlists)
        ? data.playlists
        : [];
      this.libraryState.likedTracks = Array.isArray(data.likedTracks)
        ? data.likedTracks
        : [];
      this.libraryState.recentTracks = Array.isArray(data.recentTracks)
        ? data.recentTracks
        : [];
    } catch {
      this.authState.authError =
        'Não foi possível carregar suas músicas do Spotify agora.';
    } finally {
      this.authState.loadingLibrary = false;
      this.notifyListeners();
    }
  }

  public clearActivePlaylist(): void {
    this.libraryState.activePlaylistId = '';
    this.libraryState.activePlaylistTracks = [];
    this.notifyListeners();
  }

  public async loadPlaylistTracks(playlistId: string): Promise<void> {
    if (!this.authState.connected || !playlistId) return;
    this.libraryState.activePlaylistId = playlistId;
    this.libraryState.activePlaylistTracks = [];
    this.notifyListeners();
    try {
      const res = await fetch(
        `/api/spotify/playlists/${encodeURIComponent(playlistId)}/tracks`,
        {
          credentials: 'include',
          headers: this.getApiHeaders(),
        }
      );
      if (!res.ok) return;
      const data = (await res.json()) as { tracks?: SpotifyTrackItem[] };
      this.libraryState.activePlaylistTracks = Array.isArray(data.tracks)
        ? data.tracks
        : [];
      this.notifyListeners();
    } catch {
      // Ignore transient error
    }
  }

  public async searchCatalog(query: string): Promise<void> {
    const clean = query.trim().slice(0, 80);
    this.libraryState.searchQuery = clean;
    if (!clean || !this.authState.connected) {
      this.libraryState.searchTracks = [];
      this.libraryState.searchPlaylists = [];
      this.notifyListeners();
      return;
    }
    this.libraryState.searching = true;
    this.notifyListeners();
    try {
      const res = await fetch(
        `/api/spotify/search?q=${encodeURIComponent(clean)}`,
        {
          credentials: 'include',
          headers: this.getApiHeaders(),
        }
      );
      if (!res.ok) throw new Error('search_error');
      const data = (await res.json()) as {
        tracks?: SpotifyTrackItem[];
        playlists?: SpotifyPlaylistItem[];
      };
      this.libraryState.searchTracks = Array.isArray(data.tracks)
        ? data.tracks
        : [];
      this.libraryState.searchPlaylists = Array.isArray(data.playlists)
        ? data.playlists
        : [];
    } catch {
      this.authState.authError = 'Erro ao buscar no Spotify.';
    } finally {
      this.libraryState.searching = false;
      this.notifyListeners();
    }
  }

  private async fetchSdkToken(): Promise<string | null> {
    try {
      const res = await fetch('/api/spotify/sdk-token', {
        credentials: 'include',
        headers: this.getApiHeaders(),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as { accessToken?: string };
      return data.accessToken || null;
    } catch {
      return null;
    }
  }

  private disconnectSdkPlayer(): void {
    try {
      this.sdkPlayer?.disconnect();
    } catch {
      // Ignore disconnect errors
    }
    this.sdkPlayer = null;
    this.sdkInitializing = false;
  }

  private async initWebPlaybackSdk(): Promise<void> {
    if (
      typeof window === 'undefined' ||
      this.sdkPlayer ||
      this.sdkInitializing ||
      !this.authState.connected ||
      this.authState.profile?.product !== 'premium'
    ) {
      return;
    }
    this.sdkInitializing = true;

    const createPlayer = () => {
      const win = window as unknown as {
        Spotify?: {
          Player: new (opts: {
            name: string;
            volume: number;
            getOAuthToken: (cb: (t: string) => void) => void;
          }) => SpotifySdkPlayer;
        };
      };
      if (!win.Spotify?.Player || this.sdkPlayer) {
        this.sdkInitializing = false;
        return;
      }
      const player = new win.Spotify.Player({
        name: 'Miau Player 🎵',
        volume: this.config.isMuted ? 0 : this.config.musicVolume,
        getOAuthToken: (cb) => {
          void this.fetchSdkToken().then((t) => {
            if (t) cb(t);
          });
        },
      });

      player.addListener('ready', (payload: unknown) => {
        const deviceId =
          payload && typeof payload === 'object'
            ? String((payload as { device_id?: unknown }).device_id || '')
            : '';
        this.authState.sdkReady = Boolean(deviceId);
        this.authState.sdkDeviceId = deviceId;
        this.sdkInitializing = false;
        this.notifyListeners();
      });

      player.addListener('not_ready', () => {
        this.authState.sdkReady = false;
        this.authState.sdkDeviceId = '';
        this.notifyListeners();
      });

      player.addListener('player_state_changed', (state: unknown) => {
        if (!state || typeof state !== 'object') return;
        const s = state as {
          paused?: boolean;
          track_window?: {
            current_track?: {
              uri?: string;
              name?: string;
              artists?: Array<{ name?: string }>;
              album?: { images?: Array<{ url?: string }> };
            };
          };
        };
        const current = s.track_window?.current_track;
        if (current?.name) {
          this.config.spotifyLabel = current.name.slice(0, 60);
          this.config.selectedTrackArtist = (current.artists || [])
            .map((a) => a.name || '')
            .filter(Boolean)
            .join(', ');
          this.config.selectedTrackImageUrl =
            current.album?.images?.[0]?.url || '';
          if (current.uri) {
            this.config.selectedTrackUri = current.uri;
          }
          this.saveConfig();
          this.notifyListeners();
        }
      });

      void player.connect().then((ok) => {
        if (!ok) this.sdkInitializing = false;
      });
      this.sdkPlayer = player;
    };

    const win = window as unknown as {
      Spotify?: unknown;
      onSpotifyWebPlaybackSDKReady?: () => void;
    };
    if (win.Spotify) {
      createPlayer();
      return;
    }

    win.onSpotifyWebPlaybackSDKReady = () => {
      createPlayer();
    };
    if (!document.getElementById('spotify-web-playback-sdk')) {
      const script = document.createElement('script');
      script.id = 'spotify-web-playback-sdk';
      script.src = 'https://sdk.scdn.co/spotify-player.js';
      script.async = true;
      document.head.appendChild(script);
    }
  }

  private playPreviewUrl(previewUrl: string | null): void {
    this.stopPreviewAudio();
    if (!previewUrl || typeof Audio === 'undefined') return;
    this.activePreviewUrl = previewUrl;
    const eff = this.getEffectivePlayback();
    if (!eff.shouldPlay || this.config.sourceMode !== 'spotify') return;
    try {
      const audio = new Audio(previewUrl);
      audio.loop = true;
      audio.volume = this.config.isMuted ? 0 : this.config.musicVolume;
      this.previewAudio = audio;
      void audio.play().catch(() => {
        // Autoplay policy handled gracefully via embed / manual play
      });
    } catch {
      this.previewAudio = null;
    }
  }

  private stopPreviewAudio(): void {
    if (this.previewAudio) {
      try {
        this.previewAudio.pause();
        this.previewAudio.src = '';
      } catch {
        // Ignore
      }
      this.previewAudio = null;
    }
  }

  public async playSpotifyTrack(track: SpotifyTrackItem): Promise<void> {
    this.config.presetId = 'custom';
    this.config.sourceMode = 'spotify';
    this.config.spotifyInput = track.externalUrl || track.uri;
    this.config.spotifyEmbedUrl = `https://open.spotify.com/embed/track/${track.id}?utm_source=generator`;
    this.config.spotifyLabel = track.name.slice(0, 60);
    this.config.selectedTrackArtist = track.artist;
    this.config.selectedTrackImageUrl = track.imageUrl;
    this.config.selectedTrackUri = track.uri;
    this.config.isPlaying = true;
    this.config.isMuted = false;
    this.config.miniPlayerVisible = true;
    this.spotifyEmbedErrored = false;
    this.activePreviewUrl = track.previewUrl;
    this.saveConfig();

    let startedViaApi = false;
    if (this.authState.connected) {
      try {
        const res = await fetch('/api/spotify/player/play', {
          method: 'PUT',
          credentials: 'include',
          headers: this.getApiHeaders(true),
          body: JSON.stringify({
            uri: track.uri,
            deviceId: this.authState.sdkDeviceId || undefined,
          }),
        });
        const data = (await res.json()) as { ok?: boolean; message?: string };
        startedViaApi = Boolean(data.ok);
        this.authState.playbackNotice = data.ok ? '' : data.message || '';
      } catch {
        startedViaApi = false;
      }
    }

    if (!startedViaApi && track.previewUrl) {
      this.playPreviewUrl(track.previewUrl);
    } else if (!startedViaApi) {
      this.config.miniPlayerExpanded = true;
    }

    this.syncAudioEngine();
    this.renderDock();
    this.notifyListeners();
  }

  public async playSpotifyPlaylist(playlist: SpotifyPlaylistItem): Promise<void> {
    this.config.presetId = 'custom';
    this.config.sourceMode = 'spotify';
    this.config.spotifyInput = playlist.externalUrl || playlist.uri;
    this.config.spotifyEmbedUrl = `https://open.spotify.com/embed/playlist/${playlist.id}?utm_source=generator`;
    this.config.spotifyLabel = playlist.name.slice(0, 60);
    this.config.selectedTrackArtist = playlist.ownerName || 'Playlist Spotify';
    this.config.selectedTrackImageUrl = playlist.imageUrl;
    this.config.selectedTrackUri = playlist.uri;
    this.config.isPlaying = true;
    this.config.isMuted = false;
    this.config.miniPlayerVisible = true;
    this.spotifyEmbedErrored = false;
    this.activePreviewUrl = null;
    this.saveConfig();

    let startedViaApi = false;
    if (this.authState.connected) {
      try {
        const res = await fetch('/api/spotify/player/play', {
          method: 'PUT',
          credentials: 'include',
          headers: this.getApiHeaders(true),
          body: JSON.stringify({
            uri: playlist.uri,
            deviceId: this.authState.sdkDeviceId || undefined,
          }),
        });
        const data = (await res.json()) as { ok?: boolean; message?: string };
        startedViaApi = Boolean(data.ok);
        this.authState.playbackNotice = data.ok ? '' : data.message || '';
      } catch {
        startedViaApi = false;
      }
    }

    if (!startedViaApi) {
      this.config.miniPlayerExpanded = true;
    }

    this.syncAudioEngine();
    this.renderDock();
    this.notifyListeners();
  }

  private async syncRemotePlayState(shouldPlay: boolean): Promise<void> {
    if (!this.authState.connected || this.config.sourceMode !== 'spotify') return;
    if (this.sdkPlayer && this.authState.sdkReady) {
      try {
        if (shouldPlay) {
          await this.sdkPlayer.resume();
        } else {
          await this.sdkPlayer.pause();
        }
        return;
      } catch {
        // Fallback to REST API
      }
    }
    try {
      if (shouldPlay) {
        await fetch('/api/spotify/player/play', {
          method: 'PUT',
          credentials: 'include',
          headers: this.getApiHeaders(true),
          body: JSON.stringify({
            uri: this.config.selectedTrackUri || undefined,
            deviceId: this.authState.sdkDeviceId || undefined,
          }),
        });
      } else {
        await fetch('/api/spotify/player/pause', {
          method: 'PUT',
          credentials: 'include',
          headers: this.getApiHeaders(true),
          body: JSON.stringify({
            deviceId: this.authState.sdkDeviceId || undefined,
          }),
        });
      }
    } catch {
      // Ignore network errors
    }
  }

  private getStorageKey(ownerId: string): string {
    return `${STORAGE_KEY_PREFIX}${ownerId || 'guest'}`;
  }

  public loadConfig(ownerId: string): SpotifyMusicConfig {
    const cleanOwner = ownerId || 'guest';
    const fallback = createDefaultSpotifyMusicConfig(cleanOwner);
    try {
      if (typeof localStorage === 'undefined') return fallback;
      const raw = localStorage.getItem(this.getStorageKey(cleanOwner));
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as Partial<SpotifyMusicConfig>;
      const presetId: MusicPresetId =
        parsed.presetId === 'focus' ||
        parsed.presetId === 'play' ||
        parsed.presetId === 'calm' ||
        parsed.presetId === 'custom'
          ? parsed.presetId
          : 'focus';
      const ambientMood: AmbientMood =
        parsed.ambientMood === 'focus' ||
        parsed.ambientMood === 'play' ||
        parsed.ambientMood === 'calm'
          ? parsed.ambientMood
          : 'focus';
      const checkUrl = parseSpotifyResource(
        parsed.spotifyInput || parsed.spotifyEmbedUrl || fallback.spotifyInput
      );
      return {
        ownerId: cleanOwner,
        sourceMode: parsed.sourceMode === 'ambient' ? 'ambient' : 'spotify',
        presetId,
        spotifyInput: parsed.spotifyInput || fallback.spotifyInput,
        spotifyEmbedUrl:
          checkUrl.valid && checkUrl.embedUrl
            ? checkUrl.embedUrl
            : fallback.spotifyEmbedUrl,
        spotifyLabel:
          typeof parsed.spotifyLabel === 'string' && parsed.spotifyLabel.trim()
            ? parsed.spotifyLabel.trim().slice(0, 60)
            : fallback.spotifyLabel,
        ambientMood,
        isPlaying: Boolean(parsed.isPlaying),
        isMuted: Boolean(parsed.isMuted),
        musicVolume:
          typeof parsed.musicVolume === 'number' &&
          Number.isFinite(parsed.musicVolume)
            ? Math.max(0, Math.min(1, parsed.musicVolume))
            : fallback.musicVolume,
        playInGames:
          typeof parsed.playInGames === 'boolean' ? parsed.playInGames : true,
        playInLearn:
          typeof parsed.playInLearn === 'boolean' ? parsed.playInLearn : true,
        miniPlayerVisible:
          typeof parsed.miniPlayerVisible === 'boolean'
            ? parsed.miniPlayerVisible
            : true,
        miniPlayerExpanded: Boolean(parsed.miniPlayerExpanded),
        selectedTrackArtist:
          typeof parsed.selectedTrackArtist === 'string'
            ? parsed.selectedTrackArtist.slice(0, 80)
            : '',
        selectedTrackImageUrl:
          typeof parsed.selectedTrackImageUrl === 'string'
            ? parsed.selectedTrackImageUrl.slice(0, 300)
            : '',
        selectedTrackUri:
          typeof parsed.selectedTrackUri === 'string'
            ? parsed.selectedTrackUri.slice(0, 80)
            : fallback.selectedTrackUri,
        updatedAtMs:
          typeof parsed.updatedAtMs === 'number'
            ? parsed.updatedAtMs
            : Date.now(),
      };
    } catch {
      return fallback;
    }
  }

  private saveConfig(): void {
    this.config.updatedAtMs = Date.now();
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(
          this.getStorageKey(this.ownerId),
          JSON.stringify(this.config)
        );
      }
    } catch {
      // Ignore storage quota errors
    }
  }

  public setOwner(ownerId: string): SpotifyMusicConfig {
    const clean = ownerId || 'guest';
    if (clean === this.ownerId) return this.getConfig();
    this.ownerId = clean;
    this.config = this.loadConfig(clean);
    this.spotifyEmbedErrored = false;
    this.syncAudioEngine();
    this.renderDock();
    this.notifyListeners();
    return this.getConfig();
  }

  public getConfig(): SpotifyMusicConfig {
    return { ...this.config };
  }

  public getActiveContext(): MusicContext {
    return this.activeContext;
  }

  public getEffectivePlayback(): EffectivePlaybackState {
    return evaluateEffectivePlayback(this.config, this.activeContext);
  }

  public setActiveContext(nextContext: MusicContext): void {
    if (this.activeContext === nextContext) return;
    this.activeContext = nextContext;
    this.syncAudioEngine();
    this.renderDock();
  }

  public setSourceMode(mode: MusicSourceMode): SpotifyMusicConfig {
    this.config.sourceMode = mode;
    if (mode === 'ambient') {
      this.spotifyEmbedErrored = false;
      this.stopPreviewAudio();
      void this.syncRemotePlayState(false);
    }
    this.saveConfig();
    this.syncAudioEngine();
    this.renderDock();
    this.notifyListeners();
    return this.getConfig();
  }

  public selectPreset(
    presetId: Exclude<MusicPresetId, 'custom'>
  ): SpotifyMusicConfig {
    const preset = getMusicPresetById(presetId);
    this.config.presetId = preset.id;
    this.config.ambientMood = preset.ambientMood;
    this.config.spotifyInput = preset.spotifyUrl;
    this.config.spotifyEmbedUrl = preset.spotifyEmbedUrl;
    this.config.spotifyLabel = preset.title;
    this.config.selectedTrackArtist = preset.subtitle;
    this.config.selectedTrackImageUrl = '';
    this.config.selectedTrackUri = preset.spotifyUri;
    this.config.isPlaying = true;
    this.config.isMuted = false;
    this.spotifyEmbedErrored = false;
    this.activePreviewUrl = null;
    this.saveConfig();
    this.syncAudioEngine();
    if (this.authState.connected && this.config.sourceMode === 'spotify') {
      void this.syncRemotePlayState(true);
    }
    this.renderDock();
    this.notifyListeners();
    return this.getConfig();
  }

  public setCustomSpotifyResource(
    input: string,
    customTitle?: string
  ): { ok: boolean; error?: string; config: SpotifyMusicConfig } {
    const parsed = parseSpotifyResource(input);
    if (!parsed.valid || !parsed.embedUrl) {
      return {
        ok: false,
        error: parsed.error || 'Link ou URI do Spotify inválido.',
        config: this.getConfig(),
      };
    }
    this.config.presetId = 'custom';
    this.config.sourceMode = 'spotify';
    this.config.spotifyInput = input.trim();
    this.config.spotifyEmbedUrl = parsed.embedUrl;
    this.config.spotifyLabel =
      (customTitle || '').trim().slice(0, 60) ||
      parsed.label ||
      'Conteúdo do Spotify';
    this.config.selectedTrackUri =
      parsed.resourceType && parsed.resourceId
        ? `spotify:${parsed.resourceType}:${parsed.resourceId}`
        : '';
    this.config.isPlaying = true;
    this.config.isMuted = false;
    this.config.miniPlayerVisible = true;
    this.config.miniPlayerExpanded = true;
    this.spotifyEmbedErrored = false;
    this.saveConfig();
    this.syncAudioEngine();
    if (this.authState.connected) {
      void this.syncRemotePlayState(true);
    }
    this.renderDock();
    this.notifyListeners();
    return { ok: true, config: this.getConfig() };
  }

  public setAmbientMood(mood: AmbientMood): SpotifyMusicConfig {
    const preset = getMusicPresetById(mood);
    this.config.ambientMood = mood;
    if (this.config.sourceMode === 'ambient') {
      this.config.presetId = preset.id;
      this.config.spotifyLabel = preset.title;
    }
    this.saveConfig();
    this.syncAudioEngine();
    this.renderDock();
    this.notifyListeners();
    return this.getConfig();
  }

  public togglePlayPause(): SpotifyMusicConfig {
    this.config.isPlaying = !this.config.isPlaying;
    if (this.config.isPlaying && this.config.sourceMode === 'spotify') {
      this.config.miniPlayerVisible = true;
    }
    this.saveConfig();
    this.syncAudioEngine();
    void this.syncRemotePlayState(
      this.getEffectivePlayback().shouldPlay && this.config.sourceMode === 'spotify'
    );
    this.renderDock();
    this.notifyListeners();
    return this.getConfig();
  }

  public setPlaying(playing: boolean): SpotifyMusicConfig {
    this.config.isPlaying = playing;
    this.saveConfig();
    this.syncAudioEngine();
    void this.syncRemotePlayState(
      this.getEffectivePlayback().shouldPlay && this.config.sourceMode === 'spotify'
    );
    this.renderDock();
    this.notifyListeners();
    return this.getConfig();
  }

  public toggleMusicMute(): SpotifyMusicConfig {
    this.config.isMuted = !this.config.isMuted;
    this.saveConfig();
    this.syncAudioEngine();
    void this.syncRemotePlayState(
      this.getEffectivePlayback().shouldPlay && this.config.sourceMode === 'spotify'
    );
    this.renderDock();
    this.notifyListeners();
    return this.getConfig();
  }

  public setMusicVolume(volume: number): SpotifyMusicConfig {
    const clamped = Math.max(0, Math.min(1, Number(volume) || 0));
    this.config.musicVolume = clamped;
    if (clamped > 0 && this.config.isMuted) {
      this.config.isMuted = false;
    }
    this.saveConfig();
    this.syncAmbientGain();
    if (this.previewAudio) {
      this.previewAudio.volume = this.config.isMuted ? 0 : clamped;
    }
    if (this.sdkPlayer && this.authState.sdkReady) {
      void this.sdkPlayer.setVolume(this.config.isMuted ? 0 : clamped).catch(() => {});
    }
    this.notifyListeners();
    return this.getConfig();
  }

  public setContextRule(
    target: 'games' | 'learn',
    allowed: boolean
  ): SpotifyMusicConfig {
    if (target === 'games') {
      this.config.playInGames = allowed;
    } else {
      this.config.playInLearn = allowed;
    }
    this.saveConfig();
    this.syncAudioEngine();
    this.renderDock();
    this.notifyListeners();
    return this.getConfig();
  }

  public setMiniPlayerVisible(visible: boolean): SpotifyMusicConfig {
    this.config.miniPlayerVisible = visible;
    this.saveConfig();
    this.renderDock();
    this.notifyListeners();
    return this.getConfig();
  }

  public setMiniPlayerExpanded(expanded: boolean): SpotifyMusicConfig {
    this.config.miniPlayerExpanded = expanded;
    this.saveConfig();
    this.renderDock();
    this.notifyListeners();
    return this.getConfig();
  }

  private ensureAmbientContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ambientCtx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ambientCtx = new AudioCtx();
      this.ambientMasterGain = this.ambientCtx.createGain();
      this.ambientMasterGain.gain.value = 0;
      this.ambientMasterGain.connect(this.ambientCtx.destination);
    }
    if (this.ambientCtx.state === 'suspended') {
      void this.ambientCtx.resume().catch(() => {});
    }
    return this.ambientCtx;
  }

  private syncAmbientGain(): void {
    if (!this.ambientMasterGain || !this.ambientCtx) return;
    const eff = this.getEffectivePlayback();
    const targetGain =
      eff.shouldPlay && this.config.sourceMode === 'ambient'
        ? this.config.musicVolume
        : 0;
    try {
      this.ambientMasterGain.gain.setTargetAtTime(
        targetGain,
        this.ambientCtx.currentTime,
        0.08
      );
    } catch {
      this.ambientMasterGain.gain.value = targetGain;
    }
  }

  private startAmbientLoop(): void {
    if (typeof window === 'undefined') return;
    const ctx = this.ensureAmbientContext();
    if (!ctx || !this.ambientMasterGain) return;
    this.syncAmbientGain();
    if (this.ambientTimer !== null) return;

    const playNextNote = () => {
      const eff = this.getEffectivePlayback();
      if (!eff.shouldPlay || this.config.sourceMode !== 'ambient') {
        this.stopAmbientLoop();
        return;
      }
      const activeCtx = this.ensureAmbientContext();
      if (!activeCtx || !this.ambientMasterGain) return;
      const profile = AMBIENT_PROFILES[this.config.ambientMood];
      const freq = profile.notes[this.ambientStep % profile.notes.length];
      this.ambientStep = (this.ambientStep + 1) % profile.notes.length;

      const now = activeCtx.currentTime;
      const osc = activeCtx.createOscillator();
      const noteGain = activeCtx.createGain();
      osc.type = profile.waveform;
      osc.frequency.setValueAtTime(freq, now);

      noteGain.gain.setValueAtTime(0.0005, now);
      noteGain.gain.linearRampToValueAtTime(profile.maxGain, now + profile.attack);
      noteGain.gain.exponentialRampToValueAtTime(0.0005, now + profile.decay);

      osc.connect(noteGain);
      noteGain.connect(this.ambientMasterGain);
      osc.start(now);
      osc.stop(now + profile.decay + 0.05);
    };

    playNextNote();
    const profile = AMBIENT_PROFILES[this.config.ambientMood];
    this.ambientTimer = window.setInterval(playNextNote, profile.intervalMs);
  }

  private stopAmbientLoop(): void {
    if (this.ambientTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.ambientTimer);
    }
    this.ambientTimer = null;
    if (this.ambientMasterGain && this.ambientCtx) {
      try {
        this.ambientMasterGain.gain.setTargetAtTime(
          0,
          this.ambientCtx.currentTime,
          0.06
        );
      } catch {
        this.ambientMasterGain.gain.value = 0;
      }
    }
  }

  public syncAudioEngine(): void {
    const eff = this.getEffectivePlayback();
    if (eff.shouldPlay && this.config.sourceMode === 'ambient') {
      this.stopPreviewAudio();
      this.stopAmbientLoop();
      this.startAmbientLoop();
      return;
    }
    this.stopAmbientLoop();

    if (
      eff.shouldPlay &&
      this.config.sourceMode === 'spotify' &&
      this.activePreviewUrl
    ) {
      if (!this.previewAudio || this.previewAudio.src !== this.activePreviewUrl) {
        this.playPreviewUrl(this.activePreviewUrl);
      } else {
        this.previewAudio.volume = this.config.isMuted ? 0 : this.config.musicVolume;
        if (this.previewAudio.paused) {
          void this.previewAudio.play().catch(() => {});
        }
      }
    } else if (this.previewAudio && !this.previewAudio.paused) {
      this.previewAudio.pause();
    }
  }

  public setDockCallbacks(callbacks: DockUiCallbacks): void {
    this.dockCallbacks = callbacks;
  }

  public setDockGameVisibility(visibleInGame: boolean): void {
    this.dockVisibleForGame = visibleInGame;
    this.renderDock();
  }

  private ensureDockHost(): HTMLElement | null {
    if (typeof document === 'undefined') return null;
    if (this.dockHostEl && document.body.contains(this.dockHostEl)) {
      return this.dockHostEl;
    }
    const existing = document.getElementById('miau-music-dock-host');
    if (existing) {
      this.dockHostEl = existing;
      return existing;
    }
    const el = document.createElement('div');
    el.id = 'miau-music-dock-host';
    el.className =
      'fixed top-[156px] right-2.5 md:top-4 md:right-4 z-25 flex flex-col items-end gap-1.5 pointer-events-none';
    el.innerHTML = `
      <div id="miau-music-dock-controls" class="pointer-events-auto"></div>
      <div id="miau-music-dock-embed-wrap" class="pointer-events-auto"></div>
    `;
    document.body.appendChild(el);
    this.dockHostEl = el;
    return el;
  }

  public unmountDock(): void {
    this.stopAmbientLoop();
    this.stopPreviewAudio();
    if (this.dockHostEl) {
      this.dockHostEl.remove();
      this.dockHostEl = null;
    }
    this.mountedEmbedUrl = '';
  }

  public renderDock(): void {
    if (typeof document === 'undefined') return;
    if (!this.dockVisibleForGame) {
      if (this.dockHostEl) {
        this.dockHostEl.style.display = 'none';
      }
      return;
    }

    const host = this.ensureDockHost();
    if (!host) return;
    host.style.display = 'flex';
    host.style.zIndex = this.config.miniPlayerExpanded ? '40' : '25';

    const controlsEl = host.querySelector(
      '#miau-music-dock-controls'
    ) as HTMLElement | null;
    const embedWrapEl = host.querySelector(
      '#miau-music-dock-embed-wrap'
    ) as HTMLElement | null;
    if (!controlsEl || !embedWrapEl) return;

    const eff = this.getEffectivePlayback();
    const shouldShowMiniBar =
      this.config.miniPlayerVisible &&
      (this.config.isPlaying || this.config.miniPlayerExpanded);

    if (!shouldShowMiniBar && !this.config.isPlaying) {
      controlsEl.innerHTML = '';
      embedWrapEl.innerHTML = '';
      this.mountedEmbedUrl = '';
      return;
    }

    const modeBadge =
      this.config.sourceMode === 'spotify' ? 'Spotify' : 'Ambiente';
    const isSpotifyBlockedByContext =
      this.config.sourceMode === 'spotify' &&
      (eff.reason === 'paused_games' || eff.reason === 'paused_learn');

    controlsEl.innerHTML = shouldShowMiniBar
      ? `
      <div class="flex items-center gap-1.5 rounded-full px-2.5 py-1 bg-[#2b1c4d]/92 text-white border border-purple-300/40 shadow-lg backdrop-blur-md max-w-[295px]">
        <button id="btn-dock-play" type="button" aria-label="${this.config.isPlaying ? 'Pausar música' : 'Tocar música'}" class="w-6 h-6 rounded-full bg-emerald-500 hover:bg-emerald-400 text-white flex items-center justify-center text-[11px] font-bold shrink-0 transition">
          ${this.config.isPlaying ? '⏸' : '▶'}
        </button>
        <button id="btn-dock-open-settings" type="button" class="min-w-0 flex-1 text-left flex items-center gap-1 px-1">
          <span class="text-xs shrink-0">${eff.shouldPlay ? '🎵' : '🎧'}</span>
          <span class="text-[11px] font-bold truncate">${escapeHtml(eff.reason === 'paused_games' || eff.reason === 'paused_learn' ? eff.label : `${modeBadge}: ${this.config.spotifyLabel || 'Música'}`)}</span>
        </button>
        <button id="btn-dock-mute" type="button" aria-label="${this.config.isMuted ? 'Ativar som da música' : 'Silenciar música'}" class="w-6 h-6 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center text-xs shrink-0 transition">
          ${this.config.isMuted ? '🔇' : '🔊'}
        </button>
        ${
          this.config.sourceMode === 'spotify'
            ? `<button id="btn-dock-expand" type="button" aria-label="${this.config.miniPlayerExpanded ? 'Recolher player Spotify' : 'Expandir player Spotify'}" class="w-6 h-6 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center text-[10px] font-extrabold shrink-0 transition">
                 ${this.config.miniPlayerExpanded ? '▲' : '▼'}
               </button>`
            : ''
        }
      </div>
    `
      : '';

    controlsEl
      .querySelector('#btn-dock-play')
      ?.addEventListener('click', () => {
        this.togglePlayPause();
      });
    controlsEl
      .querySelector('#btn-dock-mute')
      ?.addEventListener('click', () => {
        this.toggleMusicMute();
      });
    controlsEl
      .querySelector('#btn-dock-expand')
      ?.addEventListener('click', () => {
        this.setMiniPlayerExpanded(!this.config.miniPlayerExpanded);
      });
    controlsEl
      .querySelector('#btn-dock-open-settings')
      ?.addEventListener('click', () => {
        this.dockCallbacks?.onOpenMusicSettings();
      });

    const wantSpotifyMount =
      this.config.sourceMode === 'spotify' &&
      !isSpotifyBlockedByContext &&
      !this.config.isMuted &&
      (this.config.isPlaying || this.config.miniPlayerExpanded);

    if (!wantSpotifyMount) {
      if (this.mountedEmbedUrl) {
        embedWrapEl.innerHTML = '';
        this.mountedEmbedUrl = '';
      }
      return;
    }

    if (this.mountedEmbedUrl !== this.config.spotifyEmbedUrl) {
      this.mountedEmbedUrl = this.config.spotifyEmbedUrl;
      const safeEmbedUrl = escapeHtml(this.config.spotifyEmbedUrl);
      embedWrapEl.innerHTML = `
        <div id="miau-spotify-card-box" class="w-[300px] max-w-[92vw] rounded-2xl bg-[#191414]/95 border border-emerald-400/40 shadow-2xl p-2 flex flex-col gap-1.5 text-white">
          <iframe
            id="miau-spotify-iframe"
            title="Player Spotify Miau"
            src="${safeEmbedUrl}"
            width="100%"
            height="152"
            frameborder="0"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
            class="rounded-xl bg-black"
          ></iframe>
          <div class="flex items-center justify-between gap-2 px-1">
            <span class="text-[10px] text-white/75 leading-tight">
              ${
                this.spotifyEmbedErrored
                  ? 'Sem login ou Premium? Use a música ambiente.'
                  : this.authState.connected
                    ? 'Spotify conectado! Escolha músicas no Menu.'
                    : 'Sem conta/Premium? Conecte no Menu ou use Ambiente.'
              }
            </span>
            <button id="btn-dock-fallback-ambient" type="button" class="px-2 py-0.5 rounded-full bg-purple-600 hover:bg-purple-500 text-[10px] font-extrabold text-white shrink-0 transition">
              Usar Ambiente
            </button>
          </div>
        </div>
      `;
      const iframe = embedWrapEl.querySelector(
        '#miau-spotify-iframe'
      ) as HTMLIFrameElement | null;
      iframe?.addEventListener('error', () => {
        this.spotifyEmbedErrored = true;
      });
      embedWrapEl
        .querySelector('#btn-dock-fallback-ambient')
        ?.addEventListener('click', () => {
          this.setSourceMode('ambient');
          this.setPlaying(true);
        });
    }

    const cardBox = embedWrapEl.querySelector(
      '#miau-spotify-card-box'
    ) as HTMLElement | null;
    if (cardBox) {
      if (this.config.miniPlayerExpanded) {
        cardBox.style.position = 'static';
        cardBox.style.left = '';
        cardBox.style.opacity = '1';
        cardBox.style.pointerEvents = 'auto';
      } else {
        cardBox.style.position = 'fixed';
        cardBox.style.left = '-9999px';
        cardBox.style.opacity = '0.001';
        cardBox.style.pointerEvents = 'none';
      }
    }
  }
}

export const spotifyMusicService = new SpotifyMusicService();
