/**
 * Karmaverde — Cliente HTTP hacia el backend PHP externo / SQL.
 *
 * ▸ Si VITE_API_BASE_URL está definida en .env, todas las peticiones
 *   van al backend PHP y se guardan directamente en SQL.
 * ▸ Incluye endpoints completos para todos los roles (alumno, creador, superior, asociado).
 */
import { setGlobalLoading } from "@/hooks/use-loading";

const RAW_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "";
const BASE = RAW_BASE.replace(/\/+$/, "");

export const usingMocks = () => BASE.length === 0;

export const OFFLINE_MESSAGE = "__API_OFFLINE__";
export const isOffline = (e: unknown) => e instanceof ApiError && e.status === 0;

export class ApiError extends Error {
  constructor(
    public status: number,
    public payload: unknown,
    message: string,
  ) {
    super(message);
  }
}

export async function apiFetch<T>(path: string, opts: RequestInit = {}, retries = 2): Promise<T> {
  if (usingMocks()) {
    throw new ApiError(0, null, "API no configurada (mock mode)");
  }
  setGlobalLoading(true);
  let res: Response;
  try {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 10_000);
    try {
      res = await fetch(`${BASE}${path}`, {
        credentials: "include", // cookie PHPSESSID
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          ...(opts.headers ?? {}),
        },
        ...opts,
        signal: opts.signal ?? controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }
  } catch (error) {
    if (retries > 0 && !(error instanceof DOMException && error.name === "AbortError")) {
      await new Promise((resolve) => setTimeout(resolve, (3 - retries) * 500));
      return apiFetch<T>(path, opts, retries - 1);
    }
    throw new ApiError(0, null, OFFLINE_MESSAGE);
  } finally {
    setGlobalLoading(false);
  }

  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    const msg =
      (data && typeof data === "object" && "error" in data
        ? String((data as { error: unknown }).error)
        : `HTTP ${res.status}`) || `HTTP ${res.status}`;
    throw new ApiError(res.status, data, msg);
  }
  return data as T;
}

/* ————— Endpoints tipados hacia PHP/SQL ————— */

export const api = {
  // Auth
  register: (body: {
    nombre: string;
    email: string;
    password: string;
    rol: "alumno" | "creador" | "superior" | "asociado";
    escuela: string;
    codigo?: string;
    pinInstitucional?: string;
  }) =>
    apiFetch<{ user: ApiUser }>("/auth/register.php", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  login: (body: { email: string; password: string; codigo?: string; escuela?: string }) =>
    apiFetch<{ user: ApiUser }>("/auth/login.php", { method: "POST", body: JSON.stringify(body) }),

  logout: () => apiFetch<{ ok: true }>("/auth/logout.php", { method: "POST" }),
  me: () => apiFetch<{ user: ApiUser | null }>("/auth/me.php"),

  validateCode: (code: string, rol: "creador" | "superior" | "asociado") =>
    apiFetch<{ valid: boolean }>("/auth/validate_code.php", {
      method: "POST",
      body: JSON.stringify({ code, rol }),
    }),

  // Alumno
  scan: (body: { material: string; puntos: number }) =>
    apiFetch<{ ok: true; puntos: number }>("/alumno/scan.php", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  scanQr: (body: { codigo: string }) =>
    apiFetch<{ ok: true; puntos: number; material: string; total: number }>("/alumno/scan_qr.php", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  canjear: (premio_id: string) =>
    apiFetch<{ ok: true }>("/alumno/canjear.php", {
      method: "POST",
      body: JSON.stringify({ premio_id }),
    }),

  ranking: () => apiFetch<unknown[]>("/alumno/ranking.php"),

  // Creador
  premios: {
    list: () => apiFetch<unknown[]>("/creador/premios.php"),
    save: (item: unknown) =>
      apiFetch<unknown>("/creador/premios.php", { method: "POST", body: JSON.stringify(item) }),
    remove: (id: string) =>
      apiFetch<{ ok: true }>(`/creador/premios.php?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
  },

  guias: {
    list: () => apiFetch<unknown[]>("/creador/guias.php"),
    save: (item: unknown) =>
      apiFetch<unknown>("/creador/guias.php", { method: "POST", body: JSON.stringify(item) }),
    remove: (id: string) =>
      apiFetch<{ ok: true }>(`/creador/guias.php?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
  },

  circuito: {
    list: () => apiFetch<unknown[]>("/creador/circuito.php"),
    save: (item: unknown) =>
      apiFetch<unknown>("/creador/circuito.php", { method: "POST", body: JSON.stringify(item) }),
    remove: (id: string) =>
      apiFetch<{ ok: true }>(`/creador/circuito.php?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
  },

  // Superior
  usuarios: {
    list: () => apiFetch<unknown[]>("/superior/usuarios.php"),
    cambiarRol: (id: string, rol: string) =>
      apiFetch<{ ok: true }>("/superior/usuarios.php", {
        method: "POST",
        body: JSON.stringify({ id, rol }),
      }),
    remove: (id: string) =>
      apiFetch<{ ok: true }>(`/superior/usuarios.php?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
    escuelas: () => apiFetch<unknown[]>("/superior/usuarios.php?action=escuelas"),
  },

  // Asociado
  tareas: {
    list: () => apiFetch<unknown[]>("/asociado/tareas.php"),
    save: (item: unknown) =>
      apiFetch<unknown>("/asociado/tareas.php", { method: "POST", body: JSON.stringify(item) }),
    remove: (id: string) =>
      apiFetch<{ ok: true }>(`/asociado/tareas.php?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
  },

  // Karmi-Bot 3D (Asociado / Creador)
  robot: {
    buscarAlumno: (query: string) =>
      apiFetch<{ ok: boolean; alumno?: ApiUser; mensaje?: string }>("/robot/buscar_alumno.php", {
        method: "POST",
        body: JSON.stringify({ query }),
      }),
    acreditar: (body: { email: string; puntos: number; material: string }) =>
      apiFetch<{ ok: boolean; alumno?: ApiUser; mensaje?: string }>("/robot/acreditar.php", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    canjearAlumno: (body: {
      alumno_id?: string;
      email?: string;
      premio_id: string;
      premio_nombre?: string;
    }) =>
      apiFetch<{
        ok: boolean;
        premio?: string;
        costo_puntos?: number;
        puntos_restantes?: number;
        alumno?: ApiUser;
        mensaje?: string;
      }>("/robot/canjear_alumno.php", {
        method: "POST",
        body: JSON.stringify(body),
      }),
  },
};

export interface ApiUser {
  id: string;
  nombre: string;
  email: string;
  rol: "alumno" | "creador" | "superior" | "asociado";
  escuela: string;
  puntos: number;
  canjes: number;
  avatar?: string | null;
}
