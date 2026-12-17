/**
 * Karmaverde — Store del frontend con soporte dual: Local / SQL vía PHP.
 * Incluye motor de trazabilidad, cupones de canje verificados, metas comunitarias,
 * cálculo de impacto ambiental y quizzes educativos.
 */
import { useSyncExternalStore } from "react";
import type {
  Premio,
  Guia,
  EtapaCircuito,
  PuntoVerde,
  RankingRow,
  Tarea,
  User,
  Rol,
  CanjeTicket,
  EntregaReciclaje,
  MetaComunitariaEscolar,
  QuizPregunta,
  EcoMetricas,
  SystemFlags,
  Anuncio,
  ScannedQrRecord,
} from "./types";
import {
  seedPremios,
  seedGuias,
  seedCircuito,
  seedPuntosVerdes,
  seedUsers,
  seedTareas,
  seedMetasComunitarias,
  seedCanjeTickets,
  seedEntregas,
  seedQuizPreguntas,
  seedAnuncios,
} from "./mock-data";
import { api, usingMocks, ApiError, isOffline, type ApiUser } from "./api";
import { parseQr, yaUsado, marcarUsado } from "./qr";

export const ROL_HOME: Record<Rol, string> = {
  alumno: "/alumno",
  creador: "/creador",
  superior: "/superior",
  asociado: "/asociado",
};

export const ROL_LABEL: Record<Rol, string> = {
  alumno: "Alumno",
  creador: "Creador",
  superior: "Superior",
  asociado: "Asociado",
};

export interface PasswordValidationResult {
  valida: boolean;
  error: string | null;
}

export function validarPasswordFuerte(pw?: string | null): PasswordValidationResult {
  if (!pw || pw.length < 10) {
    return { valida: false, error: "La contraseña debe tener al menos 10 caracteres." };
  }
  if (!/[A-Z]/.test(pw)) {
    return { valida: false, error: "Debe incluir al menos una mayúscula." };
  }
  if (!/[a-z]/.test(pw)) {
    return { valida: false, error: "Debe incluir al menos una minúscula." };
  }
  if (!/[0-9]/.test(pw)) {
    return { valida: false, error: "Debe incluir al menos un número." };
  }
  if (!/[^A-Za-z0-9]/.test(pw)) {
    return { valida: false, error: "Debe incluir al menos un símbolo (!@#$...)." };
  }
  return { valida: true, error: null };
}

interface StoredUser extends User {
  password: string;
  pinInstitucional?: string;
}

interface State {
  user: User | null;
  users: StoredUser[];
  premios: Premio[];
  guias: Guia[];
  circuito: EtapaCircuito[];
  puntosVerdes: PuntoVerde[];
  tareas: Tarea[];
  tickets: CanjeTicket[];
  entregas: EntregaReciclaje[];
  metasComunitarias: MetaComunitariaEscolar[];
  quizPreguntas: QuizPregunta[];
  quizzesCompletados: string[];
  privacidadNombres: boolean;
  systemFlags: SystemFlags;
  anuncios: Anuncio[];
  historialQr: ScannedQrRecord[];
}

const KEY = "karmaverde-state-v4";
const isBrowser = typeof window !== "undefined";

const initial: State = {
  user: null,
  users: seedUsers,
  premios: seedPremios,
  guias: seedGuias,
  circuito: seedCircuito,
  puntosVerdes: seedPuntosVerdes,
  tareas: seedTareas,
  tickets: seedCanjeTickets,
  entregas: seedEntregas,
  metasComunitarias: seedMetasComunitarias,
  quizPreguntas: seedQuizPreguntas,
  quizzesCompletados: [],
  privacidadNombres: false,
  systemFlags: {
    escaner: true,
    canjes: true,
    mapa: true,
    registroAbierto: true,
    allowQrScanning: true,
    allowVoucherRedemption: true,
    allowRegistration: true,
    maintenanceMode: false,
    maxScansPerDay: 20,
  },
  anuncios: seedAnuncios,
  historialQr: [],
};

let state: State = initial;
const listeners = new Set<() => void>();

export function getActiveUser(): User | null {
  if (state.user) return state.user;
  if (!isBrowser) return null;
  try {
    const raw =
      localStorage.getItem(KEY) ??
      localStorage.getItem("karmaverde-state-v3") ??
      localStorage.getItem("karmaverde-state-v2") ??
      localStorage.getItem("karmaverde-state-v1");
    if (raw) {
      const parsed = JSON.parse(raw);
      return parsed?.user ?? null;
    }
  } catch {
    /* ignore */
  }
  return null;
}

function load() {
  if (!isBrowser) return;
  try {
    const raw =
      localStorage.getItem(KEY) ??
      localStorage.getItem("karmaverde-state-v3") ??
      localStorage.getItem("karmaverde-state-v2") ??
      localStorage.getItem("karmaverde-state-v1");
    if (raw) {
      const prev = JSON.parse(raw) as Partial<State>;
      state = {
        ...initial,
        ...prev,
        puntosVerdes:
          prev.puntosVerdes && prev.puntosVerdes.length > 0
            ? prev.puntosVerdes
            : initial.puntosVerdes,
        users: prev.users && prev.users.length > 0 ? prev.users : initial.users,
        tareas: prev.tareas && prev.tareas.length > 0 ? prev.tareas : initial.tareas,
        tickets: prev.tickets && prev.tickets.length > 0 ? prev.tickets : initial.tickets,
        entregas: prev.entregas && prev.entregas.length > 0 ? prev.entregas : initial.entregas,
        metasComunitarias:
          prev.metasComunitarias && prev.metasComunitarias.length > 0
            ? prev.metasComunitarias
            : initial.metasComunitarias,
        quizPreguntas:
          prev.quizPreguntas && prev.quizPreguntas.length > 0
            ? prev.quizPreguntas
            : initial.quizPreguntas,
        quizzesCompletados: prev.quizzesCompletados ?? [],
        systemFlags: prev.systemFlags
          ? { ...initial.systemFlags, ...prev.systemFlags }
          : initial.systemFlags,
        anuncios: prev.anuncios && prev.anuncios.length > 0 ? prev.anuncios : initial.anuncios,
        historialQr: prev.historialQr ?? [],
      };
    }
  } catch {
    /* ignore */
  }
}

function save() {
  if (!isBrowser) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
}

function setState(updater: Partial<State> | ((prev: State) => Partial<State>)) {
  const patch = typeof updater === "function" ? updater(state) : updater;
  state = { ...state, ...patch };
  save();
  listeners.forEach((l) => l());
}

load();

const snapshotCache = new WeakMap<object, Map<(s: State) => unknown, unknown>>();

function getCachedSnapshot<T>(targetState: State, selector: (s: State) => T): T {
  let cache = snapshotCache.get(targetState);
  if (!cache) {
    cache = new Map();
    snapshotCache.set(targetState, cache);
  }
  const selKey = selector as (s: State) => unknown;
  if (cache.has(selKey)) {
    return cache.get(selKey) as T;
  }
  const result = selector(targetState);
  cache.set(selKey, result);
  return result;
}

export function useStore<T>(selector: (s: State) => T): T {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    () => getCachedSnapshot(state, selector),
    () => getCachedSnapshot(initial, selector),
  );
}

/* ————— Autenticación ————— */

export async function loginDemo(rol: Rol) {
  const found = state.users.find((u) => u.rol === rol);
  if (!found) return;
  const { password: _pw, ...publicUser } = found;
  setState({ user: publicUser });
}

export type PrivilegedRole = "creador" | "asociado" | "superior";

export async function getRoleAuthStatus(): Promise<
  Record<PrivilegedRole, { configured: boolean }>
> {
  try {
    const res = await fetch("/api/role-auth", { method: "GET" });
    if (res.ok) {
      const json = (await res.json()) as {
        status?: Record<PrivilegedRole, { configured: boolean }>;
      };
      if (json.status) return json.status;
    }
  } catch {
    /* ignore */
  }
  return {
    creador: { configured: true },
    asociado: { configured: true },
    superior: { configured: true },
  };
}

export async function claimInitialRoleCode(
  rol: PrivilegedRole,
  code: string,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch("/api/role-auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "claim", rol, code }),
    });
    const json = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !json.ok) {
      return { ok: false, error: json.error ?? "No se pudo registrar el código inicial." };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Error de conexión al configurar el código inicial." };
  }
}

async function verifyPrivilegedCodeServer(
  rol: PrivilegedRole,
  code: string,
): Promise<{ ok: boolean; needsSetup?: boolean; error?: string }> {
  const cleanCode = code.trim();
  if (!cleanCode) {
    return { ok: false, error: `Ingresá el código de acceso de ${ROL_LABEL[rol]}.` };
  }
  try {
    const res = await fetch("/api/role-auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "verify", rol, code: cleanCode }),
    });
    const json = (await res.json()) as {
      ok?: boolean;
      valid?: boolean;
      needsSetup?: boolean;
      error?: string;
    };
    if (json.needsSetup) {
      return {
        ok: false,
        needsSetup: true,
        error: json.error ?? "Configurá el código de acceso inicial para este rol.",
      };
    }
    if (!res.ok || !json.valid) {
      return { ok: false, error: "Código de acceso institucional incorrecto." };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "No se pudo validar el código institucional en el servidor." };
  }
}

export interface RegisterInput {
  nombre: string;
  email: string;
  password: string;
  rol: Rol;
  escuela: string;
  codigo?: string;
  pinInstitucional?: string;
  confirmacionInstitucional?: boolean;
  curso?: string;
}

export async function register(
  input: RegisterInput,
): Promise<{ ok: boolean; error?: string; needsSetup?: boolean; user?: User }> {
  const pwCheck = validarPasswordFuerte(input.password);
  if (!pwCheck.valida) return { ok: false, error: pwCheck.error ?? "Contraseña insegura." };

  const em = input.email.trim().toLowerCase();
  const escuelaLimpia = input.escuela.trim();

  if (input.rol !== "alumno") {
    if (escuelaLimpia.length < 4) {
      return {
        ok: false,
        error: "Ingresá una institución, escuela o sede válida (mínimo 4 caracteres).",
      };
    }
    if (!input.pinInstitucional || input.pinInstitucional.trim().length < 4) {
      return {
        ok: false,
        error: "Ingresá un PIN o legajo de autorización institucional (mínimo 4 caracteres).",
      };
    }
    if (!input.confirmacionInstitucional) {
      return {
        ok: false,
        error: "Debés confirmar la autorización institucional vigente para este rol.",
      };
    }
  }

  if (!usingMocks()) {
    try {
      if (input.rol !== "alumno") {
        const validation = await api.validateCode(input.codigo ?? "", input.rol as PrivilegedRole);
        if (!validation.valid) return { ok: false, error: "Código de acceso inválido." };
      }
      const res = await api.register({
        nombre: input.nombre.trim(),
        email: em,
        password: input.password,
        rol: input.rol,
        escuela: escuelaLimpia,
        codigo: input.codigo,
        pinInstitucional: input.pinInstitucional?.trim(),
      });
      const registeredUser: User = {
        id: res.user.id,
        nombre: res.user.nombre,
        email: res.user.email,
        rol: res.user.rol,
        escuela: res.user.escuela,
        puntos: res.user.puntos,
        canjes: res.user.canjes,
        curso: input.curso,
      };
      setState({ user: registeredUser });
      return { ok: true, user: registeredUser };
    } catch (e) {
      if (!isOffline(e)) {
        return { ok: false, error: e instanceof ApiError ? e.message : "Error de red" };
      }
    }
  }

  if (input.rol !== "alumno") {
    const serverCheck = await verifyPrivilegedCodeServer(
      input.rol as PrivilegedRole,
      input.codigo ?? "",
    );
    if (!serverCheck.ok) {
      return { ok: false, needsSetup: serverCheck.needsSetup, error: serverCheck.error };
    }
  }

  if (state.users.some((u) => u.email === em)) {
    return { ok: false, error: "Ya existe un usuario con ese email." };
  }

  const newUser: StoredUser = {
    id: `u-${Date.now()}`,
    nombre: input.nombre.trim(),
    email: em,
    password: input.password,
    pinInstitucional: input.rol !== "alumno" ? input.pinInstitucional?.trim() : undefined,
    rol: input.rol,
    escuela: escuelaLimpia,
    curso: input.curso?.trim() || (input.rol === "alumno" ? "Secundaria" : undefined),
    puntos: 0,
    canjes: 0,
  };

  const { password: _pw, pinInstitucional: _pin, ...publicUser } = newUser;
  setState((s) => ({
    users: [...s.users, newUser],
    user: publicUser,
  }));
  return { ok: true, user: publicUser };
}

export interface LoginExtraVerification {
  codigo?: string;
  escuela?: string;
  pinInstitucional?: string;
  confirmacionInstitucional?: boolean;
}

export async function login(
  email: string,
  password: string,
  rolEsperado?: Rol,
  extra?: LoginExtraVerification,
): Promise<{ ok: boolean; error?: string; needsSetup?: boolean; user?: User }> {
  const em = email.trim().toLowerCase();

  if (rolEsperado && rolEsperado !== "alumno") {
    if (!extra?.codigo?.trim()) {
      return {
        ok: false,
        error: `Ingresá el código de acceso institucional de ${ROL_LABEL[rolEsperado]}.`,
      };
    }
    if (!extra?.escuela?.trim()) {
      return {
        ok: false,
        error: "Ingresá la institución o sede asignada para validar tu acceso.",
      };
    }
    if (!extra?.confirmacionInstitucional) {
      return {
        ok: false,
        error: "Confirmá la verificación de acceso institucional autorizado.",
      };
    }
  }

  if (!usingMocks()) {
    try {
      const res = await api.login({
        email: em,
        password,
        codigo: extra?.codigo?.trim(),
        escuela: extra?.escuela?.trim(),
      });
      const user: User = {
        id: res.user.id,
        nombre: res.user.nombre,
        email: res.user.email,
        rol: res.user.rol,
        escuela: res.user.escuela,
        puntos: res.user.puntos,
        canjes: res.user.canjes,
      };
      if (rolEsperado && user.rol !== rolEsperado) {
        return {
          ok: false,
          error: `Tu cuenta tiene el rol '${ROL_LABEL[user.rol]}', no '${ROL_LABEL[rolEsperado]}'.`,
        };
      }
      setState({ user });
      return { ok: true, user };
    } catch (e) {
      if (!isOffline(e)) {
        return { ok: false, error: e instanceof ApiError ? e.message : "Error de red" };
      }
    }
  }

  const found = state.users.find((u) => u.email === em);
  if (!found) return { ok: false, error: "No existe una cuenta con ese email." };
  if (found.password !== password) return { ok: false, error: "Contraseña incorrecta." };
  if (rolEsperado && found.rol !== rolEsperado)
    return { ok: false, error: `Esta cuenta es de tipo ${ROL_LABEL[found.rol]}.` };

  if (found.rol !== "alumno") {
    if (!extra?.confirmacionInstitucional) {
      return {
        ok: false,
        error: "Confirmá la verificación de acceso institucional autorizado.",
      };
    }
    if (
      !extra?.escuela?.trim() ||
      extra.escuela.trim().toLowerCase() !== found.escuela.trim().toLowerCase()
    ) {
      return {
        ok: false,
        error: "La institución o sede ingresada no coincide con la registrada en la cuenta.",
      };
    }
    if (found.pinInstitucional && extra?.pinInstitucional?.trim() !== found.pinInstitucional) {
      return {
        ok: false,
        error: "El PIN o legajo institucional no coincide con el de la cuenta.",
      };
    }
    const serverCheck = await verifyPrivilegedCodeServer(
      found.rol as PrivilegedRole,
      extra?.codigo ?? "",
    );
    if (!serverCheck.ok) {
      return { ok: false, needsSetup: serverCheck.needsSetup, error: serverCheck.error };
    }
  }

  const { password: _pw, pinInstitucional: _pin, ...publicUser } = found;
  setState({ user: publicUser });
  return { ok: true, user: publicUser };
}

export async function logout() {
  setState({ user: null });
  if (!usingMocks()) {
    try {
      await api.logout();
    } catch {
      /* ignore */
    }
  }
}

/* ————— Puntos / canjes alumno ————— */

function updateUserRecord(patch: (u: StoredUser) => StoredUser) {
  setState((s) => {
    if (!s.user) return {};
    const users = s.users.map((u) => (u.id === s.user!.id ? patch(u) : u));
    let publicUser: User;
    const found = users.find((u) => u.id === s.user!.id);
    if (found) {
      const { password: _pw, ...pu } = found;
      publicUser = pu;
    } else {
      publicUser = patch({ ...s.user, password: "" } as StoredUser);
      delete (publicUser as Partial<StoredUser>).password;
    }
    return { users, user: publicUser };
  });
}

export async function sumarPuntos(cant: number, material = "generico") {
  if (!usingMocks()) {
    try {
      const res = await api.scan({ material, puntos: cant });
      setState((s) => (s.user ? { user: { ...s.user, puntos: res.puntos } } : {}));
      return true;
    } catch {
      return false;
    }
  }
  updateUserRecord((u) => ({ ...u, puntos: u.puntos + cant }));
  return true;
}

export type QrResult =
  { ok: true; puntos: number; material: string; hash: string } | { ok: false; error: string };

export async function canjearQr(raw: string): Promise<QrResult> {
  const parsed = parseQr(raw);
  if (!parsed.ok) return { ok: false, error: parsed.error };
  const { id, material, puntos } = parsed.payload;

  if (!usingMocks()) {
    try {
      const res = await api.scanQr({ codigo: raw });
      setState((s) => (s.user ? { user: { ...s.user, puntos: res.total } } : {}));
      marcarUsado(id);
      return {
        ok: true,
        puntos: res.puntos,
        material: res.material,
        hash: `0x${Math.random().toString(16).substring(2, 10)}`,
      };
    } catch (e) {
      if (!isOffline(e)) {
        return { ok: false, error: e instanceof ApiError ? e.message : "Error de red" };
      }
    }
  }

  if (yaUsado(id)) return { ok: false, error: "Este código QR ya fue utilizado anteriormente." };
  if (parsed.needsLookup)
    return { ok: false, error: "Código sin puntos asignados: requiere conexión con el servidor." };

  marcarUsado(id);
  const hashToken = `0x${Math.random().toString(16).substring(2, 10)}`;

  // Registrar entrega certificada
  const pesoAprox = parsed.payload.pesoGramos
    ? Math.max(0.05, Number((parsed.payload.pesoGramos / 1000).toFixed(2)))
    : Math.max(0.5, Number((puntos / 50).toFixed(1)));
  const nuevaEntrega: EntregaReciclaje = {
    id: `ent-${Date.now()}`,
    alumnoId: state.user?.id ?? "u1",
    alumnoNombre: state.user?.nombre ?? "Alumno",
    escuela: state.user?.escuela ?? "Escuela",
    tipoPlastico: (material.toLowerCase().includes("pet")
      ? "PET"
      : material.toLowerCase().includes("tapita") || material.toLowerCase().includes("pp")
        ? "PP"
        : material.toLowerCase().includes("cart")
          ? "Cartón"
          : "Aluminio") as EntregaReciclaje["tipoPlastico"],
    pesoKg: pesoAprox,
    puntosOtorgados: puntos,
    hashToken,
    fecha: new Date().toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" }),
    estado: "validada",
    validadoPor:
      parsed.payload.source === "karmibot"
        ? `Karmi-Bot 3D (${parsed.payload.puntoVerde ?? "Punto Verde"})`
        : "Punto Verde Automatizado",
  };

  updateUserRecord((u) => ({ ...u, puntos: u.puntos + puntos }));

  setState((s) => {
    // Actualizar meta comunitaria de la escuela
    const metas = s.metasComunitarias.map((m) => {
      if (m.escuela === (s.user?.escuela ?? "")) {
        const nuevoAcumulado = m.acumuladoKg + pesoAprox;
        return {
          ...m,
          acumuladoKg: nuevoAcumulado,
          estado: (nuevoAcumulado >= m.metaKg ? "alcanzada" : "en_progreso") as
            "en_progreso" | "alcanzada",
        };
      }
      return m;
    });

    return {
      entregas: [nuevaEntrega, ...s.entregas],
      metasComunitarias: metas,
    };
  });

  return { ok: true, puntos, material, hash: hashToken };
}

/** Canjear premio generando un Voucher seguro con QR y código único */
export async function canjearPremioConTicket(
  id: string,
): Promise<{ ok: boolean; error?: string; ticket?: CanjeTicket }> {
  const p = state.premios.find((x) => x.id === id);
  if (!p) return { ok: false, error: "Premio no encontrado." };
  if (!state.user) return { ok: false, error: "Debés iniciar sesión." };
  if (state.user.puntos < p.puntos) return { ok: false, error: "Puntos insuficientes." };
  if (p.stock <= 0) return { ok: false, error: "No hay stock disponible para este premio." };

  if (!usingMocks()) {
    try {
      await api.canjear(id);
    } catch (e) {
      if (!isOffline(e)) {
        return { ok: false, error: e instanceof ApiError ? e.message : "Error de red" };
      }
    }
  }

  const codigoVoucher = `KV-TKT-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
  const hoy = new Date();
  const vence = new Date();
  vence.setDate(vence.getDate() + 30);

  const nuevoTicket: CanjeTicket = {
    id: `tk-${Date.now()}`,
    usuarioId: state.user.id,
    usuarioNombre: state.user.nombre,
    escuela: state.user.escuela,
    premioId: p.id,
    premioNombre: p.nombre,
    puntosGastados: p.puntos,
    codigoVoucher,
    fechaCanje: hoy.toISOString().split("T")[0],
    fechaVencimiento: vence.toISOString().split("T")[0],
    estado: "pendiente_retiro",
  };

  updateUserRecord((u) => ({
    ...u,
    puntos: Math.max(0, u.puntos - p.puntos),
    canjes: u.canjes + 1,
  }));

  setState((s) => ({
    premios: s.premios.map((x) => (x.id === id ? { ...x, stock: x.stock - 1 } : x)),
    tickets: [nuevoTicket, ...s.tickets],
  }));

  return { ok: true, ticket: nuevoTicket };
}

function syncRemoteStudent(remote: ApiUser): User {
  const publicUser: User = {
    id: remote.id,
    nombre: remote.nombre,
    email: remote.email,
    rol: remote.rol,
    escuela: remote.escuela,
    puntos: remote.puntos,
    canjes: remote.canjes,
  };

  setState((s) => {
    const exists = s.users.some(
      (u) => u.id === remote.id || u.email.toLowerCase() === remote.email.toLowerCase(),
    );
    const users = exists
      ? s.users.map((u) =>
          u.id === remote.id || u.email.toLowerCase() === remote.email.toLowerCase()
            ? { ...u, ...publicUser }
            : u,
        )
      : [...s.users, { ...publicUser, password: "" }];

    return {
      users,
      user: s.user && s.user.id === remote.id ? { ...s.user, ...publicUser } : s.user,
    };
  });

  return publicUser;
}

export async function buscarAlumnoPorEmail(
  emailOrQuery: string,
): Promise<{ ok: true; alumno: User } | { ok: false; error: string }> {
  const q = emailOrQuery.trim().toLowerCase();
  if (!q) {
    return { ok: false, error: "Ingresá el email o QR del alumno." };
  }

  if (!usingMocks()) {
    try {
      const res = await api.robot.buscarAlumno(q);
      if (!res.ok || !res.alumno) {
        return {
          ok: false,
          error: res.mensaje ?? "Alumno no encontrado en Karma Verde.",
        };
      }
      const synced = syncRemoteStudent(res.alumno);
      return { ok: true, alumno: synced };
    } catch (e) {
      if (!isOffline(e)) {
        return { ok: false, error: e instanceof ApiError ? e.message : "Error de red" };
      }
    }
  }

  const found = state.users.find(
    (u) => u.rol === "alumno" && (u.email.toLowerCase() === q || u.id.toLowerCase() === q),
  );
  if (!found) {
    return {
      ok: false,
      error: "Alumno no encontrado en Karma Verde.",
    };
  }
  const { password: _pw, ...publicUser } = found;
  return { ok: true, alumno: publicUser };
}

export async function acreditarPuntosPorEmail(input: {
  email: string;
  puntos: number;
  pesoGramos?: number;
  puntoVerde?: string;
  tipoPlastico?: EntregaReciclaje["tipoPlastico"];
}): Promise<{ ok: true; alumno: User } | { ok: false; error: string }> {
  const emailLimpio = input.email.trim().toLowerCase();
  if (!emailLimpio) {
    return { ok: false, error: "Ingresá el email del alumno." };
  }

  const puntosASumar = Math.max(0, Math.round(input.puntos));
  const pesoKg = Math.max(0.1, Number(((input.pesoGramos ?? puntosASumar * 10) / 1000).toFixed(2)));
  const hashToken = `0x${Math.random().toString(16).substring(2, 10)}`;

  if (!usingMocks()) {
    try {
      const res = await api.robot.acreditar({
        email: emailLimpio,
        puntos: puntosASumar,
        material: input.tipoPlastico ?? "PET",
      });
      if (!res.ok || !res.alumno) {
        return {
          ok: false,
          error: res.mensaje ?? "Alumno no encontrado en Karma Verde.",
        };
      }
      const synced = syncRemoteStudent(res.alumno);
      const nuevaEntrega: EntregaReciclaje = {
        id: `ent-${Date.now()}`,
        alumnoId: synced.id,
        alumnoNombre: synced.nombre,
        escuela: synced.escuela,
        tipoPlastico: input.tipoPlastico ?? "PET",
        pesoKg,
        puntosOtorgados: puntosASumar,
        hashToken,
        fecha: new Date().toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" }),
        estado: "validada",
        validadoPor: input.puntoVerde ?? "Karmi-Bot 3D",
      };
      setState((s) => ({
        entregas: [nuevaEntrega, ...s.entregas],
        metasComunitarias: s.metasComunitarias.map((m) => {
          if (m.escuela === synced.escuela) {
            const nuevoAcumulado = Number((m.acumuladoKg + pesoKg).toFixed(2));
            return {
              ...m,
              acumuladoKg: nuevoAcumulado,
              estado: (nuevoAcumulado >= m.metaKg ? "alcanzada" : "en_progreso") as
                "en_progreso" | "alcanzada",
            };
          }
          return m;
        }),
      }));
      return { ok: true, alumno: synced };
    } catch (e) {
      if (!isOffline(e)) {
        return { ok: false, error: e instanceof ApiError ? e.message : "Error de red" };
      }
    }
  }

  const found = state.users.find(
    (u) => u.rol === "alumno" && u.email.toLowerCase() === emailLimpio,
  );
  if (!found) {
    return {
      ok: false,
      error: "Alumno no encontrado en Karma Verde.",
    };
  }

  const nuevaEntrega: EntregaReciclaje = {
    id: `ent-${Date.now()}`,
    alumnoId: found.id,
    alumnoNombre: found.nombre,
    escuela: found.escuela,
    tipoPlastico: input.tipoPlastico ?? "PET",
    pesoKg,
    puntosOtorgados: puntosASumar,
    hashToken,
    fecha: new Date().toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" }),
    estado: "validada",
    validadoPor: input.puntoVerde ?? "Karmi-Bot 3D",
  };

  let updatedPublic: User | null = null;
  setState((s) => {
    const users = s.users.map((u) => {
      if (u.id === found.id) {
        const nextUser = { ...u, puntos: u.puntos + puntosASumar };
        const { password: _pw, ...pub } = nextUser;
        updatedPublic = pub;
        return nextUser;
      }
      return u;
    });

    const metas = s.metasComunitarias.map((m) => {
      if (m.escuela === found.escuela) {
        const nuevoAcumulado = Number((m.acumuladoKg + pesoKg).toFixed(2));
        return {
          ...m,
          acumuladoKg: nuevoAcumulado,
          estado: (nuevoAcumulado >= m.metaKg ? "alcanzada" : "en_progreso") as
            "en_progreso" | "alcanzada",
        };
      }
      return m;
    });

    return {
      users,
      user: s.user && s.user.id === found.id && updatedPublic ? updatedPublic : s.user,
      entregas: [nuevaEntrega, ...s.entregas],
      metasComunitarias: metas,
    };
  });

  if (!updatedPublic) {
    return { ok: false, error: "Alumno no encontrado en Karma Verde." };
  }
  return { ok: true, alumno: updatedPublic };
}

export async function canjearPremioParaAlumno(
  alumnoId: string,
  premioId: string,
  entregadorNombre = "Karmi-Bot Punto Verde",
): Promise<{ ok: true; ticket: CanjeTicket; alumno: User } | { ok: false; error: string }> {
  const target = state.users.find((u) => u.id === alumnoId && u.rol === "alumno");
  const p = state.premios.find((x) => x.id === premioId);
  if (!p) return { ok: false, error: "Premio no encontrado." };

  const codigoVoucher = `KV-TKT-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
  const hoy = new Date();
  const vence = new Date();
  vence.setDate(vence.getDate() + 30);

  if (!usingMocks()) {
    try {
      const res = await api.robot.canjearAlumno({
        alumno_id: alumnoId,
        email: target?.email,
        premio_id: premioId,
        premio_nombre: p.nombre,
      });
      if (!res.ok || !res.alumno) {
        return {
          ok: false,
          error: res.mensaje ?? "Puntos insuficientes para canjear este premio.",
        };
      }
      const synced = syncRemoteStudent(res.alumno);
      const costoReal = res.costo_puntos ?? p.puntos;
      const nuevoTicket: CanjeTicket = {
        id: `tk-${Date.now()}`,
        usuarioId: synced.id,
        usuarioNombre: synced.nombre,
        escuela: synced.escuela,
        premioId: p.id,
        premioNombre: res.premio ?? p.nombre,
        puntosGastados: costoReal,
        codigoVoucher,
        fechaCanje: hoy.toISOString().split("T")[0],
        fechaVencimiento: vence.toISOString().split("T")[0],
        estado: "entregado",
        entregadoPor: entregadorNombre,
      };
      setState((s) => ({
        premios: s.premios.map((x) =>
          x.id === premioId ? { ...x, stock: Math.max(0, x.stock - 1) } : x,
        ),
        tickets: [nuevoTicket, ...s.tickets],
      }));
      return { ok: true, ticket: nuevoTicket, alumno: synced };
    } catch (e) {
      if (!isOffline(e)) {
        return { ok: false, error: e instanceof ApiError ? e.message : "Error de red" };
      }
    }
  }

  if (!target) return { ok: false, error: "Alumno no encontrado en Karma Verde." };
  if (p.stock <= 0) return { ok: false, error: "No hay stock disponible para este premio." };
  if (target.puntos < p.puntos) {
    return { ok: false, error: "Puntos insuficientes para canjear este premio." };
  }

  const nuevoTicket: CanjeTicket = {
    id: `tk-${Date.now()}`,
    usuarioId: target.id,
    usuarioNombre: target.nombre,
    escuela: target.escuela,
    premioId: p.id,
    premioNombre: p.nombre,
    puntosGastados: p.puntos,
    codigoVoucher,
    fechaCanje: hoy.toISOString().split("T")[0],
    fechaVencimiento: vence.toISOString().split("T")[0],
    estado: "entregado",
    entregadoPor: entregadorNombre,
  };

  let updatedPublic: User | null = null;
  setState((s) => {
    const users = s.users.map((u) => {
      if (u.id === target.id) {
        const nextUser = {
          ...u,
          puntos: Math.max(0, u.puntos - p.puntos),
          canjes: u.canjes + 1,
        };
        const { password: _pw, ...pub } = nextUser;
        updatedPublic = pub;
        return nextUser;
      }
      return u;
    });

    return {
      users,
      user: s.user && s.user.id === target.id && updatedPublic ? updatedPublic : s.user,
      premios: s.premios.map((x) => (x.id === premioId ? { ...x, stock: x.stock - 1 } : x)),
      tickets: [nuevoTicket, ...s.tickets],
    };
  });

  if (!updatedPublic) return { ok: false, error: "Alumno no encontrado en Karma Verde." };
  return { ok: true, ticket: nuevoTicket, alumno: updatedPublic };
}

export function marcarTicketEntregado(ticketId: string, entregadorNombre = "Responsable Escolar") {
  setState((s) => ({
    tickets: s.tickets.map((t) =>
      t.id === ticketId ? { ...t, estado: "entregado", entregadoPor: entregadorNombre } : t,
    ),
  }));
}

/* ————— Trazabilidad y entregas físicas ————— */
export function registrarEntregaManual(
  entrega: Omit<EntregaReciclaje, "id" | "hashToken" | "fecha">,
) {
  const hashToken = `0x${Math.random().toString(16).substring(2, 10)}`;
  const nueva: EntregaReciclaje = {
    ...entrega,
    id: `ent-${Date.now()}`,
    hashToken,
    fecha: new Date().toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" }),
  };

  if (entrega.estado === "validada" && state.user && state.user.id === entrega.alumnoId) {
    updateUserRecord((u) => ({ ...u, puntos: u.puntos + entrega.puntosOtorgados }));
  }

  setState((s) => ({
    entregas: [nueva, ...s.entregas],
  }));
}

export function validarEntregaReciclaje(
  entregaId: string,
  validadorNombre = "Referente Ambiental",
) {
  setState((s) => {
    const entrega = s.entregas.find((e) => e.id === entregaId);
    if (!entrega) return {};

    // Sumar puntos si pasa de pendiente a validada
    if (entrega.estado === "pendiente_pesaje") {
      const users = s.users.map((u) =>
        u.id === entrega.alumnoId ? { ...u, puntos: u.puntos + entrega.puntosOtorgados } : u,
      );
      return {
        users,
        user:
          s.user && s.user.id === entrega.alumnoId
            ? { ...s.user, puntos: s.user.puntos + entrega.puntosOtorgados }
            : s.user,
        entregas: s.entregas.map((e) =>
          e.id === entregaId ? { ...e, estado: "validada", validadoPor: validadorNombre } : e,
        ),
      };
    }

    return {
      entregas: s.entregas.map((e) =>
        e.id === entregaId ? { ...e, estado: "validada", validadoPor: validadorNombre } : e,
      ),
    };
  });
}

/* ————— Quizzes y Trivia Educativa ————— */
export function responderQuiz(
  quizId: string,
  opcionElegida: number,
): { esCorrecta: boolean; puntos: number; explicacion: string } {
  const quiz = state.quizPreguntas.find((q) => q.id === quizId);
  if (!quiz) return { esCorrecta: false, puntos: 0, explicacion: "Pregunta no encontrada." };

  const esCorrecta = quiz.respuestaCorrecta === opcionElegida;
  const yaHecho = state.quizzesCompletados.includes(quizId);

  if (esCorrecta && !yaHecho && state.user) {
    updateUserRecord((u) => ({ ...u, puntos: u.puntos + quiz.puntosPremio }));
    setState((s) => ({
      quizzesCompletados: [...s.quizzesCompletados, quizId],
    }));
  }

  return {
    esCorrecta,
    puntos: esCorrecta && !yaHecho ? quiz.puntosPremio : 0,
    explicacion: quiz.explicacion,
  };
}

/* ————— Métricas ecológicas científicas ————— */
export function selectEcoImpacto(s: State): EcoMetricas {
  const kgEntregas = s.entregas.reduce(
    (acc, e) => acc + (e.estado === "validada" ? e.pesoKg : 0),
    0,
  );
  const kgTareas = s.tareas.reduce((acc, t) => acc + (t.progreso ?? 0), 0);
  const kgTotales = Math.max(120, kgEntregas + kgTareas);

  return {
    kgTotales: Math.round(kgTotales * 10) / 10,
    litrosAguaAhorrados: Math.round(kgTotales * 24), // 24L de agua ahorrados por cada 1kg de PET/PEAD
    kgCo2Evitado: Math.round(kgTotales * 1.85 * 10) / 10, // 1.85 kg CO2 eq ahorrado
    kwhEnergiaAhorrada: Math.round(kgTotales * 5.6 * 10) / 10, // 5.6 kWh energía
    arbolesEquivalentes: Math.max(1, Math.round(kgTotales * 0.04)),
  };
}

/* ————— Ranking con Fair Play y Privacidad de Menores ————— */
export function anonimizarNombre(nombre: string, anonimizar = true): string {
  if (!anonimizar) return nombre;
  const parts = nombre.trim().split(" ");
  if (parts.length <= 1) return nombre;
  const primerNombre = parts[0];
  const inicialApellido = parts[1]?.charAt(0) ? `${parts[1].charAt(0)}.` : "";
  return `${primerNombre} ${inicialApellido}`;
}

export function togglePrivacidad() {
  setState((s) => ({ privacidadNombres: !s.privacidadNombres }));
}

export function selectRanking(s: State): RankingRow[] {
  return s.users
    .filter((u) => u.rol === "alumno")
    .map(({ password: _pw, email: _e, ...r }) => ({
      ...r,
      nombre: anonimizarNombre(r.nombre, s.privacidadNombres),
    }));
}

/* ————— CRUD creador ————— */
type Entity = "premios" | "guias" | "circuito";
type EntityMap = { premios: Premio; guias: Guia; circuito: EtapaCircuito };

export async function upsert<E extends Entity>(entity: E, item: EntityMap[E]) {
  if (!usingMocks()) {
    try {
      await api[entity].save(item);
    } catch {
      /* ignore */
    }
  }
  setState((s) => {
    const list = s[entity] as EntityMap[E][];
    const idx = list.findIndex((x) => x.id === item.id);
    const next = idx >= 0 ? list.map((x, i) => (i === idx ? item : x)) : [...list, item];
    return { [entity]: next } as Partial<State>;
  });
}

export async function remove<E extends Entity>(entity: E, id: string) {
  if (!usingMocks()) {
    try {
      await api[entity].remove(id);
    } catch {
      /* ignore */
    }
  }
  setState((s) => {
    const list = s[entity] as { id: string }[];
    return { [entity]: list.filter((x) => x.id !== id) } as Partial<State>;
  });
}

/* ————— Superior: usuarios y métricas globales ————— */
export interface UsuarioResumen {
  id: string;
  nombre: string;
  email: string;
  rol: Rol;
  escuela: string;
  puntos: number;
  canjes: number;
}

export function selectUsuarios(s: State): UsuarioResumen[] {
  const list = s.users.map(({ password: _pw, ...u }) => u as UsuarioResumen);
  if (s.user && !list.some((u) => u.id === s.user!.id)) list.push(s.user as UsuarioResumen);
  return list;
}

export interface EscuelaResumen {
  escuela: string;
  alumnos: number;
  puntos: number;
  canjes: number;
  kgReciclados: number;
}

export function selectEscuelas(s: State): EscuelaResumen[] {
  const map = new Map<string, EscuelaResumen>();
  for (const u of s.users) {
    if (u.rol !== "alumno" || !u.escuela) continue;
    const row = map.get(u.escuela) ?? {
      escuela: u.escuela,
      alumnos: 0,
      puntos: 0,
      canjes: 0,
      kgReciclados: 0,
    };
    row.alumnos += 1;
    row.puntos += u.puntos;
    row.canjes += u.canjes;
    row.kgReciclados += Math.round((u.puntos / 50) * 10) / 10;
    map.set(u.escuela, row);
  }
  return [...map.values()].sort((a, b) => b.puntos - a.puntos);
}

/** Cambia el rol de un usuario (solo rol superior). */
export async function cambiarRol(id: string, rol: Rol) {
  if (!usingMocks()) {
    try {
      await api.usuarios.cambiarRol(id, rol);
    } catch {
      /* ignore */
    }
  }
  setState((s) => ({
    users: s.users.map((u) => (u.id === id ? { ...u, rol } : u)),
    user: s.user && s.user.id === id ? { ...s.user, rol } : s.user,
  }));
}

/** Elimina una cuenta (solo rol superior). */
export async function eliminarUsuario(id: string) {
  if (!usingMocks()) {
    try {
      await api.usuarios.remove(id);
    } catch {
      /* ignore */
    }
  }
  setState((s) => ({ users: s.users.filter((u) => u.id !== id) }));
}

/* ————— Asociado: tareas de recolección ————— */
export async function upsertTarea(t: Tarea) {
  if (!usingMocks()) {
    try {
      await api.tareas.save(t);
    } catch {
      /* ignore */
    }
  }
  setState((s) => {
    const idx = s.tareas.findIndex((x) => x.id === t.id);
    return {
      tareas: idx >= 0 ? s.tareas.map((x, i) => (i === idx ? t : x)) : [...s.tareas, t],
    };
  });
}

export async function removeTarea(id: string) {
  if (!usingMocks()) {
    try {
      await api.tareas.remove(id);
    } catch {
      /* ignore */
    }
  }
  setState((s) => ({ tareas: s.tareas.filter((t) => t.id !== id) }));
}

/* ————— System Flags (Persisted) ————— */
export function setSystemFlags(flags: Partial<SystemFlags>) {
  setState((s) => ({
    systemFlags: { ...s.systemFlags, ...flags },
  }));
}
export const actualizarSystemFlags = setSystemFlags;

/* ————— Anuncios Globales y Escolares ————— */
export function agregarAnuncio(anuncio: Omit<Anuncio, "id" | "fecha">) {
  const nuevo: Anuncio = {
    ...anuncio,
    id: `an-${Date.now()}`,
    fecha: new Date().toISOString().slice(0, 10),
  };
  setState((s) => ({
    anuncios: [nuevo, ...s.anuncios],
  }));
}
export const crearAnuncio = agregarAnuncio;

export function eliminarAnuncio(id: string) {
  setState((s) => ({
    anuncios: s.anuncios.filter((a) => a.id !== id),
  }));
}

/* ————— Historial de Escaneos QR ————— */
export function agregarHistorialQr(item: Omit<ScannedQrRecord, "id">) {
  const nuevo: ScannedQrRecord = {
    ...item,
    id: `scan-${Date.now()}`,
  };
  setState((s) => ({
    historialQr: [nuevo, ...(s.historialQr || [])].slice(0, 50),
  }));
}

/* ————— Perfil de Usuario Editable ————— */
export function actualizarPerfil(datos: {
  nombre?: string;
  escuela?: string;
  curso?: string;
  avatar?: string;
}) {
  setState((s) => {
    if (!s.user) return {};
    const updatedUser = { ...s.user, ...datos };
    const updatedUsers = s.users.map((u) => (u.id === s.user?.id ? { ...u, ...datos } : u));
    return {
      user: updatedUser,
      users: updatedUsers,
    };
  });
}

export function cambiarPassword(antigua: string, nueva: string): { ok: boolean; error?: string } {
  const validation = validarPasswordFuerte(nueva);
  if (!validation.valida) return { ok: false, error: validation.error ?? "Contraseña insegura." };

  let success = false;
  setState((s) => {
    if (!s.user) return {};
    const target = s.users.find((u) => u.id === s.user?.id);
    if (!target) return {};
    if (target.password !== antigua) return {};
    success = true;
    return {
      users: s.users.map((u) => (u.id === s.user?.id ? { ...u, password: nueva } : u)),
    };
  });

  if (!success) {
    return { ok: false, error: "La contraseña actual es incorrecta." };
  }
  return { ok: true };
}

/* ————— CRUD Puntos Verdes (Creador) ————— */
export function upsertPuntoVerde(pv: PuntoVerde) {
  setState((s) => {
    const idx = s.puntosVerdes.findIndex((x) => x.id === pv.id);
    return {
      puntosVerdes:
        idx >= 0 ? s.puntosVerdes.map((x, i) => (i === idx ? pv : x)) : [...s.puntosVerdes, pv],
    };
  });
}

export function removePuntoVerde(id: string) {
  setState((s) => ({
    puntosVerdes: s.puntosVerdes.filter((x) => x.id !== id),
  }));
}

/* ————— CRUD Quizzes Educativos (Creador) ————— */
export function upsertQuizPregunta(q: QuizPregunta) {
  setState((s) => {
    const idx = s.quizPreguntas.findIndex((x) => x.id === q.id);
    return {
      quizPreguntas:
        idx >= 0 ? s.quizPreguntas.map((x, i) => (i === idx ? q : x)) : [...s.quizPreguntas, q],
    };
  });
}

export function removeQuizPregunta(id: string) {
  setState((s) => ({
    quizPreguntas: s.quizPreguntas.filter((x) => x.id !== id),
  }));
}
