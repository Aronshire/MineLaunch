import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {
    JavaVersionFeedItem,
    ModManifestItem,
    NewsItem,
    RequiredFileItem,
    TexturePackManifest
} from './types';

const ROOT_DIR = path.join(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const MODS_DIR = path.join(PUBLIC_DIR, 'mods');
const FILES_DIR = path.join(PUBLIC_DIR, 'files');
const PACKS_DIR = path.join(PUBLIC_DIR, 'resourcepacks');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const MANIFEST_FILE = path.join(DATA_DIR, 'manifest.json');
const NEWS_FILE = path.join(DATA_DIR, 'news.json');

interface ManifestConfigFile {
    requiredFiles?: Array<{
        name: string;
        hash?: string;
        force?: boolean;
        checkArgs?: string[];
    }>;
    texturePack?: {
        name: string;
        hash: string;
        path?: string;
    } | null;
}

const hashCache = new Map<string, { mtimeMs: number; size: number; hash: string }>();

export function ensureDirectories(): void {
    for (const dir of [PUBLIC_DIR, MODS_DIR, FILES_DIR, PACKS_DIR, DATA_DIR]) {
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
    }

    if (!fs.existsSync(MANIFEST_FILE)) {
        const defaultManifest: ManifestConfigFile = {
            requiredFiles: [],
            texturePack: null
        };
        fs.writeFileSync(MANIFEST_FILE, JSON.stringify(defaultManifest, null, 2), 'utf8');
    }

    if (!fs.existsSync(NEWS_FILE)) {
        const defaultNews: NewsItem[] = [
            {
                id: 2,
                slug: 'minelaunch-v2-yayinda',
                title: 'MineLaunch v2.0 Yayında!',
                summary: 'TypeScript mimarisi, Fabric 1.21+ desteği ve otomatik SHA-256 mod doğrulama sistemi aktif.',
                imageUrl: '/launch.jpg',
                url: 'https://github.com/Aronshire',
                createdAt: '2026-12-13T12:00:00.000Z'
            },
            {
                id: 1,
                slug: 'yeni-sezon-duyurusu',
                title: 'Performans & Kaynak Paketi Güncellemesi',
                summary: 'Otomatik Eclipse Temurin JDK kurulumu ve hızlı sunucu bağlantısı devrede.',
                imageUrl: '/hero.webp',
                url: 'https://github.com/Aronshire',
                createdAt: '2026-12-01T12:00:00.000Z'
            }
        ];
        fs.writeFileSync(NEWS_FILE, JSON.stringify(defaultNews, null, 2), 'utf8');
    }
}

function getFileSha256(filePath: string): string {
    const stat = fs.statSync(filePath);
    const cached = hashCache.get(filePath);
    if (cached && cached.mtimeMs === stat.mtimeMs && cached.size === stat.size) {
        return cached.hash;
    }
    const hash = crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
    hashCache.set(filePath, { mtimeMs: stat.mtimeMs, size: stat.size, hash });
    return hash;
}

export function getModList(): ModManifestItem[] {
    ensureDirectories();
    const files = fs.readdirSync(MODS_DIR).filter((f) => f.endsWith('.jar'));
    return files.map((name) => {
        const fullPath = path.join(MODS_DIR, name);
        const stat = fs.statSync(fullPath);
        return {
            name,
            hash: getFileSha256(fullPath),
            size: stat.size,
            path: `/static/mods/${encodeURIComponent(name)}`
        };
    });
}

export function getRequiredFiles(): RequiredFileItem[] {
    ensureDirectories();
    try {
        const manifest = JSON.parse(fs.readFileSync(MANIFEST_FILE, 'utf8')) as ManifestConfigFile;
        const configured = Array.isArray(manifest.requiredFiles) ? manifest.requiredFiles : [];
        const items: RequiredFileItem[] = [];

        for (const entry of configured) {
            const candidatePath = path.join(FILES_DIR, entry.name);
            if (!fs.existsSync(candidatePath) && !entry.hash) continue;
            items.push({
                name: entry.name,
                hash: entry.hash || getFileSha256(candidatePath),
                force: Boolean(entry.force),
                checkArgs: Array.isArray(entry.checkArgs) ? entry.checkArgs : undefined,
                path: `/static/files/${encodeURIComponent(entry.name)}`
            });
        }
        return items;
    } catch {
        return [];
    }
}

export function getTexturePack(): TexturePackManifest {
    ensureDirectories();
    const zips = fs.readdirSync(PACKS_DIR).filter((f) => f.endsWith('.zip'));
    if (zips.length > 0) {
        const name = zips[0];
        const fullPath = path.join(PACKS_DIR, name);
        return {
            enabled: true,
            name,
            hash: getFileSha256(fullPath),
            path: `/static/resourcepacks/${encodeURIComponent(name)}`
        };
    }

    try {
        const manifest = JSON.parse(fs.readFileSync(MANIFEST_FILE, 'utf8')) as ManifestConfigFile;
        if (manifest.texturePack && manifest.texturePack.name && manifest.texturePack.hash) {
            return {
                enabled: true,
                name: manifest.texturePack.name,
                hash: manifest.texturePack.hash,
                path: manifest.texturePack.path || `/static/resourcepacks/${encodeURIComponent(manifest.texturePack.name)}`
            };
        }
    } catch {
        // ignore invalid json
    }

    return {
        enabled: false,
        name: null,
        hash: null
    };
}

export function getNews(): NewsItem[] {
    ensureDirectories();
    try {
        const news = JSON.parse(fs.readFileSync(NEWS_FILE, 'utf8')) as NewsItem[];
        return Array.isArray(news) ? news : [];
    } catch {
        return [];
    }
}

export function getJavaVersions(): JavaVersionFeedItem[] {
    return [
        {
            name: 'Eclipse Temurin 21',
            url: 'https://api.adoptium.net/v3/binary/latest/21/ga/windows/x64/jdk/hotspot/normal/eclipse',
            archiveType: 'zip',
            platform: 'windows-x64',
            version: 21
        },
        {
            name: 'Eclipse Temurin 21',
            url: 'https://api.adoptium.net/v3/binary/latest/21/ga/linux/x64/jdk/hotspot/normal/eclipse',
            archiveType: 'tar.gz',
            platform: 'linux-x64',
            version: 21
        },
        {
            name: 'Eclipse Temurin 21',
            url: 'https://api.adoptium.net/v3/binary/latest/21/ga/mac/x64/jdk/hotspot/normal/eclipse',
            archiveType: 'tar.gz',
            platform: 'mac-os-x64',
            version: 21
        },
        {
            name: 'Eclipse Temurin 21',
            url: 'https://api.adoptium.net/v3/binary/latest/21/ga/mac/aarch64/jdk/hotspot/normal/eclipse',
            archiveType: 'tar.gz',
            platform: 'mac-os-arm64',
            version: 21
        },
        {
            name: 'Eclipse Temurin 17',
            url: 'https://api.adoptium.net/v3/binary/latest/17/ga/windows/x64/jdk/hotspot/normal/eclipse',
            archiveType: 'zip',
            platform: 'windows-x64',
            version: 17
        },
        {
            name: 'Eclipse Temurin 17',
            url: 'https://api.adoptium.net/v3/binary/latest/17/ga/linux/x64/jdk/hotspot/normal/eclipse',
            archiveType: 'tar.gz',
            platform: 'linux-x64',
            version: 17
        },
        {
            name: 'Eclipse Temurin 17',
            url: 'https://api.adoptium.net/v3/binary/latest/17/ga/mac/x64/jdk/hotspot/normal/eclipse',
            archiveType: 'tar.gz',
            platform: 'mac-os-x64',
            version: 17
        },
        {
            name: 'Eclipse Temurin 17',
            url: 'https://api.adoptium.net/v3/binary/latest/17/ga/mac/aarch64/jdk/hotspot/normal/eclipse',
            archiveType: 'tar.gz',
            platform: 'mac-os-arm64',
            version: 17
        }
    ];
}
