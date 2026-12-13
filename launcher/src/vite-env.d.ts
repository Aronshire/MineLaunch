/// <reference types="vite/client" />

import { ElectronBridge } from './types/launcher';

declare global {
    interface Window {
        electron?: ElectronBridge;
    }
}

export {};
