declare module 'minecraft-launcher-core' {
    import { EventEmitter } from 'events';
    import { ChildProcess } from 'child_process';

    export interface MclcAuth {
        access_token: string;
        client_token?: string;
        uuid: string;
        name: string;
        user_properties?: string;
        meta?: Record<string, unknown>;
    }

    export class Client extends EventEmitter {
        launch(options: Record<string, unknown>): Promise<ChildProcess>;
    }

    export const Authenticator: {
        getAuth(username: string, password?: string): Promise<MclcAuth> | MclcAuth;
    };
}

declare module 'tomate-loaders' {
    export const fabric: {
        getMCLCLaunchConfig(options: {
            gameVersion: string;
            rootPath: string;
        }): Promise<Record<string, unknown>>;
    };
}

declare module 'unzipper' {
    import { Writable } from 'stream';
    export function Extract(options: { path: string }): Writable & { promise(): Promise<void> };
}

declare module 'discord-rpc' {
    import { EventEmitter } from 'events';
    export function register(clientId: string): boolean;
    export class Client extends EventEmitter {
        constructor(options: { transport: 'ipc' | 'websocket' });
        setActivity(args: Record<string, unknown>): Promise<void>;
        login(options: { clientId: string }): Promise<Client>;
        destroy(): Promise<void>;
    }
}
