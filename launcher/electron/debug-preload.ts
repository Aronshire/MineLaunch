import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electron', {
    receive: (channel: string, callback: (...args: unknown[]) => void) => {
        if (channel === 'log-message') {
            ipcRenderer.on(channel, (_event, ...args: unknown[]) => callback(...args));
        }
    },
    removeListener: (channel: string) => {
        if (channel === 'log-message') {
            ipcRenderer.removeAllListeners(channel);
        }
    },
    send: (channel: string, data?: unknown) => {
        if (channel === 'close-debug-window' || channel === 'send-logs') {
            ipcRenderer.send(channel, data);
        }
    }
});
