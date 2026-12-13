import fs from 'fs';
import path from 'path';
import mysql, { Pool, RowDataPacket } from 'mysql2/promise';
import { Sha256 } from './sha256';
import { AccountRecord, AccountStore, CreateUserInput } from './types';

const sha256 = new Sha256();
const DATA_DIR = path.join(__dirname, '..', 'data');
const ACCOUNTS_FILE = path.join(DATA_DIR, 'accounts.json');

class LocalAccountStore implements AccountStore {
    public readonly mode = 'local' as const;

    constructor() {
        if (!fs.existsSync(DATA_DIR)) {
            fs.mkdirSync(DATA_DIR, { recursive: true });
        }
        if (!fs.existsSync(ACCOUNTS_FILE)) {
            const now = Date.now();
            const seed: AccountRecord[] = [
                {
                    id: 1,
                    username: 'demo',
                    realname: 'Demo',
                    password: sha256.hash('demo1234'),
                    email: 'demo@minelaunch.local',
                    ip: '127.0.0.1',
                    regip: '127.0.0.1',
                    regdate: now,
                    creationDate: new Date(now).toISOString(),
                    lastlogin: now,
                    hasSession: 0,
                    credit: 250
                }
            ];
            fs.writeFileSync(ACCOUNTS_FILE, JSON.stringify(seed, null, 2), 'utf8');
        }
    }

    private readAll(): AccountRecord[] {
        try {
            return JSON.parse(fs.readFileSync(ACCOUNTS_FILE, 'utf8')) as AccountRecord[];
        } catch {
            return [];
        }
    }

    private writeAll(accounts: AccountRecord[]): void {
        fs.writeFileSync(ACCOUNTS_FILE, JSON.stringify(accounts, null, 2), 'utf8');
    }

    async init(): Promise<void> {}

    async findByUsername(username: string): Promise<AccountRecord | null> {
        const lower = username.toLowerCase();
        const accounts = this.readAll();
        return accounts.find((u) => u.username === lower || u.realname.toLowerCase() === lower) || null;
    }

    async createUser({ realname, passwordHash, email, ip }: CreateUserInput): Promise<AccountRecord> {
        const accounts = this.readAll();
        const now = Date.now();
        const record: AccountRecord = {
            id: accounts.length ? Math.max(...accounts.map((a) => a.id || 0)) + 1 : 1,
            username: realname.toLowerCase(),
            realname,
            password: passwordHash,
            email,
            ip: ip || '127.0.0.1',
            regip: ip || '127.0.0.1',
            regdate: now,
            creationDate: new Date(now).toISOString(),
            lastlogin: now,
            hasSession: 0,
            credit: 0
        };
        accounts.push(record);
        this.writeAll(accounts);
        return record;
    }

    async updateSession(realname: string, ip: string): Promise<void> {
        const accounts = this.readAll();
        const idx = accounts.findIndex((u) => u.realname.toLowerCase() === realname.toLowerCase());
        if (idx !== -1) {
            accounts[idx].hasSession = 1;
            accounts[idx].lastlogin = Date.now();
            if (ip) accounts[idx].ip = ip;
            this.writeAll(accounts);
        }
    }
}

class MySqlAccountStore implements AccountStore {
    public readonly mode = 'mysql' as const;
    private readonly table: string;
    private readonly pool: Pool;

    constructor() {
        const rawTable = process.env.DB_TABLE || 'Accounts';
        if (!/^[a-zA-Z0-9_]+$/.test(rawTable)) {
            throw new Error(`Invalid DB_TABLE identifier: ${rawTable}`);
        }
        this.table = rawTable;
        this.pool = mysql.createPool({
            host: process.env.DB_HOST || '127.0.0.1',
            port: Number(process.env.DB_PORT) || 3306,
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_NAME || 'authme',
            waitForConnections: true,
            connectionLimit: 10,
            queueLimit: 0
        });
    }

    async init(): Promise<void> {
        const conn = await this.pool.getConnection();
        conn.release();
    }

    async findByUsername(username: string): Promise<AccountRecord | null> {
        const [rows] = await this.pool.execute<(AccountRecord & RowDataPacket)[]>(
            `SELECT * FROM \`${this.table}\` WHERE realname = ? OR username = ? LIMIT 1`,
            [username, username.toLowerCase()]
        );
        return rows[0] || null;
    }

    async createUser({ realname, passwordHash, email, ip }: CreateUserInput): Promise<AccountRecord> {
        const now = Date.now();
        await this.pool.execute(
            `INSERT INTO \`${this.table}\` (realname, username, password, email, regip, regdate) VALUES (?, ?, ?, ?, ?, ?)`,
            [realname, realname.toLowerCase(), passwordHash, email, ip || '127.0.0.1', now]
        );
        const created = await this.findByUsername(realname);
        if (!created) {
            throw new Error('Failed to load newly created MySQL user record.');
        }
        return created;
    }

    async updateSession(realname: string, ip: string): Promise<void> {
        await this.pool.execute(
            `UPDATE \`${this.table}\` SET hasSession = ?, lastlogin = ?, ip = ? WHERE realname = ?`,
            [1, Date.now(), ip || '127.0.0.1', realname]
        );
    }
}

export function createAccountStore(): AccountStore {
    const driver = (process.env.DB_DRIVER || 'local').toLowerCase();
    if (driver === 'mysql') {
        return new MySqlAccountStore();
    }
    return new LocalAccountStore();
}
