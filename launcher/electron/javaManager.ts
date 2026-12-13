import axios from 'axios';
import { logger } from './logs';
import { launcherConfig } from './config';
import { JavaVersionEntry } from './types';

const FALLBACK_JAVA_SOURCES: JavaVersionEntry[] = [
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

export function detectPlatformKey(): string {
    const os =
        process.platform === 'win32'
            ? 'windows'
            : process.platform === 'darwin'
              ? 'mac-os'
              : 'linux';
    const arch =
        os === 'mac-os' && process.arch === 'arm64'
            ? 'arm64'
            : process.arch === 'x64'
              ? 'x64'
              : 'x86';
    return `${os}-${arch}`;
}

export async function resolveJavaDownload(
    javaVersionCode: number
): Promise<{ url: string; archiveType: 'zip' | 'tar.gz' }> {
    const targetVersion = javaVersionCode >= 21 ? 21 : 17;
    const platformKey = detectPlatformKey();
    logger.info(`[JavaManager] Resolving JDK ${targetVersion} for ${platformKey}`);

    let sources: JavaVersionEntry[] = FALLBACK_JAVA_SOURCES;
    try {
        const res = await axios.get<JavaVersionEntry[]>(`${launcherConfig.apiUrl}/javaVersions`, {
            timeout: 4000
        });
        if (Array.isArray(res.data) && res.data.length > 0) {
            sources = res.data;
        }
    } catch {
        logger.warn('[JavaManager] API /javaVersions unreachable, using official Adoptium feed.');
    }

    const match =
        sources.find((s) => s.platform === platformKey && s.version === targetVersion) ||
        FALLBACK_JAVA_SOURCES.find((s) => s.platform === platformKey && s.version === targetVersion);

    if (!match) {
        throw new Error(`Unsupported platform or Java version: ${platformKey} (JDK ${targetVersion})`);
    }

    const archiveType: 'zip' | 'tar.gz' =
        match.archiveType ||
        (match.url.endsWith('.tar.gz') || process.platform !== 'win32' ? 'tar.gz' : 'zip');

    return { url: match.url, archiveType };
}
