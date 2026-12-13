import { app, BrowserWindow, ipcMain } from 'electron';
import { Authenticator, Client } from 'minecraft-launcher-core';
import path from 'path';
import axios from 'axios';
import fs from 'fs';
import crypto from 'crypto';
import * as unzipper from 'unzipper';
import * as tar from 'tar';
import { fabric } from 'tomate-loaders';
import Store from 'electron-store';

import { resolveJavaDownload } from './javaManager';
import { logger, readRecentLogLines } from './logs';
import { launcherConfig } from './config';
import {
    LauncherSettings,
    ModManifestItem,
    ProgressBarPayload,
    RequiredFileItem,
    StoredUserData,
    TexturePackManifest
} from './types';

export interface LauncherStoreSchema {
    settings: LauncherSettings;
    userData?: StoredUserData;
}

function findExecutableInDir(rootDir: string, binaryName: string, maxDepth = 4): string | null {
    if (!fs.existsSync(rootDir) || maxDepth < 0) return null;
    const entries = fs.readdirSync(rootDir, { withFileTypes: true });
    for (const entry of entries) {
        const full = path.join(rootDir, entry.name);
        if (entry.isFile() && entry.name.toLowerCase() === binaryName.toLowerCase()) {
            if (full.toLowerCase().includes(`${path.sep}bin${path.sep}`)) {
                return full;
            }
        }
    }
    for (const entry of entries) {
        if (entry.isDirectory()) {
            const found = findExecutableInDir(path.join(rootDir, entry.name), binaryName, maxDepth - 1);
            if (found) return found;
        }
    }
    return null;
}

function computeSha256(filePath: string): string {
    return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

export function registerGameManager(
    mainWindow: BrowserWindow,
    store: Store<LauncherStoreSchema>,
    loadWindowRoute: (win: BrowserWindow, hashRoute: string) => void,
    iconPath: string
): void {
    const minecraftDir =
        process.platform === 'win32'
            ? path.join(app.getPath('appData'), launcherConfig.dataFolderName)
            : process.platform === 'darwin'
              ? path.join(app.getPath('appData'), launcherConfig.dataFolderName.replace(/^\./, ''))
              : path.join(app.getPath('home'), launcherConfig.dataFolderName);

    let alreadyLaunched = false;
    let debugWindow: BrowserWindow | null = null;
    const runtimeLogs: string[] = [];

    function sendProgressText(text: string): void {
        if (!mainWindow.isDestroyed()) {
            mainWindow.webContents.send('progress', text);
        }
    }

    function sendProgressBar(payload: ProgressBarPayload): void {
        if (!mainWindow.isDestroyed()) {
            mainWindow.webContents.send('progress-bar', payload);
        }
    }

    function sendLogMessage(message: unknown): void {
        const formatted = typeof message === 'string' ? message : JSON.stringify(message, null, 2);
        runtimeLogs.push(`[${new Date().toISOString()}] ${formatted}`);
        if (runtimeLogs.length > 500) runtimeLogs.shift();

        if (debugWindow && !debugWindow.isDestroyed()) {
            debugWindow.webContents.send('log-message', formatted);
        }
    }

    ipcMain.on('close-debug-window', () => {
        if (debugWindow && !debugWindow.isDestroyed()) {
            debugWindow.close();
            debugWindow = null;
        }
    });

    ipcMain.on('send-logs', async () => {
        const userData = store.get('userData');
        const combinedLogs = [...readRecentLogLines(200), ...runtimeLogs].slice(-400);
        try {
            await axios.post(`${launcherConfig.apiUrl}/logs`, {
                username: userData?.username || 'anonymous',
                logs: combinedLogs
            });
            sendLogMessage('Logs uploaded successfully to MineLaunch API.');
        } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            sendLogMessage(`Failed to upload logs: ${msg}`);
        }
    });

    async function downloadStreamToFile(
        url: string,
        destinationPath: string,
        progressLabel: string
    ): Promise<void> {
        fs.mkdirSync(path.dirname(destinationPath), { recursive: true });
        const writer = fs.createWriteStream(destinationPath);
        const response = await axios({
            url,
            method: 'GET',
            responseType: 'stream'
        });

        const totalLength = Number(response.headers['content-length']) || 0;
        let received = 0;

        response.data.on('data', (chunk: Buffer) => {
            received += chunk.length;
            if (totalLength > 0) {
                const percent = Math.min(100, Math.round((received / totalLength) * 100));
                sendProgressBar({ status: true, type: progressLabel, percent });
            }
        });

        response.data.pipe(writer);

        await new Promise<void>((resolve, reject) => {
            writer.on('finish', resolve);
            writer.on('error', reject);
        });
    }

    async function ensureJavaRuntime(javaVersionCode: number): Promise<string> {
        const targetMajor = javaVersionCode >= 21 ? 21 : 17;
        const runtimeSlotDir = path.join(minecraftDir, 'java', `jdk-${targetMajor}`);
        const binaryName = process.platform === 'win32' ? 'java.exe' : 'java';

        const existing = findExecutableInDir(runtimeSlotDir, binaryName);
        if (existing) {
            return existing;
        }

        fs.mkdirSync(runtimeSlotDir, { recursive: true });
        logger.info(`[GameManager] JDK ${targetMajor} not found locally, downloading...`);
        sendProgressText('Kuruluyor');
        sendLogMessage(`Downloading JDK ${targetMajor}...`);

        const downloadInfo = await resolveJavaDownload(targetMajor);
        const archiveExt = downloadInfo.archiveType === 'tar.gz' ? 'tar.gz' : 'zip';
        const archivePath = path.join(runtimeSlotDir, `openjdk-${targetMajor}.${archiveExt}`);

        await downloadStreamToFile(downloadInfo.url, archivePath, `Java ${targetMajor} İndiriliyor`);

        sendProgressBar({ status: true, type: 'Java Kuruluyor', percent: 95 });
        sendLogMessage('Extracting JDK archive...');

        if (archiveExt === 'zip') {
            await fs
                .createReadStream(archivePath)
                .pipe(unzipper.Extract({ path: runtimeSlotDir }))
                .promise();
        } else {
            await tar.x({ file: archivePath, cwd: runtimeSlotDir });
        }

        fs.unlink(archivePath, () => {});

        const extractedJava = findExecutableInDir(runtimeSlotDir, binaryName);
        if (!extractedJava) {
            throw new Error(`JDK ${targetMajor} archive extracted, but ${binaryName} was not found.`);
        }

        if (process.platform !== 'win32') {
            fs.chmodSync(extractedJava, 0o755);
        }

        sendLogMessage(`Java installed at ${extractedJava}`);
        return extractedJava;
    }

    async function syncRequiredFiles(): Promise<void> {
        let requiredFiles: RequiredFileItem[] = [];
        try {
            const res = await axios.get<RequiredFileItem[]>(
                `${launcherConfig.apiUrl}/required-files`,
                { timeout: 4000 }
            );
            if (Array.isArray(res.data)) requiredFiles = res.data;
        } catch {
            sendLogMessage('Skipping /required-files sync (API offline or unconfigured).');
            return;
        }

        if (requiredFiles.length === 0) return;

        sendLogMessage(`Checking ${requiredFiles.length} required file(s)...`);
        for (const [index, file] of requiredFiles.entries()) {
            sendProgressBar({
                status: true,
                type: 'Gerekli dosyalar kontrol ediliyor',
                percent: Math.round(((index + 1) / requiredFiles.length) * 100)
            });

            const safeRel = path.normalize(file.name).replace(/^(\.\.(\/|\\|$))+/, '');
            const filePath = path.join(minecraftDir, safeRel);

            if (file.checkArgs && fs.existsSync(filePath)) {
                const content = fs.readFileSync(filePath, 'utf8');
                for (const arg of file.checkArgs) {
                    if (!content.includes(arg)) {
                        fs.unlinkSync(filePath);
                        break;
                    }
                }
            }

            if (file.force && file.hash && fs.existsSync(filePath)) {
                if (computeSha256(filePath) !== file.hash) {
                    fs.unlinkSync(filePath);
                }
            }

            if (!fs.existsSync(filePath)) {
                const assetPath = file.path || `/static/files/${encodeURIComponent(file.name)}`;
                await downloadStreamToFile(
                    `${launcherConfig.apiUrl}${assetPath}`,
                    filePath,
                    'Gerekli dosyalar indiriliyor'
                );
            }
        }
    }

    async function syncMods(): Promise<void> {
        let remoteMods: ModManifestItem[] = [];
        try {
            const res = await axios.get<ModManifestItem[]>(`${launcherConfig.apiUrl}/mod-list`, {
                timeout: 4000
            });
            if (Array.isArray(res.data)) remoteMods = res.data;
        } catch {
            sendLogMessage('Skipping /mod-list sync (API offline).');
            return;
        }

        if (remoteMods.length === 0) return;

        const modsDir = path.join(minecraftDir, 'mods');
        fs.mkdirSync(modsDir, { recursive: true });

        const localMods = fs
            .readdirSync(modsDir)
            .filter((f) => f.endsWith('.jar'))
            .map((name) => ({
                name,
                hash: computeSha256(path.join(modsDir, name))
            }));

        for (const local of localMods) {
            if (!remoteMods.some((r) => r.name === local.name && r.hash === local.hash)) {
                fs.unlinkSync(path.join(modsDir, local.name));
                sendLogMessage(`Removed outdated/unverified mod: ${local.name}`);
            }
        }

        const missingMods = remoteMods.filter(
            (r) => !localMods.some((l) => l.name === r.name && l.hash === r.hash)
        );

        for (const [index, mod] of missingMods.entries()) {
            const label = `Modlar indiriliyor (${index + 1}/${missingMods.length})`;
            const assetPath = mod.path || `/static/mods/${encodeURIComponent(mod.name)}`;
            await downloadStreamToFile(
                `${launcherConfig.apiUrl}${assetPath}`,
                path.join(modsDir, path.basename(mod.name)),
                label
            );
        }
    }

    async function syncTexturePack(): Promise<void> {
        let pack: TexturePackManifest | null = null;
        try {
            const res = await axios.get<TexturePackManifest>(
                `${launcherConfig.apiUrl}/texture-pack`,
                { timeout: 4000 }
            );
            pack = res.data;
        } catch {
            return;
        }

        if (!pack || pack.enabled === false || !pack.name || !pack.hash) {
            return;
        }

        const packsDir = path.join(minecraftDir, 'resourcepacks');
        fs.mkdirSync(packsDir, { recursive: true });
        const packPath = path.join(packsDir, path.basename(pack.name));

        if (fs.existsSync(packPath) && computeSha256(packPath) === pack.hash) {
            return;
        }

        if (fs.existsSync(packPath)) {
            fs.unlinkSync(packPath);
        }

        const assetPath = pack.path || `/static/resourcepacks/${encodeURIComponent(pack.name)}`;
        await downloadStreamToFile(
            `${launcherConfig.apiUrl}${assetPath}`,
            packPath,
            'Kaynak paketi indiriliyor'
        );
    }

    function openDebugWindowIfEnabled(settings: LauncherSettings): void {
        if (!settings.debug) return;
        if (debugWindow && !debugWindow.isDestroyed()) return;

        debugWindow = new BrowserWindow({
            width: 1100,
            height: 620,
            frame: false,
            titleBarStyle: 'hidden',
            transparent: true,
            autoHideMenuBar: true,
            icon: iconPath,
            webPreferences: {
                sandbox: true,
                contextIsolation: true,
                preload: path.join(__dirname, 'debug-preload.js')
            }
        });

        loadWindowRoute(debugWindow, '/debug');
        debugWindow.webContents.once('dom-ready', () => {
            sendLogMessage('MineLaunch Debug Console attached.');
        });
        debugWindow.on('closed', () => {
            debugWindow = null;
        });
    }

    async function launchMinecraft(): Promise<Client> {
        if (alreadyLaunched) {
            throw new Error('Minecraft instance is already running.');
        }

        const settings = store.get('settings');
        openDebugWindowIfEnabled(settings);

        fs.mkdirSync(minecraftDir, { recursive: true });

        let requiredJavaMajor = 21;
        try {
            const metaRes = await axios.get<{ javaVersion?: { majorVersion?: number } }>(
                launcherConfig.versionMetaUrl,
                { timeout: 6000 }
            );
            requiredJavaMajor = metaRes.data?.javaVersion?.majorVersion || 21;
        } catch {
            logger.warn('[GameManager] Could not fetch Mojang version meta, defaulting to JDK 21.');
        }

        const javaPath = await ensureJavaRuntime(requiredJavaMajor);
        logger.info(`[GameManager] Using Java runtime: ${javaPath}`);

        await syncRequiredFiles();
        await syncMods();
        await syncTexturePack();

        const userData = store.get('userData');
        const playerName = userData?.username || `Player${Math.floor(Math.random() * 900 + 100)}`;
        const account = await Promise.resolve(Authenticator.getAuth(playerName));

        sendProgressText('Başlatılıyor');
        sendProgressBar({ status: true, type: 'Fabric profili hazırlanıyor', percent: 50 });

        const launchConfig = await fabric.getMCLCLaunchConfig({
            gameVersion: launcherConfig.gameVersion,
            rootPath: minecraftDir
        });

        const launcher = new Client();

        launcher.on('data', (line: string) => {
            logger.info(line);
            sendLogMessage(line);
        });

        launcher.on('debug', (line: string) => {
            logger.debug(line);
            sendLogMessage(line);
        });

        launcher.on('progress', (e: { type: string; task: number; total: number }) => {
            const percent = e.total > 0 ? Math.round((e.task / e.total) * 100) : 0;
            if (e.type === 'assets-copy' || e.type === 'assets') {
                sendProgressText('Kuruluyor');
                sendProgressBar({ status: true, type: 'Oyun dosyaları yükleniyor', percent });
            } else if (e.type === 'classes') {
                sendProgressText('Başlatılıyor');
                sendProgressBar({ status: true, type: 'Kütüphaneler hazırlanıyor', percent });
            }
        });

        const launcherOptions: Record<string, unknown> = {
            clientPackage: null,
            cache: path.join(minecraftDir, 'cache'),
            root: minecraftDir,
            ...launchConfig,
            authorization: account,
            javaPath,
            memory: {
                max: `${Math.round(settings.allocatedMemoryMB || 2048)}M`,
                min: '512M'
            },
            overrides: {
                gameDirectory: minecraftDir
            },
            window: {
                width: Number(settings.screenX) || 854,
                height: Number(settings.screenY) || 480,
                fullscreen: Boolean(settings.fullscreen)
            }
        };

        if (
            launcherConfig.minecraftServerHost &&
            launcherConfig.minecraftServerHost !== 'play.minelaunch.local'
        ) {
            launcherOptions.quickPlay = {
                type: 'multiplayer',
                identifier: launcherConfig.minecraftServerHost
            };
        }

        const child = await launcher.launch(launcherOptions);
        alreadyLaunched = true;

        app.once('will-quit', () => {
            if (child && !child.killed) {
                child.kill();
            }
        });

        return launcher;
    }

    ipcMain.on('launch', async () => {
        mainWindow.webContents.send('fromMain', {
            type: 'SET_PROGRESS',
            payload: { state: true, text: 'Başlatılıyor', bar: { status: false, type: '', percent: 0 } }
        });

        try {
            const instance = await launchMinecraft();

            instance.on('data', () => {
                if (!mainWindow.isDestroyed() && mainWindow.isVisible()) {
                    mainWindow.webContents.send('fromMain', {
                        type: 'SET_PROGRESS',
                        payload: { state: false, text: '', bar: { status: false, type: '', percent: 0 } }
                    });
                    mainWindow.hide();
                }
            });

            instance.on('close', (code: number) => {
                logger.info(`[GameManager] Minecraft exited with code ${code}`);
                alreadyLaunched = false;
                if (!mainWindow.isDestroyed()) {
                    mainWindow.show();
                    mainWindow.webContents.send('fromMain', {
                        type: 'SET_PROGRESS',
                        payload: { state: false, text: '', bar: { status: false, type: '', percent: 0 } }
                    });
                    mainWindow.webContents.send('fromMain', { type: 'SET_READY', payload: true });
                }
            });
        } catch (err) {
            alreadyLaunched = false;
            const msg = err instanceof Error ? err.message : JSON.stringify(err);
            logger.error('[GameManager] Launch failed:', msg);
            sendLogMessage(`Launch error: ${msg}`);

            if (!mainWindow.isDestroyed()) {
                mainWindow.webContents.send('fromMain', {
                    type: 'SET_PROGRESS',
                    payload: { state: false, text: '', bar: { status: false, type: '', percent: 0 } }
                });
                mainWindow.webContents.send('fromMain', { type: 'SET_READY', payload: true });
            }
        }
    });
}
