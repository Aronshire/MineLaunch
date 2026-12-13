export interface AccountRecord {
    id: number;
    username: string;
    realname: string;
    password: string;
    email: string;
    ip: string;
    regip: string;
    regdate: number;
    creationDate?: string;
    lastlogin: number;
    hasSession: number;
    credit: number;
}

export interface CreateUserInput {
    realname: string;
    passwordHash: string;
    email: string;
    ip: string;
}

export interface AccountStore {
    readonly mode: 'local' | 'mysql';
    init(): Promise<void>;
    findByUsername(username: string): Promise<AccountRecord | null>;
    createUser(input: CreateUserInput): Promise<AccountRecord>;
    updateSession(realname: string, ip: string): Promise<void>;
}

export interface TokenPayload {
    username: string;
    ip: string;
    iat: number;
    exp: number;
}

export interface VerifiedToken {
    expired: boolean;
    payload: TokenPayload;
}

export interface ModManifestItem {
    name: string;
    hash: string;
    size: number;
    path: string;
}

export interface RequiredFileItem {
    name: string;
    hash: string;
    force: boolean;
    checkArgs?: string[];
    path: string;
}

export interface TexturePackManifest {
    enabled: boolean;
    name: string | null;
    hash: string | null;
    path?: string;
}

export interface NewsItem {
    id: number;
    slug: string;
    title: string;
    summary: string;
    imageUrl: string;
    url: string;
    createdAt: string;
}

export interface JavaVersionFeedItem {
    name: string;
    url: string;
    archiveType: 'zip' | 'tar.gz';
    platform: 'windows-x64' | 'linux-x64' | 'mac-os-x64' | 'mac-os-arm64';
    version: 17 | 21;
}

export interface SocketSessionData {
    realname: string;
    username: string;
    connectedAt: number;
}
