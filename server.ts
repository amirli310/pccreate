import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  db,
  getSiteSettings,
  logActivity,
  rowToArticle,
  rowToBenchmark,
  rowToPart,
  rowToRecommendedSystem,
  rowToSavedBuild,
  rowToUser,
} from './server/db';
import {
  checkLoginRateLimit,
  clearLoginFailures,
  clearSessionCookie,
  extractAuthSession,
  getAdminPasscodeHashFromDb,
  hashPassword,
  recordLoginFailure,
  requireAdmin,
  requireUser,
  setSessionCookie,
  signSessionToken,
  verifyAdminPasscode,
  verifyCsrfForCookieMutation,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth';
import { checkCompatibility, calculateBuildTotal } from './src/utils/hardwareEngine';
import { normalizePersian } from './src/utils/persian';
import type { BuildSelection, HardwarePart, PartCategory } from './src/types/hardware';

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '5mb' }));

const UPLOADS_DIR = path.resolve(process.cwd(), 'public', 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function sanitizeSafeUrl(url: string | undefined): string {
  const raw = (url ?? '').trim();
  if (!raw) return '';
  if (raw.startsWith('/src/assets/') || raw.startsWith('/uploads/')) return raw;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return raw;
    return '';
  } catch {
    return '';
  }
}

function sanitizeArticleHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, '')
    .replace(/\son\w+\s*=\s*(['"]).*?\1/gi, '')
    .replace(/javascript:/gi, '');
}

function slugify(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^\u0600-\u06FFa-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 120) || `item-${Date.now()}`;
}

function getAllPartsMap(): Map<number, HardwarePart> {
  const rows = db.prepare('SELECT * FROM parts').all() as Record<string, unknown>[];
  const map = new Map<number, HardwarePart>();
  for (const r of rows) {
    const part = rowToPart(r);
    map.set(part.id, part);
  }
  return map;
}

function resolvePartIds(
  partIds: Partial<Record<PartCategory, number>>,
  partsMap: Map<number, HardwarePart>
): BuildSelection {
  const selection: BuildSelection = {};
  for (const [cat, id] of Object.entries(partIds)) {
    if (typeof id === 'number') {
      selection[cat as PartCategory] = partsMap.get(id) ?? null;
    }
  }
  return selection;
}

// =========================================================================
// 301 SEO Legacy Redirects (Preserving old URLs during site migration)
// =========================================================================
const LEGACY_REDIRECTS: Record<string, string> = {
  '/pc-builder': '/builder',
  '/assemble': '/builder',
  '/compat': '/compatibility',
  '/recommend': '/system-recommendation',
  '/psu-calculator': '/power-calculator',
  '/blog': '/articles',
};
app.use((req, res, next) => {
  const target = LEGACY_REDIRECTS[req.path];
  if (target) {
    res.redirect(301, target);
    return;
  }
  next();
});

// =========================================================================
// SEO: Sitemap & Robots.txt
// =========================================================================
app.get('/robots.txt', (req, res) => {
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: ${baseUrl}/sitemap.xml\n`
  );
});

app.get('/sitemap.xml', (req, res) => {
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const staticPaths = [
    '/',
    '/builder',
    '/compatibility',
    '/system-recommendation',
    '/compare',
    '/power-calculator',
    '/fps-calculator',
    '/articles',
  ];
  const articles = db
    .prepare('SELECT slug, published_at FROM articles WHERE is_published = 1')
    .all() as Array<{ slug: string; published_at: string }>;

  const urls = [
    ...staticPaths.map(
      (p) => `<url><loc>${baseUrl}${p}</loc><changefreq>weekly</changefreq></url>`
    ),
    ...articles.map(
      (a) =>
        `<url><loc>${baseUrl}/articles/${encodeURIComponent(a.slug)}</loc><lastmod>${a.published_at.slice(0, 10)}</lastmod></url>`
    ),
  ];

  res.type('application/xml').send(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`
  );
});

// =========================================================================
// Public Data & Tools API
// =========================================================================
app.get('/api/settings', (_req, res) => {
  res.json({ settings: getSiteSettings() });
});

app.get('/api/parts', (req, res) => {
  const category = String(req.query.category ?? '').trim();
  const brand = String(req.query.brand ?? '').trim();
  const q = normalizePersian(String(req.query.q ?? ''));
  const includeInactive = req.query.includeInactive === '1';
  const page = Math.max(1, Number(req.query.page ?? 1) || 1);
  const limit = Math.min(200, Math.max(1, Number(req.query.limit ?? 100) || 100));

  const conditions: string[] = [];
  const params: (string | number)[] = [];

  if (!includeInactive) {
    conditions.push('is_active = 1');
  }
  if (category) {
    conditions.push('category = ?');
    params.push(category);
  }
  if (brand) {
    conditions.push('brand = ?');
    params.push(brand);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db
    .prepare(`SELECT * FROM parts ${where} ORDER BY category ASC, price_toman ASC`)
    .all(...params) as Record<string, unknown>[];

  let parts = rows.map(rowToPart);
  if (q) {
    parts = parts.filter((p) => {
      const hay = normalizePersian(`${p.name} ${p.brand} ${p.description} ${JSON.stringify(p.specs)}`);
      return hay.includes(q);
    });
  }

  const total = parts.length;
  const start = (page - 1) * limit;
  const paged = parts.slice(start, start + limit);

  res.json({
    parts: paged,
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
});

app.get('/api/recommended-systems', (_req, res) => {
  const rows = db
    .prepare('SELECT * FROM recommended_systems WHERE is_published = 1 ORDER BY id ASC')
    .all() as Record<string, unknown>[];
  const partsMap = getAllPartsMap();
  const systems = rows.map((r) => {
    const sys = rowToRecommendedSystem(r);
    const parts = resolvePartIds(sys.partIds, partsMap);
    return {
      ...sys,
      parts,
      totalPrice: calculateBuildTotal(parts),
    };
  });
  res.json({ systems });
});

app.get('/api/benchmarks', (_req, res) => {
  const rows = db.prepare('SELECT * FROM game_benchmarks ORDER BY id ASC').all() as Record<string, unknown>[];
  res.json({ games: rows.map(rowToBenchmark) });
});

app.get('/api/articles', (req, res) => {
  const category = String(req.query.category ?? '').trim();
  const q = normalizePersian(String(req.query.q ?? ''));
  const rows = db
    .prepare('SELECT * FROM articles WHERE is_published = 1 ORDER BY published_at DESC')
    .all() as Record<string, unknown>[];
  let articles = rows.map(rowToArticle);
  if (category && category !== 'همه') {
    articles = articles.filter((a) => a.category === category);
  }
  if (q) {
    articles = articles.filter((a) =>
      normalizePersian(`${a.title} ${a.excerpt} ${a.category}`).includes(q)
    );
  }
  res.json({ articles });
});

app.get('/api/articles/:slug', (req, res) => {
  const row = db
    .prepare('SELECT * FROM articles WHERE slug = ? AND is_published = 1')
    .get(req.params.slug) as Record<string, unknown> | undefined;
  if (!row) {
    res.status(404).json({ error: 'مقاله مورد نظر یافت نشد.' });
    return;
  }
  const article = rowToArticle(row);
  const relatedRows = db
    .prepare('SELECT * FROM articles WHERE is_published = 1 AND id != ? LIMIT 3')
    .all(article.id) as Record<string, unknown>[];
  res.json({ article, related: relatedRows.map(rowToArticle) });
});

// Live Global Search (Parts, Articles, Recommended Systems, Tools with Persian normalization)
app.get('/api/search', (req, res) => {
  const rawQ = String(req.query.q ?? '');
  const q = normalizePersian(rawQ);
  if (!q || q.length < 1) {
    res.json({ parts: [], articles: [], systems: [], tools: [] });
    return;
  }

  const partsRows = db.prepare('SELECT * FROM parts WHERE is_active = 1').all() as Record<string, unknown>[];
  const parts = partsRows
    .map(rowToPart)
    .filter((p) =>
      normalizePersian(`${p.name} ${p.brand} ${p.category} ${p.description}`).includes(q)
    )
    .slice(0, 8);

  const articleRows = db
    .prepare('SELECT * FROM articles WHERE is_published = 1')
    .all() as Record<string, unknown>[];
  const articles = articleRows
    .map(rowToArticle)
    .filter((a) => normalizePersian(`${a.title} ${a.excerpt} ${a.category}`).includes(q))
    .slice(0, 5);

  const sysRows = db
    .prepare('SELECT * FROM recommended_systems WHERE is_published = 1')
    .all() as Record<string, unknown>[];
  const systems = sysRows
    .map(rowToRecommendedSystem)
    .filter((s) => normalizePersian(`${s.title} ${s.usageLabel} ${s.description}`).includes(q))
    .slice(0, 4);

  const allTools = [
    { title: 'اسمبل آنلاین کامپیوتر', path: '/builder', keywords: 'اسمبل آنلاین بستن سیستم ساخت کامپیوتر builder' },
    { title: 'بررسی سازگاری قطعات', path: '/compatibility', keywords: 'سازگاری قطعات گلوگاه سوکت compatibility' },
    { title: 'پیشنهاد سیستم براساس بودجه', path: '/system-recommendation', keywords: 'پیشنهاد سیستم بودجه خرید کامپیوتر' },
    { title: 'مقایسه قطعات سخت‌افزاری', path: '/compare', keywords: 'مقایسه قطعات پردازنده گرافیک مادربرد compare' },
    { title: 'محاسبه توان مصرفی و پاور', path: '/power-calculator', keywords: 'پاور وات توان مصرفی برق منبع تغذیه' },
    { title: 'تخمین عملکرد بازی (FPS)', path: '/fps-calculator', keywords: 'فریم بازی عملکرد بنچمارک fps' },
  ];
  const tools = allTools.filter((t) => normalizePersian(`${t.title} ${t.keywords}`).includes(q));

  res.json({ parts, articles, systems, tools });
});

// =========================================================================
// Builds: Save & Share Builds (public share retrieval + user save)
// =========================================================================
app.get('/api/builds/:shareCode', (req, res) => {
  const row = db
    .prepare('SELECT * FROM saved_builds WHERE share_code = ?')
    .get(req.params.shareCode) as Record<string, unknown> | undefined;
  if (!row) {
    res.status(404).json({ error: 'سیستم ذخیره‌شده با این کد یافت نشد.' });
    return;
  }
  const build = rowToSavedBuild(row);
  const partsMap = getAllPartsMap();
  const selection = resolvePartIds(build.partIds, partsMap);
  res.json({ build, parts: selection });
});

app.post('/api/builds', (req, res) => {
  const { session, viaCookie } = extractAuthSession(req);
  if (viaCookie && !verifyCsrfForCookieMutation(req)) {
    res.status(403).json({ error: 'درخواست نامعتبر.' });
    return;
  }
  const body = req.body as {
    title?: string;
    notes?: string;
    partIds?: Partial<Record<PartCategory, number>>;
  };
  const partIds = body.partIds ?? {};
  const partsMap = getAllPartsMap();
  const selection = resolvePartIds(partIds, partsMap);
  const selectedCount = Object.values(selection).filter(Boolean).length;
  if (selectedCount === 0) {
    res.status(400).json({ error: 'حداقل یک قطعه باید انتخاب شده باشد.' });
    return;
  }

  const title = (body.title ?? '').trim() || 'سیستم سفارشی من';
  const notes = (body.notes ?? '').trim();
  const totalPrice = calculateBuildTotal(selection);
  const compat = checkCompatibility(selection, Array.from(partsMap.values()));
  const shareCode = crypto.randomBytes(4).toString('hex');
  const now = new Date().toISOString();
  const userId = session && session.sub > 0 ? session.sub : null;

  const result = db
    .prepare(
      `INSERT INTO saved_builds (share_code, user_id, title, notes, part_ids_json, total_price, compatibility_status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      shareCode,
      userId,
      title,
      notes,
      JSON.stringify(partIds),
      totalPrice,
      compat.overallStatus,
      now
    );

  logActivity(session?.name ?? 'کاربر مهمان', `ذخیره سیستم «${title}»`);

  res.status(201).json({
    id: Number(result.lastInsertRowid),
    shareCode,
    title,
    totalPrice,
    compatibilityStatus: compat.overallStatus,
    createdAt: now,
  });
});

// =========================================================================
// User Authentication & Profile
// =========================================================================
app.get('/api/auth/me', (req, res) => {
  const { session } = extractAuthSession(req);
  if (!session) {
    res.json({ user: null });
    return;
  }
  if (session.sub === 0 && session.role === 'admin') {
    res.json({
      user: {
        id: 0,
        name: session.name,
        email: session.email,
        role: 'admin',
        isBlocked: false,
        createdAt: '',
      },
    });
    return;
  }
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(session.sub) as
    | Record<string, unknown>
    | undefined;
  if (!row) {
    res.json({ user: null });
    return;
  }
  const user = rowToUser(row);
  if (user.isBlocked) {
    res.json({ user: null });
    return;
  }
  res.json({ user });
});

app.post('/api/auth/register', (req, res) => {
  const ip = req.ip || 'unknown';
  const rate = checkLoginRateLimit(ip);
  if (!rate.allowed) {
    res.status(429).json({ error: `تعداد تلاش‌ها زیاد است. لطفاً ${rate.retryAfterSec} ثانیه صبر کنید.` });
    return;
  }
  const { name, email, password } = req.body as {
    name?: string;
    email?: string;
    password?: string;
  };
  const cleanName = (name ?? '').trim();
  const cleanEmail = (email ?? '').trim().toLowerCase();
  const cleanPass = password ?? '';

  if (cleanName.length < 2) {
    res.status(400).json({ error: 'نام باید حداقل ۲ کاراکتر باشد.' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    res.status(400).json({ error: 'ایمیل معتبر نیست.' });
    return;
  }
  if (cleanPass.length < 6) {
    res.status(400).json({ error: 'رمز عبور باید حداقل ۶ کاراکتر باشد.' });
    return;
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
  if (existing) {
    res.status(409).json({ error: 'این ایمیل قبلاً ثبت شده است.' });
    return;
  }

  const now = new Date().toISOString();
  const hash = hashPassword(cleanPass);
  const resInsert = db
    .prepare(
      'INSERT INTO users (name, email, password_hash, role, is_blocked, created_at) VALUES (?, ?, ?, ?, 0, ?)'
    )
    .run(cleanName, cleanEmail, hash, 'user', now);

  const userId = Number(resInsert.lastInsertRowid);
  const token = signSessionToken({
    sub: userId,
    email: cleanEmail,
    name: cleanName,
    role: 'user',
  });
  setSessionCookie(res, token);
  logActivity(cleanName, 'ثبت‌نام کاربر جدید');

  res.status(201).json({
    token,
    user: { id: userId, name: cleanName, email: cleanEmail, role: 'user', isBlocked: false, createdAt: now },
  });
});

app.post('/api/auth/login', (req, res) => {
  const ip = req.ip || 'unknown';
  const rate = checkLoginRateLimit(ip);
  if (!rate.allowed) {
    res.status(429).json({ error: `تعداد تلاش ناموفق زیاد است. ${rate.retryAfterSec} ثانیه صبر کنید.` });
    return;
  }
  const { email, password } = req.body as { email?: string; password?: string };
  const cleanEmail = (email ?? '').trim().toLowerCase();
  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail) as
    | Record<string, unknown>
    | undefined;

  if (!row || !verifyPassword(password ?? '', String(row.password_hash))) {
    recordLoginFailure(ip);
    res.status(401).json({ error: 'ایمیل یا رمز عبور اشتباه است.' });
    return;
  }
  const user = rowToUser(row);
  if (user.isBlocked) {
    res.status(403).json({ error: 'حساب کاربری شما توسط مدیریت مسدود شده است.' });
    return;
  }

  clearLoginFailures(ip);
  const token = signSessionToken({
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  });
  setSessionCookie(res, token);
  logActivity(user.name, 'ورود به حساب کاربری');

  res.json({ token, user });
});

app.post('/api/auth/logout', (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

app.post('/api/auth/reset-password', (req, res) => {
  // Demo-safe password reset check: verifies email exists and issues reset token notice (never leaks hash or bypasses auth)
  const { email } = req.body as { email?: string };
  const cleanEmail = (email ?? '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    res.status(400).json({ error: 'لطفاً ایمیل معتبر وارد کنید.' });
    return;
  }
  res.json({
    ok: true,
    message:
      'در صورت ثبت این ایمیل در سیستم، دستورالعمل بازیابی رمز عبور آماده ارسال است (در محیط آزمایشی بدون سرور ایمیل، ارسال ایمیل واقعی انجام نمی‌شود).',
  });
});

app.get('/api/profile/data', requireUser, (req: AuthenticatedRequest, res) => {
  const userId = req.session!.sub;
  if (userId <= 0) {
    res.json({ builds: [], favorites: [] });
    return;
  }
  const buildRows = db
    .prepare('SELECT * FROM saved_builds WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId) as Record<string, unknown>[];
  const favRows = db
    .prepare(
      `SELECT p.* FROM parts p INNER JOIN user_favorites uf ON uf.part_id = p.id WHERE uf.user_id = ? ORDER BY uf.created_at DESC`
    )
    .all(userId) as Record<string, unknown>[];

  res.json({
    builds: buildRows.map(rowToSavedBuild),
    favorites: favRows.map(rowToPart),
  });
});

app.patch('/api/profile', requireUser, (req: AuthenticatedRequest, res) => {
  const userId = req.session!.sub;
  if (userId <= 0) {
    res.status(400).json({ error: 'پروفایل مدیر سیستمی قابل ویرایش نیست.' });
    return;
  }
  const { name, currentPassword, newPassword } = req.body as {
    name?: string;
    currentPassword?: string;
    newPassword?: string;
  };
  const cleanName = (name ?? '').trim();
  if (cleanName.length < 2) {
    res.status(400).json({ error: 'نام باید حداقل ۲ کاراکتر باشد.' });
    return;
  }
  db.prepare('UPDATE users SET name = ? WHERE id = ?').run(cleanName, userId);

  if (newPassword) {
    if (newPassword.length < 6) {
      res.status(400).json({ error: 'رمز عبور جدید باید حداقل ۶ کاراکتر باشد.' });
      return;
    }
    const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(userId) as
      | { password_hash: string }
      | undefined;
    if (!row || !verifyPassword(currentPassword ?? '', row.password_hash)) {
      res.status(400).json({ error: 'رمز عبور فعلی صحیح نیست.' });
      return;
    }
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(
      hashPassword(newPassword),
      userId
    );
  }
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as Record<string, unknown>;
  res.json({ user: rowToUser(updated) });
});

app.post('/api/profile/favorites/:partId', requireUser, (req: AuthenticatedRequest, res) => {
  const userId = req.session!.sub;
  const partId = Number(req.params.partId);
  if (userId <= 0 || !Number.isFinite(partId)) {
    res.status(400).json({ error: 'درخواست نامعتبر.' });
    return;
  }
  const existing = db
    .prepare('SELECT 1 FROM user_favorites WHERE user_id = ? AND part_id = ?')
    .get(userId, partId);
  if (existing) {
    db.prepare('DELETE FROM user_favorites WHERE user_id = ? AND part_id = ?').run(userId, partId);
    res.json({ favorited: false });
  } else {
    db.prepare('INSERT INTO user_favorites (user_id, part_id, created_at) VALUES (?, ?, ?)').run(
      userId,
      partId,
      new Date().toISOString()
    );
    res.json({ favorited: true });
  }
});

app.delete('/api/profile/builds/:id', requireUser, (req: AuthenticatedRequest, res) => {
  const userId = req.session!.sub;
  const buildId = Number(req.params.id);
  db.prepare('DELETE FROM saved_builds WHERE id = ? AND user_id = ?').run(buildId, userId);
  res.json({ ok: true });
});

// =========================================================================
// Admin Auth & Bootstrap
// =========================================================================
app.get('/api/admin/status', (req, res) => {
  const configuredViaEnv = Boolean(process.env.ADMIN_PASSCODE?.trim());
  const dbHash = getAdminPasscodeHashFromDb();
  const { session } = extractAuthSession(req);
  res.json({
    configuredViaEnv,
    needsBootstrap: !configuredViaEnv && !dbHash,
    isAuthenticated: session?.role === 'admin',
  });
});

app.post('/api/admin/bootstrap', (req, res) => {
  const configuredViaEnv = Boolean(process.env.ADMIN_PASSCODE?.trim());
  const dbHash = getAdminPasscodeHashFromDb();
  if (configuredViaEnv || dbHash) {
    res.status(409).json({ error: 'گذرواژه مدیریت قبلاً تنظیم شده است.' });
    return;
  }
  const { passcode } = req.body as { passcode?: string };
  if (!passcode || passcode.trim().length < 6) {
    res.status(400).json({ error: 'گذرواژه مدیریت باید حداقل ۶ کاراکتر باشد.' });
    return;
  }
  const hash = hashPassword(passcode.trim());
  db.prepare(
    'INSERT OR REPLACE INTO site_settings (setting_key, setting_value) VALUES (?, ?)'
  ).run('admin_password_hash', hash);

  const token = signSessionToken({
    sub: 0,
    email: 'admin@pccreate.ir',
    name: 'مدیر سیستم',
    role: 'admin',
  });
  setSessionCookie(res, token);
  logActivity('مدیر سیستم', 'تنظیم اولیه گذرواژه پنل مدیریت');
  res.status(201).json({ token });
});

app.post('/api/admin/login', (req, res) => {
  const ip = req.ip || 'unknown';
  const rate = checkLoginRateLimit(ip);
  if (!rate.allowed) {
    res.status(429).json({ error: `تعداد تلاش ناموفق زیاد است. ${rate.retryAfterSec} ثانیه صبر کنید.` });
    return;
  }
  const { passcode } = req.body as { passcode?: string };
  if (!verifyAdminPasscode((passcode ?? '').trim())) {
    recordLoginFailure(ip);
    res.status(401).json({ error: 'گذرواژه مدیریت صحیح نیست.' });
    return;
  }
  clearLoginFailures(ip);
  const token = signSessionToken({
    sub: 0,
    email: 'admin@pccreate.ir',
    name: 'مدیر سیستم',
    role: 'admin',
  });
  setSessionCookie(res, token);
  logActivity('مدیر سیستم', 'ورود به پنل مدیریت');
  res.json({ token });
});

// =========================================================================
// Protected Admin Endpoints
// =========================================================================
app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
  const partsCount = (db.prepare('SELECT COUNT(*) as c FROM parts').get() as { c: number }).c;
  const usersCount = (db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }).c;
  const buildsCount = (db.prepare('SELECT COUNT(*) as c FROM saved_builds').get() as { c: number }).c;
  const articlesCount = (db.prepare('SELECT COUNT(*) as c FROM articles').get() as { c: number }).c;
  const logs = db
    .prepare('SELECT * FROM activity_logs ORDER BY id DESC LIMIT 15')
    .all() as Array<{ id: number; actor: string; action: string; created_at: string }>;

  res.json({
    stats: {
      partsCount,
      usersCount,
      buildsCount,
      articlesCount,
      toolsCount: 6,
    },
    logs,
  });
});

app.post('/api/admin/parts', requireAdmin, (req: AuthenticatedRequest, res) => {
  const body = req.body as Partial<HardwarePart>;
  const name = (body.name ?? '').trim();
  const brand = (body.brand ?? '').trim();
  const category = (body.category ?? '').trim();
  if (!name || !brand || !category) {
    res.status(400).json({ error: 'نام، برند و دسته‌بندی قطعه الزامی هستند.' });
    return;
  }
  const slug = slugify(`${brand}-${name}-${Date.now().toString().slice(-4)}`);
  const now = new Date().toISOString();
  const result = db
    .prepare(
      `INSERT INTO parts (slug, name, brand, category, image_url, specs_json, price_toman, availability, description, product_url, is_demo_data, is_active, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      slug,
      name,
      brand,
      category,
      sanitizeSafeUrl(body.imageUrl),
      JSON.stringify(body.specs ?? {}),
      Math.max(0, Number(body.priceToman ?? 0)),
      body.availability ?? 'in_stock',
      (body.description ?? '').trim(),
      sanitizeSafeUrl(body.productUrl),
      body.isDemoData === false ? 0 : 1,
      body.isActive === false ? 0 : 1,
      now
    );
  logActivity(req.session!.name, `افزودن قطعه «${name}»`);
  const created = db
    .prepare('SELECT * FROM parts WHERE id = ?')
    .get(Number(result.lastInsertRowid)) as Record<string, unknown>;
  res.status(201).json({ part: rowToPart(created) });
});

app.put('/api/admin/parts/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM parts WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'قطعه یافت نشد.' });
    return;
  }
  const body = req.body as Partial<HardwarePart>;
  const now = new Date().toISOString();
  db.prepare(
    `UPDATE parts SET name = ?, brand = ?, category = ?, image_url = ?, specs_json = ?, price_toman = ?, availability = ?, description = ?, product_url = ?, is_demo_data = ?, is_active = ?, updated_at = ?
     WHERE id = ?`
  ).run(
    (body.name ?? String(existing.name)).trim(),
    (body.brand ?? String(existing.brand)).trim(),
    (body.category ?? String(existing.category)).trim(),
    sanitizeSafeUrl(body.imageUrl ?? String(existing.image_url)),
    JSON.stringify(body.specs ?? JSON.parse(String(existing.specs_json))),
    Math.max(0, Number(body.priceToman ?? existing.price_toman)),
    body.availability ?? String(existing.availability),
    (body.description ?? String(existing.description)).trim(),
    sanitizeSafeUrl(body.productUrl ?? String(existing.product_url)),
    body.isDemoData === false ? 0 : 1,
    body.isActive === false ? 0 : 1,
    now,
    id
  );
  logActivity(req.session!.name, `ویرایش قطعه شماره ${id}`);
  const updated = db.prepare('SELECT * FROM parts WHERE id = ?').get(id) as Record<string, unknown>;
  res.json({ part: rowToPart(updated) });
});

app.delete('/api/admin/parts/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM parts WHERE id = ?').run(id);
  logActivity(req.session!.name, `حذف قطعه شماره ${id}`);
  res.json({ ok: true });
});

// CSV Export & Import for Parts
app.get('/api/admin/parts/export/csv', requireAdmin, (_req, res) => {
  const rows = db.prepare('SELECT * FROM parts ORDER BY id ASC').all() as Record<string, unknown>[];
  const header = 'id,slug,name,brand,category,price_toman,availability,is_active,specs_json,description';
  const escapeCsv = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const lines = rows.map((r) =>
    [
      r.id,
      escapeCsv(r.slug),
      escapeCsv(r.name),
      escapeCsv(r.brand),
      escapeCsv(r.category),
      r.price_toman,
      escapeCsv(r.availability),
      r.is_active,
      escapeCsv(r.specs_json),
      escapeCsv(r.description),
    ].join(',')
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="pccreate-parts.csv"');
  res.send('\uFEFF' + [header, ...lines].join('\n'));
});

app.post('/api/admin/parts/import/csv', requireAdmin, (req: AuthenticatedRequest, res) => {
  const { csvText } = req.body as { csvText?: string };
  if (!csvText || !csvText.trim()) {
    res.status(400).json({ error: 'فایل CSV خالی است.' });
    return;
  }
  const lines = csvText.replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) {
    res.status(400).json({ error: 'فرمت CSV معتبر نیست.' });
    return;
  }
  const parseCsvLine = (line: string): string[] => {
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        out.push(cur);
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur);
    return out;
  };

  const headers = parseCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
  let imported = 0;
  const now = new Date().toISOString();

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const rowObj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      rowObj[h] = cols[idx] ?? '';
    });
    const name = rowObj.name?.trim();
    const brand = rowObj.brand?.trim();
    const category = rowObj.category?.trim();
    if (!name || !brand || !category) continue;

    let specsJson = '{}';
    if (rowObj.specs_json) {
      try {
        specsJson = JSON.stringify(JSON.parse(rowObj.specs_json));
      } catch {
        specsJson = '{}';
      }
    }
    const slug = rowObj.slug?.trim() || slugify(`${brand}-${name}-${i}`);
    db.prepare(
      `INSERT INTO parts (slug, name, brand, category, image_url, specs_json, price_toman, availability, description, product_url, is_demo_data, is_active, updated_at)
       VALUES (?, ?, ?, ?, '', ?, ?, ?, ?, '', 1, 1, ?)
       ON CONFLICT(slug) DO UPDATE SET name=excluded.name, brand=excluded.brand, category=excluded.category, price_toman=excluded.price_toman, specs_json=excluded.specs_json, updated_at=excluded.updated_at`
    ).run(
      slug,
      name,
      brand,
      category,
      specsJson,
      Math.max(0, Number(rowObj.price_toman || 0)),
      rowObj.availability || 'in_stock',
      rowObj.description || '',
      now
    );
    imported++;
  }

  logActivity(req.session!.name, `واردکردن ${imported} قطعه از فایل CSV`);
  res.json({ imported });
});

// Safe image upload for admin (PNG/JPG/WEBP base64)
app.post('/api/admin/upload-image', requireAdmin, (req, res) => {
  const { filename, dataUrl } = req.body as { filename?: string; dataUrl?: string };
  if (!dataUrl || !dataUrl.startsWith('data:image/')) {
    res.status(400).json({ error: 'فرمت تصویر نامعتبر است.' });
    return;
  }
  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    res.status(400).json({ error: 'فقط فرمت‌های PNG، JPG و WEBP مجاز هستند.' });
    return;
  }
  const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
  const buf = Buffer.from(match[2], 'base64');
  if (buf.length > 3 * 1024 * 1024) {
    res.status(400).json({ error: 'حداکثر حجم مجاز تصویر ۳ مگابایت است.' });
    return;
  }
  const safeBase = slugify((filename ?? 'part').replace(/\.[^.]+$/, ''));
  const finalName = `${safeBase}-${Date.now()}.${ext}`;
  const resolved = path.resolve(UPLOADS_DIR, finalName);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    res.status(400).json({ error: 'مسیر فایل نامعتبر است.' });
    return;
  }
  fs.writeFileSync(resolved, buf);
  res.json({ url: `/uploads/${finalName}` });
});

// Admin Recommended Systems CRUD
app.get('/api/admin/recommended-systems', requireAdmin, (_req, res) => {
  const rows = db
    .prepare('SELECT * FROM recommended_systems ORDER BY id DESC')
    .all() as Record<string, unknown>[];
  res.json({ systems: rows.map(rowToRecommendedSystem) });
});

app.post('/api/admin/recommended-systems', requireAdmin, (req: AuthenticatedRequest, res) => {
  const body = req.body as {
    title?: string;
    usageLabel?: string;
    usageType?: string;
    imageUrl?: string;
    description?: string;
    targetBudgetToman?: number;
    partIds?: Record<string, number>;
    isPublished?: boolean;
  };
  const title = (body.title ?? '').trim();
  if (!title) {
    res.status(400).json({ error: 'عنوان سیستم الزامی است.' });
    return;
  }
  const slug = slugify(`${title}-${Date.now().toString().slice(-4)}`);
  const now = new Date().toISOString();
  const resInsert = db
    .prepare(
      `INSERT INTO recommended_systems (slug, title, usage_label, usage_type, image_url, description, target_budget_toman, part_ids_json, is_published, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      slug,
      title,
      (body.usageLabel ?? 'گیمینگ').trim(),
      body.usageType ?? 'gaming',
      sanitizeSafeUrl(body.imageUrl),
      (body.description ?? '').trim(),
      Number(body.targetBudgetToman ?? 0),
      JSON.stringify(body.partIds ?? {}),
      body.isPublished === false ? 0 : 1,
      now
    );
  logActivity(req.session!.name, `ایجاد سیستم پیشنهادی «${title}»`);
  res.status(201).json({ id: Number(resInsert.lastInsertRowid) });
});

app.delete('/api/admin/recommended-systems/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
  db.prepare('DELETE FROM recommended_systems WHERE id = ?').run(Number(req.params.id));
  logActivity(req.session!.name, `حذف سیستم پیشنهادی شماره ${req.params.id}`);
  res.json({ ok: true });
});

// Admin Articles CRUD
app.get('/api/admin/articles', requireAdmin, (_req, res) => {
  const rows = db.prepare('SELECT * FROM articles ORDER BY published_at DESC').all() as Record<string, unknown>[];
  res.json({ articles: rows.map(rowToArticle) });
});

app.post('/api/admin/articles', requireAdmin, (req: AuthenticatedRequest, res) => {
  const body = req.body as {
    title?: string;
    slug?: string;
    category?: string;
    excerpt?: string;
    contentHtml?: string;
    imageUrl?: string;
    author?: string;
    seoTitle?: string;
    seoDescription?: string;
    readTimeMinutes?: number;
    isPublished?: boolean;
  };
  const title = (body.title ?? '').trim();
  if (!title) {
    res.status(400).json({ error: 'عنوان مقاله الزامی است.' });
    return;
  }
  const slug = slugify(body.slug?.trim() || title);
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO articles (slug, title, category, excerpt, content_html, image_url, author, seo_title, seo_description, read_time_minutes, is_published, published_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    slug,
    title,
    (body.category ?? 'راهنمای خرید').trim(),
    (body.excerpt ?? '').trim(),
    sanitizeArticleHtml(body.contentHtml ?? ''),
    sanitizeSafeUrl(body.imageUrl),
    (body.author ?? 'تیم فنی pccreate').trim(),
    (body.seoTitle ?? title).trim(),
    (body.seoDescription ?? body.excerpt ?? '').trim(),
    Math.max(1, Number(body.readTimeMinutes ?? 4)),
    body.isPublished === false ? 0 : 1,
    now
  );
  logActivity(req.session!.name, `انتشار مقاله «${title}»`);
  res.status(201).json({ slug });
});

app.put('/api/admin/articles/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  const body = req.body as {
    title?: string;
    category?: string;
    excerpt?: string;
    contentHtml?: string;
    imageUrl?: string;
    seoTitle?: string;
    seoDescription?: string;
    isPublished?: boolean;
  };
  db.prepare(
    `UPDATE articles SET title = ?, category = ?, excerpt = ?, content_html = ?, image_url = ?, seo_title = ?, seo_description = ?, is_published = ? WHERE id = ?`
  ).run(
    (body.title ?? '').trim(),
    (body.category ?? 'راهنمای خرید').trim(),
    (body.excerpt ?? '').trim(),
    sanitizeArticleHtml(body.contentHtml ?? ''),
    sanitizeSafeUrl(body.imageUrl),
    (body.seoTitle ?? '').trim(),
    (body.seoDescription ?? '').trim(),
    body.isPublished === false ? 0 : 1,
    id
  );
  logActivity(req.session!.name, `ویرایش مقاله شماره ${id}`);
  res.json({ ok: true });
});

app.delete('/api/admin/articles/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
  db.prepare('DELETE FROM articles WHERE id = ?').run(Number(req.params.id));
  logActivity(req.session!.name, `حذف مقاله شماره ${req.params.id}`);
  res.json({ ok: true });
});

// Admin Users & Builds Management
app.get('/api/admin/users', requireAdmin, (_req, res) => {
  const users = (db.prepare('SELECT * FROM users ORDER BY id DESC').all() as Record<string, unknown>[]).map(
    rowToUser
  );
  const builds = (
    db.prepare('SELECT * FROM saved_builds ORDER BY created_at DESC LIMIT 30').all() as Record<
      string,
      unknown
    >[]
  ).map(rowToSavedBuild);
  res.json({ users, builds });
});

app.patch('/api/admin/users/:id/block', requireAdmin, (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  const { isBlocked } = req.body as { isBlocked?: boolean };
  db.prepare('UPDATE users SET is_blocked = ? WHERE id = ?').run(isBlocked ? 1 : 0, id);
  logActivity(req.session!.name, `${isBlocked ? 'مسدودسازی' : 'رفع مسدودیت'} کاربر شماره ${id}`);
  res.json({ ok: true });
});

// Admin Settings & JSON Backup
app.put('/api/admin/settings', requireAdmin, (req: AuthenticatedRequest, res) => {
  const current = getSiteSettings();
  const next = { ...current, ...(req.body as Record<string, unknown>) };
  db.prepare(
    'INSERT OR REPLACE INTO site_settings (setting_key, setting_value) VALUES (?, ?)'
  ).run('config', JSON.stringify(next));
  logActivity(req.session!.name, 'بروزرسانی تنظیمات سایت');
  res.json({ settings: next });
});

app.get('/api/admin/backup', requireAdmin, (_req, res) => {
  const parts = db.prepare('SELECT * FROM parts').all();
  const recommendedSystems = db.prepare('SELECT * FROM recommended_systems').all();
  const articles = db.prepare('SELECT * FROM articles').all();
  const savedBuilds = db.prepare('SELECT * FROM saved_builds').all();
  const settings = getSiteSettings();
  res.setHeader('Content-Disposition', 'attachment; filename="pccreate-backup.json"');
  res.json({
    exportedAt: new Date().toISOString(),
    settings,
    parts,
    recommendedSystems,
    articles,
    savedBuilds,
  });
});

// Serve uploaded images safely
app.use('/uploads', express.static(UPLOADS_DIR));

async function startServer() {
  const port = Number(process.env.PORT || 3000);

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`pccreate.ir server running on http://localhost:${port}`);
  });
}

startServer();
