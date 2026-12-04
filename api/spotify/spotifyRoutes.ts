import crypto from 'node:crypto';
import type { Express, Request, Response } from 'express';

export interface SpotifyUserProfile {
  id: string;
  displayName: string;
  email: string;
  product: 'premium' | 'free' | 'open' | string;
  avatarUrl: string;
}

export interface SpotifyTrackDto {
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

export interface SpotifyPlaylistDto {
  id: string;
  uri: string;
  name: string;
  ownerName: string;
  trackCount: number;
  imageUrl: string;
  externalUrl: string;
}

interface OAuthStateEntry {
  redirectUri: string;
  origin: string;
  createdAtMs: number;
}

interface SpotifySessionEntry {
  id: string;
  accessToken: string;
  refreshToken: string;
  expiresAtMs: number;
  profile: SpotifyUserProfile;
  createdAtMs: number;
}

const SPOTIFY_SCOPES = [
  'user-read-private',
  'user-read-email',
  'user-library-read',
  'playlist-read-private',
  'playlist-read-collaborative',
  'user-top-read',
  'user-read-recently-played',
  'user-read-playback-state',
  'user-modify-playback-state',
  'streaming',
].join(' ');

const SPOTIFY_COOKIE_NAME = 'miau_spotify_sid';
const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const SPOTIFY_ID_REGEX = /^[A-Za-z0-9]{10,40}$/;
const SPOTIFY_URI_REGEX =
  /^spotify:(track|playlist|album|episode|show):([A-Za-z0-9]{10,40})$/;

const SESSION_SIGNING_SECRET =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

const oauthStates = new Map<string, OAuthStateEntry>();
const spotifySessions = new Map<string, SpotifySessionEntry>();

function getSpotifyCredentials(): {
  clientId: string;
  clientSecret: string;
  configured: boolean;
} {
  const clientId = process.env.SPOTIFY_CLIENT_ID?.trim() || '';
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET?.trim() || '';
  return {
    clientId,
    clientSecret,
    configured: Boolean(clientId && clientSecret),
  };
}

function isAllowedOrigin(rawOrigin: string): boolean {
  if (!rawOrigin) return false;
  try {
    const parsed = new URL(rawOrigin);
    if (
      parsed.protocol === 'https:' &&
      /^[a-z0-9.-]+\.run\.app$/i.test(parsed.hostname)
    ) {
      return true;
    }
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') &&
      (parsed.port === '3000' || parsed.port === '')
    ) {
      return true;
    }
    const appUrl = process.env.APP_URL?.trim();
    if (appUrl) {
      const configuredUrl = new URL(appUrl);
      if (parsed.origin === configuredUrl.origin) return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function resolveSpotifyRedirectUri(
  req: Request,
  explicitOrigin?: string
): string {
  const appUrl = process.env.APP_URL?.trim();
  if (appUrl) {
    return `${appUrl.replace(/\/+$/, '')}/api/spotify/callback`;
  }
  const cleanExplicit = (explicitOrigin || '').trim();
  if (cleanExplicit && isAllowedOrigin(cleanExplicit)) {
    return `${cleanExplicit.replace(/\/+$/, '')}/api/spotify/callback`;
  }
  const forwardedHost = String(req.headers['x-forwarded-host'] || '')
    .split(',')[0]
    .trim();
  const hostHeader = String(req.get('host') || '').trim();
  const host = forwardedHost || hostHeader || 'localhost:3000';
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const isLocalHost =
    host.startsWith('localhost') || host.startsWith('127.0.0.1');
  const proto =
    forwardedProto === 'https' || forwardedProto === 'http'
      ? forwardedProto
      : isLocalHost
        ? 'http'
        : 'https';
  return `${proto}://${host}/api/spotify/callback`;
}

function signSessionId(sessionId: string): string {
  const mac = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(sessionId)
    .digest('hex');
  return `${sessionId}.${mac}`;
}

function verifySignedToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [sessionId, sigHex] = parts;
  if (!/^[a-f0-9]{32,64}$/i.test(sessionId) || !/^[a-f0-9]{64}$/i.test(sigHex)) {
    return null;
  }
  const expectedHex = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(sessionId)
    .digest('hex');
  const a = Buffer.from(sigHex, 'hex');
  const b = Buffer.from(expectedHex, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }
  return sessionId;
}

function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const key = part.slice(0, eq).trim();
    const val = part.slice(eq + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  }
  return out;
}

function extractSessionFromRequest(req: Request): {
  session: SpotifySessionEntry | null;
  usedCookie: boolean;
} {
  const authHeader = String(req.headers.authorization || '').trim();
  if (authHeader.toLowerCase().startsWith('bearer ')) {
    const rawToken = authHeader.slice(7).trim();
    const sessionId = verifySignedToken(rawToken);
    if (sessionId) {
      const s = spotifySessions.get(sessionId);
      if (s && Date.now() - s.createdAtMs < SESSION_TTL_MS) {
        return { session: s, usedCookie: false };
      }
    }
  }
  const cookies = parseCookies(req.headers.cookie);
  const cookieToken = cookies[SPOTIFY_COOKIE_NAME];
  if (cookieToken) {
    const sessionId = verifySignedToken(cookieToken);
    if (sessionId) {
      const s = spotifySessions.get(sessionId);
      if (s && Date.now() - s.createdAtMs < SESSION_TTL_MS) {
        return { session: s, usedCookie: true };
      }
    }
  }
  return { session: null, usedCookie: false };
}

function verifyMutationOrigin(req: Request, usedCookie: boolean): boolean {
  if (!usedCookie) return true;
  const xrw = String(req.headers['x-requested-with'] || '');
  if (xrw === 'XMLHttpRequest') return true;
  const origin = String(req.headers.origin || '');
  if (origin && isAllowedOrigin(origin)) return true;
  return false;
}

function pruneExpiredMaps(): void {
  const now = Date.now();
  for (const [k, v] of oauthStates.entries()) {
    if (now - v.createdAtMs > OAUTH_STATE_TTL_MS) oauthStates.delete(k);
  }
  for (const [k, v] of spotifySessions.entries()) {
    if (now - v.createdAtMs > SESSION_TTL_MS) spotifySessions.delete(k);
  }
}

async function ensureFreshAccessToken(
  session: SpotifySessionEntry
): Promise<string | null> {
  if (Date.now() < session.expiresAtMs - 60_000) {
    return session.accessToken;
  }
  if (!session.refreshToken) return null;
  const creds = getSpotifyCredentials();
  if (!creds.configured) return null;

  const basicAuth = Buffer.from(
    `${creds.clientId}:${creds.clientSecret}`
  ).toString('base64');

  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basicAuth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: session.refreshToken,
    }),
  });

  if (!res.ok) {
    return null;
  }
  const data = (await res.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
  };
  if (!data.access_token) return null;
  session.accessToken = data.access_token;
  if (data.refresh_token) {
    session.refreshToken = data.refresh_token;
  }
  session.expiresAtMs =
    Date.now() + Math.max(60, Number(data.expires_in || 3600)) * 1000;
  return session.accessToken;
}

function escapeHtmlText(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeJsonForScript(obj: unknown): string {
  return JSON.stringify(obj).replace(/</g, '\\u003c');
}

function renderOAuthCallbackHtml(params: {
  ok: boolean;
  message: string;
  payload: Record<string, unknown>;
}): string {
  const safeMsg = escapeHtmlText(params.message);
  const jsonPayload = safeJsonForScript(params.payload);
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Conexão Spotify • Miau</title>
  <style>
    body {
      margin: 0; font-family: system-ui, -apple-system, sans-serif;
      background: linear-gradient(135deg, #efe7ff, #d9c5ff);
      color: #3b1f6e; display: flex; align-items: center; justify-content: center;
      min-height: 100vh; padding: 20px; text-align: center;
    }
    .card {
      background: #fff; border-radius: 24px; padding: 24px 20px; max-width: 340px;
      box-shadow: 0 18px 45px rgba(59,31,110,0.18); border: 2px solid #e9d5ff;
    }
    h1 { font-size: 18px; margin: 0 0 8px; }
    p { font-size: 13px; color: #5b468f; margin: 0 0 16px; line-height: 1.4; }
    button {
      border: 0; border-radius: 999px; padding: 10px 20px; font-weight: 800;
      font-size: 13px; color: #fff; background: #1db954; cursor: pointer;
    }
  </style>
</head>
<body>
  <div class="card">
    <h1>${params.ok ? 'Spotify conectado! 🎵' : 'Conexão interrompida'}</h1>
    <p>${safeMsg}</p>
    <button type="button" onclick="window.close()">Voltar para o Miau</button>
  </div>
  <script>
    (function () {
      var payload = ${jsonPayload};
      try {
        if (window.opener && typeof window.opener.postMessage === 'function') {
          window.opener.postMessage(payload, '*');
        }
      } catch (e) {}
      setTimeout(function () {
        try { window.close(); } catch (e) {}
      }, 350);
    })();
  </script>
</body>
</html>`;
}

function mapSpotifyTrack(raw: unknown): SpotifyTrackDto | null {
  if (!raw || typeof raw !== 'object') return null;
  const t = raw as Record<string, unknown>;
  const id = typeof t.id === 'string' ? t.id : '';
  const uri = typeof t.uri === 'string' ? t.uri : id ? `spotify:track:${id}` : '';
  const name = typeof t.name === 'string' ? t.name : '';
  if (!id || !name || !SPOTIFY_ID_REGEX.test(id)) return null;

  const artistsArr = Array.isArray(t.artists) ? t.artists : [];
  const artist =
    artistsArr
      .map((a) =>
        a && typeof a === 'object' && typeof (a as { name?: unknown }).name === 'string'
          ? (a as { name: string }).name
          : ''
      )
      .filter(Boolean)
      .join(', ') || 'Artista Spotify';

  const albumObj =
    t.album && typeof t.album === 'object'
      ? (t.album as Record<string, unknown>)
      : null;
  const album =
    albumObj && typeof albumObj.name === 'string' ? albumObj.name : '';
  const images =
    albumObj && Array.isArray(albumObj.images) ? albumObj.images : [];
  const imageObj = images[0] as { url?: unknown } | undefined;
  const imageUrl = typeof imageObj?.url === 'string' ? imageObj.url : '';
  const ext =
    t.external_urls && typeof t.external_urls === 'object'
      ? (t.external_urls as { spotify?: unknown })
      : undefined;

  return {
    id,
    uri,
    name,
    artist,
    album,
    imageUrl,
    durationMs: typeof t.duration_ms === 'number' ? t.duration_ms : 0,
    previewUrl: typeof t.preview_url === 'string' ? t.preview_url : null,
    externalUrl:
      typeof ext?.spotify === 'string'
        ? ext.spotify
        : `https://open.spotify.com/track/${id}`,
  };
}

function mapSpotifyPlaylist(raw: unknown): SpotifyPlaylistDto | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Record<string, unknown>;
  const id = typeof p.id === 'string' ? p.id : '';
  const name = typeof p.name === 'string' ? p.name : '';
  if (!id || !name || !SPOTIFY_ID_REGEX.test(id)) return null;

  const owner =
    p.owner && typeof p.owner === 'object'
      ? (p.owner as { display_name?: unknown })
      : undefined;
  const tracksObj =
    p.tracks && typeof p.tracks === 'object'
      ? (p.tracks as { total?: unknown })
      : undefined;
  const images = Array.isArray(p.images) ? p.images : [];
  const imageObj = images[0] as { url?: unknown } | undefined;
  const ext =
    p.external_urls && typeof p.external_urls === 'object'
      ? (p.external_urls as { spotify?: unknown })
      : undefined;

  return {
    id,
    uri: typeof p.uri === 'string' ? p.uri : `spotify:playlist:${id}`,
    name,
    ownerName:
      typeof owner?.display_name === 'string' ? owner.display_name : 'Spotify',
    trackCount: typeof tracksObj?.total === 'number' ? tracksObj.total : 0,
    imageUrl: typeof imageObj?.url === 'string' ? imageObj.url : '',
    externalUrl:
      typeof ext?.spotify === 'string'
        ? ext.spotify
        : `https://open.spotify.com/playlist/${id}`,
  };
}

export function registerSpotifyRoutes(app: Express): void {
  app.get('/api/spotify/status', (req: Request, res: Response) => {
    pruneExpiredMaps();
    const creds = getSpotifyCredentials();
    const explicitOrigin =
      typeof req.query.origin === 'string' ? req.query.origin : undefined;
    const redirectUri = resolveSpotifyRedirectUri(req, explicitOrigin);
    const { session } = extractSessionFromRequest(req);

    res.json({
      configured: creds.configured,
      connected: Boolean(session),
      profile: session?.profile ?? null,
      redirectUri,
    });
  });

  app.get('/api/spotify/auth/url', (req: Request, res: Response) => {
    pruneExpiredMaps();
    const creds = getSpotifyCredentials();
    const explicitOrigin =
      typeof req.query.origin === 'string' ? req.query.origin : '';
    const redirectUri = resolveSpotifyRedirectUri(req, explicitOrigin);

    if (!creds.configured) {
      res.json({
        configured: false,
        redirectUri,
        error:
          'As credenciais SPOTIFY_CLIENT_ID e SPOTIFY_CLIENT_SECRET ainda não foram configuradas no servidor.',
      });
      return;
    }

    const state = crypto.randomBytes(24).toString('hex');
    oauthStates.set(state, {
      redirectUri,
      origin: isAllowedOrigin(explicitOrigin) ? explicitOrigin : '',
      createdAtMs: Date.now(),
    });

    const params = new URLSearchParams({
      response_type: 'code',
      client_id: creds.clientId,
      scope: SPOTIFY_SCOPES,
      redirect_uri: redirectUri,
      state,
      show_dialog: 'true',
    });

    res.json({
      configured: true,
      url: `https://accounts.spotify.com/authorize?${params.toString()}`,
      redirectUri,
    });
  });

  app.get(
    ['/api/spotify/callback', '/api/spotify/callback/'],
    async (req: Request, res: Response) => {
      pruneExpiredMaps();
      const errorParam =
        typeof req.query.error === 'string' ? req.query.error : '';
      const code = typeof req.query.code === 'string' ? req.query.code : '';
      const state = typeof req.query.state === 'string' ? req.query.state : '';

      if (errorParam) {
        res.status(400).send(
          renderOAuthCallbackHtml({
            ok: false,
            message: 'Você cancelou ou recusou a conexão com o Spotify.',
            payload: {
              type: 'SPOTIFY_OAUTH_ERROR',
              error: 'Autorização recusada pelo usuário.',
            },
          })
        );
        return;
      }

      const savedState = state ? oauthStates.get(state) : undefined;
      if (state) oauthStates.delete(state);

      if (!savedState || !code) {
        res.status(400).send(
          renderOAuthCallbackHtml({
            ok: false,
            message: 'Sessão de autenticação expirada ou inválida. Tente conectar novamente.',
            payload: {
              type: 'SPOTIFY_OAUTH_ERROR',
              error: 'Estado OAuth inválido ou expirado.',
            },
          })
        );
        return;
      }

      const creds = getSpotifyCredentials();
      if (!creds.configured) {
        res.status(500).send(
          renderOAuthCallbackHtml({
            ok: false,
            message: 'SPOTIFY_CLIENT_ID / SPOTIFY_CLIENT_SECRET não configurados.',
            payload: {
              type: 'SPOTIFY_OAUTH_ERROR',
              error: 'Credenciais do Spotify não configuradas no servidor.',
            },
          })
        );
        return;
      }

      try {
        const basicAuth = Buffer.from(
          `${creds.clientId}:${creds.clientSecret}`
        ).toString('base64');

        const tokenRes = await fetch('https://accounts.spotify.com/api/token', {
          method: 'POST',
          headers: {
            Authorization: `Basic ${basicAuth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({
            grant_type: 'authorization_code',
            code,
            redirect_uri: savedState.redirectUri,
          }),
        });

        if (!tokenRes.ok) {
          const detail = await tokenRes.text().catch(() => '');
          console.error('Spotify token exchange failed:', tokenRes.status, detail);
          res.status(400).send(
            renderOAuthCallbackHtml({
              ok: false,
              message:
                'Não foi possível validar o acesso com o Spotify. Confira o Redirect URI cadastrado.',
              payload: {
                type: 'SPOTIFY_OAUTH_ERROR',
                error: 'Falha ao trocar código por token no Spotify.',
              },
            })
          );
          return;
        }

        const tokenData = (await tokenRes.json()) as {
          access_token: string;
          refresh_token?: string;
          expires_in?: number;
        };

        const meRes = await fetch('https://api.spotify.com/v1/me', {
          headers: { Authorization: `Bearer ${tokenData.access_token}` },
        });
        if (!meRes.ok) {
          throw new Error('Falha ao buscar perfil do usuário no Spotify.');
        }
        const me = (await meRes.json()) as {
          id?: string;
          display_name?: string;
          email?: string;
          product?: string;
          images?: Array<{ url?: string }>;
        };

        const profile: SpotifyUserProfile = {
          id: String(me.id || 'spotify_user'),
          displayName: String(me.display_name || me.id || 'Conta Spotify'),
          email: String(me.email || ''),
          product: String(me.product || 'free'),
          avatarUrl: String(me.images?.[0]?.url || ''),
        };

        const sessionId = crypto.randomBytes(24).toString('hex');
        spotifySessions.set(sessionId, {
          id: sessionId,
          accessToken: tokenData.access_token,
          refreshToken: tokenData.refresh_token || '',
          expiresAtMs:
            Date.now() + Math.max(60, Number(tokenData.expires_in || 3600)) * 1000,
          profile,
          createdAtMs: Date.now(),
        });

        const signedToken = signSessionId(sessionId);
        const isHttps = savedState.redirectUri.startsWith('https://');
        const cookieAttrs = [
          `${SPOTIFY_COOKIE_NAME}=${encodeURIComponent(signedToken)}`,
          'Path=/api/spotify',
          'HttpOnly',
          `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
          isHttps ? 'SameSite=None; Secure; Partitioned' : 'SameSite=Lax',
        ].join('; ');
        res.setHeader('Set-Cookie', cookieAttrs);

        res.status(200).send(
          renderOAuthCallbackHtml({
            ok: true,
            message: `Conectado como ${profile.displayName}. Esta janela será fechada automaticamente.`,
            payload: {
              type: 'SPOTIFY_OAUTH_SUCCESS',
              sessionToken: signedToken,
              profile,
            },
          })
        );
      } catch (err) {
        console.error('Spotify OAuth callback error:', err);
        res.status(500).send(
          renderOAuthCallbackHtml({
            ok: false,
            message: 'Erro inesperado ao concluir a conexão com o Spotify.',
            payload: {
              type: 'SPOTIFY_OAUTH_ERROR',
              error: 'Erro ao finalizar conexão com o Spotify.',
            },
          })
        );
      }
    }
  );

  app.post('/api/spotify/logout', (req: Request, res: Response) => {
    const { session, usedCookie } = extractSessionFromRequest(req);
    if (usedCookie && !verifyMutationOrigin(req, usedCookie)) {
      res.status(403).json({ error: 'Origem não autorizada.' });
      return;
    }
    if (session) {
      spotifySessions.delete(session.id);
    }
    res.setHeader(
      'Set-Cookie',
      `${SPOTIFY_COOKIE_NAME}=; Path=/api/spotify; HttpOnly; Max-Age=0`
    );
    res.json({ ok: true });
  });

  app.get('/api/spotify/sdk-token', async (req: Request, res: Response) => {
    const { session } = extractSessionFromRequest(req);
    if (!session) {
      res.status(401).json({ error: 'Conta Spotify não conectada.' });
      return;
    }
    const token = await ensureFreshAccessToken(session);
    if (!token) {
      spotifySessions.delete(session.id);
      res.status(401).json({ error: 'Sessão do Spotify expirada.' });
      return;
    }
    res.json({
      accessToken: token,
      expiresAtMs: session.expiresAtMs,
      product: session.profile.product,
    });
  });

  app.get('/api/spotify/library', async (req: Request, res: Response) => {
    const { session } = extractSessionFromRequest(req);
    if (!session) {
      res.status(401).json({ error: 'Conecte sua conta Spotify primeiro.' });
      return;
    }
    const token = await ensureFreshAccessToken(session);
    if (!token) {
      res.status(401).json({ error: 'Sessão do Spotify expirada.' });
      return;
    }

    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [plRes, savedRes, recentRes] = await Promise.all([
        fetch('https://api.spotify.com/v1/me/playlists?limit=24', { headers }),
        fetch('https://api.spotify.com/v1/me/tracks?limit=24', { headers }),
        fetch('https://api.spotify.com/v1/me/player/recently-played?limit=15', {
          headers,
        }),
      ]);

      const playlists: SpotifyPlaylistDto[] = [];
      if (plRes.ok) {
        const plJson = (await plRes.json()) as { items?: unknown[] };
        for (const item of plJson.items || []) {
          const mapped = mapSpotifyPlaylist(item);
          if (mapped) playlists.push(mapped);
        }
      }

      const likedTracks: SpotifyTrackDto[] = [];
      const seenIds = new Set<string>();
      if (savedRes.ok) {
        const savedJson = (await savedRes.json()) as {
          items?: Array<{ track?: unknown }>;
        };
        for (const entry of savedJson.items || []) {
          const mapped = mapSpotifyTrack(entry?.track);
          if (mapped && !seenIds.has(mapped.id)) {
            seenIds.add(mapped.id);
            likedTracks.push(mapped);
          }
        }
      }

      const recentTracks: SpotifyTrackDto[] = [];
      if (recentRes.ok) {
        const recentJson = (await recentRes.json()) as {
          items?: Array<{ track?: unknown }>;
        };
        for (const entry of recentJson.items || []) {
          const mapped = mapSpotifyTrack(entry?.track);
          if (mapped && !seenIds.has(mapped.id)) {
            seenIds.add(mapped.id);
            recentTracks.push(mapped);
          }
        }
      }

      res.json({
        profile: session.profile,
        playlists,
        likedTracks,
        recentTracks,
      });
    } catch (err) {
      console.error('Spotify library fetch error:', err);
      res.status(502).json({ error: 'Erro ao carregar sua biblioteca do Spotify.' });
    }
  });

  app.get(
    '/api/spotify/playlists/:playlistId/tracks',
    async (req: Request, res: Response) => {
      const playlistId = String(req.params.playlistId || '').trim();
      if (!SPOTIFY_ID_REGEX.test(playlistId)) {
        res.status(400).json({ error: 'ID de playlist inválido.' });
        return;
      }
      const { session } = extractSessionFromRequest(req);
      if (!session) {
        res.status(401).json({ error: 'Conecte sua conta Spotify primeiro.' });
        return;
      }
      const token = await ensureFreshAccessToken(session);
      if (!token) {
        res.status(401).json({ error: 'Sessão do Spotify expirada.' });
        return;
      }

      try {
        const tracksRes = await fetch(
          `https://api.spotify.com/v1/playlists/${playlistId}/tracks?limit=35`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (!tracksRes.ok) {
          res.status(tracksRes.status).json({
            error: 'Não foi possível carregar as músicas dessa playlist.',
          });
          return;
        }
        const json = (await tracksRes.json()) as {
          items?: Array<{ track?: unknown }>;
        };
        const tracks: SpotifyTrackDto[] = [];
        for (const entry of json.items || []) {
          const mapped = mapSpotifyTrack(entry?.track);
          if (mapped) tracks.push(mapped);
        }
        res.json({ tracks });
      } catch (err) {
        console.error('Spotify playlist tracks error:', err);
        res.status(502).json({ error: 'Erro ao buscar faixas da playlist.' });
      }
    }
  );

  app.get('/api/spotify/search', async (req: Request, res: Response) => {
    const q = String(req.query.q || '').trim().slice(0, 80);
    if (!q) {
      res.status(400).json({ error: 'Digite o nome de uma música ou artista.' });
      return;
    }
    const { session } = extractSessionFromRequest(req);
    if (!session) {
      res.status(401).json({ error: 'Conecte sua conta Spotify primeiro.' });
      return;
    }
    const token = await ensureFreshAccessToken(session);
    if (!token) {
      res.status(401).json({ error: 'Sessão do Spotify expirada.' });
      return;
    }

    try {
      const searchUrl = new URL('https://api.spotify.com/v1/search');
      searchUrl.searchParams.set('q', q);
      searchUrl.searchParams.set('type', 'track,playlist');
      searchUrl.searchParams.set('limit', '15');

      const searchRes = await fetch(searchUrl.toString(), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!searchRes.ok) {
        res.status(searchRes.status).json({ error: 'Falha na busca do Spotify.' });
        return;
      }
      const data = (await searchRes.json()) as {
        tracks?: { items?: unknown[] };
        playlists?: { items?: unknown[] };
      };
      const tracks = (data.tracks?.items || [])
        .map(mapSpotifyTrack)
        .filter((t): t is SpotifyTrackDto => Boolean(t));
      const playlists = (data.playlists?.items || [])
        .map(mapSpotifyPlaylist)
        .filter((p): p is SpotifyPlaylistDto => Boolean(p));

      res.json({ tracks, playlists });
    } catch (err) {
      console.error('Spotify search error:', err);
      res.status(502).json({ error: 'Erro ao pesquisar no Spotify.' });
    }
  });

  app.get('/api/spotify/player/state', async (req: Request, res: Response) => {
    const { session } = extractSessionFromRequest(req);
    if (!session) {
      res.status(401).json({ error: 'Conta Spotify não conectada.' });
      return;
    }
    const token = await ensureFreshAccessToken(session);
    if (!token) {
      res.status(401).json({ error: 'Sessão do Spotify expirada.' });
      return;
    }
    try {
      const playerRes = await fetch('https://api.spotify.com/v1/me/player', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (playerRes.status === 204) {
        res.json({ active: false, isPlaying: false });
        return;
      }
      if (!playerRes.ok) {
        res.json({ active: false, isPlaying: false });
        return;
      }
      const state = (await playerRes.json()) as {
        is_playing?: boolean;
        item?: unknown;
      };
      res.json({
        active: true,
        isPlaying: Boolean(state.is_playing),
        track: mapSpotifyTrack(state.item),
      });
    } catch {
      res.json({ active: false, isPlaying: false });
    }
  });

  app.put('/api/spotify/player/play', async (req: Request, res: Response) => {
    const { session, usedCookie } = extractSessionFromRequest(req);
    if (!session) {
      res.status(401).json({ error: 'Conecte sua conta Spotify primeiro.' });
      return;
    }
    if (!verifyMutationOrigin(req, usedCookie)) {
      res.status(403).json({ error: 'Origem não autorizada.' });
      return;
    }
    const token = await ensureFreshAccessToken(session);
    if (!token) {
      res.status(401).json({ error: 'Sessão do Spotify expirada.' });
      return;
    }

    const body = (req.body ?? {}) as {
      uri?: unknown;
      uris?: unknown;
      deviceId?: unknown;
    };
    const uri = typeof body.uri === 'string' ? body.uri.trim() : '';
    const deviceId =
      typeof body.deviceId === 'string' &&
      /^[a-zA-Z0-9_-]{8,80}$/.test(body.deviceId.trim())
        ? body.deviceId.trim()
        : '';

    const playPayload: Record<string, unknown> = {};
    if (uri) {
      const match = SPOTIFY_URI_REGEX.exec(uri);
      if (!match) {
        res.status(400).json({ error: 'URI do Spotify inválido.' });
        return;
      }
      if (match[1] === 'track' || match[1] === 'episode') {
        playPayload.uris = [uri];
      } else {
        playPayload.context_uri = uri;
      }
    } else if (Array.isArray(body.uris)) {
      const cleanUris = body.uris
        .filter(
          (u): u is string =>
            typeof u === 'string' && /^spotify:(track|episode):[A-Za-z0-9]{10,40}$/.test(u)
        )
        .slice(0, 20);
      if (cleanUris.length > 0) {
        playPayload.uris = cleanUris;
      }
    }

    const url = new URL('https://api.spotify.com/v1/me/player/play');
    if (deviceId) url.searchParams.set('device_id', deviceId);

    try {
      const playRes = await fetch(url.toString(), {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body:
          Object.keys(playPayload).length > 0
            ? JSON.stringify(playPayload)
            : undefined,
      });
      if (playRes.status === 204 || playRes.ok) {
        res.json({ ok: true });
        return;
      }
      if (playRes.status === 403) {
        res.status(200).json({
          ok: false,
          reason: 'premium_required',
          message:
            'Controle remoto completo requer Spotify Premium. Usando player integrado / prévia.',
        });
        return;
      }
      if (playRes.status === 404) {
        res.status(200).json({
          ok: false,
          reason: 'no_active_device',
          message:
            'Nenhum player Spotify ativo no momento. Abrindo player integrado.',
        });
        return;
      }
      res.status(200).json({
        ok: false,
        reason: 'spotify_api_error',
        message: 'Não foi possível iniciar via API remota; usando player integrado.',
      });
    } catch {
      res.status(200).json({
        ok: false,
        reason: 'network_error',
        message: 'Falha de comunicação ao iniciar faixa no Spotify.',
      });
    }
  });

  app.put('/api/spotify/player/pause', async (req: Request, res: Response) => {
    const { session, usedCookie } = extractSessionFromRequest(req);
    if (!session) {
      res.status(401).json({ error: 'Conta Spotify não conectada.' });
      return;
    }
    if (!verifyMutationOrigin(req, usedCookie)) {
      res.status(403).json({ error: 'Origem não autorizada.' });
      return;
    }
    const token = await ensureFreshAccessToken(session);
    if (!token) {
      res.status(401).json({ error: 'Sessão do Spotify expirada.' });
      return;
    }
    const deviceId =
      typeof req.body?.deviceId === 'string' &&
      /^[a-zA-Z0-9_-]{8,80}$/.test(req.body.deviceId.trim())
        ? req.body.deviceId.trim()
        : '';

    const url = new URL('https://api.spotify.com/v1/me/player/pause');
    if (deviceId) url.searchParams.set('device_id', deviceId);

    try {
      const pauseRes = await fetch(url.toString(), {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });
      res.json({ ok: pauseRes.ok || pauseRes.status === 204 });
    } catch {
      res.json({ ok: false });
    }
  });
}
