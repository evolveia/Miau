import {
  MUSIC_PRESETS,
  type AmbientMood,
  type EffectivePlaybackState,
  type MusicPresetId,
  type MusicSourceMode,
  type SpotifyMusicConfig,
} from '../../services/spotifyMusicService';
import { escapeHtml } from '../../utils/html';

export interface SpotifyMusicModalParams {
  config: SpotifyMusicConfig;
  effective: EffectivePlaybackState;
  sfxVolume: number;
  soundEnabled: boolean;
  formError: string;
  draftSpotifyInput: string;
  draftLabel: string;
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
}

export function renderSpotifyMusicModalHtml(
  params: SpotifyMusicModalParams
): string {
  const { config, effective, sfxVolume, soundEnabled } = params;
  const musicVolPct = Math.round(config.musicVolume * 100);
  const sfxVolPct = Math.round(sfxVolume * 100);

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
          <p class="text-[11px] font-semibold text-[#6b4d9e] truncate">Trilha sonora enquanto brinca, joga ou estuda</p>
        </div>
      </div>
      <button id="modal-close" type="button" class="w-9 h-9 rounded-full bg-white/90 border border-purple-200 text-purple-800 font-bold shrink-0">✕</button>
    </div>

    <div class="flex-1 min-h-0 flex flex-col gap-3 overflow-y-auto miau-scroll pr-1 text-left">
      <!-- Estado Atual + Controles Rápidos -->
      <div class="rounded-2xl p-3.5 bg-white/95 border border-purple-200 shadow-sm flex flex-col gap-3">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <div class="min-w-0">
            <div class="text-[10px] font-extrabold uppercase tracking-wide text-[#7a52b8]">Reprodução Atual</div>
            <div class="text-sm font-extrabold text-[#3b1f6e] truncate">${escapeHtml(config.spotifyLabel || 'Música de Fundo')}</div>
          </div>
          <span class="text-[11px] font-extrabold px-2.5 py-1 rounded-full border ${statusBadgeClass}">
            ${effective.shouldPlay ? '● Tocando' : escapeHtml(effective.label)}
          </span>
        </div>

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

        <p class="text-[11px] font-semibold text-[#6b4d9e] leading-snug">
          ${
            config.sourceMode === 'spotify'
              ? 'Dica: Se não estiver logado no Spotify ou sem Premium, o player toca prévias ou você pode usar a Música Ambiente do Miau a qualquer momento.'
              : 'Música ambiente suave gerada no próprio app — funciona offline e sem precisar de conta!'
          }
        </p>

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

      <!-- Conectar Link ou URI do Spotify -->
      <form id="spotify-connect-form" class="rounded-2xl p-3.5 bg-white/95 border border-purple-200 shadow-sm flex flex-col gap-2.5">
        <div>
          <div class="text-xs font-extrabold uppercase tracking-wide text-[#7a52b8]">Conectar Playlist, Álbum ou Faixa do Spotify</div>
          <p class="text-[11px] font-semibold text-[#6b4d9e] mt-0.5">Cole um link de compartilhamento (open.spotify.com) ou URI (spotify:playlist:...)</p>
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
            🔗 Conectar Spotify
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
          <p class="text-[10px] font-semibold text-[#6b4d9e]">
            ${
              config.sourceMode === 'spotify'
                ? 'Controla o volume da Música Ambiente; no player Spotify o volume também pode ser ajustado no aparelho.'
                : 'Ajusta o volume da música ambiente sem afetar os miados.'
            }
          </p>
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
  callbacks: SpotifyMusicModalCallbacks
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

  root.querySelectorAll('[data-music-source]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-music-source') as MusicSourceMode | null;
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

  root
    .querySelector('#spotify-connect-form')
    ?.addEventListener('submit', (e) => {
      e.preventDefault();
      const urlInput = root.querySelector(
        '#spotify-url-input'
      ) as HTMLInputElement | null;
      const labelInput = root.querySelector(
        '#spotify-label-input'
      ) as HTMLInputElement | null;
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
