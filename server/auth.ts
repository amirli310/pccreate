import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { db } from './db';

const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  const envSecret = process.env.SESSION_SECRET?.trim();
  return envSecret && envSecret.length >= 16 ? envSecret : EPHEMERAL_SECRET;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export interface SessionPayload {
  sub: number; // 0 for standalone admin passcode session, >0 for user id
  email: string;
  name: string;
  role: 'user' | 'admin';
  exp: number;
}

export function signSessionToken(payload: Omit<SessionPayload, 'exp'>): string {
  const full: SessionPayload = {
    ...payload,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(full)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

export function setSessionCookie(res: Response, token: string): void {
  res.setHeader(
    'Set-Cookie',
    `pccreate_session=${encodeURIComponent(token)}; Path=/; Max-Age=${7 * 24 * 60 * 60}; HttpOnly; Secure; SameSite=None; Partitioned`
  );
}

export function clearSessionCookie(res: Response): void {
  res.setHeader(
    'Set-Cookie',
    'pccreate_session=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned'
  );
}

export function extractAuthSession(req: Request): {
  session: SessionPayload | null;
  viaCookie: boolean;
} {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    return { session: verifySessionToken(token), viaCookie: false };
  }
  const cookies = parseCookies(req.headers.cookie);
  if (cookies.pccreate_session) {
    return { session: verifySessionToken(cookies.pccreate_session), viaCookie: true };
  }
  return { session: null, viaCookie: false };
}

export function verifyCsrfForCookieMutation(req: Request): boolean {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;
  if (req.headers['x-requested-with'] === 'pccreate-spa') return true;
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string | undefined) || req.headers.host;
  if (!origin || !host) return false;
  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}

export interface AuthenticatedRequest extends Request {
  session?: SessionPayload;
}

export function requireUser(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const { session, viaCookie } = extractAuthSession(req);
  if (!session) {
    res.status(401).json({ error: 'برای انجام این عملیات باید وارد حساب کاربری شوید.' });
    return;
  }
  if (viaCookie && !verifyCsrfForCookieMutation(req)) {
    res.status(403).json({ error: 'درخواست نامعتبر (بررسی امنیتی Origin).' });
    return;
  }
  if (session.sub > 0) {
    const userRow = db
      .prepare('SELECT id, is_blocked, role FROM users WHERE id = ?')
      .get(session.sub) as { id: number; is_blocked: number; role: string } | undefined;
    if (!userRow) {
      res.status(401).json({ error: 'حساب کاربری یافت نشد.' });
      return;
    }
    if (userRow.is_blocked) {
      res.status(403).json({ error: 'این حساب کاربری مسدود شده است.' });
      return;
    }
  }
  req.session = session;
  next();
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const { session, viaCookie } = extractAuthSession(req);
  if (!session || session.role !== 'admin') {
    res.status(403).json({ error: 'دسترسی فقط برای مدیر مجاز سیستم امکان‌پذیر است.' });
    return;
  }
  if (viaCookie && !verifyCsrfForCookieMutation(req)) {
    res.status(403).json({ error: 'درخواست نامعتبر (بررسی امنیتی Origin).' });
    return;
  }
  req.session = session;
  next();
}

// Rate limiter for auth attempts
const attemptsMap = new Map<string, { count: number; resetAt: number }>();

export function checkLoginRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const entry = attemptsMap.get(ip);
  if (!entry || entry.resetAt < now) {
    return { allowed: true, retryAfterSec: 0 };
  }
  if (entry.count >= 8) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function recordLoginFailure(ip: string): void {
  const now = Date.now();
  const entry = attemptsMap.get(ip);
  if (!entry || entry.resetAt < now) {
    attemptsMap.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
  } else {
    entry.count += 1;
  }
}

export function clearLoginFailures(ip: string): void {
  attemptsMap.delete(ip);
}

export function getAdminPasscodeHashFromDb(): string | null {
  const row = db
    .prepare('SELECT setting_value FROM site_settings WHERE setting_key = ?')
    .get('admin_password_hash') as { setting_value?: string } | undefined;
  return row?.setting_value ?? null;
}

export function verifyAdminPasscode(passcode: string): boolean {
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  if (envPasscode) {
    const a = Buffer.from(passcode);
    const b = Buffer.from(envPasscode);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  const storedHash = getAdminPasscodeHashFromDb();
  if (!storedHash) return false;
  return verifyPassword(passcode, storedHash);
}
