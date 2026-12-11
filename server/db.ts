import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type {
  AuditLog,
  Batch,
  Bracelet,
  CoAdminInvitation,
  FamilyMember,
  FamilyNotification,
  Profile,
  PublicProfileData,
  ScanLog,
  StoredPushSubscription,
  User,
} from '../src/types/domain.ts';
import { registerSessionSecretProvider } from './security.ts';

export interface ServerDatabase {
  users: User[];
  bracelets: Bracelet[];
  profiles: Profile[];
  familyMembers: FamilyMember[];
  invitations: CoAdminInvitation[];
  scanLogs: ScanLog[];
  notifications: FamilyNotification[];
  batches: Batch[];
  auditLogs: AuditLog[];
  pushSubscriptions: StoredPushSubscription[];
  vapidKeys?: { publicKey: string; privateKey: string; subject: string };
  maestroPasswordHash: string | null;
  sessionSecret?: string;
  productionCleaned?: boolean;
}

const KV_DB_KEY = 'pulseraqr:db:v1';

interface RemoteKvConfig {
  url: string;
  token: string;
}

function getRemoteKvConfig(): RemoteKvConfig | null {
  const url = (
    process.env.KV_REST_API_URL ||
    process.env.UPSTASH_REDIS_REST_URL ||
    ''
  )
    .trim()
    .replace(/\/+$/, '');
  const token = (
    process.env.KV_REST_API_TOKEN ||
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    ''
  ).trim();
  if (!url || !token) return null;
  return { url, token };
}

function isServerlessEnvironment(): boolean {
  return Boolean(
    process.env.VERCEL ||
      process.env.VERCEL_ENV ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.LAMBDA_TASK_ROOT
  );
}

function resolveDataDir(): { dir: string; isTmp: boolean } {
  const customDir = (process.env.PULSERAQR_DATA_DIR || '').trim();
  if (customDir) {
    return { dir: path.resolve(customDir), isTmp: false };
  }

  if (!isServerlessEnvironment()) {
    const localDir = path.resolve(process.cwd(), '.data');
    try {
      if (!fs.existsSync(localDir)) {
        fs.mkdirSync(localDir, { recursive: true });
      }
      fs.accessSync(localDir, fs.constants.W_OK);
      return { dir: localDir, isTmp: false };
    } catch {
      // Cae a carpeta temporal si el filesystem es de solo lectura
    }
  }

  const tmpDir = path.join(os.tmpdir(), 'pulseraqr-data');
  try {
    if (!fs.existsSync(tmpDir)) {
      fs.mkdirSync(tmpDir, { recursive: true });
    }
  } catch {
    // Silencioso; se maneja al escribir
  }
  return { dir: tmpDir, isTmp: true };
}

const RESOLVED_STORAGE = resolveDataDir();
const DATA_DIR = RESOLVED_STORAGE.dir;
const DB_FILE = path.resolve(DATA_DIR, 'pulseraqr-server.json');

export type StorageMode = 'kv-persistent' | 'local-disk' | 'ephemeral-tmp';

export function getStorageMode(): StorageMode {
  if (getRemoteKvConfig()) return 'kv-persistent';
  return RESOLVED_STORAGE.isTmp ? 'ephemeral-tmp' : 'local-disk';
}

function ensureSafeDbPath(): string {
  if (!DB_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Ruta de almacenamiento inválida.');
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  return DB_FILE;
}

function writeLocalDiskSafe(data: ServerDatabase): void {
  try {
    const filePath = ensureSafeDbPath();
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
  } catch {
    // No interrumpir ejecución si el disco local es de solo lectura
  }
}

function createSeedDatabase(): ServerDatabase {
  const users: User[] = [
    {
      id: 'usr_maestro_admin',
      nombre: 'Administrador Maestro',
      correo: 'maestro@pulseraqr.co',
      telefono: '+57 310 555 0199',
      rol: 'maestro',
      estado: 'activo',
      fechaCreacion: '2026-08-01T08:00:00.000Z',
      consentimientoAceptado: {
        fecha: '2026-08-01T08:00:00.000Z',
        version: 'v1.0-CO-2026',
      },
    },
  ];

  return {
    users,
    bracelets: [],
    profiles: [],
    familyMembers: [],
    invitations: [],
    scanLogs: [],
    notifications: [],
    batches: [],
    auditLogs: [],
    pushSubscriptions: [],
    maestroPasswordHash: null,
    productionCleaned: true,
  };
}

const DEMO_USER_IDS = new Set(['usr_fam_restrepo', 'usr_fam_morales']);
const DEMO_BATCH_IDS = new Set(['batch_01', 'batch_02']);
const DEMO_BRACELET_IDS = new Set([
  'brc_hernando',
  'brc_sofia',
  'brc_mateo',
  'brc_milo',
  'brc_sin_activar',
]);
const DEMO_PROFILE_IDS = new Set(['prof_hernando', 'prof_sofia', 'prof_mateo', 'prof_milo']);
const DEMO_MEMBER_IDS = new Set(['fm_1', 'fm_2', 'fm_3', 'fm_4']);
const DEMO_SCAN_IDS = new Set(['scan_01', 'scan_02']);
const DEMO_NOTIF_IDS = new Set(['notif_01', 'notif_02']);
const DEMO_AUDIT_IDS = new Set(['aud_01']);

function normalizeLoadedDatabase(parsed: Partial<ServerDatabase>): {
  db: ServerDatabase;
  migrated: boolean;
} {
  const seed = createSeedDatabase();
  const merged: ServerDatabase = {
    ...seed,
    ...parsed,
    pushSubscriptions: Array.isArray(parsed.pushSubscriptions) ? parsed.pushSubscriptions : [],
  };

  let migrated = false;
  if (!parsed.productionCleaned) {
    merged.users = merged.users.filter((u) => !DEMO_USER_IDS.has(u.id));
    merged.batches = merged.batches.filter((b) => !DEMO_BATCH_IDS.has(b.id));
    merged.bracelets = merged.bracelets.filter((b) => !DEMO_BRACELET_IDS.has(b.id));
    merged.profiles = merged.profiles.filter((p) => !DEMO_PROFILE_IDS.has(p.id));
    merged.familyMembers = merged.familyMembers.filter(
      (m) =>
        !DEMO_MEMBER_IDS.has(m.id) &&
        !DEMO_USER_IDS.has(m.userId) &&
        !DEMO_PROFILE_IDS.has(m.profileId)
    );
    merged.scanLogs = merged.scanLogs.filter(
      (s) => !DEMO_SCAN_IDS.has(s.id) && !DEMO_BRACELET_IDS.has(s.braceletId)
    );
    merged.notifications = merged.notifications.filter(
      (n) =>
        !DEMO_NOTIF_IDS.has(n.id) &&
        !DEMO_USER_IDS.has(n.userId) &&
        !DEMO_BRACELET_IDS.has(n.braceletId)
    );
    merged.auditLogs = merged.auditLogs.filter((a) => !DEMO_AUDIT_IDS.has(a.id));
    merged.pushSubscriptions = merged.pushSubscriptions.filter(
      (s) => !DEMO_USER_IDS.has(s.userId)
    );
    merged.productionCleaned = true;
    migrated = true;
  }

  return { db: merged, migrated };
}

function loadDbFromDisk(): ServerDatabase {
  try {
    const filePath = ensureSafeDbPath();
    if (!fs.existsSync(filePath)) {
      const seeded = createSeedDatabase();
      writeLocalDiskSafe(seeded);
      return seeded;
    }
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<ServerDatabase>;
    const { db, migrated } = normalizeLoadedDatabase(parsed);
    if (migrated) {
      writeLocalDiskSafe(db);
    }
    return db;
  } catch {
    const seeded = createSeedDatabase();
    writeLocalDiskSafe(seeded);
    return seeded;
  }
}

let dbCache: ServerDatabase = loadDbFromDisk();
let pendingRemoteWrite: Promise<void> = Promise.resolve();

async function readRemoteKv(kv: RemoteKvConfig): Promise<string | null | undefined> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(kv.url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${kv.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(['GET', KV_DB_KEY]),
      signal: controller.signal,
    });
    if (!res.ok) return undefined;
    const json = (await res.json()) as { result?: unknown };
    if (json.result === null) return null;
    if (typeof json.result === 'string') return json.result;
    if (json.result && typeof json.result === 'object') {
      return JSON.stringify(json.result);
    }
    return null;
  } catch {
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}

async function writeRemoteKv(kv: RemoteKvConfig, data: ServerDatabase): Promise<void> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    await fetch(kv.url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${kv.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(['SET', KV_DB_KEY, JSON.stringify(data)]),
      signal: controller.signal,
    });
  } catch {
    // Evitar caída de petición si hay fallo transitorio de red hacia KV
  } finally {
    clearTimeout(timer);
  }
}

export async function syncDbForRequest(): Promise<void> {
  const kv = getRemoteKvConfig();
  if (!kv) return;

  await pendingRemoteWrite;
  const raw = await readRemoteKv(kv);
  if (raw === undefined) {
    return;
  }
  if (raw === null) {
    if (!dbCache.sessionSecret) {
      dbCache = {
        ...dbCache,
        sessionSecret: crypto.randomBytes(32).toString('hex'),
      };
    }
    await writeRemoteKv(kv, dbCache);
    writeLocalDiskSafe(dbCache);
    return;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<ServerDatabase>;
    const { db, migrated } = normalizeLoadedDatabase(parsed);
    if (!db.sessionSecret) {
      db.sessionSecret = crypto.randomBytes(32).toString('hex');
      dbCache = db;
      await writeRemoteKv(kv, db);
    } else {
      dbCache = db;
      if (migrated) {
        await writeRemoteKv(kv, db);
      }
    }
    writeLocalDiskSafe(dbCache);
  } catch {
    // Mantener caché actual si el JSON remoto estuviera corrupto
  }
}

export async function flushRemoteDb(): Promise<void> {
  await pendingRemoteWrite;
}

export function getDb(): ServerDatabase {
  return dbCache;
}

export function saveDb(next: ServerDatabase): ServerDatabase {
  dbCache = next;
  writeLocalDiskSafe(next);
  const kv = getRemoteKvConfig();
  if (kv) {
    pendingRemoteWrite = pendingRemoteWrite
      .catch(() => undefined)
      .then(() => writeRemoteKv(kv, next));
  }
  return dbCache;
}

registerSessionSecretProvider(() => {
  if (dbCache.sessionSecret && dbCache.sessionSecret.length >= 16) {
    return dbCache.sessionSecret;
  }
  const generated = crypto.randomBytes(32).toString('hex');
  saveDb({
    ...dbCache,
    sessionSecret: generated,
  });
  return generated;
});

export function sanitizeUserForResponse(user: User): Omit<User, 'passwordHash'> {
  const { passwordHash: _omit, ...safe } = user;
  return safe;
}

export function calculateAgeFromBirthDate(birthDateIso: string): number | undefined {
  if (!birthDateIso) return undefined;
  const birth = new Date(`${birthDateIso}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return undefined;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age >= 0 ? age : undefined;
}

export function buildPublicProfileProjection(profile: Profile): PublicProfileData {
  const v = profile.visibilidad;
  const isPet = profile.tipoPerfil === 'mascota';
  const publicData: PublicProfileData = {
    tipoPerfil: profile.tipoPerfil || 'persona',
    contactos: v.contactos
      ? [...profile.contactos].sort((a, b) => a.prioridad - b.prioridad)
      : [],
    modoPerdido: Boolean(profile.modoPerdido),
  };

  if (v.nombreCompleto && profile.nombreCompleto) {
    publicData.nombreCompleto = profile.nombreCompleto;
  }
  if (v.apodo && profile.apodo) {
    publicData.apodo = profile.apodo;
  }
  if (v.foto) {
    publicData.avatarPreset = profile.avatarPreset;
    if (profile.fotoUrl) {
      publicData.fotoUrl = profile.fotoUrl;
    }
  }
  if (isPet && v.especieRaza !== false) {
    if (profile.especieMascota) {
      publicData.especieMascota = profile.especieMascota;
    }
    if (profile.razaColor) {
      publicData.razaColor = profile.razaColor;
    }
  }
  if (v.fechaNacimiento) {
    const edad = calculateAgeFromBirthDate(profile.fechaNacimiento);
    if (edad !== undefined) {
      publicData.edad = edad;
    }
  }
  if (v.ciudad && profile.ciudad) {
    publicData.ciudad = profile.ciudad;
  }
  if (v.tipoSangre && profile.tipoSangre) {
    publicData.tipoSangre = profile.tipoSangre;
  }
  if (v.alergias && profile.alergias) {
    publicData.alergias = profile.alergias;
  }
  if (v.medicamentos && profile.medicamentos) {
    publicData.medicamentos = profile.medicamentos;
  }
  if (v.condiciones) {
    if (profile.condicionesSeleccionadas.length > 0) {
      publicData.condiciones = [...profile.condicionesSeleccionadas];
    }
    if (profile.condicionTextoLibre) {
      publicData.condicionTextoLibre = profile.condicionTextoLibre;
    }
  }
  if (v.epsSeguro && profile.epsSeguro) {
    publicData.epsSeguro = profile.epsSeguro;
  }
  if (v.instruccionesAyuda && profile.instruccionesAyuda) {
    publicData.instruccionesAyuda = profile.instruccionesAyuda;
  }
  if (v.notasImportantes && profile.notasImportantes) {
    publicData.notasImportantes = profile.notasImportantes;
  }
  if (profile.modoPerdido) {
    publicData.mensajePerdido =
      profile.mensajePerdido?.trim() ||
      (isPet
        ? 'Estoy perdido, por favor llama a mi familia humana'
        : 'Estoy perdido, por favor llama a mi familia');
  }

  return publicData;
}
