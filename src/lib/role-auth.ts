import { scryptSync, randomBytes, timingSafeEqual } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

type PrivilegedRole = "creador" | "asociado" | "superior";

const ENV_MAP: Record<PrivilegedRole, string> = {
  creador: "KARMAVERDE_CREATOR_CODE",
  asociado: "KARMAVERDE_ASOCIADO_CODE",
  superior: "KARMAVERDE_SUPERIOR_CODE",
};

const STORE_PATH = join(tmpdir(), "karmaverde-role-codes-v1.json");

interface StoredClaim {
  salt: string;
  hash: string;
}

type ClaimMap = Partial<Record<PrivilegedRole, StoredClaim>>;

const memoryClaims: ClaimMap = {};

function readClaims(): ClaimMap {
  try {
    if (existsSync(STORE_PATH)) {
      const raw = readFileSync(STORE_PATH, "utf8");
      const parsed = JSON.parse(raw) as ClaimMap;
      return { ...parsed, ...memoryClaims };
    }
  } catch {
    /* ignore */
  }
  return { ...memoryClaims };
}

function writeClaim(rol: PrivilegedRole, claim: StoredClaim) {
  memoryClaims[rol] = claim;
  const all = { ...readClaims(), [rol]: claim };
  try {
    writeFileSync(STORE_PATH, JSON.stringify(all), { mode: 0o600 });
  } catch {
    /* ignore */
  }
}

function hashCode(code: string, salt?: string) {
  const useSalt = salt ?? randomBytes(16).toString("hex");
  const hash = scryptSync(code, useSalt, 32).toString("hex");
  return { salt: useSalt, hash };
}

function verifySecret(expected: string, provided: string): boolean {
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(provided, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function verifyClaimed(claim: StoredClaim, provided: string): boolean {
  const computed = scryptSync(provided, claim.salt, 32);
  const stored = Buffer.from(claim.hash, "hex");
  if (computed.length !== stored.length) return false;
  return timingSafeEqual(computed, stored);
}

function isPrivilegedRole(rol: unknown): rol is PrivilegedRole {
  return rol === "creador" || rol === "asociado" || rol === "superior";
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

export async function handleRoleAuthRequest(request: Request): Promise<Response> {
  if (request.method === "GET") {
    const claims = readClaims();
    const status: Record<PrivilegedRole, { configured: boolean }> = {
      creador: {
        configured: Boolean(process.env[ENV_MAP.creador]?.trim() || claims.creador),
      },
      asociado: {
        configured: Boolean(process.env[ENV_MAP.asociado]?.trim() || claims.asociado),
      },
      superior: {
        configured: Boolean(process.env[ENV_MAP.superior]?.trim() || claims.superior),
      },
    };
    return jsonResponse({ status });
  }

  if (request.method !== "POST") {
    return jsonResponse({ error: "Método no permitido" }, 405);
  }

  let body: { action?: string; rol?: string; code?: string } = {};
  try {
    body = (await request.json()) as { action?: string; rol?: string; code?: string };
  } catch {
    return jsonResponse({ error: "JSON inválido" }, 400);
  }

  if (!isPrivilegedRole(body.rol)) {
    return jsonResponse({ error: "Rol institucional inválido" }, 400);
  }

  const rol = body.rol;
  const code = (body.code ?? "").trim();
  const envCode = process.env[ENV_MAP[rol]]?.trim() ?? "";
  const claims = readClaims();

  if (body.action === "claim") {
    if (envCode !== "" || claims[rol]) {
      return jsonResponse(
        { ok: false, error: "El código de acceso para este rol ya fue configurado." },
        409,
      );
    }
    if (code.length < 6) {
      return jsonResponse(
        { ok: false, error: "El código de acceso inicial debe tener al menos 6 caracteres." },
        400,
      );
    }

    const otherRoles = (["creador", "asociado", "superior"] as const).filter((r) => r !== rol);
    for (const other of otherRoles) {
      const otherEnv = process.env[ENV_MAP[other]]?.trim() ?? "";
      const otherClaim = claims[other];
      if (
        (otherEnv !== "" && verifySecret(otherEnv, code)) ||
        (otherClaim && verifyClaimed(otherClaim, code))
      ) {
        return jsonResponse(
          {
            ok: false,
            error: "Cada rol debe tener un código único. Ese código ya está asignado a otro rol.",
          },
          409,
        );
      }
    }

    writeClaim(rol, hashCode(code));
    return jsonResponse({ ok: true, configured: true });
  }

  // Default action: verify
  if (!code) {
    return jsonResponse({ ok: false, valid: false, error: "Código de acceso requerido." }, 400);
  }

  if (envCode !== "") {
    const valid = verifySecret(envCode, code);
    return jsonResponse({ ok: valid, valid, needsSetup: false });
  }

  const claimed = claims[rol];
  if (!claimed) {
    return jsonResponse({
      ok: false,
      valid: false,
      needsSetup: true,
      error: "Aún no se configuró un código de acceso inicial para este rol.",
    });
  }

  const valid = verifyClaimed(claimed, code);
  return jsonResponse({ ok: valid, valid, needsSetup: false });
}
