import fs from 'node:fs';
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
  seedMigratedMilo?: boolean;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.resolve(DATA_DIR, 'pulseraqr-server.json');

function ensureSafeDbPath(): string {
  if (!DB_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Ruta de almacenamiento inválida.');
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  return DB_FILE;
}

function createSeedDatabase(): ServerDatabase {
  const users: User[] = [
    {
      id: 'usr_fam_restrepo',
      nombre: 'Carolina Gómez de Restrepo',
      correo: 'carolina.restrepo@ejemplo.co',
      telefono: '+57 300 412 8890',
      rol: 'familia',
      estado: 'activo',
      fechaCreacion: '2026-09-12T14:20:00.000Z',
      consentimientoAceptado: {
        fecha: '2026-09-12T14:20:00.000Z',
        version: 'v1.0-CO-2026',
      },
      notificationPreferences: {
        pushEnabled: true,
        emailAvisos: 'carolina.restrepo@ejemplo.co',
        whatsappAvisos: '+57 300 412 8890',
      },
    },
    {
      id: 'usr_fam_morales',
      nombre: 'Andrés Morales Herrera',
      correo: 'andres.morales@ejemplo.co',
      telefono: '+57 315 789 2214',
      rol: 'familia',
      estado: 'activo',
      fechaCreacion: '2026-10-03T09:15:00.000Z',
      consentimientoAceptado: {
        fecha: '2026-10-03T09:15:00.000Z',
        version: 'v1.0-CO-2026',
      },
      notificationPreferences: {
        pushEnabled: true,
        emailAvisos: 'andres.morales@ejemplo.co',
        whatsappAvisos: '+57 315 789 2214',
      },
    },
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

  const batches: Batch[] = [
    {
      id: 'batch_01',
      nombre: 'Lote Medellín Septiembre 2026',
      cantidad: 2,
      fecha: '2026-09-01T10:00:00.000Z',
      creadoPor: 'usr_maestro_admin',
    },
    {
      id: 'batch_02',
      nombre: 'Lote Bogotá Octubre 2026',
      cantidad: 2,
      fecha: '2026-10-01T10:00:00.000Z',
      creadoPor: 'usr_maestro_admin',
    },
  ];

  const bracelets: Bracelet[] = [
    {
      id: 'brc_hernando',
      codigoPublico: 'q9Kp3mXv8R2nLz7W',
      lote: 'Lote Medellín Septiembre 2026',
      estado: 'activa',
      ownerId: 'usr_fam_restrepo',
      fechaActivacion: '2026-09-12T14:35:00.000Z',
    },
    {
      id: 'brc_sofia',
      codigoPublico: 't4Yh8Nb6Vc1Mp5Qx',
      lote: 'Lote Medellín Septiembre 2026',
      estado: 'activa',
      ownerId: 'usr_fam_restrepo',
      fechaActivacion: '2026-09-14T11:10:00.000Z',
    },
    {
      id: 'brc_mateo',
      codigoPublico: 'k7Jm2Fs9Wd4Rz8Lp',
      lote: 'Lote Bogotá Octubre 2026',
      estado: 'activa',
      ownerId: 'usr_fam_morales',
      fechaActivacion: '2026-10-03T09:30:00.000Z',
    },
    {
      id: 'brc_milo',
      codigoPublico: 'p5Rm8Kx2Lq9Vt4Nz',
      lote: 'Lote Bogotá Octubre 2026',
      estado: 'activa',
      ownerId: 'usr_fam_morales',
      fechaActivacion: '2026-10-05T15:20:00.000Z',
    },
    {
      id: 'brc_sin_activar',
      codigoPublico: 'v6Cx9Zt3Bn8Hq2Km',
      lote: 'Lote Bogotá Octubre 2026',
      estado: 'sin_activar',
      ownerId: null,
      fechaActivacion: null,
    },
  ];

  const profiles: Profile[] = [
    {
      id: 'prof_hernando',
      braceletId: 'brc_hernando',
      nombreCompleto: 'Hernando Restrepo Valencia',
      apodo: 'Abuelo Nando',
      avatarPreset: 'abuelo',
      fechaNacimiento: '1948-04-19',
      ciudad: 'Medellín, Antioquia',
      tipoSangre: 'O+',
      alergias: 'Alérgico a la sulfa',
      medicamentos: 'Donepezilo 10 mg (noche) · Losartán 50 mg (mañana)',
      condicionesSeleccionadas: ['Alzheimer o pérdida de memoria'],
      condicionTextoLibre: 'Puede desorientarse si sale solo del barrio Laureles.',
      epsSeguro: 'Sura EPS',
      instruccionesAyuda:
        'Háblale con voz suave y tranquila, llámalo "Don Nando". No lo contradigas si está confundido; invítalo a sentarse en un lugar iluminado mientras llamas a Carolina.',
      notasImportantes: 'Le gusta escuchar bambucos; mencionar a su nieta Sofía lo calma rápido.',
      contactos: [
        {
          id: 'cnt_h1',
          nombre: 'Carolina Gómez',
          parentesco: 'Hija (cuidadora principal)',
          telefono: '3004128890',
          whatsapp: '573004128890',
          prioridad: 1,
        },
        {
          id: 'cnt_h2',
          nombre: 'Julián Restrepo',
          parentesco: 'Hijo',
          telefono: '3116549032',
          whatsapp: '573116549032',
          prioridad: 2,
        },
      ],
      direccionResidencia: 'Circular 74B #39-18, Laureles, Medellín',
      numeroDocumento: 'CC 8.245.910',
      informacionAdicional: 'Llave de repuesto en portería del edificio.',
      visibilidad: {
        nombreCompleto: true,
        apodo: true,
        foto: true,
        especieRaza: true,
        fechaNacimiento: true,
        ciudad: true,
        tipoSangre: true,
        alergias: true,
        medicamentos: false,
        condiciones: true,
        epsSeguro: true,
        instruccionesAyuda: true,
        notasImportantes: true,
        contactos: true,
        direccionResidencia: false,
        numeroDocumento: false,
        informacionAdicional: false,
      },
      modoPerdido: false,
      mensajePerdido: '',
    },
    {
      id: 'prof_sofia',
      braceletId: 'brc_sofia',
      nombreCompleto: 'Sofía Restrepo Gómez',
      apodo: 'Sofi',
      avatarPreset: 'nina',
      fechaNacimiento: '2019-07-08',
      ciudad: 'Medellín, Antioquia',
      tipoSangre: 'A+',
      alergias: 'Ninguna conocida',
      medicamentos: 'No toma medicamentos diarios',
      condicionesSeleccionadas: ['Autismo'],
      condicionTextoLibre: 'Sensibilidad auditiva a ruidos fuertes o multitudes.',
      epsSeguro: 'Sura EPS',
      instruccionesAyuda:
        'No la tomes del brazo de golpe. Agáchate a su altura, háblale despacio y muéstrale un lugar tranquilo sin sirenas ni bocinas. Responde bien si le muestras la foto de su mamá.',
      notasImportantes: 'Puede no responder con palabras cuando está asustada.',
      contactos: [
        {
          id: 'cnt_s1',
          nombre: 'Carolina Gómez',
          parentesco: 'Mamá',
          telefono: '3004128890',
          whatsapp: '573004128890',
          prioridad: 1,
        },
        {
          id: 'cnt_s2',
          nombre: 'Julián Restrepo',
          parentesco: 'Papá',
          telefono: '3116549032',
          whatsapp: '573116549032',
          prioridad: 2,
        },
      ],
      direccionResidencia: 'Circular 74B #39-18, Laureles, Medellín',
      numeroDocumento: 'TI 1.036.442.819',
      informacionAdicional: 'Colegio Campestre El Poblado, ruta 4.',
      visibilidad: {
        nombreCompleto: true,
        apodo: true,
        foto: true,
        especieRaza: true,
        fechaNacimiento: true,
        ciudad: true,
        tipoSangre: true,
        alergias: false,
        medicamentos: false,
        condiciones: true,
        epsSeguro: false,
        instruccionesAyuda: true,
        notasImportantes: true,
        contactos: true,
        direccionResidencia: false,
        numeroDocumento: false,
        informacionAdicional: false,
      },
      modoPerdido: true,
      mensajePerdido:
        'Estoy perdida cerca del Parque Lleras. Por favor quédate conmigo en un sitio tranquilo y llama de inmediato a mi mamá o a mi papá.',
    },
    {
      id: 'prof_mateo',
      braceletId: 'brc_mateo',
      nombreCompleto: 'Mateo Morales Herrera',
      apodo: 'Mateo',
      avatarPreset: 'deportista',
      fechaNacimiento: '1994-11-23',
      ciudad: 'Bogotá, D.C.',
      tipoSangre: 'O-',
      alergias: 'Penicilina y derivados (reacción severa)',
      medicamentos: 'Ninguno',
      condicionesSeleccionadas: [],
      condicionTextoLibre: 'Ciclista aficionado en salidas por vía a La Calera.',
      epsSeguro: 'Sanitas EPS + Póliza Colsanitas',
      instruccionesAyuda:
        'En caso de caída en bicicleta, no retirar el casco salvo riesgo inminente y contactar a mi esposa o hermano de inmediato.',
      notasImportantes: 'Donante de sangre O-.',
      contactos: [
        {
          id: 'cnt_m1',
          nombre: 'Laura Pineda',
          parentesco: 'Esposa',
          telefono: '3182904411',
          whatsapp: '573182904411',
          prioridad: 1,
        },
        {
          id: 'cnt_m2',
          nombre: 'Andrés Morales',
          parentesco: 'Hermano',
          telefono: '3157892214',
          whatsapp: '573157892214',
          prioridad: 2,
        },
      ],
      direccionResidencia: 'Calle 116 #18-42, Usaquén, Bogotá',
      numeroDocumento: 'CC 1.020.781.334',
      informacionAdicional: 'Grupo de ciclismo Ruta Norte.',
      visibilidad: {
        nombreCompleto: true,
        apodo: false,
        foto: true,
        especieRaza: true,
        fechaNacimiento: true,
        ciudad: true,
        tipoSangre: true,
        alergias: true,
        medicamentos: false,
        condiciones: true,
        epsSeguro: true,
        instruccionesAyuda: true,
        notasImportantes: false,
        contactos: true,
        direccionResidencia: false,
        numeroDocumento: false,
        informacionAdicional: false,
      },
      modoPerdido: false,
      mensajePerdido: '',
    },
    {
      id: 'prof_milo',
      braceletId: 'brc_milo',
      tipoPerfil: 'mascota',
      especieMascota: 'Perro',
      razaColor: 'Criollo mediano · Pelaje dorado y pechera turquesa',
      nombreCompleto: 'Milo Morales',
      apodo: 'Milo',
      avatarPreset: 'perro',
      fechaNacimiento: '2023-05-12',
      ciudad: 'Bogotá, D.C.',
      tipoSangre: '',
      alergias: 'Alérgico al pollo; come concentrado hipoalergénico',
      medicamentos: 'Ninguno por ahora',
      condicionesSeleccionadas: [
        'Amigable con personas',
        'Vacunas al día',
        'Se asusta con pólvora o truenos',
      ],
      condicionTextoLibre: 'Lleva collar turquesa con plaquita QR TQUiDO.',
      epsSeguro: 'Veterinaria La Sabana (Usaquén)',
      instruccionesAyuda:
        'Es muy noble pero puede correr si escucha pólvora o motos fuertes. Acércate agachado, llámalo "Milito" y ofrécele agua mientras llamas a su familia.',
      notasImportantes: 'Le encantan las galletas de avena para perro.',
      contactos: [
        {
          id: 'cnt_p1',
          nombre: 'Laura Pineda',
          parentesco: 'Mamá humana',
          telefono: '3182904411',
          whatsapp: '573182904411',
          prioridad: 1,
        },
        {
          id: 'cnt_p2',
          nombre: 'Andrés Morales',
          parentesco: 'Papá humano',
          telefono: '3157892214',
          whatsapp: '573157892214',
          prioridad: 2,
        },
      ],
      direccionResidencia: 'Calle 116 #18-42, Usaquén, Bogotá',
      numeroDocumento: 'Microchip 900118002349112',
      informacionAdicional: 'Pasea por el parque de la 116 todas las tardes.',
      visibilidad: {
        nombreCompleto: true,
        apodo: true,
        foto: true,
        especieRaza: true,
        fechaNacimiento: true,
        ciudad: true,
        tipoSangre: false,
        alergias: true,
        medicamentos: false,
        condiciones: true,
        epsSeguro: true,
        instruccionesAyuda: true,
        notasImportantes: true,
        contactos: true,
        direccionResidencia: false,
        numeroDocumento: false,
        informacionAdicional: false,
      },
      modoPerdido: false,
      mensajePerdido: '',
    },
  ];

  const familyMembers: FamilyMember[] = [
    {
      id: 'fm_1',
      userId: 'usr_fam_restrepo',
      profileId: 'prof_hernando',
      permiso: 'propietario',
    },
    {
      id: 'fm_2',
      userId: 'usr_fam_restrepo',
      profileId: 'prof_sofia',
      permiso: 'propietario',
    },
    {
      id: 'fm_3',
      userId: 'usr_fam_morales',
      profileId: 'prof_mateo',
      permiso: 'propietario',
    },
    {
      id: 'fm_4',
      userId: 'usr_fam_morales',
      profileId: 'prof_milo',
      permiso: 'propietario',
    },
  ];

  const scanLogs: ScanLog[] = [
    {
      id: 'scan_01',
      braceletId: 'brc_sofia',
      fechaHora: '2026-12-06T04:55:00.000Z',
      ubicacionAproximada: {
        lat: 6.2088,
        lng: -75.5679,
        precisionMetros: 45,
        direccion: 'Cra. 43A # 10-30, El Poblado, Medellín, Antioquia, Colombia',
        ciudad: 'Medellín',
        fuente: 'gps',
      },
      agenteUsuario: 'Celular Android',
    },
    {
      id: 'scan_02',
      braceletId: 'brc_hernando',
      fechaHora: '2026-12-04T16:12:00.000Z',
      agenteUsuario: 'iPhone / iOS',
    },
  ];

  const notifications: FamilyNotification[] = [
    {
      id: 'notif_01',
      userId: 'usr_fam_restrepo',
      braceletId: 'brc_sofia',
      profileName: 'Sofía Restrepo Gómez',
      fechaHora: '2026-12-06T04:55:00.000Z',
      modoPerdido: true,
      ubicacionAproximada: {
        lat: 6.2088,
        lng: -75.5679,
        precisionMetros: 45,
        direccion: 'Cra. 43A # 10-30, El Poblado, Medellín, Antioquia, Colombia',
        ciudad: 'Medellín',
        fuente: 'gps',
      },
      leida: false,
      mensajeResumen:
        'Alerta Modo Perdido: se escaneó la pulsera de Sofía Restrepo Gómez en Cra. 43A # 10-30, El Poblado, Medellín, Antioquia, Colombia.',
      canalesEnviados: ['Panel familiar en vivo', 'Aviso en dispositivo'],
    },
    {
      id: 'notif_02',
      userId: 'usr_fam_restrepo',
      braceletId: 'brc_hernando',
      profileName: 'Hernando Restrepo Valencia',
      fechaHora: '2026-12-04T16:12:00.000Z',
      modoPerdido: false,
      leida: true,
      mensajeResumen:
        'Se escaneó la pulsera de Hernando Restrepo Valencia (sin ubicación compartida).',
    },
  ];

  const auditLogs: AuditLog[] = [
    {
      id: 'aud_01',
      actorId: 'usr_maestro_admin',
      accion: 'CREAR_LOTE',
      entidad: 'batches/batch_02',
      detalle: 'Generó códigos QR iniciales para Lote Bogotá Octubre 2026',
      fecha: '2026-10-01T10:00:00.000Z',
    },
  ];

  return {
    users,
    bracelets,
    profiles,
    familyMembers,
    invitations: [],
    scanLogs,
    notifications,
    batches,
    auditLogs,
    pushSubscriptions: [],
    maestroPasswordHash: null,
    seedMigratedMilo: true,
  };
}

let dbCache: ServerDatabase = loadDbFromDisk();

function loadDbFromDisk(): ServerDatabase {
  const filePath = ensureSafeDbPath();
  if (!fs.existsSync(filePath)) {
    const seeded = createSeedDatabase();
    fs.writeFileSync(filePath, JSON.stringify(seeded, null, 2), 'utf8');
    return seeded;
  }
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<ServerDatabase>;
    const seed = createSeedDatabase();
    const merged: ServerDatabase = {
      ...seed,
      ...parsed,
      pushSubscriptions: Array.isArray(parsed.pushSubscriptions) ? parsed.pushSubscriptions : [],
    };
    if (!parsed.seedMigratedMilo) {
      const hasMiloBracelet = merged.bracelets.some((b) => b.id === 'brc_milo');
      const hasMiloProfile = merged.profiles.some((p) => p.id === 'prof_milo');
      const hasMoralesOwner = merged.users.some((u) => u.id === 'usr_fam_morales');
      if (!hasMiloBracelet) {
        const seedBracelet = seed.bracelets.find((b) => b.id === 'brc_milo');
        if (seedBracelet) merged.bracelets = [...merged.bracelets, seedBracelet];
      }
      if (!hasMiloProfile) {
        const seedProfile = seed.profiles.find((p) => p.id === 'prof_milo');
        if (seedProfile) merged.profiles = [...merged.profiles, seedProfile];
      }
      if (hasMoralesOwner && !merged.familyMembers.some((m) => m.id === 'fm_4')) {
        const seedMember = seed.familyMembers.find((m) => m.id === 'fm_4');
        if (seedMember) merged.familyMembers = [...merged.familyMembers, seedMember];
      }
      merged.seedMigratedMilo = true;
      fs.writeFileSync(filePath, JSON.stringify(merged, null, 2), 'utf8');
    }
    return merged;
  } catch {
    const seeded = createSeedDatabase();
    fs.writeFileSync(filePath, JSON.stringify(seeded, null, 2), 'utf8');
    return seeded;
  }
}

export function getDb(): ServerDatabase {
  return dbCache;
}

export function saveDb(next: ServerDatabase): ServerDatabase {
  const filePath = ensureSafeDbPath();
  dbCache = next;
  fs.writeFileSync(filePath, JSON.stringify(next, null, 2), 'utf8');
  return dbCache;
}

export function resetServerDatabase(): ServerDatabase {
  const previousHash = dbCache.maestroPasswordHash;
  const previousVapid = dbCache.vapidKeys;
  const seeded = createSeedDatabase();
  seeded.maestroPasswordHash = previousHash;
  seeded.vapidKeys = previousVapid;
  return saveDb(seeded);
}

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
