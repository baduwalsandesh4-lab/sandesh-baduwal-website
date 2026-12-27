import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const DATA_DIR = path.resolve(__dirname, '.data');
const AUTH_FILE = path.resolve(DATA_DIR, 'admin-auth.json');
const UPLOAD_DIR = path.resolve(__dirname, 'public', 'uploads');

// Session signing secret: uses env var when supplied, otherwise secure random in-memory key
const SESSION_SECRET = process.env.ADMIN_SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 4 * 60 * 60 * 1000; // 4 hours
const revokedTokenIds = new Set<string>();

// Simple per-IP rate limiting for login/bootstrap attempts
const attemptMap = new Map<string, { count: number; resetAt: number }>();
const RATE_WINDOW_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS = 10;

interface StoredAuthRecord {
  salt: string;
  hash: string;
  algorithm: 'scrypt';
  updatedAt: string;
}

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function readStoredAuth(): StoredAuthRecord | null {
  try {
    if (!fs.existsSync(AUTH_FILE)) return null;
    const raw = fs.readFileSync(AUTH_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoredAuthRecord>;
    if (
      typeof parsed.salt === 'string' &&
      typeof parsed.hash === 'string' &&
      parsed.algorithm === 'scrypt'
    ) {
      return parsed as StoredAuthRecord;
    }
    return null;
  } catch {
    return null;
  }
}

function writeStoredAuth(record: StoredAuthRecord) {
  ensureDir(DATA_DIR);
  const tmpFile = `${AUTH_FILE}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(record, null, 2), { mode: 0o600 });
  fs.renameSync(tmpFile, AUTH_FILE);
}

function hashPassword(password: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function verifyPasswordScrypt(password: string, salt: string, expectedHashHex: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function verifyPasscodeEnv(candidate: string, envPasscode: string): boolean {
  const a = crypto.createHash('sha256').update(candidate).digest();
  const b = crypto.createHash('sha256').update(envPasscode).digest();
  return crypto.timingSafeEqual(a, b);
}

function getEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function createSessionToken(): { token: string; expiresAt: number } {
  const jti = crypto.randomBytes(12).toString('hex');
  const expiresAt = Date.now() + TOKEN_TTL_MS;
  const payload = Buffer.from(JSON.stringify({ jti, role: 'admin', exp: expiresAt })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return { token: `${payload}.${sig}`, expiresAt };
}

function verifySessionToken(authHeader: string | undefined): { valid: boolean; jti?: string } {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { valid: false };
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return { valid: false };

  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false };
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      jti?: string;
      role?: string;
      exp?: number;
    };
    if (decoded.role !== 'admin' || typeof decoded.exp !== 'number' || typeof decoded.jti !== 'string') {
      return { valid: false };
    }
    if (Date.now() > decoded.exp || revokedTokenIds.has(decoded.jti)) {
      return { valid: false };
    }
    return { valid: true, jti: decoded.jti };
  } catch {
    return { valid: false };
  }
}

function checkRateLimit(req: Request, res: Response): boolean {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const entry = attemptMap.get(ip);
  if (!entry || now > entry.resetAt) {
    attemptMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= MAX_ATTEMPTS) {
    res.status(429).json({ error: 'Too many attempts. Please wait a few minutes and try again.' });
    return false;
  }
  entry.count += 1;
  return true;
}

function resetRateLimit(req: Request) {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  attemptMap.delete(ip);
}

function requireAdminAuth(req: Request, res: Response, next: NextFunction) {
  const result = verifySessionToken(req.headers.authorization);
  if (!result.valid) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  (req as Request & { adminJti?: string }).adminJti = result.jti;
  next();
}

const IMAGE_SIGNATURES: { mime: string; ext: string; match: (buf: Buffer) => boolean }[] = [
  {
    mime: 'image/jpeg',
    ext: '.jpg',
    match: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    mime: 'image/png',
    ext: '.png',
    match: (b) =>
      b.length >= 8 &&
      b[0] === 0x89 &&
      b[1] === 0x50 &&
      b[2] === 0x4e &&
      b[3] === 0x47 &&
      b[4] === 0x0d &&
      b[5] === 0x0a &&
      b[6] === 0x1a &&
      b[7] === 0x0a,
  },
  {
    mime: 'image/webp',
    ext: '.webp',
    match: (b) =>
      b.length >= 12 &&
      b.subarray(0, 4).toString('ascii') === 'RIFF' &&
      b.subarray(8, 12).toString('ascii') === 'WEBP',
  },
  {
    mime: 'image/gif',
    ext: '.gif',
    match: (b) =>
      b.length >= 6 &&
      (b.subarray(0, 6).toString('ascii') === 'GIF87a' || b.subarray(0, 6).toString('ascii') === 'GIF89a'),
  },
];

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Upload endpoint has a larger JSON body limit than general API routes
  app.post('/api/admin/upload', express.json({ limit: '7mb' }), requireAdminAuth, (req: Request, res: Response) => {
    try {
      const { dataUrl, mimeType } = req.body as { dataUrl?: unknown; mimeType?: unknown };
      if (typeof dataUrl !== 'string' || typeof mimeType !== 'string') {
        res.status(400).json({ error: 'Invalid upload payload.' });
        return;
      }

      const match = /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
      if (!match || match[1] !== mimeType) {
        res.status(400).json({ error: 'Only JPEG, PNG, WebP, or GIF images are allowed.' });
        return;
      }

      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length === 0 || buffer.length > 4 * 1024 * 1024) {
        res.status(400).json({ error: 'Image must be smaller than 4 MB.' });
        return;
      }

      const verified = IMAGE_SIGNATURES.find((sig) => sig.mime === mimeType && sig.match(buffer));
      if (!verified) {
        res.status(400).json({ error: 'Uploaded file does not match a valid image format.' });
        return;
      }

      ensureDir(UPLOAD_DIR);
      const filename = `${crypto.randomUUID()}${verified.ext}`;
      const resolvedPath = path.resolve(UPLOAD_DIR, filename);
      if (!resolvedPath.startsWith(UPLOAD_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid upload destination.' });
        return;
      }

      fs.writeFileSync(resolvedPath, buffer);
      res.status(201).json({ url: `/uploads/${filename}` });
    } catch {
      res.status(500).json({ error: 'Failed to save uploaded image.' });
    }
  });

  app.use('/api', express.json({ limit: '200kb' }));

  app.get('/api/admin/status', (req: Request, res: Response) => {
    const envPasscode = getEnvPasscode();
    const stored = readStoredAuth();
    const source: 'env' | 'store' | 'unclaimed' = envPasscode
      ? 'env'
      : stored
        ? 'store'
        : 'unclaimed';
    const session = verifySessionToken(req.headers.authorization);
    res.json({
      configured: source !== 'unclaimed',
      source,
      authenticated: session.valid,
    });
  });

  app.post('/api/admin/bootstrap', (req: Request, res: Response) => {
    if (!checkRateLimit(req, res)) return;
    const envPasscode = getEnvPasscode();
    if (envPasscode) {
      res.status(403).json({ error: 'Admin password is already configured via environment secret.' });
      return;
    }
    if (readStoredAuth()) {
      res.status(403).json({ error: 'Admin password has already been claimed. Please sign in.' });
      return;
    }

    const { password } = req.body as { password?: unknown };
    if (typeof password !== 'string' || password.trim().length < 4 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 4 and 128 characters.' });
      return;
    }

    const { salt, hash } = hashPassword(password);
    writeStoredAuth({
      salt,
      hash,
      algorithm: 'scrypt',
      updatedAt: new Date().toISOString(),
    });
    resetRateLimit(req);
    const session = createSessionToken();
    res.status(201).json({ token: session.token, expiresAt: session.expiresAt, source: 'store' });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    if (!checkRateLimit(req, res)) return;
    const { password } = req.body as { password?: unknown };
    if (typeof password !== 'string' || password.length === 0 || password.length > 128) {
      res.status(400).json({ error: 'Please enter a valid password.' });
      return;
    }

    const envPasscode = getEnvPasscode();
    let valid = false;

    if (envPasscode) {
      valid = verifyPasscodeEnv(password, envPasscode);
    } else {
      const stored = readStoredAuth();
      if (!stored) {
        res.status(409).json({ error: 'Admin password is not configured yet. Please complete initial setup.' });
        return;
      }
      valid = verifyPasswordScrypt(password, stored.salt, stored.hash);
    }

    if (!valid) {
      res.status(401).json({ error: 'Incorrect administrator password.' });
      return;
    }

    resetRateLimit(req);
    const session = createSessionToken();
    res.json({ token: session.token, expiresAt: session.expiresAt });
  });

  app.post('/api/admin/change-password', requireAdminAuth, (req: Request, res: Response) => {
    const envPasscode = getEnvPasscode();
    if (envPasscode) {
      res.status(409).json({
        error: 'Your password is managed by the ADMIN_PASSCODE environment secret. Update it in Settings -> Secrets.',
      });
      return;
    }
    const stored = readStoredAuth();
    if (!stored) {
      res.status(409).json({ error: 'No stored admin password found.' });
      return;
    }

    const { currentPassword, newPassword } = req.body as {
      currentPassword?: unknown;
      newPassword?: unknown;
    };
    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
      res.status(400).json({ error: 'Invalid password change request.' });
      return;
    }
    if (newPassword.trim().length < 4 || newPassword.length > 128) {
      res.status(400).json({ error: 'New password must be between 4 and 128 characters.' });
      return;
    }
    if (!verifyPasswordScrypt(currentPassword, stored.salt, stored.hash)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }

    const { salt, hash } = hashPassword(newPassword);
    writeStoredAuth({
      salt,
      hash,
      algorithm: 'scrypt',
      updatedAt: new Date().toISOString(),
    });
    res.json({ success: true });
  });

  app.post('/api/admin/logout', requireAdminAuth, (req: Request, res: Response) => {
    const jti = (req as Request & { adminJti?: string }).adminJti;
    if (jti) {
      revokedTokenIds.add(jti);
    }
    res.json({ success: true });
  });

  ensureDir(UPLOAD_DIR);
  app.use('/uploads', express.static(UPLOAD_DIR, { dotfiles: 'ignore', maxAge: '7d' }));

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) {
        res.status(404).json({ error: 'Not found' });
        return;
      }
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup failed:', err);
  process.exit(1);
});
