import {
  MUSIC_PRESETS,
  type AmbientMood,
  type EffectivePlaybackState,
  type MusicPresetId,
  type MusicSourceMode,
  type SpotifyAuthState,
  type SpotifyLibraryState,
  type SpotifyMusicConfig,
  type SpotifyPlaylistItem,
  type SpotifyTrackItem,
} from '../../services/spotifyMusicService';
import { escapeHtml } from '../../utils/html';

export type SpotifyLibraryTab = 'liked' | 'playlists' | 'search';

export interface SpotifyMusicModalParams {
  config: SpotifyMusicConfig;
  effective: EffectivePlaybackState;
  authState: SpotifyAuthState;
  library: SpotifyLibraryState;
  libraryTab: SpotifyLibraryTab;
  sfxVolume: number;
  soundEnabled: boolean;
  formError: string;
  draftSpotifyInput: string;
  draftLabel: string;
  draftSearchQuery: string;
}

export interface SpotifyMusicModalCallbacks {
  onBackToMenu: () => void;
  onTogglePlayPause: () => void;
  onToggleMusicMute: () => void;
  onSetSourceMode: (mode: MusicSourceMode) => void;
  onSelectPreset: (presetId: Exclude<MusicPresetId, 'custom'>) => void;
  onSubmitSpotifyUrl: (urlOrUri: string, customLabel: string) => void;
  onSetAmbientMood: (mood: AmbientMood) => void;
  onToggleContextRule: (target: 'games' | 'learn') => void;
  onChangeMusicVolume: (volume: number) => void;
  onChangeSfxVolume: (volume: number) => void;
  onTestMiauSfx: () => void;
  onToggleMiniPlayerVisible: () => void;
  onToggleMiniPlayerExpanded: () => void;
  onToggleGlobalMiauSound: () => void;
  onConnectSpotify: () => void;
  onDisconnectSpotify: () => void;
  onRefreshLibrary: () => void;
  onSelectLibraryTab: (tab: SpotifyLibraryTab) => void;
  onOpenSpotifyPlaylist: (playlistId: string) => void;
  onBackToPlaylistsList: () => void;
  onPlaySpotifyTrack: (track: SpotifyTrackItem) => void;
  onPlaySpotifyPlaylist: (playlist: SpotifyPlaylistItem) => void;
  onSearchSpotify: (query: string) => void;
  onDraftUrlChange?: (url: string, label: string) => void;
  onDraftSearchChange?: (query: string) => void;
}

function safeHttpsImageUrl(rawUrl?: string): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return escapeHtml(parsed.toString());
    }
  } catch {
    return '';
  }
  return '';
}

function formatDurationMs(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '';
  const totalSec = Math.round(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function renderTrackRowHtml(
  track: SpotifyTrackItem,
  sourceKey: string,
  index: number,
  activeTrackUri?: string
): string {
  const safeImg = safeHttpsImageUrl(track.imageUrl);
  const isSelected = Boolean(activeTrackUri && track.uri === activeTrackUri);
  const durationLabel = formatDurationMs(track.durationMs);
  return `
    <button
      type="button"
      data-spotify-play-track="${escapeHtml(sourceKey)}:${index}"
      class="w-full p-2 rounded-xl border text-left transition flex items-center gap-2.5 ${
        isSelected
          ? 'bg-emerald-50 border-emerald-400 text-emerald-950 shadow-sm'
          : 'bg-purple-50/55 border-purple-200/80 text-[#3b1f6e] hover:bg-purple-100/70'
      }"
    >
      <div class="w-10 h-10 rounded-lg bg-purple-200/70 border border-white/80 overflow-hidden flex items-center justify-center shrink-0">
        ${
          safeImg
            ? `<img src="${safeImg}" alt="" class="w-full h-full object-cover" loading="lazy" />`
            : `<span class="text-base">🎵</span>`
        }
      </div>
      <div class="min-w-0 flex-1">
        <div class="text-xs font-extrabold truncate">${escapeHtml(track.name)}</div>
        <div class="text-[11px] font-semibold text-[#6b4d9e] truncate">
          ${escapeHtml(track.artist || track.album || 'Spotify')}${durationLabel ? ` • ${durationLabel}` : ''}
        </div>
      </div>
      <span class="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-extrabold shrink-0 ${
        isSelected
          ? 'bg-emerald-600 text-white'
          : 'bg-white border border-purple-200 text-[#4c2a85]'
      }">
        ▶
      </span>
    </button>
  `;
}

function renderPlaylistRowHtml(
  playlist: SpotifyPlaylistItem,
  sourceKey: string,
  index: number,
  activePlaylistUri?: string
): string {
  const safeImg = safeHttpsImageUrl(playlist.imageUrl);
  const isSelected = Boolean(
    activePlaylistUri && playlist.uri === activePlaylistUri
  );
  return `
    <div class="p-2 rounded-xl border transition flex items-center gap-2.5 ${
      isSelected
        ? 'bg-emerald-50 border-emerald-400'
        : 'bg-purple-50/55 border-purple-200/80'
    }">
      <button
        type="button"
        data-spotify-open-playlist="${escapeHtml(playlist.id)}"
        class="min-w-0 flex-1 flex items-center gap-2.5 text-left"
      >
        <div class="w-10 h-10 rounded-lg bg-purple-200/70 border border-white/80 overflow-hidden flex items-center justify-center shrink-0">
          ${
            safeImg
              ? `<img src="${safeImg}" alt="" class="w-full h-full object-cover" loading="lazy" />`
              : `<span class="text-base">📀</span>`
          }
        </div>
        <div class="min-w-0 flex-1">
          <div class="text-xs font-extrabold text-[#3b1f6e] truncate">${escapeHtml(playlist.name)}</div>
          <div class="text-[11px] font-semibold text-[#6b4d9e] truncate">
            ${escapeHtml(playlist.ownerName || 'Playlist')}${playlist.trackCount > 0 ? ` • ${playlist.trackCount} faixas` : ''}
          </div>
        </div>
      </button>
      <button
        type="button"
        data-spotify-play-playlist="${escapeHtml(sourceKey)}:${index}"
        aria-label="Tocar playlist ${escapeHtml(playlist.name)}"
        class="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-extrabold shrink-0 transition"
      >
        ▶ Tocar
      </button>
    </div>
  `;
}

function renderSpotifyAccountSectionHtml(authState: SpotifyAuthState): string {
  if (authState.connected) {
    const safeAvatar = safeHttpsImageUrl(authState.profile?.avatarUrl);
    const displayName =
      authState.profile?.displayName || authState.profile?.email || 'Conta Spotify';
    const isPremium = authState.profile?.product === 'premium';
    return `
      <div class="rounded-2xl p-3.5 bg-gradient-to-r from-emerald-50 via-white to-teal-50 border-2 border-emerald-300 shadow-sm flex flex-col gap-2.5">
        <div class="flex items-center justify-between gap-2.5">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="w-11 h-11 rounded-full bg-emerald-500 text-white border-2 border-white shadow-sm overflow-hidden flex items-center justify-center shrink-0">
              ${
                safeAvatar
                  ? `<img src="${safeAvatar}" alt="Avatar Spotify" class="w-full h-full object-cover" />`
                  : `<span class="text-lg">🟢</span>`
              }
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="text-[10px] font-extrabold uppercase tracking-wide text-emerald-700">Spotify Conectado</span>
                <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                  isPremium
                    ? 'bg-emerald-600 text-white'
                    : 'bg-amber-100 text-amber-900 border border-amber-200'
                }">${isPremium ? 'Premium' : 'Conta Gratuita'}</span>
              </div>
              <div class="text-sm font-extrabold text-[#231942] truncate">${escapeHtml(displayName)}</div>
              ${
                authState.profile?.email
                  ? `<div class="text-[11px] font-semibold text-[#5b468f] truncate">${escapeHtml(authState.profile.email)}</div>`
                  : ''
              }
            </div>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <button id="btn-spotify-refresh-library" type="button" title="Atualizar playlists e músicas" class="px-2.5 py-1.5 rounded-xl bg-white border border-emerald-200 text-emerald-900 text-[11px] font-extrabold hover:bg-emerald-50 transition">
              ${authState.loadingLibrary ? '⏳' : '↻'}
            </button>
            <button id="btn-spotify-oauth-disconnect" type="button" class="px-2.5 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[11px] font-extrabold hover:bg-rose-100 transition">
              Desconectar
            </button>
          </div>
        </div>
        ${
          authState.sdkReady
            ? `<div class="text-[11px] font-bold text-emerald-800 bg-emerald-100/70 rounded-xl px-2.5 py-1">✨ Reprodutor Web Spotify ativo neste navegador.</div>`
            : !isPremium
              ? `<div class="text-[11px] font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-2.5 py-1.5">Contas gratuitas tocam via player integrado ou prévia; você já pode navegar e escolher suas playlists e músicas abaixo!</div>`
              : ''
        }
      </div>
    `;
  }

  return `
    <div class="rounded-2xl p-3.5 bg-gradient-to-r from-emerald-50 via-white to-purple-50 border-2 border-emerald-200 shadow-sm flex flex-col gap-2.5">
      <div class="flex items-start justify-between gap-2">
        <div>
          <div class="text-xs font-extrabold uppercase tracking-wide text-emerald-800">Conectar sua Conta Spotify</div>
          <p class="text-[11px] font-semibold text-[#5b468f] mt-0.5 leading-snug">
            Faça login direto no Spotify para ver suas playlists, músicas curtidas e buscar qualquer faixa para tocar no Miau.
          </p>
        </div>
      </div>
      <button
        id="btn-spotify-oauth-connect"
        type="button"
        ${authState.connecting ? 'disabled' : ''}
        class="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#1DB954] to-emerald-600 text-white font-extrabold text-xs shadow-md hover:brightness-105 active:scale-[0.99] transition flex items-center justify-center gap-2 disabled:opacity-60"
      >
        <span>🟢</span>
        <span>${authState.connecting ? 'Aguardando autorização no Spotify...' : 'Conectar com Spotify (OAuth)'}</span>
      </button>
      ${
        !authState.configured
          ? `<div class="text-[11px] font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-2.5 leading-snug">
               <strong>Configuração pendente no servidor:</strong> defina <code>SPOTIFY_CLIENT_ID</code> e <code>SPOTIFY_CLIENT_SECRET</code> nas variáveis de ambiente e cadastre o callback abaixo no Spotify Developer Dashboard:
               ${
                 authState.redirectUri
                   ? `<div class="mt-1 font-mono text-[10px] bg-white/80 rounded px-2 py-1 break-all border border-amber-200">${escapeHtml(authState.redirectUri)}</div>`
                   : ''
               }
             </div>`
          : ''
      }
      ${
        authState.authError
          ? `<p class="text-[11px] font-extrabold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-1.5">${escapeHtml(authState.authError)}</p>`
          : ''
      }
    </div>
  `;
}

function renderSpotifyLibraryBrowserHtml(params: SpotifyMusicModalParams): string {
  const { authState, library, libraryTab, config } = params;
  if (!authState.connected) return '';

  const seenTrackIds = new Set<string>();
  const likedAndRecent: SpotifyTrackItem[] = [];
  for (const t of [...library.likedTracks, ...library.recentTracks]) {
    if (!seenTrackIds.has(t.id)) {
      seenTrackIds.add(t.id);
      likedAndRecent.push(t);
    }
  }

  const activePlaylist = library.playlists.find(
    (p) => p.id === library.activePlaylistId
  );

  let tabBody = '';
  if (libraryTab === 'liked') {
    if (authState.loadingLibrary && likedAndRecent.length === 0) {
      tabBody = `<p class="text-xs font-semibold text-[#6b4d9e] py-4 text-center">Carregando suas músicas do Spotify...</p>`;
    } else if (likedAndRecent.length === 0) {
      tabBody = `<p class="text-xs font-semibold text-[#6b4d9e] py-4 text-center">Nenhuma faixa curtida ou recente encontrada. Use a aba Buscar para achar qualquer música!</p>`;
    } else {
      tabBody = `
        <div class="flex flex-col gap-1.5 max-h-[240px] overflow-y-auto miau-scroll pr-1">
          ${likedAndRecent
            .map((track, idx) =>
              renderTrackRowHtml(track, 'liked', idx, config.selectedTrackUri)
            )
            .join('')}
        </div>
      `;
    }
  } else if (libraryTab === 'playlists') {
    if (library.activePlaylistId) {
      tabBody = `
        <div class="flex flex-col gap-2">
          <div class="flex items-center justify-between gap-2">
            <button id="btn-spotify-back-playlists" type="button" class="px-2.5 py-1 rounded-lg bg-purple-100 text-[#4c2a85] text-[11px] font-extrabold hover:bg-purple-200 transition">
              ← Playlists
            </button>
            <div class="min-w-0 flex-1 text-xs font-extrabold text-[#3b1f6e] truncate">
              ${escapeHtml(activePlaylist?.name || 'Playlist')}
            </div>
            ${
              activePlaylist
                ? `<button type="button" data-spotify-play-playlist="active:0" class="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-extrabold shrink-0">▶ Tocar Tudo</button>`
                : ''
            }
          </div>
          <div class="flex flex-col gap-1.5 max-h-[220px] overflow-y-auto miau-scroll pr-1">
            ${
              library.activePlaylistTracks.length === 0
                ? `<p class="text-xs font-semibold text-[#6b4d9e] py-4 text-center">Carregando faixas da playlist...</p>`
                : library.activePlaylistTracks
                    .map((track, idx) =>
                      renderTrackRowHtml(
                        track,
                        'playlist_tracks',
                        idx,
                        config.selectedTrackUri
                      )
                    )
                    .join('')
            }
          </div>
        </div>
      `;
    } else if (authState.loadingLibrary && library.playlists.length === 0) {
      tabBody = `<p class="text-xs font-semibold text-[#6b4d9e] py-4 text-center">Carregando suas playlists...</p>`;
    } else if (library.playlists.length === 0) {
      tabBody = `<p class="text-xs font-semibold text-[#6b4d9e] py-4 text-center">Nenhuma playlist encontrada na sua conta Spotify.</p>`;
    } else {
      tabBody = `
        <div class="flex flex-col gap-1.5 max-h-[240px] overflow-y-auto miau-scroll pr-1">
          ${library.playlists
            .map((pl, idx) =>
              renderPlaylistRowHtml(pl, 'playlists', idx, config.selectedTrackUri)
            )
            .join('')}
        </div>
      `;
    }
  } else {
    tabBody = `
      <div class="flex flex-col gap-2">
        <form id="spotify-search-form" class="flex items-center gap-1.5">
          <input
            id="spotify-search-input"
            type="search"
            maxlength="80"
            value="${escapeHtml(params.draftSearchQuery)}"
            placeholder="Buscar música, artista ou playlist..."
            class="flex-1 min-w-0 rounded-xl border border-purple-200 bg-purple-50/70 px-3 py-2 text-xs font-semibold text-[#3b1f6e]"
          />
          <button type="submit" class="px-3.5 py-2 rounded-xl bg-[#6e45a5] hover:bg-[#5c3691] text-white text-xs font-extrabold shrink-0 transition">
            ${library.searching ? '...' : 'Buscar'}
          </button>
        </form>
        <div class="flex flex-col gap-1.5 max-h-[220px] overflow-y-auto miau-scroll pr-1">
          ${
            library.searching
              ? `<p class="text-xs font-semibold text-[#6b4d9e] py-4 text-center">Buscando no catálogo Spotify...</p>`
              : library.searchTracks.length === 0 &&
                  library.searchPlaylists.length === 0
                ? `<p class="text-xs font-semibold text-[#6b4d9e] py-3 text-center">${
                    library.searchQuery
                      ? 'Nenhum resultado encontrado para essa busca.'
                      : 'Digite o nome da música ou artista acima para escolher o que tocar.'
                  }</p>`
                : `
                    ${library.searchTracks
                      .map((t, idx) =>
                        renderTrackRowHtml(
                          t,
                          'search_tracks',
                          idx,
                          config.selectedTrackUri
                        )
                      )
                      .join('')}
                    ${library.searchPlaylists
                      .map((pl, idx) =>
                        renderPlaylistRowHtml(
                          pl,
                          'search_playlists',
                          idx,
                          config.selectedTrackUri
                        )
                      )
                      .join('')}
                  `
          }
        </div>
      </div>
    `;
  }

  return `
    <div class="rounded-2xl p-3.5 bg-white/95 border border-purple-200 shadow-sm flex flex-col gap-2.5">
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <div class="text-xs font-extrabold uppercase tracking-wide text-[#7a52b8]">Escolher Músicas do Spotify</div>
      </div>

      <div class="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          data-spotify-lib-tab="liked"
          class="py-1.5 px-2 rounded-xl border text-[11px] font-extrabold transition ${
            libraryTab === 'liked'
              ? 'bg-[#6e45a5] text-white border-[#6e45a5]'
              : 'bg-purple-50 border-purple-200 text-[#4c2a85]'
          }"
        >
          ❤️ Curtidas
        </button>
        <button
          type="button"
          data-spotify-lib-tab="playlists"
          class="py-1.5 px-2 rounded-xl border text-[11px] font-extrabold transition ${
            libraryTab === 'playlists'
              ? 'bg-[#6e45a5] text-white border-[#6e45a5]'
              : 'bg-purple-50 border-purple-200 text-[#4c2a85]'
          }"
        >
          📀 Playlists
        </button>
        <button
          type="button"
          data-spotify-lib-tab="search"
          class="py-1.5 px-2 rounded-xl border text-[11px] font-extrabold transition ${
            libraryTab === 'search'
              ? 'bg-[#6e45a5] text-white border-[#6e45a5]'
              : 'bg-purple-50 border-purple-200 text-[#4c2a85]'
          }"
        >
          🔍 Buscar
        </button>
      </div>

      ${tabBody}
    </div>
  `;
}

export function renderSpotifyMusicModalHtml(
  params: SpotifyMusicModalParams
): string {
  const { config, effective, authState, sfxVolume, soundEnabled } = params;
  const musicVolPct = Math.round(config.musicVolume * 100);
  const sfxVolPct = Math.round(sfxVolume * 100);
  const safeSelectedImg = safeHttpsImageUrl(config.selectedTrackImageUrl);

  const statusBadgeClass = effective.shouldPlay
    ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
    : effective.reason === 'paused_games' || effective.reason === 'paused_learn'
      ? 'bg-amber-100 text-amber-900 border-amber-200'
      : 'bg-purple-100 text-[#5a3696] border-purple-200';

  return `
    <div class="flex items-center justify-between gap-2 mb-3 text-left shrink-0">
      <div class="flex items-center gap-2 min-w-0">
        <button id="btn-music-back" type="button" class="px-3 py-1.5 rounded-full bg-white/90 border border-purple-200 text-[#4c2a85] font-extrabold text-xs shadow-sm hover:bg-purple-50 transition shrink-0">← Menu</button>
        <div class="min-w-0">
          <h2 class="font-display text-xl font-bold text-[#3b1f6e] leading-tight truncate">Música e Spotify 🎵</h2>
          <p class="text-[11px] font-semibold text-[#6b4d9e] truncate">Conecte sua conta e escolha suas músicas</p>
        </div>
      </div>
      <button id="modal-close" type="button" class="w-9 h-9 rounded-full bg-white/90 border border-purple-200 text-purple-800 font-bold shrink-0">✕</button>
    </div>

    <div class="flex-1 min-h-0 flex flex-col gap-3 overflow-y-auto miau-scroll pr-1 text-left">
      <!-- Conta Spotify (OAuth Direto) -->
      ${renderSpotifyAccountSectionHtml(authState)}

      <!-- Estado Atual + Controles Rápidos -->
      <div class="rounded-2xl p-3.5 bg-white/95 border border-purple-200 shadow-sm flex flex-col gap-3">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <div class="flex items-center gap-2.5 min-w-0 flex-1">
            ${
              safeSelectedImg
                ? `<img src="${safeSelectedImg}" alt="" class="w-10 h-10 rounded-xl object-cover border border-purple-200 shrink-0" />`
                : ''
            }
            <div class="min-w-0">
              <div class="text-[10px] font-extrabold uppercase tracking-wide text-[#7a52b8]">Reprodução Atual</div>
              <div class="text-sm font-extrabold text-[#3b1f6e] truncate">${escapeHtml(config.spotifyLabel || 'Música de Fundo')}</div>
              ${
                config.selectedTrackArtist
                  ? `<div class="text-[11px] font-semibold text-[#6b4d9e] truncate">${escapeHtml(config.selectedTrackArtist)}</div>`
                  : ''
              }
            </div>
          </div>
          <span class="text-[11px] font-extrabold px-2.5 py-1 rounded-full border ${statusBadgeClass}">
            ${effective.shouldPlay ? '● Tocando' : escapeHtml(effective.label)}
          </span>
        </div>

        ${
          authState.playbackNotice
            ? `<p class="text-[11px] font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5">${escapeHtml(authState.playbackNotice)}</p>`
            : ''
        }

        <div class="grid grid-cols-2 gap-2">
          <button id="btn-music-play-pause" type="button" class="py-2.5 px-3 rounded-xl font-extrabold text-xs shadow-sm transition flex items-center justify-center gap-1.5 ${
            config.isPlaying
              ? 'bg-amber-100 border border-amber-200 text-amber-900 hover:bg-amber-200/80'
              : 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white hover:brightness-105'
          }">
            <span>${config.isPlaying ? '⏸' : '▶'}</span>
            <span>${config.isPlaying ? 'Pausar Música' : 'Tocar Música'}</span>
          </button>

          <button id="btn-music-mute" type="button" class="py-2.5 px-3 rounded-xl font-extrabold text-xs border transition flex items-center justify-center gap-1.5 ${
            config.isMuted
              ? 'bg-rose-100 border-rose-300 text-rose-800 hover:bg-rose-200'
              : 'bg-purple-50 border-purple-200 text-[#4c2a85] hover:bg-purple-100'
          }">
            <span>${config.isMuted ? '🔇' : '🔊'}</span>
            <span>${config.isMuted ? 'Música Muda' : 'Silenciar Música'}</span>
          </button>
        </div>

        <!-- Modo: Spotify Integrado vs Ambiente Miau -->
        <div class="grid grid-cols-2 gap-2 pt-1">
          <button
            data-music-source="spotify"
            type="button"
            class="py-2 px-2.5 rounded-xl border text-xs font-extrabold transition flex items-center justify-center gap-1.5 ${
              config.sourceMode === 'spotify'
                ? 'bg-emerald-50 border-emerald-400 text-emerald-900 shadow-sm'
                : 'bg-slate-50 border-purple-200 text-[#6b4d9e]'
            }"
          >
            <span>🟢</span>
            <span>Spotify Player</span>
          </button>
          <button
            data-music-source="ambient"
            type="button"
            class="py-2 px-2.5 rounded-xl border text-xs font-extrabold transition flex items-center justify-center gap-1.5 ${
              config.sourceMode === 'ambient'
                ? 'bg-purple-100 border-purple-400 text-[#3b1f6e] shadow-sm'
                : 'bg-slate-50 border-purple-200 text-[#6b4d9e]'
            }"
          >
            <span>🎹</span>
            <span>Ambiente Miau</span>
          </button>
        </div>

        <div class="flex items-center justify-between gap-2 pt-1 border-t border-purple-100">
          <label class="text-xs font-bold text-[#4c2a85]">Mini-player flutuante na tela</label>
          <div class="flex items-center gap-1.5">
            ${
              config.sourceMode === 'spotify'
                ? `<button id="btn-music-toggle-dock-expand" type="button" class="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-900 border border-emerald-200">
                     ${config.miniPlayerExpanded ? 'Recolher Player' : 'Abrir Player'}
                   </button>`
                : ''
            }
            <button id="btn-music-toggle-mini" type="button" class="px-3 py-1 rounded-full text-[11px] font-extrabold border transition ${
              config.miniPlayerVisible
                ? 'bg-[#6e45a5] text-white border-[#6e45a5]'
                : 'bg-slate-100 text-[#5b468f] border-purple-200'
            }">
              ${config.miniPlayerVisible ? 'Visível' : 'Oculto'}
            </button>
          </div>
        </div>
      </div>

      <!-- Catálogo e Playlists do Usuário Conectado -->
      ${renderSpotifyLibraryBrowserHtml(params)}

      <!-- Presets Rápidos -->
      <div class="rounded-2xl p-3.5 bg-white/95 border border-purple-200 shadow-sm flex flex-col gap-2">
        <div class="text-xs font-extrabold uppercase tracking-wide text-[#7a52b8]">Presets Rápidos</div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
          ${MUSIC_PRESETS.map((preset) => {
            const active = config.presetId === preset.id;
            return `
              <button
                data-music-preset="${preset.id}"
                type="button"
                class="p-2.5 rounded-xl border text-left transition flex sm:flex-col items-center sm:items-start gap-2.5 sm:gap-1 ${
                  active
                    ? 'bg-purple-100 border-purple-400 text-[#3b1f6e] shadow-sm'
                    : 'bg-purple-50/60 border-purple-200 text-[#4c2a85] hover:bg-purple-100/70'
                }"
              >
                <span class="text-xl shrink-0">${preset.emoji}</span>
                <div class="min-w-0">
                  <div class="text-xs font-extrabold leading-tight">${escapeHtml(preset.title)}</div>
                  <div class="text-[10px] font-semibold text-[#6b4d9e] leading-tight mt-0.5">${escapeHtml(preset.subtitle)}</div>
                </div>
              </button>
            `;
          }).join('')}
        </div>
      </div>

      <!-- Link ou URI manual do Spotify -->
      <form id="spotify-connect-form" class="rounded-2xl p-3.5 bg-white/95 border border-purple-200 shadow-sm flex flex-col gap-2.5">
        <div>
          <div class="text-xs font-extrabold uppercase tracking-wide text-[#7a52b8]">Usar Link ou URI do Spotify (Opcional)</div>
          <p class="text-[11px] font-semibold text-[#6b4d9e] mt-0.5">Cole um link open.spotify.com ou URI spotify:playlist:... se preferir</p>
        </div>
        <input
          id="spotify-url-input"
          type="text"
          value="${escapeHtml(params.draftSpotifyInput)}"
          placeholder="https://open.spotify.com/playlist/... ou spotify:playlist:..."
          class="w-full rounded-xl border border-purple-200 bg-purple-50/70 px-3 py-2 text-xs font-semibold text-[#3b1f6e]"
        />
        <input
          id="spotify-label-input"
          type="text"
          maxlength="50"
          value="${escapeHtml(params.draftLabel)}"
          placeholder="Nome opcional (ex.: Músicas para Estudar)"
          class="w-full rounded-xl border border-purple-200 bg-purple-50/70 px-3 py-2 text-xs font-semibold text-[#3b1f6e]"
        />
        ${
          params.formError
            ? `<p class="text-xs font-extrabold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-1.5">${escapeHtml(params.formError)}</p>`
            : ''
        }
        <div class="flex items-center gap-2">
          <button type="submit" class="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-extrabold text-xs shadow-sm hover:brightness-105 transition">
            🔗 Aplicar Link / URI
          </button>
          ${
            config.sourceMode === 'spotify'
              ? `<button id="btn-music-switch-ambient-fallback" type="button" class="py-2.5 px-3 rounded-xl bg-purple-100 border border-purple-200 text-[#4c2a85] font-extrabold text-xs hover:bg-purple-200/70 transition">
                   🎹 Usar Ambiente
                 </button>`
              : ''
          }
        </div>
      </form>

      <!-- Regras por Contexto -->
      <div class="rounded-2xl p-3.5 bg-white/95 border border-purple-200 shadow-sm flex flex-col gap-2.5">
        <div class="text-xs font-extrabold uppercase tracking-wide text-[#7a52b8]">Onde a música continua tocando</div>

        <button data-music-context-rule="games" type="button" class="w-full rounded-xl p-2.5 bg-purple-50/70 border border-purple-200 flex items-center justify-between gap-2 text-left">
          <div class="min-w-0">
            <div class="text-xs font-extrabold text-[#3b1f6e]">🎮 Continuar nos Minijogos</div>
            <div class="text-[11px] font-semibold text-[#6b4d9e]">Se desligado, pausa ao abrir a tela de Jogos</div>
          </div>
          <span class="px-2.5 py-1 rounded-full text-[11px] font-extrabold shrink-0 ${
            config.playInGames
              ? 'bg-emerald-600 text-white'
              : 'bg-slate-300 text-slate-700'
          }">${config.playInGames ? 'Sim' : 'Pausar'}</span>
        </button>

        <button data-music-context-rule="learn" type="button" class="w-full rounded-xl p-2.5 bg-purple-50/70 border border-purple-200 flex items-center justify-between gap-2 text-left">
          <div class="min-w-0">
            <div class="text-xs font-extrabold text-[#3b1f6e]">🎓 Continuar no "Vamos Aprender"</div>
            <div class="text-[11px] font-semibold text-[#6b4d9e]">Se desligado, pausa durante as lições e revisões</div>
          </div>
          <span class="px-2.5 py-1 rounded-full text-[11px] font-extrabold shrink-0 ${
            config.playInLearn
              ? 'bg-emerald-600 text-white'
              : 'bg-slate-300 text-slate-700'
          }">${config.playInLearn ? 'Sim' : 'Pausar'}</span>
        </button>
      </div>

      <!-- Volumes Independentes -->
      <div class="rounded-2xl p-3.5 bg-white/95 border border-purple-200 shadow-sm flex flex-col gap-3">
        <div class="text-xs font-extrabold uppercase tracking-wide text-[#7a52b8]">Controles de Volume Independentes</div>

        <div class="flex flex-col gap-1">
          <div class="flex items-center justify-between text-xs font-extrabold text-[#3b1f6e]">
            <span>🎵 Volume da Música de Fundo</span>
            <span id="music-vol-label">${musicVolPct}%</span>
          </div>
          <input
            id="slider-music-volume"
            type="range"
            min="0"
            max="100"
            step="5"
            value="${musicVolPct}"
            class="w-full accent-emerald-600 cursor-pointer"
          />
        </div>

        <div class="flex flex-col gap-1 pt-2 border-t border-purple-100">
          <div class="flex items-center justify-between text-xs font-extrabold text-[#3b1f6e]">
            <span>🐾 Volume dos Efeitos e Voz do Miau</span>
            <span id="sfx-vol-label">${sfxVolPct}%</span>
          </div>
          <input
            id="slider-sfx-volume"
            type="range"
            min="0"
            max="100"
            step="5"
            value="${sfxVolPct}"
            class="w-full accent-purple-600 cursor-pointer"
          />
          <div class="flex items-center justify-between gap-2 pt-1">
            <button id="btn-test-miau-sfx" type="button" class="px-3 py-1.5 rounded-xl bg-purple-100 border border-purple-200 text-[#4c2a85] text-[11px] font-extrabold hover:bg-purple-200/70 transition">
              🐱 Testar Miado
            </button>
            <button id="btn-music-toggle-global-sound" type="button" class="px-3 py-1.5 rounded-xl border text-[11px] font-extrabold transition ${
              soundEnabled
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-100 border-rose-300 text-rose-800'
            }">
              ${soundEnabled ? '🔊 Voz/Efeitos Ativos' : '🔇 Voz/Efeitos no Mudo'}
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function bindSpotifyMusicModalEvents(
  root: HTMLElement,
  callbacks: SpotifyMusicModalCallbacks,
  library?: SpotifyLibraryState
): void {
  root
    .querySelector('#btn-music-back')
    ?.addEventListener('click', callbacks.onBackToMenu);
  root
    .querySelector('#btn-music-play-pause')
    ?.addEventListener('click', callbacks.onTogglePlayPause);
  root
    .querySelector('#btn-music-mute')
    ?.addEventListener('click', callbacks.onToggleMusicMute);
  root
    .querySelector('#btn-music-toggle-mini')
    ?.addEventListener('click', callbacks.onToggleMiniPlayerVisible);
  root
    .querySelector('#btn-music-toggle-dock-expand')
    ?.addEventListener('click', callbacks.onToggleMiniPlayerExpanded);
  root
    .querySelector('#btn-music-switch-ambient-fallback')
    ?.addEventListener('click', () => callbacks.onSetSourceMode('ambient'));
  root
    .querySelector('#btn-test-miau-sfx')
    ?.addEventListener('click', callbacks.onTestMiauSfx);
  root
    .querySelector('#btn-music-toggle-global-sound')
    ?.addEventListener('click', callbacks.onToggleGlobalMiauSound);

  root
    .querySelector('#btn-spotify-oauth-connect')
    ?.addEventListener('click', callbacks.onConnectSpotify);
  root
    .querySelector('#btn-spotify-oauth-disconnect')
    ?.addEventListener('click', callbacks.onDisconnectSpotify);
  root
    .querySelector('#btn-spotify-refresh-library')
    ?.addEventListener('click', callbacks.onRefreshLibrary);
  root
    .querySelector('#btn-spotify-back-playlists')
    ?.addEventListener('click', callbacks.onBackToPlaylistsList);

  root.querySelectorAll('[data-spotify-lib-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.getAttribute('data-spotify-lib-tab') as
        | SpotifyLibraryTab
        | null;
      if (tab) callbacks.onSelectLibraryTab(tab);
    });
  });

  root.querySelectorAll('[data-spotify-open-playlist]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pid = btn.getAttribute('data-spotify-open-playlist');
      if (pid) callbacks.onOpenSpotifyPlaylist(pid);
    });
  });

  if (library) {
    const seenIds = new Set<string>();
    const likedAndRecent: SpotifyTrackItem[] = [];
    for (const t of [...library.likedTracks, ...library.recentTracks]) {
      if (!seenIds.has(t.id)) {
        seenIds.add(t.id);
        likedAndRecent.push(t);
      }
    }

    root.querySelectorAll('[data-spotify-play-track]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const raw = btn.getAttribute('data-spotify-play-track') || '';
        const [sourceKey, idxStr] = raw.split(':');
        const idx = Number(idxStr);
        let track: SpotifyTrackItem | undefined;
        if (sourceKey === 'liked') track = likedAndRecent[idx];
        else if (sourceKey === 'playlist_tracks')
          track = library.activePlaylistTracks[idx];
        else if (sourceKey === 'search_tracks')
          track = library.searchTracks[idx];
        if (track) callbacks.onPlaySpotifyTrack(track);
      });
    });

    root.querySelectorAll('[data-spotify-play-playlist]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const raw = btn.getAttribute('data-spotify-play-playlist') || '';
        const [sourceKey, idxStr] = raw.split(':');
        const idx = Number(idxStr);
        let playlist: SpotifyPlaylistItem | undefined;
        if (sourceKey === 'playlists') playlist = library.playlists[idx];
        else if (sourceKey === 'search_playlists')
          playlist = library.searchPlaylists[idx];
        else if (sourceKey === 'active')
          playlist = library.playlists.find(
            (p) => p.id === library.activePlaylistId
          );
        if (playlist) callbacks.onPlaySpotifyPlaylist(playlist);
      });
    });
  }

  const searchInput = root.querySelector(
    '#spotify-search-input'
  ) as HTMLInputElement | null;
  searchInput?.addEventListener('input', () => {
    callbacks.onDraftSearchChange?.(searchInput.value);
  });
  root
    .querySelector('#spotify-search-form')
    ?.addEventListener('submit', (e) => {
      e.preventDefault();
      callbacks.onSearchSpotify(searchInput?.value || '');
    });

  root.querySelectorAll('[data-music-source]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-music-source') as
        | MusicSourceMode
        | null;
      if (mode) callbacks.onSetSourceMode(mode);
    });
  });

  root.querySelectorAll('[data-music-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-music-preset') as
        | Exclude<MusicPresetId, 'custom'>
        | null;
      if (id) callbacks.onSelectPreset(id);
    });
  });

  root.querySelectorAll('[data-music-context-rule]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-music-context-rule') as
        | 'games'
        | 'learn'
        | null;
      if (target) callbacks.onToggleContextRule(target);
    });
  });

  const urlInput = root.querySelector(
    '#spotify-url-input'
  ) as HTMLInputElement | null;
  const labelInput = root.querySelector(
    '#spotify-label-input'
  ) as HTMLInputElement | null;
  const syncUrlDraft = () => {
    callbacks.onDraftUrlChange?.(urlInput?.value || '', labelInput?.value || '');
  };
  urlInput?.addEventListener('input', syncUrlDraft);
  labelInput?.addEventListener('input', syncUrlDraft);

  root
    .querySelector('#spotify-connect-form')
    ?.addEventListener('submit', (e) => {
      e.preventDefault();
      callbacks.onSubmitSpotifyUrl(
        urlInput?.value || '',
        labelInput?.value || ''
      );
    });

  const musicSlider = root.querySelector(
    '#slider-music-volume'
  ) as HTMLInputElement | null;
  const musicVolLabel = root.querySelector('#music-vol-label');
  musicSlider?.addEventListener('input', () => {
    const pct = Number(musicSlider.value);
    if (musicVolLabel) musicVolLabel.textContent = `${pct}%`;
    callbacks.onChangeMusicVolume(pct / 100);
  });

  const sfxSlider = root.querySelector(
    '#slider-sfx-volume'
  ) as HTMLInputElement | null;
  const sfxVolLabel = root.querySelector('#sfx-vol-label');
  sfxSlider?.addEventListener('input', () => {
    const pct = Number(sfxSlider.value);
    if (sfxVolLabel) sfxVolLabel.textContent = `${pct}%`;
    callbacks.onChangeSfxVolume(pct / 100);
  });
}
