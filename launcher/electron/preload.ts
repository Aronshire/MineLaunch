import { contextBridge, ipcRenderer } from 'electron';

const VALID_RECEIVE_CHANNELS = [
    'fromMain',
    'progress',
    'progress-bar',
    'loginError',
    'successRegister',
    'registerError'
] as const;

const VALID_SEND_CHANNELS = [
    'launch',
    'login',
    'register',
    'logout',
    'changePage',
    'open-url',
    'update-settings',
    'closeApp',
    'minimizeApp',
    'toggleFullscreen'
] as const;

contextBridge.exposeInMainWorld('electron', {
    receive: (channel: string, callback: (...args: unknown[]) => void) => {
        if ((VALID_RECEIVE_CHANNELS as readonly string[]).includes(channel)) {
            ipcRenderer.on(channel, (_event, ...args: unknown[]) => callback(...args));
        }
    },
    removeListener: (channel: string) => {
        if ((VALID_RECEIVE_CHANNELS as readonly string[]).includes(channel)) {
            ipcRenderer.removeAllListeners(channel);
        }
    },
    send: (channel: string, data?: unknown) => {
        if ((VALID_SEND_CHANNELS as readonly string[]).includes(channel)) {
            ipcRenderer.send(channel, data);
        }
    }
});
