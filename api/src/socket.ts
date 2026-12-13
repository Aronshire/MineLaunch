import { Server as HttpServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { verifyToken } from './token';
import { AccountStore, SocketSessionData } from './types';

export function attachSocketServer(
    httpServer: HttpServer,
    accountStore: AccountStore
): SocketIOServer {
    const allowMultiSession = process.env.ALLOW_MULTI_SESSION === 'true';

    const io = new SocketIOServer(httpServer, {
        serveClient: false,
        cors: {
            origin: process.env.CORS_ORIGIN || '*',
            credentials: true
        }
    });

    io.use(async (socket, next) => {
        try {
            const rawToken =
                (socket.handshake.auth?.token as string | undefined) ||
                (socket.handshake.query?.access_token as string | undefined);
            const username =
                (socket.handshake.auth?.username as string | undefined) ||
                (socket.handshake.query?.username as string | undefined);

            if (!rawToken) {
                return next(new Error('Unauthorized: missing token'));
            }

            const verified = verifyToken(String(rawToken));
            if (!verified || verified.expired) {
                return next(new Error('Unauthorized: invalid or expired token'));
            }

            const tokenUser = verified.payload.username;
            if (username && tokenUser.toLowerCase() !== String(username).toLowerCase()) {
                return next(new Error('Unauthorized: token mismatch'));
            }

            const user = await accountStore.findByUsername(tokenUser);
            if (!user) {
                return next(new Error('Unauthorized: user not found'));
            }

            if (!allowMultiSession) {
                const activeSockets = await io.fetchSockets();
                const duplicate = activeSockets.find(
                    (s) =>
                        (s.data as SocketSessionData | undefined)?.realname?.toLowerCase() ===
                        user.realname.toLowerCase()
                );
                if (duplicate) {
                    return next(new Error('Conflict: session already active'));
                }
            }

            socket.data = {
                realname: user.realname,
                username: user.username,
                connectedAt: Date.now()
            } satisfies SocketSessionData;

            return next();
        } catch {
            return next(new Error('Unauthorized'));
        }
    });

    io.on('connection', (socket) => {
        const session = socket.data as SocketSessionData;
        socket.emit('session:ready', {
            username: session.realname,
            connectedAt: session.connectedAt
        });
    });

    return io;
}
