export interface LauncherConfig {
    appName: string;
    appId: string;
    dataFolderName: string;
    clientLabel: string;
    gameVersion: string;
    versionMetaUrl: string;
    minecraftServerHost: string;
    apiUrl: string;
    socketUrl: string;
    discordClientId: string;
    links: {
        website: string;
        store: string;
        support: string;
        faq: string;
        discord: string;
        recoverAccount: string;
        terms: string;
    };
}

export const launcherConfig: LauncherConfig = {
    appName: process.env.MINELAUNCH_NAME || 'MineLaunch',
    appId: 'dev.aronshire.minelaunch',
    dataFolderName: '.minelaunch',
    clientLabel: 'MineLaunch Fabric 1.21',
    gameVersion: '1.21',
    versionMetaUrl:
        'https://piston-meta.mojang.com/v1/packages/b64c551553e59c369f4a3529b15c570ac6b9b73e/1.21.3.json',
    minecraftServerHost: process.env.MINELAUNCH_MC_HOST || 'play.minelaunch.local',
    apiUrl: process.env.MINELAUNCH_API_URL || 'http://localhost:3030',
    socketUrl: process.env.MINELAUNCH_SOCKET_URL || 'http://localhost:3030',
    discordClientId: process.env.MINELAUNCH_DISCORD_CLIENT_ID || '',
    links: {
        website: 'https://github.com/Aronshire',
        store: 'https://github.com/Aronshire',
        support: 'https://github.com/Aronshire',
        faq: 'https://github.com/Aronshire',
        discord: 'https://discord.com',
        recoverAccount: 'https://github.com/Aronshire',
        terms: 'https://github.com/Aronshire'
    }
};
