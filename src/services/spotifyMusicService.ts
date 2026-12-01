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
  updatedAtMs: number;
}

export interface EffectivePlaybackState {
  shouldPlay: boolean;
  reason: 'playing' | 'paused' | 'muted' | 'paused_games' | 'paused_learn';
  label: string;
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

export function parseSpotifyResource(rawInput: string): SpotifyParseResult {
  const trimmed = (rawInput || '').trim();
  if (!trimmed) {
    return {
      valid: false,
      error: 'Cole um link ou URI do Spotify (ex.: https://open.spotify.com/playlist/... ou spotify:playlist:...).',
    };
  }

  // Handle spotify:type:id URIs
  const uriMatch = /^spotify:(playlist|album|track|episode|show):([A-Za-z0-9]{10,40})$/i.exec(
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

  // Handle https://open.spotify.com/... URLs (with optional /intl-pt/ or /embed/ prefix)
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(trimmed);
  } catch {
    return {
      valid: false,
      error: 'Formato inválido. Use um link https://open.spotify.com/... ou URI spotify:playlist:...',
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

  // Strip optional /intl-xx or /embed segments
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
    }
    this.saveConfig();
    this.syncAudioEngine();
    this.renderDock();
    this.notifyListeners();
    return this.getConfig();
  }

  public selectPreset(presetId: Exclude<MusicPresetId, 'custom'>): SpotifyMusicConfig {
    const preset = getMusicPresetById(presetId);
    this.config.presetId = preset.id;
    this.config.ambientMood = preset.ambientMood;
    this.config.spotifyInput = preset.spotifyUrl;
    this.config.spotifyEmbedUrl = preset.spotifyEmbedUrl;
    this.config.spotifyLabel = preset.title;
    this.config.isPlaying = true;
    this.config.isMuted = false;
    this.spotifyEmbedErrored = false;
    this.saveConfig();
    this.syncAudioEngine();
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
    this.config.isPlaying = true;
    this.config.isMuted = false;
    this.config.miniPlayerVisible = true;
    this.config.miniPlayerExpanded = true;
    this.spotifyEmbedErrored = false;
    this.saveConfig();
    this.syncAudioEngine();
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
    this.renderDock();
    this.notifyListeners();
    return this.getConfig();
  }

  public setPlaying(playing: boolean): SpotifyMusicConfig {
    this.config.isPlaying = playing;
    this.saveConfig();
    this.syncAudioEngine();
    this.renderDock();
    this.notifyListeners();
    return this.getConfig();
  }

  public toggleMusicMute(): SpotifyMusicConfig {
    this.config.isMuted = !this.config.isMuted;
    this.saveConfig();
    this.syncAudioEngine();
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
      // Restart timer if mood interval changed
      this.stopAmbientLoop();
      this.startAmbientLoop();
    } else {
      this.stopAmbientLoop();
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

    // Keep Spotify iframe alive without recreating on unrelated UI renders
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
                  : 'Sem conta/Premium? Troque para Ambiente.'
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
        // Keep iframe mounted offscreen while collapsed so playback continues uninterrupted
        cardBox.style.position = 'fixed';
        cardBox.style.left = '-9999px';
        cardBox.style.opacity = '0.001';
        cardBox.style.pointerEvents = 'none';
      }
    }
  }
}

export const spotifyMusicService = new SpotifyMusicService();
