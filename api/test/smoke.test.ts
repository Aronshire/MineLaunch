import assert from 'assert';
import { AddressInfo } from 'net';
import { createMineLaunchApp } from '../src/index';

async function run(): Promise<void> {
    const { httpServer, accountStore } = createMineLaunchApp();
    await accountStore.init();

    await new Promise<void>((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
    const { port } = httpServer.address() as AddressInfo;
    const base = `http://127.0.0.1:${port}`;

    try {
        // 1. Health check
        const health = (await fetch(`${base}/`).then((r) => r.json())) as {
            status: boolean;
            service: string;
        };
        assert.strictEqual(health.status, true);
        assert.strictEqual(health.service, 'MineLaunch API');

        // 2. Seeded Demo login
        const demoLogin = (await fetch(`${base}/auth`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: 'Demo', password: 'demo1234' })
        }).then((r) => r.json())) as { status: boolean; token: string };
        assert.strictEqual(demoLogin.status, true, 'Demo login should succeed');
        assert.ok(demoLogin.token.startsWith('ml.'), 'Token should use signed ml.* format');

        // 3. Authenticated /info check
        const info = (await fetch(`${base}/info?username=Demo`, {
            headers: { Authorization: `Bearer ${demoLogin.token}` }
        }).then((r) => r.json())) as { status: boolean; username: string };
        assert.strictEqual(info.status, true);
        assert.strictEqual(info.username, 'Demo');

        // 4. Registration + new account login
        const randUser = `Player_${Math.floor(Math.random() * 9000 + 1000)}`;
        const reg = (await fetch(`${base}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username: randUser,
                mail: `${randUser.toLowerCase()}@example.com`,
                password: 'SafePassword123',
                passwordAgain: 'SafePassword123'
            })
        }).then((r) => r.json())) as { status: boolean };
        assert.strictEqual(reg.status, true, 'Registration should succeed');

        const newLogin = (await fetch(`${base}/auth`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: randUser, password: 'SafePassword123' })
        }).then((r) => r.json())) as { status: boolean };
        assert.strictEqual(newLogin.status, true);

        // 5. Asset & JDK manifest endpoints
        const [news, javaVersions, mods, requiredFiles, texturePack] = await Promise.all([
            fetch(`${base}/news`).then((r) => r.json()),
            fetch(`${base}/javaVersions`).then((r) => r.json()),
            fetch(`${base}/mod-list`).then((r) => r.json()),
            fetch(`${base}/required-files`).then((r) => r.json()),
            fetch(`${base}/texture-pack`).then((r) => r.json() as Promise<{ enabled: boolean }>)
        ]);

        assert.ok(Array.isArray(news) && news.length >= 1, 'News should return seeded items');
        assert.ok(Array.isArray(javaVersions) && javaVersions.length >= 8, 'Java versions should include 17 & 21');
        assert.ok(Array.isArray(mods), 'Mod list should return array');
        assert.ok(Array.isArray(requiredFiles), 'Required files should return array');
        assert.strictEqual(typeof texturePack.enabled, 'boolean');

        console.log('[PASS] All MineLaunch TypeScript API smoke tests passed.');
    } finally {
        httpServer.close();
    }
}

run().catch((err) => {
    console.error('[FAIL]', err);
    process.exit(1);
});
