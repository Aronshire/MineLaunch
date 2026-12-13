import path from 'path';
import fs from 'fs';
import os from 'os';
import { app, BrowserWindow, ipcMain, Menu, Notification, shell, Tray } from 'electron';
import { autoUpdater } from 'electron-updater';
import axios from 'axios';
import * as RPC from 'discord-rpc';
import { io, Socket } from 'socket.io-client';
import Store from 'electron-store';

import { launcherConfig } from './config';
import { logger } from './logs';
import { LauncherStoreSchema, registerGameManager } from './gameManager';
import {
    LanguageCode,
    LauncherMeta,
    LauncherSettings,
    NewsItem,
    UserProfile
} from './types';

const DEFAULT_SETTINGS: LauncherSettings = {
    allocatedMemoryMB: 4096,
    screenX: 854,
    screenY: 480,
    fullscreen: false,
    version: 'latest',
    language: 'tr_tr',
    starter: true,
    discordPresence: true,
    exitDock: true,
    uploadLogs: false,
    debug: false,
    first: false
};

const store = new Store<LauncherStoreSchema>({
    name: 'minelaunch-config',
    defaults: {
        settings: DEFAULT_SETTINGS
    }
});

const isDev = process.argv.includes('--dev') || process.env.NODE_ENV === 'development';
const devServerUrl = process.env.VITE_DEV_SERVER_URL || 'http://127.0.0.1:5173';
const pkgVersion = app.getVersion() || '2.0.0';

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let socketClient: Socket | null = null;
let rpcClient: RPC.Client | null = null;

function resolveAssetPath(...segments: string[]): string {
    const prodCandidate = path.join(__dirname, '..', 'dist', ...segments);
    if (fs.existsSync(prodCandidate)) return prodCandidate;
    return path.join(__dirname, '..', 'public', ...segments);
}

function loadLocaleDictionary(language: LanguageCode): Record<string, string> {
    const safeLang: LanguageCode = language === 'en_us' ? 'en_us' : 'tr_tr';
    const localePath = path.join(__dirname, '..', 'locales', `${safeLang}.json`);
    try {
        return JSON.parse(fs.readFileSync(localePath, 'utf8')) as Record<string, string>;
    } catch (err) {
        logger.error('[i18n] Failed to load locale:', err);
        return {};
    }
}

function loadWindowRoute(win: BrowserWindow, hashRoute: string): void {
    const normalizedHash = hashRoute.startsWith('/') ? hashRoute : `/${hashRoute}`;
    if (isDev) {
        win.loadURL(`${devServerUrl}/#${normalizedHash}`);
    } else {
        const indexHtml = path.join(__dirname, '..', 'dist', 'index.html');
        win.loadFile(indexHtml, { hash: normalizedHash });
    }
}

function connectSessionSocket(username: string, token: string): void {
    if (socketClient) {
        socketClient.disconnect();
        socketClient = null;
    }

    socketClient = io(launcherConfig.socketUrl, {
        auth: { token, username },
        query: { access_token: token, username },
        reconnectionAttempts: 3
    });

    socketClient.on('connect', () => {
        logger.info('[Socket] Connected to MineLaunch session server.');
    });

    socketClient.on('connect_error', (err) => {
        logger.warn('[Socket] Session connection warning:', err.message);
    });
}

function initDiscordPresence(username?: string): void {
    if (!launcherConfig.discordClientId) return;
    const settings = store.get('settings');
    if (!settings.discordPresence) return;

    try {
        if (!rpcClient) {
            RPC.register(launcherConfig.discordClientId);
            rpcClient = new RPC.Client({ transport: 'ipc' });
            rpcClient.on('ready', () => {
                rpcClient?.setActivity({
                    details: `${launcherConfig.clientLabel} oynuyor`,
                    state: launcherConfig.minecraftServerHost,
                    startTimestamp: Date.now(),
                    smallImageKey: username ? `https://mc-heads.net/avatar/${username}` : undefined,
                    smallImageText: username || launcherConfig.appName,
                    instance: false
                });
            });
            rpcClient.login({ clientId: launcherConfig.discordClientId }).catch(() => {});
        }
    } catch {
        // Discord desktop not running
    }
}

async function fetchOnlineCount(): Promise<number> {
    try {
        const apiOnline = await axios.get<{ count?: number }>(`${launcherConfig.apiUrl}/online`, {
            timeout: 2500
        });
        if (typeof apiOnline.data?.count === 'number') {
            return apiOnline.data.count;
        }
    } catch {
        // Fallback to mcstatus if public server configured
    }

    if (
        launcherConfig.minecraftServerHost &&
        !launcherConfig.minecraftServerHost.endsWith('.local')
    ) {
        try {
            const mcRes = await axios.get<{ players?: { online?: number } }>(
                `https://api.mcstatus.io/v2/status/java/${launcherConfig.minecraftServerHost}`,
                { timeout: 3000 }
            );
            return mcRes.data?.players?.online || 0;
        } catch {
            return 0;
        }
    }
    return 0;
}

async function hydrateRendererState(): Promise<void> {
    if (!mainWindow || mainWindow.isDestroyed()) return;

    const settings = store.get('settings') || DEFAULT_SETTINGS;
    const userData = store.get('userData');
    const dictionary = loadLocaleDictionary(settings.language);

    mainWindow.webContents.send('fromMain', { type: 'SET_LANGUAGE', payload: dictionary });
    mainWindow.webContents.send('fromMain', { type: 'SET_SETTINGS', payload: settings });

    const online = await fetchOnlineCount();
    const meta: LauncherMeta = {
        launcher: {
            name: launcherConfig.appName,
            clientLabel: launcherConfig.clientLabel,
            version: pkgVersion,
            online,
            serverHost: launcherConfig.minecraftServerHost,
            links: launcherConfig.links
        },
        system: {
            memory: os.totalmem(),
            platform: process.platform
        }
    };
    mainWindow.webContents.send('fromMain', { type: 'SET_META', payload: meta });

    // Fetch news from MineLaunch API (with fallback cards if offline)
    try {
        const newsRes = await axios.get<NewsItem[]>(`${launcherConfig.apiUrl}/news`, {
            timeout: 3000
        });
        mainWindow.webContents.send('fromMain', {
            type: 'SET_NEWS',
            payload: Array.isArray(newsRes.data) ? newsRes.data : []
        });
    } catch {
        mainWindow.webContents.send('fromMain', {
            type: 'SET_NEWS',
            payload: [
                {
                    id: 1,
                    slug: 'minelaunch-offline-demo',
                    title: 'MineLaunch Hazır',
                    summary: 'API çevrimdışı modda çalışıyor. Demo hesabıyla başlatıcıyı test edebilirsiniz.',
                    imageUrl: './launch.jpg',
                    url: launcherConfig.links.website
                }
            ] satisfies NewsItem[]
        });
    }

    if (userData) {
        if (userData.offlineDemo) {
            const demoProfile: UserProfile = {
                status: true,
                username: userData.username,
                email: 'demo@minelaunch.local',
                createdAt: new Date().toISOString(),
                lastLogin: new Date().toISOString(),
                credit: 250,
                ip: '127.0.0.1'
            };
            mainWindow.webContents.send('fromMain', { type: 'SET_PROFILE', payload: demoProfile });
            mainWindow.webContents.send('fromMain', { type: 'SET_READY', payload: true });
            initDiscordPresence(userData.username);
            return;
        }

        try {
            const infoRes = await axios.get<UserProfile>(
                `${launcherConfig.apiUrl}/info?username=${encodeURIComponent(userData.username)}`,
                {
                    headers: { Authorization: `Bearer ${userData.token}` },
                    timeout: 4000
                }
            );

            if (infoRes.data?.status && infoRes.data.username) {
                mainWindow.webContents.send('fromMain', {
                    type: 'SET_PROFILE',
                    payload: infoRes.data
                });
                connectSessionSocket(infoRes.data.username, userData.token);
                initDiscordPresence(infoRes.data.username);
                mainWindow.webContents.send('fromMain', { type: 'SET_READY', payload: true });
                return;
            }
        } catch (err) {
            logger.warn('[Auth] Stored session expired or invalid, redirecting to /login.');
            store.delete('userData');
            loadWindowRoute(mainWindow, '/login');
        }
    }

    mainWindow.webContents.send('fromMain', { type: 'SET_READY', payload: true });
}

app.whenReady().then(() => {
    app.setAppUserModelId(launcherConfig.appId);
    const iconPath = resolveAssetPath('logo.png');

    mainWindow = new BrowserWindow({
        width: 1270,
        height: 750,
        minWidth: 970,
        minHeight: 670,
        frame: false,
        titleBarStyle: 'hidden',
        autoHideMenuBar: true,
        title: launcherConfig.appName,
        transparent: true,
        icon: iconPath,
        webPreferences: {
            sandbox: true,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js')
        }
    });

    mainWindow.webContents.setUserAgent(`${launcherConfig.appName} v${pkgVersion}`);

    if (process.platform === 'darwin') {
        mainWindow.setWindowButtonVisibility(false);
    }

    if (fs.existsSync(iconPath)) {
        try {
            tray = new Tray(iconPath);
            tray.setToolTip(launcherConfig.appName);
            tray.setContextMenu(
                Menu.buildFromTemplate([
                    {
                        label: 'Göster',
                        click: () => mainWindow?.show()
                    },
                    {
                        label: 'Çıkış',
                        click: () => app.quit()
                    }
                ])
            );
            tray.on('click', () => {
                if (!mainWindow) return;
                if (mainWindow.isMinimized() || !mainWindow.isVisible()) {
                    mainWindow.show();
                } else {
                    mainWindow.focus();
                }
            });
        } catch (err) {
            logger.warn('[Tray] Could not initialize system tray icon:', err);
        }
    }

    const initialRoute = store.get('userData') ? '/' : '/login';
    loadWindowRoute(mainWindow, initialRoute);

    registerGameManager(mainWindow, store, loadWindowRoute, iconPath);

    mainWindow.webContents.on('dom-ready', () => {
        hydrateRendererState();
    });

    if (app.isPackaged) {
        autoUpdater.logger = logger;
        autoUpdater.checkForUpdatesAndNotify().catch((err) => {
            logger.warn('[AutoUpdater] Update check skipped:', err);
        });
    }
});

ipcMain.on('toggleFullscreen', () => {
    if (!mainWindow) return;
    mainWindow.setFullScreen(!mainWindow.isFullScreen());
});

ipcMain.on('closeApp', () => {
    if (!mainWindow) return;
    const settings = store.get('settings');
    if (settings?.exitDock) {
        mainWindow.hide();
        new Notification({
            title: launcherConfig.appName,
            body: 'Başlatıcı sistem tepsisinde çalışmaya devam ediyor.',
            icon: resolveAssetPath('logo.png')
        }).show();
    } else {
        app.quit();
    }
});

ipcMain.on('minimizeApp', () => {
    mainWindow?.minimize();
});

ipcMain.on('update-settings', (_event, rawJson: unknown) => {
    if (typeof rawJson !== 'string') return;
    try {
        const current = store.get('settings');
        const nextSettings = JSON.parse(rawJson) as LauncherSettings;
        if (nextSettings.first) return;

        store.set('settings', { ...nextSettings, first: false });
        mainWindow?.webContents.send('fromMain', { type: 'SET_SETTINGS', payload: nextSettings });

        if (nextSettings.language !== current.language) {
            const dictionary = loadLocaleDictionary(nextSettings.language);
            mainWindow?.webContents.send('fromMain', {
                type: 'SET_LANGUAGE',
                payload: dictionary
            });
        }
    } catch (err) {
        logger.error('[Settings] Invalid settings payload:', err);
    }
});

ipcMain.on('open-url', (_event, targetUrl: unknown) => {
    if (typeof targetUrl === 'string' && /^https?:\/\//i.test(targetUrl)) {
        shell.openExternal(targetUrl);
    }
});

ipcMain.on('changePage', (_event, route: unknown) => {
    if (!mainWindow || typeof route !== 'string') return;
    loadWindowRoute(mainWindow, route);
});

ipcMain.on('logout', () => {
    store.delete('userData');
    if (socketClient) {
        socketClient.disconnect();
        socketClient = null;
    }
    if (mainWindow) {
        mainWindow.webContents.send('fromMain', { type: 'SET_PROFILE', payload: {} });
        loadWindowRoute(mainWindow, '/login');
    }
});

ipcMain.on('register', async (_event, payload: Record<string, unknown>) => {
    if (!mainWindow) return;
    try {
        const res = await axios.post<{ status?: boolean; message?: string }>(
            `${launcherConfig.apiUrl}/register`,
            {
                username: payload?.username,
                password: payload?.password,
                mail: payload?.mail,
                passwordAgain: payload?.passwordAgain
            },
            {
                headers: { 'User-Agent': `${launcherConfig.appName} v${pkgVersion}` },
                timeout: 5000
            }
        );

        if (res.data?.status) {
            mainWindow.webContents.send('successRegister');
            setTimeout(() => {
                if (mainWindow) loadWindowRoute(mainWindow, '/login');
            }, 1500);
        } else {
            mainWindow.webContents.send('registerError', res.data?.message || 'Kayıt başarısız.');
        }
    } catch (err) {
        const apiMsg = axios.isAxiosError(err)
            ? (err.response?.data as { message?: string } | undefined)?.message
            : undefined;
        mainWindow.webContents.send(
            'registerError',
            apiMsg || 'Sunucuya bağlanılamadı. MineLaunch API çalışıyor mu?'
        );
    }
});

ipcMain.on('login', async (_event, payload: { username?: string; password?: string }) => {
    if (!mainWindow) return;
    const username = String(payload?.username || '').trim();
    const password = String(payload?.password || '');

    try {
        const res = await axios.post<{
            status?: boolean;
            username?: string;
            token?: string;
            message?: string;
        }>(
            `${launcherConfig.apiUrl}/auth`,
            { username, password },
            {
                headers: { 'User-Agent': `${launcherConfig.appName} v${pkgVersion}` },
                timeout: 5000
            }
        );

        if (res.data?.status && res.data.token) {
            store.set('userData', {
                username: res.data.username || username,
                token: res.data.token,
                offlineDemo: false
            });
            loadWindowRoute(mainWindow, '/');
            await hydrateRendererState();
            return;
        }

        mainWindow.webContents.send('loginError', res.data?.message || 'Giriş başarısız.');
    } catch (err) {
        // If API is offline, allow local Demo / demo1234 fallback for offline showcase
        if (
            !axios.isAxiosError(err) ||
            !err.response
        ) {
            if (username.toLowerCase() === 'demo' && password === 'demo1234') {
                store.set('userData', {
                    username: 'Demo',
                    token: 'offline-demo-token',
                    offlineDemo: true
                });
                loadWindowRoute(mainWindow, '/');
                await hydrateRendererState();
                return;
            }
        }

        const apiMsg = axios.isAxiosError(err)
            ? (err.response?.data as { message?: string } | undefined)?.message
            : undefined;
        mainWindow.webContents.send(
            'loginError',
            apiMsg || 'API sunucusuna ulaşılamadı (Çevrimdışı test için: Demo / demo1234).'
        );
    }
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});
