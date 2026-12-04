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
  MUSIC_PRESETS,
  evaluateEffectivePlayback,
  parseSpotifyResource,
  spotifyMusicService,
} from '../src/services/spotifyMusicService';
import { soundService } from '../src/services/soundService';
import {
  agendaAlarmService,
  buildFriendlyAlarmCareMessage,
  formatAgendaScheduleSummary,
  isAlarmScheduledForNow,
  isValidTimeString,
} from '../src/services/agendaAlarmService';

beforeEach(() => {
  memoryStorage.clear();
});

describe('Spotify & Música de Fundo', () => {
  test('parseSpotifyResource valida links e URIs oficiais e rejeita domínios inválidos', () => {
    const playlistUrl = parseSpotifyResource(
      'https://open.spotify.com/playlist/37i9dQZF1DX8Uebhn9wzrS?si=abc123'
    );
    assert.equal(playlistUrl.valid, true);
    assert.equal(playlistUrl.resourceType, 'playlist');
    assert.equal(
      playlistUrl.embedUrl,
      'https://open.spotify.com/embed/playlist/37i9dQZF1DX8Uebhn9wzrS?utm_source=generator'
    );

    const intlTrack = parseSpotifyResource(
      'https://open.spotify.com/intl-pt/track/4uLU6hMCjMI75M1A2tKUQC'
    );
    assert.equal(intlTrack.valid, true);
    assert.equal(intlTrack.resourceType, 'track');

    const uriAlbum = parseSpotifyResource(
      'spotify:album:1ATL5GLyefJaxhQzSPVrLX'
    );
    assert.equal(uriAlbum.valid, true);
    assert.equal(uriAlbum.resourceType, 'album');
    assert.equal(
      uriAlbum.embedUrl,
      'https://open.spotify.com/embed/album/1ATL5GLyefJaxhQzSPVrLX?utm_source=generator'
    );

    const evil = parseSpotifyResource(
      'https://evil.example.com/playlist/37i9dQZF1DX8Uebhn9wzrS'
    );
    assert.equal(evil.valid, false);

    const jsScheme = parseSpotifyResource('javascript:alert(1)');
    assert.equal(jsScheme.valid, false);
  });

  test('presets, modo ambiente fallback e regras por contexto (Jogos e Vamos Aprender)', () => {
    assert.equal(MUSIC_PRESETS.length, 3);
    spotifyMusicService.setOwner('user_music_1');
    const afterPreset = spotifyMusicService.selectPreset('play');
    assert.equal(afterPreset.presetId, 'play');
    assert.equal(afterPreset.isPlaying, true);

    spotifyMusicService.setSourceMode('ambient');
    spotifyMusicService.setContextRule('games', false);
    spotifyMusicService.setContextRule('learn', false);

    spotifyMusicService.setActiveContext('room');
    assert.equal(spotifyMusicService.getEffectivePlayback().shouldPlay, true);

    spotifyMusicService.setActiveContext('games');
    const gamesState = spotifyMusicService.getEffectivePlayback();
    assert.equal(gamesState.shouldPlay, false);
    assert.equal(gamesState.reason, 'paused_games');

    spotifyMusicService.setActiveContext('learn');
    const learnState = spotifyMusicService.getEffectivePlayback();
    assert.equal(learnState.shouldPlay, false);
    assert.equal(learnState.reason, 'paused_learn');

    // Reabilitar nos jogos volta a tocar automaticamente
    spotifyMusicService.setContextRule('games', true);
    spotifyMusicService.setActiveContext('games');
    assert.equal(spotifyMusicService.getEffectivePlayback().shouldPlay, true);

    // Regresso para sala mantém persistência no localStorage por usuário
    const reloaded = spotifyMusicService.loadConfig('user_music_1');
    assert.equal(reloaded.sourceMode, 'ambient');
    assert.equal(reloaded.playInGames, true);
    assert.equal(reloaded.playInLearn, false);
  });

  test('volumes e mudo de música e efeitos/voz do Miau funcionam de forma independente', () => {
    spotifyMusicService.setOwner('user_vol_1');
    spotifyMusicService.selectPreset('focus');
    spotifyMusicService.setMusicVolume(0.25);
    soundService.setSfxVolume(0.9);
    soundService.setEnabled(true);

    assert.equal(spotifyMusicService.getConfig().musicVolume, 0.25);
    assert.equal(soundService.getSfxVolume(), 0.9);

    // Silenciar música não silencia efeitos do Miau
    spotifyMusicService.toggleMusicMute();
    assert.equal(spotifyMusicService.getConfig().isMuted, true);
    assert.equal(soundService.enabled, true);
    assert.equal(
      evaluateEffectivePlayback(spotifyMusicService.getConfig(), 'room').reason,
      'muted'
    );

    // Silenciar Miau não altera musicVolume nem play state da música
    soundService.setEnabled(false);
    spotifyMusicService.toggleMusicMute();
    assert.equal(spotifyMusicService.getConfig().isMuted, false);
    assert.equal(soundService.enabled, false);
    soundService.setEnabled(true);
  });
});

describe('Agenda e Despertador do Miau', () => {
  test('CRUD completo, validação de horário/dias e formatação', () => {
    agendaAlarmService.setOwner('user_agenda_1');

    const badTime = agendaAlarmService.upsertAlarm({
      title: 'Teste inválido',
      category: 'medicine',
      time: '25:99',
      repeatMode: 'daily',
      soundType: 'soft_tone',
    });
    assert.equal(badTime.ok, false);
    assert.equal(isValidTimeString('08:30'), true);
    assert.equal(isValidTimeString('25:99'), false);

    const created = agendaAlarmService.upsertAlarm({
      title: 'Tomar xarope',
      category: 'medicine',
      time: '14:30',
      repeatMode: 'weekdays',
      weekdays: [1, 3, 5],
      soundType: 'meow',
      enabled: true,
    });
    assert.equal(created.ok, true);
    assert.ok(created.alarm);
    assert.equal(
      formatAgendaScheduleSummary(created.alarm!),
      'Seg, Qua, Sex'
    );

    // Editar título e horário
    const edited = agendaAlarmService.upsertAlarm({
      id: created.alarm!.id,
      title: 'Tomar vitamina D',
      category: 'medicine',
      time: '15:00',
      repeatMode: 'daily',
      soundType: 'miau_speech',
      enabled: true,
    });
    assert.equal(edited.ok, true);
    assert.equal(edited.alarm!.title, 'Tomar vitamina D');
    assert.equal(edited.alarm!.time, '15:00');

    // Toggle & Delete
    const toggled = agendaAlarmService.toggleAlarmEnabled(created.alarm!.id);
    assert.equal(toggled?.enabled, false);
    assert.equal(agendaAlarmService.deleteAlarm(created.alarm!.id), true);
  });

  test('disparo exato no horário, prevenção de duplicidade no minuto, soneca e conclusão registrada', () => {
    agendaAlarmService.setOwner('user_agenda_trigger');

    // Limpar starters ou garantir apenas nosso alarme ativo
    const created = agendaAlarmService.upsertAlarm({
      title: 'Remédio da tarde',
      category: 'medicine',
      time: '14:15',
      repeatMode: 'once',
      soundType: 'soft_tone',
      enabled: true,
    });
    assert.ok(created.alarm);

    // Segunda-feira 14:14 -> não dispara
    const beforeTime = new Date(2026, 10, 30, 14, 14, 0);
    assert.equal(agendaAlarmService.evaluateDueAlarm(beforeTime), null);

    // Segunda-feira 14:15 -> dispara uma única vez neste minuto
    const exactTime = new Date(2026, 10, 30, 14, 15, 5);
    const due1 = agendaAlarmService.evaluateDueAlarm(exactTime);
    assert.ok(due1);
    assert.equal(due1!.id, created.alarm!.id);
    assert.ok(
      buildFriendlyAlarmCareMessage(due1!, 'Mingau').includes('Mingau')
    );

    // Mesmo minuto (14:15:35) não deve disparar novamente
    const sameMinute = new Date(2026, 10, 30, 14, 15, 35);
    assert.equal(agendaAlarmService.evaluateDueAlarm(sameMinute), null);

    // Adiar 5 minutos
    const snoozed = agendaAlarmService.snoozeAlarm(
      created.alarm!.id,
      5,
      exactTime.getTime()
    );
    assert.ok(snoozed?.snoozedUntilMs);

    // 4 minutos depois ainda não dispara
    const plus4Min = new Date(exactTime.getTime() + 4 * 60_000);
    assert.equal(isAlarmScheduledForNow(snoozed!, plus4Min), false);

    // 5 minutos depois dispara novamente via soneca
    const plus5Min = new Date(exactTime.getTime() + 5 * 60_000);
    const dueAfterSnooze = agendaAlarmService.evaluateDueAlarm(plus5Min);
    assert.ok(dueAfterSnooze);
    assert.equal(dueAfterSnooze!.id, created.alarm!.id);

    // Concluir registra log e desativa alarme pontual ('once')
    const { alarm: completedAlarm, log } = agendaAlarmService.completeAlarm(
      created.alarm!.id,
      plus5Min
    );
    assert.ok(log);
    assert.ok(log!.actionLabel.includes('Remédio registrado às 14:20'));
    assert.equal(completedAlarm?.enabled, false);

    // Persiste no localStorage para o mesmo usuário
    const reloaded = agendaAlarmService.loadStore('user_agenda_trigger');
    assert.ok(reloaded.completionLogs.length >= 1);
    assert.equal(
      reloaded.completionLogs[0].actionLabel,
      'Remédio registrado às 14:20'
    );
  });
});

import type { Request } from 'express';
import { resolveSpotifyRedirectUri } from '../api/spotify/spotifyRoutes';
import {
  createDefaultSpotifyMusicConfig,
  isAllowedOAuthMessageOrigin,
} from '../src/services/spotifyMusicService';
import { renderTopAudioDropdownHtml } from '../src/ui/components/TopAudioMenu';
import { renderSpotifyMusicModalHtml } from '../src/ui/modals/SpotifyMusicModal';

describe('Spotify OAuth e Menu Superior de Áudio', () => {
  test('isAllowedOAuthMessageOrigin aceita origens autorizadas e rejeita domínios estranhos', () => {
    assert.equal(
      isAllowedOAuthMessageOrigin(
        'https://ais-dev-ut2qpnagl7anrwreyl65as-277512564730.us-west2.run.app'
      ),
      true
    );
    assert.equal(
      isAllowedOAuthMessageOrigin(
        'https://ais-pre-ut2qpnagl7anrwreyl65as-277512564730.us-west2.run.app'
      ),
      true
    );
    assert.equal(isAllowedOAuthMessageOrigin('http://localhost:3000'), true);
    assert.equal(isAllowedOAuthMessageOrigin('https://evil.example.com'), false);
    assert.equal(isAllowedOAuthMessageOrigin(''), false);
  });

  test('resolveSpotifyRedirectUri valida origin permitido, rejeita falso e respeita APP_URL', () => {
    const prevAppUrl = process.env.APP_URL;
    try {
      delete process.env.APP_URL;
      const fakeReq = {
        headers: {
          'x-forwarded-host':
            'ais-dev-ut2qpnagl7anrwreyl65as-277512564730.us-west2.run.app',
          'x-forwarded-proto': 'https',
        },
        get: () => 'localhost:3000',
      } as unknown as Request;

      assert.equal(
        resolveSpotifyRedirectUri(
          fakeReq,
          'https://ais-pre-ut2qpnagl7anrwreyl65as-277512564730.us-west2.run.app'
        ),
        'https://ais-pre-ut2qpnagl7anrwreyl65as-277512564730.us-west2.run.app/api/spotify/callback'
      );

      // Origem maliciosa deve ser ignorada e cair no forwarded-host seguro
      assert.equal(
        resolveSpotifyRedirectUri(fakeReq, 'https://evil.attacker.com'),
        'https://ais-dev-ut2qpnagl7anrwreyl65as-277512564730.us-west2.run.app/api/spotify/callback'
      );

      process.env.APP_URL =
        'https://ais-dev-ut2qpnagl7anrwreyl65as-277512564730.us-west2.run.app/';
      assert.equal(
        resolveSpotifyRedirectUri(fakeReq),
        'https://ais-dev-ut2qpnagl7anrwreyl65as-277512564730.us-west2.run.app/api/spotify/callback'
      );
    } finally {
      if (prevAppUrl === undefined) {
        delete process.env.APP_URL;
      } else {
        process.env.APP_URL = prevAppUrl;
      }
    }
  });

  test('renderTopAudioDropdownHtml oferece bloquear áudio ambiente e usar Spotify com Play/Pause', () => {
    const cfg = createDefaultSpotifyMusicConfig('u1');
    const html = renderTopAudioDropdownHtml({
      soundEnabled: true,
      config: cfg,
      effective: evaluateEffectivePlayback(cfg, 'room'),
      authState: {
        checked: true,
        configured: true,
        connected: true,
        connecting: false,
        loadingLibrary: false,
        redirectUri: '',
        profile: {
          id: 'sp_1',
          displayName: 'Sandro',
          email: 'evolve.eia@gmail.com',
          product: 'premium',
          avatarUrl: '',
        },
        authError: '',
        sdkReady: true,
        sdkDeviceId: 'dev_1',
        playbackNotice: '',
      },
      library: {
        playlists: [
          {
            id: 'pl1',
            uri: 'spotify:playlist:1234567890abcd',
            name: 'Favoritas Miau',
            ownerName: 'Sandro',
            trackCount: 12,
            imageUrl: '',
            externalUrl: 'https://open.spotify.com/playlist/1234567890abcd',
          },
        ],
        likedTracks: [
          {
            id: 'tr1',
            uri: 'spotify:track:1234567890abcd',
            name: 'Lofi do Gatinho',
            artist: 'Miau Beats',
            album: 'Chill',
            imageUrl: '',
            durationMs: 125000,
            previewUrl: null,
            externalUrl: 'https://open.spotify.com/track/1234567890abcd',
          },
        ],
        recentTracks: [],
        activePlaylistId: '',
        activePlaylistTracks: [],
        searchQuery: '',
        searchTracks: [],
        searchPlaylists: [],
        searching: false,
      },
    });

    assert.ok(html.includes('Bloquear áudio ambiente'));
    assert.ok(html.includes('Dar Play'));
    assert.ok(html.includes('Spotify • Sandro'));
    assert.ok(html.includes('Lofi do Gatinho'));
    assert.ok(html.includes('Favoritas Miau'));
  });

  test('renderSpotifyMusicModalHtml renderiza botão OAuth desconectado e catálogo conectado', () => {
    const cfg = createDefaultSpotifyMusicConfig('u2');
    const disconnectedHtml = renderSpotifyMusicModalHtml({
      config: cfg,
      effective: evaluateEffectivePlayback(cfg, 'room'),
      authState: {
        checked: true,
        configured: false,
        connected: false,
        connecting: false,
        loadingLibrary: false,
        redirectUri:
          'https://ais-dev-ut2qpnagl7anrwreyl65as-277512564730.us-west2.run.app/api/spotify/callback',
        profile: null,
        authError: '',
        sdkReady: false,
        sdkDeviceId: '',
        playbackNotice: '',
      },
      library: {
        playlists: [],
        likedTracks: [],
        recentTracks: [],
        activePlaylistId: '',
        activePlaylistTracks: [],
        searchQuery: '',
        searchTracks: [],
        searchPlaylists: [],
        searching: false,
      },
      libraryTab: 'liked',
      sfxVolume: 0.8,
      soundEnabled: true,
      formError: '',
      draftSpotifyInput: cfg.spotifyInput,
      draftLabel: cfg.spotifyLabel,
      draftSearchQuery: '',
    });

    assert.ok(disconnectedHtml.includes('Conectar com Spotify (OAuth)'));
    assert.ok(disconnectedHtml.includes('SPOTIFY_CLIENT_ID'));
  });
});

