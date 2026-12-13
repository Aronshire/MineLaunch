import crypto from 'crypto';

/**
 * AuthMeReloaded-compatible SHA-256 salted password hashing:
 * Format: $SHA$<16-char-hex-salt>$<sha256(sha256(password)_hex + salt)_hex>
 */
export class Sha256 {
    private readonly saltBytes = 8; // 16 hex chars

    generateSalt(): string {
        return crypto.randomBytes(this.saltBytes).toString('hex');
    }

    computeHash(password: string, salt: string): string {
        const inner = crypto.createHash('sha256').update(password, 'utf8').digest('hex');
        return crypto.createHash('sha256').update(inner + salt, 'utf8').digest('hex');
    }

    hash(password: string): string {
        const salt = this.generateSalt();
        const digest = this.computeHash(password, salt);
        return `$SHA$${salt}$${digest}`;
    }

    isValidPassword(password: string, storedHash: string): boolean {
        if (typeof storedHash !== 'string') return false;
        const parts = storedHash.split('$');
        if (parts.length !== 4 || parts[1] !== 'SHA' || !parts[2] || !parts[3]) {
            return false;
        }
        const candidate = this.computeHash(password, parts[2]);
        const a = Buffer.from(candidate, 'utf8');
        const b = Buffer.from(parts[3].toLowerCase(), 'utf8');
        if (a.length !== b.length) return false;
        return crypto.timingSafeEqual(a, b);
    }
}
