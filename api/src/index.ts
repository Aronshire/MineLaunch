import 'dotenv/config';
import { createServer, Server as HttpServer } from 'http';
import express, { Express, Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import axios from 'axios';
import requestIp from 'request-ip';

import { Sha256 } from './sha256';
import { signToken, verifyToken } from './token';
import { createAccountStore } from './db';
import {
    ensureDirectories,
    getJavaVersions,
    getModList,
    getNews,
    getRequiredFiles,
    getTexturePack
} from './manifest';
import { attachSocketServer } from './socket';
import { AccountStore, SocketSessionData } from './types';
import { Server as SocketIOServer } from 'socket.io';

const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,16}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface MineLaunchServerBundle {
    app: Express;
    httpServer: HttpServer;
    io: SocketIOServer;
    accountStore: AccountStore;
}

export function createMineLaunchApp(): MineLaunchServerBundle {
    ensureDirectories();

    const app = express();
    const httpServer = createServer(app);
    const sha256 = new Sha256();
    const accountStore = createAccountStore();
    const io = attachSocketServer(httpServer, accountStore);

    const strictIpCheck = process.env.STRICT_IP_CHECK === 'true';

    app.set('trust proxy', true);
    app.use(requestIp.mw());
    app.use(express.json({ limit: '1mb' }));

    app.use((req, res, next) => {
        res.setHeader('Access-Control-Allow-Origin', process.env.CORS_ORIGIN || '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, User-Agent');
        if (req.method === 'OPTIONS') {
            res.sendStatus(204);
            return;
        }
        next();
    });

    app.use('/static', express.static(path.join(__dirname, '..', 'public')));

    app.get('/', async (_req: Request, res: Response) => {
        const sockets = await io.fetchSockets();
        res.json({
            status: true,
            service: 'MineLaunch API',
            version: '2.0.0',
            dbDriver: accountStore.mode,
            onlineLauncherSessions: sockets.length
        });
    });

    app.get('/news', (_req: Request, res: Response) => {
        res.json(getNews());
    });

    app.get('/mod-list', (_req: Request, res: Response) => {
        res.json(getModList());
    });

    app.get('/required-files', (_req: Request, res: Response) => {
        res.json(getRequiredFiles());
    });

    app.get('/texture-pack', (_req: Request, res: Response) => {
        res.json(getTexturePack());
    });

    app.get('/javaVersions', (_req: Request, res: Response) => {
        res.json(getJavaVersions());
    });

    app.post('/auth', async (req: Request, res: Response) => {
        try {
            const username = String(req.body?.username || '').trim();
            const password = String(req.body?.password || '');

            if (!username || !password) {
                res.status(400).json({
                    status: false,
                    message: 'Username and password are required.',
                    error_code: 'fill_fields'
                });
                return;
            }

            const user = await accountStore.findByUsername(username);
            if (!user || !sha256.isValidPassword(password.trim(), user.password)) {
                res.status(401).json({
                    status: false,
                    message: 'Invalid username or password.',
                    error_code: 'invalid_credentials'
                });
                return;
            }

            const clientIp = req.clientIp || '127.0.0.1';
            await accountStore.updateSession(user.realname, clientIp);

            const token = signToken({
                username: user.realname,
                ip: clientIp
            });

            notifyDiscordWebhook(process.env.DISCORD_LOGIN_WEBHOOK, {
                embeds: [
                    {
                        title: 'MineLaunch Login',
                        description: 'A player signed in via MineLaunch.',
                        fields: [
                            { name: 'Username', value: user.realname, inline: true },
                            { name: 'IP', value: clientIp, inline: true }
                        ],
                        timestamp: new Date().toISOString()
                    }
                ]
            });

            res.json({
                status: true,
                username: user.realname,
                token
            });
        } catch (err) {
            console.error('[POST /auth]', err);
            res.status(500).json({
                status: false,
                message: 'Internal server error.'
            });
        }
    });

    app.post('/register', async (req: Request, res: Response) => {
        try {
            const username = String(req.body?.username || '').trim();
            const mail = String(req.body?.mail || '').trim();
            const password = String(req.body?.password || '');
            const passwordAgain = String(req.body?.passwordAgain || '');

            if (!username || !password || !mail || !passwordAgain) {
                res.status(400).json({
                    status: false,
                    message: 'Please fill all required fields.',
                    error_code: 'fill_fields'
                });
                return;
            }

            if (!USERNAME_REGEX.test(username)) {
                res.status(400).json({
                    status: false,
                    message: 'Username must be 3-16 characters (letters, numbers, underscore).',
                    error_code: 'invalid_username'
                });
                return;
            }

            if (!EMAIL_REGEX.test(mail)) {
                res.status(400).json({
                    status: false,
                    message: 'Please enter a valid email address.',
                    error_code: 'invalid_email'
                });
                return;
            }

            if (password.length < 6) {
                res.status(400).json({
                    status: false,
                    message: 'Password must be at least 6 characters long.',
                    error_code: 'weak_password'
                });
                return;
            }

            if (password !== passwordAgain) {
                res.status(400).json({
                    status: false,
                    message: 'Passwords do not match.',
                    error_code: 'passwords_not_matching'
                });
                return;
            }

            const existing = await accountStore.findByUsername(username);
            if (existing) {
                res.status(409).json({
                    status: false,
                    message: 'This username is already registered.',
                    error_code: 'already_register'
                });
                return;
            }

            const clientIp = req.clientIp || '127.0.0.1';
            await accountStore.createUser({
                realname: username,
                passwordHash: sha256.hash(password),
                email: mail,
                ip: clientIp
            });

            res.status(201).json({
                status: true,
                username
            });
        } catch (err) {
            console.error('[POST /register]', err);
            res.status(500).json({
                status: false,
                message: 'Failed to create account.',
                error_code: 'wrong'
            });
        }
    });

    app.get('/info', async (req: Request, res: Response) => {
        try {
            const authHeader = req.headers.authorization;
            if (!authHeader) {
                res.status(401).json({
                    status: false,
                    message: 'Authorization token is required.',
                    error_code: 'unauthorized'
                });
                return;
            }

            const verified = verifyToken(authHeader);
            if (!verified) {
                res.status(401).json({
                    status: false,
                    message: 'Invalid token, please sign in again.',
                    error_code: 'unauthorized'
                });
                return;
            }

            if (verified.expired) {
                res.status(401).json({
                    status: false,
                    username: verified.payload.username,
                    message: 'Session has expired, please sign in again.',
                    error_code: 'session_expired'
                });
                return;
            }

            const requestedUser = req.query.username
                ? String(req.query.username).trim()
                : verified.payload.username;

            if (requestedUser.toLowerCase() !== verified.payload.username.toLowerCase()) {
                res.status(403).json({
                    status: false,
                    message: 'Token does not match requested user.',
                    error_code: 'unauthorized'
                });
                return;
            }

            const user = await accountStore.findByUsername(verified.payload.username);
            if (!user) {
                res.status(404).json({
                    status: false,
                    message: 'Account not found.',
                    error_code: 'user_not_found'
                });
                return;
            }

            const clientIp = req.clientIp || '127.0.0.1';
            if (strictIpCheck && user.ip && user.ip !== clientIp) {
                res.status(401).json({
                    status: false,
                    username: user.realname,
                    message: 'Another IP detected, please sign in again.',
                    error_code: 'another_ip'
                });
                return;
            }

            res.json({
                status: true,
                username: user.realname,
                email: user.email || '',
                createdAt:
                    user.creationDate ||
                    (user.regdate ? new Date(Number(user.regdate)).toISOString() : null),
                lastLogin: user.lastlogin ? new Date(Number(user.lastlogin)).toISOString() : null,
                credit: Number(user.credit || 0),
                ip: clientIp
            });
        } catch (err) {
            console.error('[GET /info]', err);
            res.status(500).json({
                status: false,
                message: 'Internal server error.'
            });
        }
    });

    app.get('/online', async (_req: Request, res: Response) => {
        const sockets = await io.fetchSockets();
        const players = sockets
            .map((s) => (s.data as SocketSessionData | undefined)?.realname)
            .filter((n): n is string => Boolean(n));
        res.json({
            count: players.length,
            players
        });
    });

    app.post('/logs', async (req: Request, res: Response) => {
        try {
            const rawUser = String(req.body?.username || 'anonymous');
            const safeUser = rawUser.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 24) || 'anonymous';
            const logs = Array.isArray(req.body?.logs)
                ? (req.body.logs as unknown[]).slice(0, 500).map(String)
                : [];

            const logsDir = path.join(__dirname, '..', 'logs');
            if (!fs.existsSync(logsDir)) {
                fs.mkdirSync(logsDir, { recursive: true });
            }

            const fileName = `${safeUser}-${Date.now()}.log`;
            const filePath = path.join(logsDir, fileName);
            fs.writeFileSync(filePath, logs.join('\n') + '\n', 'utf8');

            const preview = logs.slice(-15).join('\n').slice(0, 1500);
            notifyDiscordWebhook(process.env.DISCORD_LOG_WEBHOOK, {
                embeds: [
                    {
                        title: `Crash / Debug Log — ${safeUser}`,
                        description: preview ? `\`\`\`\n${preview}\n\`\`\`` : 'Empty log report.',
                        footer: { text: fileName },
                        timestamp: new Date().toISOString()
                    }
                ]
            });

            res.json({
                status: true,
                file: fileName,
                message: 'Logs received.'
            });
        } catch (err) {
            console.error('[POST /logs]', err);
            res.status(500).json({
                status: false,
                message: 'Failed to store logs.'
            });
        }
    });

    return { app, httpServer, io, accountStore };
}

function notifyDiscordWebhook(webhookUrl: string | undefined, payload: unknown): void {
    if (!webhookUrl || !webhookUrl.startsWith('https://discord.com/api/webhooks/')) {
        return;
    }
    axios.post(webhookUrl, payload).catch((err: Error) => {
        console.warn('[Webhook] Delivery failed:', err.message);
    });
}

if (require.main === module) {
    const port = Number(process.env.PORT) || 3030;
    const { httpServer, accountStore } = createMineLaunchApp();

    accountStore
        .init()
        .then(() => {
            httpServer.listen(port, () => {
                console.log(
                    `[MineLaunch API] Listening on http://localhost:${port} (driver=${accountStore.mode})`
                );
            });
        })
        .catch((err: Error) => {
            console.error('[MineLaunch API] Failed to initialize database:', err.message);
            process.exit(1);
        });
}
