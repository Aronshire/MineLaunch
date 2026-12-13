import React from 'react';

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

export interface UserProfile {
    status?: boolean;
    username?: string;
    email?: string;
    createdAt?: string | null;
    lastLogin?: string | null;
    credit?: number;
    ip?: string;
}

export interface NewsItem {
    id: number;
    slug: string;
    title?: string;
    summary?: string;
    imageUrl?: string;
    imageID?: string;
    imageType?: string;
    url?: string;
    createdAt?: string;
}

export interface LauncherMeta {
    launcher?: {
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
    system?: {
        memory: number;
        platform: string;
    };
}

export interface ProgressBarState {
    status: boolean;
    type: string;
    percent: number;
}

export interface ProgressState {
    state: boolean | null;
    text: string;
    bar: ProgressBarState;
}

export interface AppState {
    user: UserProfile;
    settings: LauncherSettings;
    news: NewsItem[];
    meta: LauncherMeta;
    language: Record<string, string>;
    progress: ProgressState;
    ready: boolean;
}

export interface DropdownOption<T extends string = string> {
    id: T;
    label: React.ReactNode;
}

export interface ElectronBridge {
    receive: <T = unknown>(channel: string, callback: (payload: T) => void) => void;
    removeListener: (channel: string) => void;
    send: (channel: string, data?: unknown) => void;
}
