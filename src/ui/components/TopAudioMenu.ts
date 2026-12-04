import {
  MUSIC_PRESETS,
  type EffectivePlaybackState,
  type MusicPresetId,
  type SpotifyAuthState,
  type SpotifyLibraryState,
  type SpotifyMusicConfig,
  type SpotifyPlaylistItem,
  type SpotifyTrackItem,
} from '../../services/spotifyMusicService';
import { escapeHtml } from '../../utils/html';

export interface TopAudioDropdownParams {
  soundEnabled: boolean;
  config: SpotifyMusicConfig;
  effective: EffectivePlaybackState;
  authState: SpotifyAuthState;
  library: SpotifyLibraryState;
}

export interface TopAudioDropdownCallbacks {
  onClose: () => void;
  onToggleAmbientAudio: () => void;
  onUseSpotifyMode: () => void;
  onUseMiauAmbientMode: () => void;
  onConnectSpotify: () => void;
  onToggleMusicPlayPause: () => void;
  onToggleMusicMute: () => void;
  onPlayTrack: (track: SpotifyTrackItem) => void;
  onPlayPlaylist: (playlist: SpotifyPlaylistItem) => void;
  onSelectPreset: (presetId: Exclude<MusicPresetId, 'custom'>) => void;
  onOpenFullMusicModal: () => void;
}

function collectQuickTracks(library: SpotifyLibraryState): SpotifyTrackItem[] {
  const seen = new Set<string>();
  const out: SpotifyTrackItem[] = [];
  for (const t of [...library.likedTracks, ...library.recentTracks]) {
    if (!seen.has(t.id)) {
      seen.add(t.id);
      out.push(t);
    }
    if (out.length >= 4) break;
  }
  return out;
}

export function renderTopAudioDropdownHtml(
  params: TopAudioDropdownParams
): string {
  const { soundEnabled, config, effective, authState, library } = params;
  const quickTracks = collectQuickTracks(library);
  const quickPlaylists = library.playlists.slice(0, 2);

  return `
    <div
      id="top-audio-dropdown"
      role="menu"
      aria-label="Menu rápido de áudio e Spotify"
      class="absolute right-0 top-full mt-2 w-[295px] sm:w-[325px] max-w-[calc(100vw-24px)] rounded-2xl bg-white/98 backdrop-blur-md border-2 border-purple-200 shadow-2xl p-3 z-50 text-left flex flex-col gap-2.5"
    >
      <div class="flex items-center justify-between gap-2 pb-1.5 border-b border-purple-100">
        <div class="text-xs font-extrabold text-[#3b1f6e] flex items-center gap-1.5">
          <span>🎛️</span>
          <span>Áudio & Spotify</span>
        </div>
        <button
          id="btn-top-audio-close"
          type="button"
          aria-label="Fechar menu de áudio"
          class="w-6 h-6 rounded-full bg-purple-50 hover:bg-purple-100 text-[#4c2a85] text-xs font-extrabold flex items-center justify-center transition"
        >✕</button>
      </div>

      <!-- 1. Bloquear / Ativar Áudio Ambiente do Miau -->
      <div class="rounded-xl p-2.5 border ${
        soundEnabled
          ? 'bg-purple-50/70 border-purple-200'
          : 'bg-rose-50 border-rose-200'
      } flex flex-col gap-1.5">
        <div class="flex items-center justify-between gap-2">
          <span class="text-[11px] font-extrabold text-[#3b1f6e]">
            ${soundEnabled ? '🔊 Áudio ambiente ativo' : '🔇 Áudio ambiente bloqueado'}
          </span>
          <span class="text-[10px] font-bold text-[#6b4d9e]">Voz e miados</span>
        </div>
        <button
          id="btn-top-audio-toggle-ambient"
          type="button"
          class="w-full py-1.5 px-2.5 rounded-lg text-[11px] font-extrabold border transition flex items-center justify-center gap-1.5 ${
            soundEnabled
              ? 'bg-white border-rose-200 text-rose-700 hover:bg-rose-50'
              : 'bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-500'
          }"
        >
          <span>${soundEnabled ? '🚫' : '🔊'}</span>
          <span>${soundEnabled ? 'Bloquear áudio ambiente' : 'Ativar áudio ambiente'}</span>
        </button>
      </div>

      <!-- 2. Usar Spotify (Play / Pause / Escolher Música) -->
      <div class="rounded-xl p-2.5 bg-gradient-to-br from-emerald-50/90 to-teal-50/70 border border-emerald-200 flex flex-col gap-2">
        <div class="flex items-center justify-between gap-2">
          <div class="min-w-0 flex-1">
            <div class="text-[11px] font-extrabold text-emerald-950 flex items-center gap-1 truncate">
              <span>🟢</span>
              <span>${
                authState.connected && authState.profile?.displayName
                  ? `Spotify • ${escapeHtml(authState.profile.displayName)}`
                  : 'Usar Spotify'
              }</span>
            </div>
            <div class="text-[10px] font-semibold text-emerald-800/85 truncate">
              ${escapeHtml(config.spotifyLabel || 'Nenhuma música escolhida')}
            </div>
          </div>
          <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full shrink-0 ${
            effective.shouldPlay
              ? 'bg-emerald-600 text-white'
              : 'bg-white/90 text-emerald-900 border border-emerald-200'
          }">
            ${effective.shouldPlay ? 'Tocando' : 'Pausada'}
          </span>
        </div>

        <div class="grid grid-cols-2 gap-1.5">
          <button
            id="btn-top-audio-use-spotify"
            type="button"
            class="py-1.5 px-2 rounded-lg text-[11px] font-extrabold border transition ${
              config.sourceMode === 'spotify'
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white text-emerald-900 border-emerald-200 hover:bg-emerald-50'
            }"
          >
            🟢 Modo Spotify
          </button>
          <button
            id="btn-top-audio-use-miau-music"
            type="button"
            class="py-1.5 px-2 rounded-lg text-[11px] font-extrabold border transition ${
              config.sourceMode === 'ambient'
                ? 'bg-[#6e45a5] text-white border-[#6e45a5]'
                : 'bg-white text-[#4c2a85] border-purple-200 hover:bg-purple-50'
            }"
          >
            🎹 Música Miau
          </button>
        </div>

        <div class="flex items-center gap-1.5">
          <button
            id="btn-top-audio-play-pause"
            type="button"
            class="flex-1 py-2 px-3 rounded-xl font-extrabold text-xs shadow-sm transition flex items-center justify-center gap-1.5 ${
              config.isPlaying
                ? 'bg-amber-100 border border-amber-300 text-amber-950 hover:bg-amber-200/80'
                : 'bg-gradient-to-r from-[#1DB954] to-emerald-600 text-white hover:brightness-105'
            }"
          >
            <span>${config.isPlaying ? '⏸' : '▶'}</span>
            <span>${config.isPlaying ? 'Pausar' : 'Dar Play'}</span>
          </button>

          <button
            id="btn-top-audio-mute-music"
            type="button"
            aria-label="${config.isMuted ? 'Ativar som da música' : 'Silenciar música'}"
            class="w-9 h-9 rounded-xl border font-bold text-sm flex items-center justify-center shrink-0 transition ${
              config.isMuted
                ? 'bg-rose-100 border-rose-300 text-rose-800'
                : 'bg-white border-emerald-200 text-emerald-900 hover:bg-emerald-50'
            }"
          >
            ${config.isMuted ? '🔇' : '🔊'}
          </button>
        </div>

        ${
          !authState.connected
            ? `<button
                 id="btn-top-audio-connect-spotify"
                 type="button"
                 class="w-full py-1.5 px-2.5 rounded-lg bg-[#191414] hover:bg-black text-white text-[11px] font-extrabold flex items-center justify-center gap-1.5 transition"
               >
                 <span>🟢</span>
                 <span>${authState.connecting ? 'Conectando...' : 'Conectar conta Spotify'}</span>
               </button>`
            : ''
        }

        ${
          authState.connected &&
          (quickTracks.length > 0 || quickPlaylists.length > 0)
            ? `<div class="flex flex-col gap-1 pt-1 border-t border-emerald-200/70 max-h-[150px] overflow-y-auto miau-scroll">
                 <div class="text-[10px] font-extrabold uppercase tracking-wide text-emerald-900">Escolher música rápida</div>
                 ${quickTracks
                   .map(
                     (t, idx) => `
                       <button
                         type="button"
                         data-top-audio-track="${idx}"
                         class="w-full px-2 py-1 rounded-lg text-left text-[11px] flex items-center justify-between gap-1.5 border transition ${
                           config.selectedTrackUri === t.uri
                             ? 'bg-emerald-600 text-white border-emerald-600'
                             : 'bg-white/90 text-[#231942] border-emerald-200/80 hover:bg-emerald-100/70'
                         }"
                       >
                         <span class="truncate font-bold">${escapeHtml(t.name)}</span>
                         <span class="text-[10px] opacity-80 shrink-0">▶</span>
                       </button>
                     `
                   )
                   .join('')}
                 ${quickPlaylists
                   .map(
                     (pl, idx) => `
                       <button
                         type="button"
                         data-top-audio-playlist="${idx}"
                         class="w-full px-2 py-1 rounded-lg text-left text-[11px] flex items-center justify-between gap-1.5 border transition ${
                           config.selectedTrackUri === pl.uri
                             ? 'bg-emerald-600 text-white border-emerald-600'
                             : 'bg-white/90 text-[#231942] border-emerald-200/80 hover:bg-emerald-100/70'
                         }"
                       >
                         <span class="truncate font-bold">📀 ${escapeHtml(pl.name)}</span>
                         <span class="text-[10px] opacity-80 shrink-0">▶</span>
                       </button>
                     `
                   )
                   .join('')}
               </div>`
            : `<div class="grid grid-cols-3 gap-1 pt-0.5">
                 ${MUSIC_PRESETS.map(
                   (p) => `
                     <button
                       type="button"
                       data-top-audio-preset="${p.id}"
                       class="py-1 px-1.5 rounded-lg border text-[10px] font-extrabold truncate transition ${
                         config.presetId === p.id
                           ? 'bg-emerald-600 text-white border-emerald-600'
                           : 'bg-white border-emerald-200 text-emerald-900 hover:bg-emerald-50'
                       }"
                     >
                       ${p.emoji} ${escapeHtml(p.title.split(' ')[0])}
                     </button>
                   `
                 ).join('')}
               </div>`
        }
      </div>

      <button
        id="btn-top-audio-open-full"
        type="button"
        class="w-full py-2 px-3 rounded-xl bg-purple-100 hover:bg-purple-200/80 border border-purple-200 text-[#3b1f6e] text-[11px] font-extrabold flex items-center justify-center gap-1.5 transition"
      >
        <span>🎶</span>
        <span>Escolher músicas & playlists no Spotify</span>
      </button>
    </div>
  `;
}

export function bindTopAudioDropdownEvents(
  root: ParentNode,
  library: SpotifyLibraryState,
  callbacks: TopAudioDropdownCallbacks
): void {
  root
    .querySelector('#btn-top-audio-close')
    ?.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onClose();
    });

  root
    .querySelector('#btn-top-audio-toggle-ambient')
    ?.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onToggleAmbientAudio();
    });

  root
    .querySelector('#btn-top-audio-use-spotify')
    ?.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onUseSpotifyMode();
    });

  root
    .querySelector('#btn-top-audio-use-miau-music')
    ?.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onUseMiauAmbientMode();
    });

  root
    .querySelector('#btn-top-audio-play-pause')
    ?.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onToggleMusicPlayPause();
    });

  root
    .querySelector('#btn-top-audio-mute-music')
    ?.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onToggleMusicMute();
    });

  root
    .querySelector('#btn-top-audio-connect-spotify')
    ?.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onConnectSpotify();
    });

  root
    .querySelector('#btn-top-audio-open-full')
    ?.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onOpenFullMusicModal();
    });

  const quickTracks = collectQuickTracks(library);
  const quickPlaylists = library.playlists.slice(0, 2);

  root.querySelectorAll('[data-top-audio-track]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = Number(btn.getAttribute('data-top-audio-track'));
      const track = quickTracks[idx];
      if (track) callbacks.onPlayTrack(track);
    });
  });

  root.querySelectorAll('[data-top-audio-playlist]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = Number(btn.getAttribute('data-top-audio-playlist'));
      const playlist = quickPlaylists[idx];
      if (playlist) callbacks.onPlayPlaylist(playlist);
    });
  });

  root.querySelectorAll('[data-top-audio-preset]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.getAttribute('data-top-audio-preset') as
        | Exclude<MusicPresetId, 'custom'>
        | null;
      if (id) callbacks.onSelectPreset(id);
    });
  });
}
