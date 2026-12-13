import path from 'path';
import fs from 'fs';
import log from 'electron-log';
import { app } from 'electron';

const logDir = path.join(app.getPath('logs'));

if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir, { recursive: true });
}

const latestLogPath = path.join(logDir, 'latest.log');

log.transports.file.resolvePathFn = () => latestLogPath;

if (fs.existsSync(latestLogPath)) {
    try {
        const stats = fs.statSync(latestLogPath);
        const formattedDate = new Date(stats.mtime).toISOString().split('T')[0];
        let counter = 1;
        let archivedName = `${formattedDate}-${counter}.log`;
        while (fs.existsSync(path.join(logDir, archivedName))) {
            counter++;
            archivedName = `${formattedDate}-${counter}.log`;
        }
        fs.renameSync(latestLogPath, path.join(logDir, archivedName));
    } catch {
        // Ignore rotation failures if file is locked
    }
}

log.transports.file.level = 'info';
log.transports.file.maxSize = 5 * 1024 * 1024;
log.info('MineLaunch initialized');

export function readRecentLogLines(maxLines = 250): string[] {
    try {
        if (!fs.existsSync(latestLogPath)) return [];
        const content = fs.readFileSync(latestLogPath, 'utf8');
        return content.split(/\r?\n/).filter(Boolean).slice(-maxLines);
    } catch {
        return [];
    }
}

export const logger = {
    log: log.log.bind(log),
    error: log.error.bind(log),
    warn: log.warn.bind(log),
    info: log.info.bind(log),
    debug: log.debug.bind(log)
};
