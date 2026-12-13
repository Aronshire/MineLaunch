import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { TokenPayload, VerifiedToken } from './types';

const SECRET_FILE = path.join(__dirname, '..', 'data', '.token-secret');

function resolveSecret(): string {
    if (process.env.TOKEN_SECRET && process.env.TOKEN_SECRET.trim().length >= 16) {
        return process.env.TOKEN_SECRET.trim();
    }
    const dir = path.dirname(SECRET_FILE);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
    if (fs.existsSync(SECRET_FILE)) {
        return fs.readFileSync(SECRET_FILE, 'utf8').trim();
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(SECRET_FILE, generated, { encoding: 'utf8', mode: 0o600 });
    return generated;
}

const SECRET = resolveSecret();
const DEFAULT_TTL_MS = Number(process.env.SESSION_TTL_MS) || 24 * 60 * 60 * 1000;

export function signToken(
    payload: Pick<TokenPayload, 'username' | 'ip'>,
    ttlMs: number = DEFAULT_TTL_MS
): string {
    const now = Date.now();
    const body: TokenPayload = {
        username: payload.username,
        ip: payload.ip,
        iat: now,
        exp: now + ttlMs
    };
    const encoded = Buffer.from(JSON.stringify(body), 'utf8').toString('base64url');
    const sig = crypto.createHmac('sha256', SECRET).update(encoded).digest('base64url');
    return `ml.${encoded}.${sig}`;
}

export function verifyToken(rawToken: string | undefined): VerifiedToken | null {
    if (typeof rawToken !== 'string') return null;
    const token = rawToken.startsWith('Bearer ') ? rawToken.slice(7).trim() : rawToken.trim();
    const parts = token.split('.');
    if (parts.length !== 3 || parts[0] !== 'ml') return null;

    const [, encoded, sig] = parts;
    const expectedSig = crypto.createHmac('sha256', SECRET).update(encoded).digest('base64url');

    const a = Buffer.from(sig, 'utf8');
    const b = Buffer.from(expectedSig, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return null;
    }

    try {
        const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
        if (!parsed.exp || !parsed.username) return null;
        return {
            expired: Date.now() > parsed.exp,
            payload: parsed
        };
    } catch {
        return null;
    }
}
