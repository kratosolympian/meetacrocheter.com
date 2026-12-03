interface KVNamespaceLike {
  get(key: string, type?: "text"): Promise<string | null>;
  getWithMetadata<Metadata = unknown>(
    key: string,
    type: "arrayBuffer"
  ): Promise<{ value: ArrayBuffer | null; metadata: Metadata | null }>;
  put(
    key: string,
    value: string | ArrayBuffer | ArrayBufferView,
    options?: { metadata?: Record<string, unknown>; expirationTtl?: number }
  ): Promise<void>;
  delete(key: string): Promise<void>;
}

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  SITE_CONTENT: KVNamespaceLike;
  ADMIN_PASSWORD?: string;
}

const CONTENT_KEY = "content:v1";
const COOKIE_NAME = "mac_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_TTL_SECONDS = 60 * 15; // 15 minutes

function json(data: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...headers,
    },
  });
}

function getCookie(request: Request, name: string): string | null {
  const header = request.headers.get("Cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

async function getSigningKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function createSessionToken(secret: string): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const payload = String(exp);
  const key = await getSigningKey(secret);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return `${payload}.${toBase64Url(new Uint8Array(sig))}`;
}

async function verifySessionToken(token: string | null, secret?: string): Promise<boolean> {
  if (!token || !secret) return false;
  const [payload, sigB64] = token.split(".");
  if (!payload || !sigB64) return false;
  const exp = Number(payload);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;
  try {
    const key = await getSigningKey(secret);
    const sigBytes = fromBase64Url(sigB64);
    return await crypto.subtle.verify("HMAC", key, sigBytes, new TextEncoder().encode(payload));
  } catch {
    return false;
  }
}

async function isAuthenticated(request: Request, env: Env): Promise<boolean> {
  const token = getCookie(request, COOKIE_NAME);
  return verifySessionToken(token, env.ADMIN_PASSWORD);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    if (pathname === "/api/auth/me" && request.method === "GET") {
      const authenticated = await isAuthenticated(request, env);
      return json({ authenticated });
    }

    if (pathname === "/api/login" && request.method === "POST") {
      if (!env.ADMIN_PASSWORD) {
        return json({ error: "Admin password is not configured on the server." }, 503);
      }
      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      const rateKey = `ratelimit:login:${ip}`;
      const attemptsRaw = await env.SITE_CONTENT.get(rateKey, "text");
      const attempts = attemptsRaw ? Number(attemptsRaw) || 0 : 0;
      if (attempts >= MAX_LOGIN_ATTEMPTS) {
        return json({ error: "Too many failed attempts. Please wait 15 minutes and try again." }, 429);
      }

      const body = (await request.json().catch(() => null)) as { password?: string } | null;
      const submitted = body?.password ?? "";
      // Constant-time comparison via HMAC digest equality
      const key = await getSigningKey("mac-login-compare");
      const a = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(submitted)));
      const b = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(env.ADMIN_PASSWORD)));
      let diff = a.length ^ b.length;
      for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
      if (diff !== 0) {
        const nextAttempts = attempts + 1;
        await env.SITE_CONTENT.put(rateKey, String(nextAttempts), { expirationTtl: LOCKOUT_TTL_SECONDS });
        const remaining = MAX_LOGIN_ATTEMPTS - nextAttempts;
        return json(
          {
            error:
              remaining > 0
                ? `Incorrect password. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
                : "Too many failed attempts. Locked out for 15 minutes.",
          },
          remaining > 0 ? 401 : 429
        );
      }

      await env.SITE_CONTENT.delete(rateKey);
      const token = await createSessionToken(env.ADMIN_PASSWORD);
      const isHttps = url.protocol === "https:";
      const cookie = `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_TTL_SECONDS}${isHttps ? "; Secure" : ""}`;
      return json({ ok: true }, 200, { "Set-Cookie": cookie });
    }

    if (pathname === "/api/logout" && request.method === "POST") {
      const isHttps = url.protocol === "https:";
      const cookie = `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${isHttps ? "; Secure" : ""}`;
      return json({ ok: true }, 200, { "Set-Cookie": cookie });
    }

    if (pathname === "/api/content" && request.method === "GET") {
      const raw = await env.SITE_CONTENT.get(CONTENT_KEY, "text");
      if (!raw) return json({ content: null });
      try {
        return json({ content: JSON.parse(raw) });
      } catch {
        return json({ content: null });
      }
    }

    if (pathname === "/api/content" && request.method === "PUT") {
      if (!(await isAuthenticated(request, env))) {
        return json({ error: "Unauthorized" }, 401);
      }
      const body = await request.json().catch(() => null);
      if (!body || typeof body !== "object") {
        return json({ error: "Invalid JSON payload" }, 400);
      }
      await env.SITE_CONTENT.put(CONTENT_KEY, JSON.stringify(body));
      return json({ ok: true });
    }

    if (pathname === "/api/upload" && request.method === "POST") {
      if (!(await isAuthenticated(request, env))) {
        return json({ error: "Unauthorized" }, 401);
      }
      const reqType = request.headers.get("Content-Type") || "";
      let buffer: ArrayBuffer;
      let contentType = "image/jpeg";

      if (reqType.startsWith("application/json")) {
        const body = (await request.json().catch(() => null)) as { data?: string; contentType?: string } | null;
        if (!body?.data) {
          return json({ error: "Missing image data" }, 400);
        }
        contentType = (body.contentType || "image/jpeg").split(";")[0].trim();
        const binary = atob(body.data);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        buffer = bytes.buffer;
      } else if (reqType.startsWith("image/")) {
        contentType = reqType.split(";")[0].trim();
        buffer = await request.arrayBuffer();
      } else {
        const form = await request.formData().catch(() => null);
        const file = form?.get("file");
        if (!file || typeof file === "string") {
          return json({ error: "Missing image file" }, 400);
        }
        contentType = file.type || "image/jpeg";
        buffer = await file.arrayBuffer();
      }

      if (!contentType.startsWith("image/")) {
        return json({ error: "Only image files are allowed" }, 400);
      }
      if (buffer.byteLength === 0) {
        return json({ error: "Empty image file" }, 400);
      }
      if (buffer.byteLength > 10 * 1024 * 1024) {
        return json({ error: "Image must be under 10 MB" }, 400);
      }
      const id = crypto.randomUUID();
      await env.SITE_CONTENT.put(`media:${id}`, buffer, {
        metadata: { contentType },
      });
      return json({ url: `/api/media/${id}` });
    }

    if (pathname.startsWith("/api/media/") && request.method === "GET") {
      const id = pathname.slice("/api/media/".length);
      if (!id || id.includes("/")) return new Response("Not found", { status: 404 });
      const { value, metadata } = await env.SITE_CONTENT.getWithMetadata<{ contentType?: string }>(
        `media:${id}`,
        "arrayBuffer"
      );
      if (!value) return new Response("Not found", { status: 404 });
      return new Response(value, {
        headers: {
          "Content-Type": metadata?.contentType || "image/jpeg",
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    }

    return env.ASSETS.fetch(request);
  },
};
