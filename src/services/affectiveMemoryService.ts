import { isUnsafeTopicForMinorClient } from '../data/minorSafety';
import type {
  AffectiveMemoryActivityCounts,
  AffectiveMemoryContext,
  AffectiveMemoryProfile,
  HouseRoomId,
  PlayTimePreference,
} from '../types';

const STORAGE_PREFIX = 'miau_affective_memory_v1_';
const MAX_TOPICS = 8;
const MAX_MILESTONES = 10;

const VALID_ROOMS: readonly HouseRoomId[] = [
  'living',
  'kitchen',
  'bathroom',
  'bedroom',
  'playroom',
];

const TOPIC_KEYWORDS: Array<{ topic: string; pattern: RegExp }> = [
  { topic: 'dinossauros', pattern: /\b(?:dinossaur[a-z]*|dino[a-z]*|t-?rex|jurassic[a-z]*)\b/i },
  { topic: 'espaço e planetas', pattern: /\b(?:espac[a-z]*|planeta[a-z]*|astronaut[a-z]*|foguete[a-z]*|lua|estrela[a-z]*|galaxia[a-z]*)\b/i },
  { topic: 'animais', pattern: /\b(?:cachorr[a-z]*|gatinh[a-z]*|gatos?|animal|animais|passar[a-z]*|peixe[a-z]*|bichinh[a-z]*|zoo[a-z]*|floresta[a-z]*)\b/i },
  { topic: 'música', pattern: /\b(?:musica[a-z]*|cantar|violao|piano|canc[a-z]*|dancar|banda[a-z]*)\b/i },
  { topic: 'desenho e arte', pattern: /\b(?:desenh[a-z]*|pintar|pintura[a-z]*|colorir|arte[a-z]*|tinta[a-z]*|lapis)\b/i },
  { topic: 'matemática e números', pattern: /\b(?:matemat[a-z]*|tabuada|conta[a-z]*|somar|subtrair|frac[a-z]*|numero[a-z]*)\b/i },
  { topic: 'leitura e histórias', pattern: /\b(?:ler|leitura|livro[a-z]*|historia[a-z]*|alfabeto|vogais|silaba[a-z]*|escrever)\b/i },
  { topic: 'esportes', pattern: /\b(?:futebol|basquete|natacao|bicicleta|correr|esporte[a-z]*|bola)\b/i },
  { topic: 'culinária', pattern: /\b(?:cozinhar|bolo|receita[a-z]*|fruta[a-z]*|salmao|pizza|sorvete|lanche[a-z]*)\b/i },
  { topic: 'natureza e plantas', pattern: /\b(?:natureza|arvore[a-z]*|flor[a-z]*|jardim|bioma[a-z]*|praia[a-z]*|mar|chuva)\b/i },
  { topic: 'magia e fantasia', pattern: /\b(?:magia[a-z]*|magico[a-z]*|mago[a-z]*|brux[a-z]*|varinha[a-z]*|fada[a-z]*|drag[a-z]*|castelo[a-z]*|hogwarts)\b/i },
  { topic: 'super-heróis', pattern: /\b(?:heroi[a-z]*|heroina[a-z]*|superpoder[a-z]*|capa|quadrinhos)\b/i },
  { topic: 'jogos e robôs', pattern: /\b(?:robo[a-z]*|videogame[a-z]*|labirinto[a-z]*|quebra-cabeca|minecraft|cyber[a-z]*)\b/i },
];

function stripControlChars(raw: string): string {
  return String(raw || '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>`{}\[\]]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeForMatch(raw: string): string {
  return stripControlChars(raw)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function sanitizeMemoryPhrase(
  raw: string,
  maxLen: number,
  applyMinorSafety = true
): string {
  const cleaned = stripControlChars(raw).slice(0, maxLen).trim();
  if (!cleaned) return '';
  if (applyMinorSafety && isUnsafeTopicForMinorClient(cleaned)) {
    return '';
  }
  return cleaned;
}

export function createEmptyAffectiveMemory(
  ownerId = 'guest'
): AffectiveMemoryProfile {
  return {
    ownerId: ownerId || 'guest',
    favoriteTopics: [],
    recentMilestones: [],
    playTimePreference: 'any',
    activityCounts: {
      morning: 0,
      afternoon: 0,
      night: 0,
    },
    preferredRoom: 'living',
    lastConversationSummary: '',
    updatedAtMs: 0,
  };
}

export function computePlayTimePreference(
  counts: AffectiveMemoryActivityCounts
): PlayTimePreference {
  const total = counts.morning + counts.afternoon + counts.night;
  if (total < 2) return 'any';
  if (counts.night >= counts.morning && counts.night >= counts.afternoon) {
    return counts.night >= 2 ? 'night' : 'any';
  }
  if (counts.morning >= counts.afternoon && counts.morning >= counts.night) {
    return counts.morning >= 2 ? 'morning' : 'any';
  }
  if (counts.afternoon >= counts.morning && counts.afternoon >= counts.night) {
    return counts.afternoon >= 2 ? 'afternoon' : 'any';
  }
  return 'any';
}

export function normalizeAffectiveMemory(
  ownerId: string,
  raw?: Partial<AffectiveMemoryProfile> | null
): AffectiveMemoryProfile {
  const base = createEmptyAffectiveMemory(ownerId);
  if (!raw || typeof raw !== 'object') return base;

  const seenTopics = new Set<string>();
  const favoriteTopics: string[] = [];
  if (Array.isArray(raw.favoriteTopics)) {
    for (const t of raw.favoriteTopics) {
      if (typeof t !== 'string') continue;
      const clean = sanitizeMemoryPhrase(t, 48, true);
      if (!clean) continue;
      const key = clean.toLowerCase();
      if (seenTopics.has(key)) continue;
      seenTopics.add(key);
      favoriteTopics.push(clean);
      if (favoriteTopics.length >= MAX_TOPICS) break;
    }
  }

  const seenMilestones = new Set<string>();
  const recentMilestones: string[] = [];
  if (Array.isArray(raw.recentMilestones)) {
    for (const m of raw.recentMilestones) {
      if (typeof m !== 'string') continue;
      const clean = sanitizeMemoryPhrase(m, 90, true);
      if (!clean) continue;
      const key = clean.toLowerCase();
      if (seenMilestones.has(key)) continue;
      seenMilestones.add(key);
      recentMilestones.push(clean);
      if (recentMilestones.length >= MAX_MILESTONES) break;
    }
  }

  const rawCounts = raw.activityCounts;
  const activityCounts: AffectiveMemoryActivityCounts = {
    morning: Math.max(
      0,
      Math.min(100_000, Math.round(Number(rawCounts?.morning ?? 0) || 0))
    ),
    afternoon: Math.max(
      0,
      Math.min(100_000, Math.round(Number(rawCounts?.afternoon ?? 0) || 0))
    ),
    night: Math.max(
      0,
      Math.min(100_000, Math.round(Number(rawCounts?.night ?? 0) || 0))
    ),
  };

  const rawPref = raw.playTimePreference;
  const playTimePreference: PlayTimePreference =
    rawPref === 'morning' ||
    rawPref === 'afternoon' ||
    rawPref === 'night' ||
    rawPref === 'any'
      ? rawPref
      : computePlayTimePreference(activityCounts);

  const preferredRoom: HouseRoomId =
    raw.preferredRoom && VALID_ROOMS.includes(raw.preferredRoom)
      ? raw.preferredRoom
      : 'living';

  const lastConversationSummary =
    typeof raw.lastConversationSummary === 'string'
      ? sanitizeMemoryPhrase(raw.lastConversationSummary, 180, true)
      : '';

  return {
    ownerId: ownerId || 'guest',
    favoriteTopics,
    recentMilestones,
    playTimePreference,
    activityCounts,
    preferredRoom,
    lastConversationSummary,
    updatedAtMs:
      typeof raw.updatedAtMs === 'number' && Number.isFinite(raw.updatedAtMs)
        ? Math.max(0, Math.round(raw.updatedAtMs))
        : 0,
  };
}

export function extractSafeTopicsFromText(
  text: string,
  applyMinorSafety = true
): string[] {
  const safeText = sanitizeMemoryPhrase(text, 300, applyMinorSafety);
  if (!safeText) return [];

  const found: string[] = [];
  const seen = new Set<string>();
  const norm = normalizeForMatch(safeText);

  for (const entry of TOPIC_KEYWORDS) {
    if (entry.pattern.test(norm) && !seen.has(entry.topic)) {
      seen.add(entry.topic);
      found.push(entry.topic);
    }
  }

  // Also capture explicit preferences like "eu gosto de X", "adoro X", "amo X"
  const explicitRegex =
    /\b(?:eu\s+)?(?:gosto\s+muito\s+de|gosto\s+de|adoro|amo|curto|meu\s+(?:assunto|tema|animal|bicho|jogo)\s+favorit[oa]\s+[eé])\s+([a-zA-ZÀ-ÿ0-9\s-]{3,32})/gi;
  let match: RegExpExecArray | null = null;
  while ((match = explicitRegex.exec(safeText)) !== null) {
    const candidate = sanitizeMemoryPhrase(
      match[1].replace(/[,.!?;:].*$/, ''),
      36,
      applyMinorSafety
    );
    if (!candidate || candidate.length < 3) continue;
    const stopWords = new Set(['voce', 'miau', 'isso', 'disso', 'tudo', 'muito', 'aqui']);
    if (stopWords.has(candidate.toLowerCase())) continue;
    if (!seen.has(candidate.toLowerCase())) {
      seen.add(candidate.toLowerCase());
      found.push(candidate.toLowerCase());
    }
    if (found.length >= 4) break;
  }

  return found.slice(0, 4);
}

export function loadAffectiveMemoryLocal(
  ownerId: string
): AffectiveMemoryProfile {
  const id = ownerId || 'guest';
  try {
    if (typeof localStorage === 'undefined') {
      return createEmptyAffectiveMemory(id);
    }
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${id}`);
    if (!raw) return createEmptyAffectiveMemory(id);
    return normalizeAffectiveMemory(id, JSON.parse(raw) as AffectiveMemoryProfile);
  } catch {
    return createEmptyAffectiveMemory(id);
  }
}

export function saveAffectiveMemoryLocal(
  memory: AffectiveMemoryProfile
): AffectiveMemoryProfile {
  const norm = normalizeAffectiveMemory(memory.ownerId, memory);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(
        `${STORAGE_PREFIX}${norm.ownerId}`,
        JSON.stringify(norm)
      );
    }
  } catch {
    // Ignore storage quota errors
  }
  return norm;
}

export function clearAffectiveMemoryLocal(ownerId: string): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(`${STORAGE_PREFIX}${ownerId || 'guest'}`);
    }
  } catch {
    // Ignore
  }
}

export function mergeAffectiveMemories(
  local: AffectiveMemoryProfile,
  cloud: AffectiveMemoryProfile | null
): AffectiveMemoryProfile {
  if (!cloud) return normalizeAffectiveMemory(local.ownerId, local);

  const ownerId = cloud.ownerId || local.ownerId;
  const preferCloud = (cloud.updatedAtMs || 0) >= (local.updatedAtMs || 0);
  const primary = preferCloud ? cloud : local;
  const secondary = preferCloud ? local : cloud;

  const mergedTopics = Array.from(
    new Set([...primary.favoriteTopics, ...secondary.favoriteTopics])
  ).slice(0, MAX_TOPICS);

  const mergedMilestones = Array.from(
    new Set([...primary.recentMilestones, ...secondary.recentMilestones])
  ).slice(0, MAX_MILESTONES);

  const activityCounts: AffectiveMemoryActivityCounts = {
    morning: Math.max(local.activityCounts.morning, cloud.activityCounts.morning),
    afternoon: Math.max(
      local.activityCounts.afternoon,
      cloud.activityCounts.afternoon
    ),
    night: Math.max(local.activityCounts.night, cloud.activityCounts.night),
  };

  return normalizeAffectiveMemory(ownerId, {
    ownerId,
    favoriteTopics: mergedTopics,
    recentMilestones: mergedMilestones,
    playTimePreference: computePlayTimePreference(activityCounts),
    activityCounts,
    preferredRoom: primary.preferredRoom || secondary.preferredRoom,
    lastConversationSummary:
      primary.lastConversationSummary || secondary.lastConversationSummary,
    updatedAtMs: Math.max(local.updatedAtMs || 0, cloud.updatedAtMs || 0),
  });
}

export function recordMemoryChatMessage(
  current: AffectiveMemoryProfile,
  userMessage: string,
  applyMinorSafety = true,
  nowMs = Date.now()
): { memory: AffectiveMemoryProfile; changed: boolean } {
  const safeUserMsg = sanitizeMemoryPhrase(userMessage, 180, applyMinorSafety);
  if (!safeUserMsg) {
    return { memory: current, changed: false };
  }

  const extracted = extractSafeTopicsFromText(safeUserMsg, applyMinorSafety);
  const nextTopics = [...current.favoriteTopics];
  for (const topic of extracted) {
    const idx = nextTopics.findIndex(
      (t) => t.toLowerCase() === topic.toLowerCase()
    );
    if (idx >= 0) {
      nextTopics.splice(idx, 1);
    }
    nextTopics.unshift(topic);
  }
  const boundedTopics = nextTopics.slice(0, MAX_TOPICS);

  const summary =
    safeUserMsg.length > 140
      ? `${safeUserMsg.slice(0, 137)}...`
      : safeUserMsg;

  const updated = normalizeAffectiveMemory(current.ownerId, {
    ...current,
    favoriteTopics: boundedTopics,
    lastConversationSummary: summary,
    updatedAtMs: nowMs,
  });

  saveAffectiveMemoryLocal(updated);
  return { memory: updated, changed: true };
}

export function recordMemoryMilestone(
  current: AffectiveMemoryProfile,
  milestoneLabel: string,
  applyMinorSafety = true,
  nowMs = Date.now()
): { memory: AffectiveMemoryProfile; changed: boolean } {
  const safeMilestone = sanitizeMemoryPhrase(
    milestoneLabel,
    90,
    applyMinorSafety
  );
  if (!safeMilestone) {
    return { memory: current, changed: false };
  }

  const filtered = current.recentMilestones.filter(
    (m) => m.toLowerCase() !== safeMilestone.toLowerCase()
  );
  const nextMilestones = [safeMilestone, ...filtered].slice(0, MAX_MILESTONES);

  const updated = normalizeAffectiveMemory(current.ownerId, {
    ...current,
    recentMilestones: nextMilestones,
    updatedAtMs: nowMs,
  });

  saveAffectiveMemoryLocal(updated);
  return { memory: updated, changed: true };
}

export function recordMemoryActivityTime(
  current: AffectiveMemoryProfile,
  date = new Date(),
  roomId?: HouseRoomId
): { memory: AffectiveMemoryProfile; changed: boolean } {
  const hour = date.getHours();
  const bucket: keyof AffectiveMemoryActivityCounts =
    hour >= 5 && hour < 12
      ? 'morning'
      : hour >= 12 && hour < 18
        ? 'afternoon'
        : 'night';

  const nextCounts: AffectiveMemoryActivityCounts = {
    ...current.activityCounts,
    [bucket]: Math.min(100_000, current.activityCounts[bucket] + 1),
  };

  const nextRoom =
    roomId && VALID_ROOMS.includes(roomId) ? roomId : current.preferredRoom;

  const updated = normalizeAffectiveMemory(current.ownerId, {
    ...current,
    activityCounts: nextCounts,
    playTimePreference: computePlayTimePreference(nextCounts),
    preferredRoom: nextRoom,
    updatedAtMs: date.getTime(),
  });

  saveAffectiveMemoryLocal(updated);
  return { memory: updated, changed: true };
}

const ROOM_LABELS_PT: Record<HouseRoomId, string> = {
  living: 'Sala de Estar',
  kitchen: 'Cozinha',
  bathroom: 'Banheiro',
  bedroom: 'Quarto',
  playroom: 'Sala de Brincar',
};

const PLAYTIME_LABELS_PT: Record<PlayTimePreference, string> = {
  morning: 'prefere brincar de manhã',
  afternoon: 'prefere brincar à tarde',
  night: 'prefere brincar de noite',
  any: '',
};

export function buildAffectiveMemoryContext(
  memory: AffectiveMemoryProfile,
  applyMinorSafety = true
): AffectiveMemoryContext {
  return {
    favoriteTopics: memory.favoriteTopics
      .map((t) => sanitizeMemoryPhrase(t, 48, applyMinorSafety))
      .filter(Boolean)
      .slice(0, 5),
    recentMilestones: memory.recentMilestones
      .map((m) => sanitizeMemoryPhrase(m, 90, applyMinorSafety))
      .filter(Boolean)
      .slice(0, 4),
    playTimePreference: memory.playTimePreference,
    preferredRoom: memory.preferredRoom,
    lastConversationSummary: sanitizeMemoryPhrase(
      memory.lastConversationSummary,
      140,
      applyMinorSafety
    ),
  };
}

export function formatAffectiveMemorySummary(
  memory: AffectiveMemoryProfile | AffectiveMemoryContext,
  applyMinorSafety = true
): string {
  const parts: string[] = [];
  const topics = (memory.favoriteTopics || [])
    .map((t) => sanitizeMemoryPhrase(t, 48, applyMinorSafety))
    .filter(Boolean)
    .slice(0, 4);
  if (topics.length > 0) {
    parts.push(`gosta de ${topics.join(', ')}`);
  }

  const milestones = (memory.recentMilestones || [])
    .map((m) => sanitizeMemoryPhrase(m, 90, applyMinorSafety))
    .filter(Boolean)
    .slice(0, 3);
  if (milestones.length > 0) {
    parts.push(`conquistas recentes: ${milestones.join('; ')}`);
  }

  const timeHint = PLAYTIME_LABELS_PT[memory.playTimePreference || 'any'];
  if (timeHint) {
    parts.push(timeHint);
  }

  if (memory.preferredRoom && memory.preferredRoom !== 'living') {
    parts.push(`cômodo favorito: ${ROOM_LABELS_PT[memory.preferredRoom]}`);
  }

  return parts.join(' • ').slice(0, 260);
}
