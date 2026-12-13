export type LanguageCode = 'tr_tr' | 'en_us';

export interface LauncherSettings {
    allocatedMemoryMB: number;
    screenX: number;
    screenY: number;
    fullscreen: boolean;
    version: string;
    language: LanguageCode;
    starter: boolean;
    discordPresence: boolean;
    exitDock: boolean;
    uploadLogs: boolean;
    debug: boolean;
    first: boolean;
}

export interface StoredUserData {
    username: string;
    token: string;
    offlineDemo?: boolean;
}

export interface UserProfile {
    status: boolean;
    username: string;
    email: string;
    createdAt: string | null;
    lastLogin: string | null;
    credit: number;
    ip: string;
}

export interface NewsItem {
    id: number;
    slug: string;
    title?: string;
    summary?: string;
    imageUrl?: string;
    url?: string;
    createdAt?: string;
}

export interface LauncherMeta {
    launcher: {
        name: string;
        clientLabel: string;
        version: string;
        online: number;
        serverHost: string;
        links: {
            website: string;
            store: string;
            support: string;
            faq: string;
            discord: string;
            recoverAccount: string;
            terms: string;
        };
    };
    system: {
        memory: number;
        platform: NodeJS.Platform;
    };
}

export interface ProgressBarPayload {
    status: boolean;
    type: string;
    percent: number;
}

export interface JavaVersionEntry {
    name: string;
    url: string;
    archiveType?: 'zip' | 'tar.gz';
    platform: string;
    version: number;
}

export interface ModManifestItem {
    name: string;
    hash: string;
    size?: number;
    path?: string;
}

export interface RequiredFileItem {
    name: string;
    hash: string;
    force?: boolean;
    checkArgs?: string[];
    path?: string;
}

export interface TexturePackManifest {
    enabled?: boolean;
    name: string | null;
    hash: string | null;
    path?: string;
}
