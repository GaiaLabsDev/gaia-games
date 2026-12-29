// npm run bundles:fetch: the SigV4 signer against AWS's published examples, and the command against a fake R2 on localhost.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fetchBundles, parseList, sharedBundlesLine, signRequest } from '../scripts/bundles-fetch.mjs';

const EMPTY = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';

test('the signer gives the signature of the AWS SigV4 test suite (get-vanilla)', () => {
    const { signature } = signRequest({
        method: 'GET', url: 'https://example.amazonaws.com/', headers: { 'X-Amz-Date': '20150830T123600Z' }, payloadHash: EMPTY,
        accessKeyId: 'AKIDEXAMPLE', secretAccessKey: 'wJalrXUtnFEMI/K7MDENG+bPxRfiCYEXAMPLEKEY', region: 'us-east-1', service: 'service',
    });
    assert.equal(signature, '5fa00fa31553b73ebf1942676e86291e8372ff2a2260956d9b8aae1d763fbf31');
});

test('the signer gives the signatures of the S3 examples (GET Object with a range, ListObjects with a query)', () => {
    const s3 = { accessKeyId: 'AKIAIOSFODNN7EXAMPLE', secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY', region: 'us-east-1', service: 's3', payloadHash: EMPTY };
    const headers = { 'x-amz-date': '20130524T000000Z', 'x-amz-content-sha256': EMPTY };
    assert.equal(signRequest({ ...s3, method: 'GET', url: 'https://examplebucket.s3.amazonaws.com/test.txt', headers: { ...headers, range: 'bytes=0-9' } }).signature,
        'f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41');
    assert.equal(signRequest({ ...s3, method: 'GET', url: 'https://examplebucket.s3.amazonaws.com/?max-keys=2&prefix=J', headers }).signature,
        '34b48302e7b5fa45bde8084f4b7868a86f0a534bc59db6670ed5711ef69dc6f7');
});

test('a page of ListObjectsV2 gives its keys, sizes and the token of the next page', () => {
    const page = parseList('<ListBucketResult><IsTruncated>true</IsTruncated><Contents><Key>a&amp;b</Key><Size>3</Size></Contents><NextContinuationToken>t+1/=</NextContinuationToken></ListBucketResult>');
    assert.deepEqual(page, { objects: [{ key: 'a&b', size: 3 }], next: 't+1/=' });
    assert.equal(parseList('<ListBucketResult><IsTruncated>false</IsTruncated></ListBucketResult>').next, undefined);
});

const SECRET = 'fake-secret-0123456789abcdefghijklmnopqrstuvwxyz';
const ID = 'fake-key-id', ACCOUNT = 'fakeaccount', BUCKET = 'gmap-bundles';
const sessionA = 'a'.repeat(32), sessionB = 'b'.repeat(32);
const objects = {
    [`demo/us/${sessionA}.gmap`]: Buffer.from('PK\x03\x04 bundle a, never opened'),
    [`demo/jp/${sessionB}.gmap`]: Buffer.from('PK\x03\x04 bundle b of another region'),
    'demo/us/../../escape.gmap': Buffer.from('x'),
};

/** A fake R2: checks the SigV4 header and its signature, lists in pages of one, serves the objects. Counts the GETs of objects */
async function fakeR2() {
    const seen = { lists: 0, gets: 0, bad: [] };
    const server = createServer((req, res) => {
        const url = new URL(req.url, `http://${req.headers.host}`);
        const auth = req.headers.authorization ?? '';
        const m = /^AWS4-HMAC-SHA256 Credential=([^/]+)\/(\d{8})\/auto\/s3\/aws4_request, SignedHeaders=([a-z0-9;-]+), Signature=([0-9a-f]{64})$/.exec(auth);
        const headers = m ? Object.fromEntries(m[3].split(';').filter(h => h !== 'host').map(h => [h, req.headers[h]])) : {};
        const expected = m && signRequest({ method: req.method, url: url.href, headers, payloadHash: req.headers['x-amz-content-sha256'], accessKeyId: ID, secretAccessKey: SECRET, region: 'auto', service: 's3' });
        if (!m || m[1] !== ID || !m[3].split(';').includes('host') || !m[3].includes('x-amz-date') || req.headers['x-amz-date']?.slice(0, 8) !== m[2] || expected.signature !== m[4]) {
            seen.bad.push(auth);
            res.writeHead(403).end('<Error><Code>SignatureDoesNotMatch</Code></Error>');
            return;
        }
        if (url.pathname === `/${BUCKET}` && url.searchParams.get('list-type') === '2') {
            seen.lists++;
            const prefix = url.searchParams.get('prefix') ?? '', keys = Object.keys(objects).filter(k => k.startsWith(prefix)).sort();
            const at = Number(url.searchParams.get('continuation-token') ?? 0), key = keys[at], more = at + 1 < keys.length;
            const xml = `<?xml version="1.0"?><ListBucketResult><Name>${BUCKET}</Name><IsTruncated>${more}</IsTruncated>${key ? `<Contents><Key>${key}</Key><Size>${objects[key].length}</Size></Contents>` : ''}${more ? `<NextContinuationToken>${at + 1}</NextContinuationToken>` : ''}</ListBucketResult>`;
            res.writeHead(200, { 'content-type': 'application/xml' }).end(xml);
            return;
        }
        const key = decodeURIComponent(url.pathname.slice(BUCKET.length + 2));
        if (url.pathname.startsWith(`/${BUCKET}/`) && objects[key]) { seen.gets++; res.writeHead(200, { 'content-type': 'application/zip' }).end(objects[key]); return; }
        res.writeHead(404).end('<Error><Code>NoSuchKey</Code></Error>');
    });
    await new Promise(done => server.listen(0, '127.0.0.1', done));
    return { seen, endpoint: `http://127.0.0.1:${server.address().port}`, close: () => new Promise(done => server.close(done)) };
}

function tempRoot() {
    const root = mkdtempSync(join(tmpdir(), 'gaia-bundles-'));
    mkdirSync(join(root, 'games/demo'), { recursive: true });
    writeFileSync(join(root, 'games/demo/game.json'), JSON.stringify({ regions: { us: {}, jp: { extends: 'us' } } }));
    return root;
}

async function run(root, args, env) {
    const out = [];
    const code = await fetchBundles({ root, args, env, log: l => out.push(l), fail: l => out.push(l) });
    return { code, text: out.join('\n') };
}

test('bundles:fetch writes the bundles of a game, skips them the next time, and never prints the secret', async () => {
    const r2 = await fakeR2(), root = tempRoot();
    const env = { GMAP_R2_ACCOUNT_ID: ACCOUNT, GMAP_R2_ACCESS_KEY_ID: ID, GMAP_R2_SECRET_ACCESS_KEY: SECRET, GMAP_R2_ENDPOINT: r2.endpoint, GAIA_LOCAL: 'elsewhere' };
    try {
        const first = await run(root, ['demo'], env);
        assert.equal(first.code, 0, first.text);
        assert.deepEqual(r2.seen.bad, []);
        assert.equal(r2.seen.lists, 3, 'three pages of one object each');
        const shared = join(root, 'elsewhere/demo/sessions/shared');
        assert.deepEqual(readFileSync(join(shared, 'us', `${sessionA}.gmap`)), objects[`demo/us/${sessionA}.gmap`]);
        assert.deepEqual(readFileSync(join(shared, 'jp', `${sessionB}.gmap`)), objects[`demo/jp/${sessionB}.gmap`]);
        assert.deepEqual(readdirSync(join(shared, 'us')), [`${sessionA}.gmap`], 'no temporary file stays');
        assert.ok(!existsSync(join(root, 'elsewhere/escape.gmap')) && !existsSync(join(root, 'escape.gmap')));
        assert.match(first.text, /Fetched 2 new bundle\(s\) .* of 3 in gmap-bundles\/demo\/; 0 already here, 1 left out/);
        assert.match(first.text, /npm run bundles -- elsewhere\/demo\/sessions\/shared\/us --help-wanted/);
        assert.match(first.text, /npm run trace -- elsewhere\/demo\/sessions\/shared\/jp\/<session>\.gmap --game=demo --region=jp/);
        assert.equal(r2.seen.gets, 2);

        const second = await run(root, ['demo', 'us'], env);
        assert.equal(second.code, 0, second.text);
        assert.match(second.text, /Fetched 0 new bundle\(s\) \(0 bytes\) of 2 in gmap-bundles\/demo\/us\/; 1 already here, 1 left out/);
        assert.equal(r2.seen.gets, 2, 'nothing fetched again');

        rmSync(join(shared, 'jp'), { recursive: true });
        const dry = await run(root, ['demo', '--dry-run'], env);
        assert.equal(dry.code, 0, dry.text);
        assert.match(dry.text, new RegExp(`would fetch demo/jp/${sessionB}\\.gmap`));
        assert.ok(!existsSync(join(shared, 'jp')) && r2.seen.gets === 2, 'a dry run writes nothing');

        assert.equal(sharedBundlesLine(join(root, 'elsewhere/demo'), 'demo', p => 'S'), "Players' bundles: 1 in S (us 1). More: npm run bundles:fetch demo");
        for (const result of [first, second, dry]) assert.ok(!result.text.includes(SECRET), 'the secret is never printed');
    } finally { await r2.close(); rmSync(root, { recursive: true, force: true }); }
});

test('a wrong secret ends with the answer of R2 and without the secret', async () => {
    const r2 = await fakeR2(), root = tempRoot();
    try {
        const wrong = 'another-secret-that-is-wrong';
        const result = await run(root, ['demo'], { GMAP_R2_ACCOUNT_ID: ACCOUNT, GMAP_R2_ACCESS_KEY_ID: ID, GMAP_R2_SECRET_ACCESS_KEY: wrong, GMAP_R2_ENDPOINT: r2.endpoint });
        assert.equal(result.code, 1);
        assert.match(result.text, /R2 answered 403 SignatureDoesNotMatch/);
        assert.ok(!result.text.includes(wrong));
        assert.ok(!existsSync(join(root, 'local')));
    } finally { await r2.close(); rmSync(root, { recursive: true, force: true }); }
});

test('missing variables, an unknown game or region: exit 1 before any request', async () => {
    const root = tempRoot();
    try {
        const missing = await run(root, ['demo'], { GMAP_R2_ACCOUNT_ID: ACCOUNT, GMAP_R2_SECRET_ACCESS_KEY: SECRET, GMAP_R2_ENDPOINT: 'http://127.0.0.1:1' });
        assert.equal(missing.code, 1);
        assert.match(missing.text, /GMAP_R2_ACCESS_KEY_ID is not set in \.env\.local\. User sets them: a read-only R2 token for the bucket gmap-bundles/);
        assert.ok(!missing.text.includes(SECRET));
        const none = await run(root, ['demo'], {});
        assert.match(none.text, /GMAP_R2_ACCOUNT_ID, GMAP_R2_ACCESS_KEY_ID, GMAP_R2_SECRET_ACCESS_KEY are not set/);
        assert.match((await run(root, ['nogame'], {})).text, /there is no games\/nogame/);
        assert.match((await run(root, ['../demo'], {})).text, /there is no games\/\.\.\/demo/);
        assert.match((await run(root, ['demo', 'eu'], {})).text, /eu is not a region of demo \(us, jp\)/);
        assert.equal((await run(root, [], {})).code, 1);
        assert.ok(!existsSync(join(root, 'local')));
    } finally { rmSync(root, { recursive: true, force: true }); }
});
