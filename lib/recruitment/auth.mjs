import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { RequestError } from "./validation.mjs";

const scrypt = promisify(scryptCallback);

export const SESSION_COOKIE_NAME = "ausl_admin_session";
export const SESSION_DURATION_SECONDS = 7 * 24 * 60 * 60; // 7 days

export function validatePasswordStrength(password, label = "Password") {
  if (typeof password !== "string" || password.length < 12) {
    throw new RequestError(`${label} must be at least 12 characters long.`);
  }
  if (password.length > 200) {
    throw new RequestError(`${label} must be 200 characters or less.`);
  }
  return password;
}

export async function hashPassword(password) {
  validatePasswordStrength(password);
  const salt = randomBytes(16).toString("hex");
  const derived = await scrypt(password, salt, 64);
  return `scrypt$${salt}$${Buffer.from(derived).toString("hex")}`;
}

export async function verifyPassword(password, storedHash) {
  if (typeof password !== "string" || typeof storedHash !== "string") return false;
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hexKey] = parts;
  try {
    const expected = Buffer.from(hexKey, "hex");
    const actual = Buffer.from(await scrypt(password, salt, expected.length));
    if (expected.length !== actual.length) return false;
    return timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

export function generateSessionToken() {
  return randomBytes(32).toString("base64url");
}

export function hashSessionToken(token) {
  return createHash("sha256").update(String(token)).digest("hex");
}

export function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader || typeof cookieHeader !== "string") return out;
  for (const part of cookieHeader.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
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

export function extractSessionToken(req) {
  const bearer = req.headers?.authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (bearer) return bearer.trim();
  const cookies = parseCookies(req.headers?.cookie);
  return cookies[SESSION_COOKIE_NAME] || null;
}

export function buildSessionCookie(token, maxAgeSeconds = SESSION_DURATION_SECONDS) {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (process.env.NODE_ENV === "production") {
    parts.push("Secure");
  }
  return parts.join("; ");
}

export function clearSessionCookie() {
  return buildSessionCookie("", 0);
}
