// Fetch the playthrough mapping bundles (.gmap) that GaiaMesen players sent, from the private R2 bucket where the
// Worker gmap-ingest (GaiaMesen services/gmap-ingest) stores them at <game>/<region>/<session>.gmap.
//
//   npm run bundles:fetch <game> [<region>] [-- --dry-run]
//
// They land in local/<game>/sessions/shared/<region>/ (below GAIA_LOCAL when it is set), where `npm run bundles` and
// `npm run trace` take them. A bundle that is there with the same size is skipped. --dry-run only lists.
//
// The token comes from .env.local, and User provides it: a read-only R2 token for the bucket.
//   GMAP_R2_ACCOUNT_ID, GMAP_R2_ACCESS_KEY_ID, GMAP_R2_SECRET_ACCESS_KEY
//   GMAP_R2_BUCKET (default gmap-bundles), GMAP_R2_ENDPOINT (default https://<account>.r2.cloudflarestorage.com)
// It talks to R2's S3 API with AWS Signature Version 4 (region auto, service s3), with node:crypto and fetch.
// The secret is never printed. A bundle is data from strangers: it is only written, never opened, run or unzipped.
import { createHash, createHmac } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { localDir } from './local.mjs';

export const REQUIRED = ['GMAP_R2_ACCOUNT_ID', 'GMAP_R2_ACCESS_KEY_ID', 'GMAP_R2_SECRET_ACCESS_KEY'];
export const DEFAULT_BUCKET = 'gmap-bundles';
/** The Worker takes bundles of at most 32 MB; anything much larger is not one of them */
const MAX_BYTES = 64 * 1024 * 1024;
const EMPTY_SHA256 = createHash('sha256').update('').digest('hex');
const REGION_ID = /^[a-z0-9][a-z0-9-]*$/;
/** <game>/<region>/<session>.gmap, the session 32 hex digits as the Worker checks it (src/bundle.ts) */
const KEY = /^([a-z0-9][a-z0-9-]*)\/([a-z0-9][a-z0-9-]*)\/([0-9a-f]{32})\.gmap$/;

const sha256 = data => createHash('sha256').update(data).digest('hex');
const hmac = (key, data) => createHmac('sha256', key).update(data).digest();
/** RFC 3986 encoding, as SigV4 wants it: everything but A-Z a-z 0-9 - . _ ~ */
export const encode = text => encodeURIComponent(text).replace(/[!'()*]/g, c => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

/** 20261229T120000Z and 20261229 */
export function amzDate(date = new Date()) {
    const stamp = date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    return { stamp, day: stamp.slice(0, 8) };
}

/**
 * Signs a request with AWS Signature Version 4. `url` is a URL whose path is already encoded; `headers` must hold
 * x-amz-date and every other header to sign (host is taken from the URL). Returns the Authorization header and the parts
 * it was made from (no secret in them).
 */
export function signRequest({ method, url, headers, payloadHash = EMPTY_SHA256, accessKeyId, secretAccessKey, region, service }) {
    const u = new URL(url);
    const all = { host: u.host, ...Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), String(v).trim().replace(/\s+/g, ' ')])) };
    const names = Object.keys(all).sort();
    const stamp = all['x-amz-date'];
    if (!stamp) throw new Error('x-amz-date is missing');
    const day = stamp.slice(0, 8), scope = `${day}/${region}/${service}/aws4_request`;
    const query = [...u.searchParams].map(([k, v]) => [encode(k), encode(v)]).sort(([a, x], [b, y]) => a < b ? -1 : a > b ? 1 : x < y ? -1 : x > y ? 1 : 0).map(([k, v]) => `${k}=${v}`).join('&');
    const canonical = [method, u.pathname || '/', query, ...names.map(n => `${n}:${all[n]}`), '', names.join(';'), payloadHash].join('\n');
    const toSign = ['AWS4-HMAC-SHA256', stamp, scope, sha256(canonical)].join('\n');
    const key = hmac(hmac(hmac(hmac(`AWS4${secretAccessKey}`, day), region), service), 'aws4_request');
    const signature = createHmac('sha256', key).update(toSign).digest('hex');
    return { authorization: `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${scope}, SignedHeaders=${names.join(';')}, Signature=${signature}`, signature, canonical, toSign };
}

/** The settings of .env.local, or the list of the variables that are missing */
export function settingsOf(env) {
    const missing = REQUIRED.filter(name => !env[name]?.trim());
    if (missing.length) return { missing };
    const account = env.GMAP_R2_ACCOUNT_ID.trim();
    return {
        accessKeyId: env.GMAP_R2_ACCESS_KEY_ID.trim(), secretAccessKey: env.GMAP_R2_SECRET_ACCESS_KEY.trim(),
        bucket: env.GMAP_R2_BUCKET?.trim() || DEFAULT_BUCKET,
        endpoint: (env.GMAP_R2_ENDPOINT?.trim() || `https://${account}.r2.cloudflarestorage.com`).replace(/\/+$/, ''),
    };
}

/** A signed GET of the bucket (path style): the response */
async function get(settings, path, params = {}) {
    const url = new URL(`${settings.endpoint}/${encode(settings.bucket)}${path.split('/').map(encode).join('/')}`);
    for (const [k, v] of Object.entries(params)) if (v !== undefined) url.searchParams.set(k, v);
    const headers = { 'x-amz-date': amzDate().stamp, 'x-amz-content-sha256': EMPTY_SHA256 };
    const { authorization } = signRequest({ method: 'GET', url: url.href, headers, ...settings, region: 'auto', service: 's3' });
    const response = await fetch(url, { headers: { ...headers, authorization } });
    if (!response.ok) {
        const body = await response.text().catch(() => '');
        const code = /<Code>([^<]*)<\/Code>/.exec(body)?.[1];
        const hint = response.status === 403 ? ': the token in .env.local may be wrong, expired, or not allowed to read the bucket' : '';
        throw new Error(`R2 answered ${response.status}${code ? ` ${code}` : ''} for ${path || '/'}${hint}`);
    }
    return response;
}

const unescapeXml = text => text.replace(/&(lt|gt|quot|apos|amp|#(\d+)|#x([0-9a-f]+));/gi, (m, name, dec, hex) =>
    dec ? String.fromCodePoint(+dec) : hex ? String.fromCodePoint(parseInt(hex, 16)) : { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' }[name.toLowerCase()]);
const tag = (xml, name) => { const m = new RegExp(`<${name}>([^<]*)</${name}>`).exec(xml); return m ? unescapeXml(m[1]) : undefined; };

/** One page of ListObjectsV2: { objects: [{ key, size }], next } */
export function parseList(xml) {
    const objects = [...xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)].map(([, c]) => ({ key: tag(c, 'Key'), size: Number(tag(c, 'Size')) }));
    return { objects, next: tag(xml, 'IsTruncated') === 'true' ? tag(xml, 'NextContinuationToken') : undefined };
}

/** Every object under a prefix, page by page */
export async function listAll(settings, prefix) {
    const all = [];
    let token;
    for (let page = 0; page < 10000; page++) {
        const xml = await (await get(settings, '', { 'list-type': '2', prefix, 'continuation-token': token })).text();
        const { objects, next } = parseList(xml);
        all.push(...objects);
        if (!next) return all;
        token = next;
    }
    throw new Error('the list of the bucket did not end after 10000 pages');
}

/** Writes a file through a temporary one beside it, so that a broken download never looks like a bundle */
function writeAtomic(path, data) {
    const temp = `${path}.${process.pid}.part`;
    try { writeFileSync(temp, data); renameSync(temp, path); } catch (error) { rmSync(temp, { force: true }); throw error; }
}

const size = n => n < 1024 ? `${n} bytes` : n < 1024 * 1024 ? `${(n / 1024).toFixed(1)} KiB` : `${(n / 1024 / 1024).toFixed(1)} MiB`;

/** The bundles in local/<game>/sessions/shared, per region: { total, regions: { us: 2 } } */
export function sharedBundles(local) {
    const dir = join(local, 'sessions', 'shared'), regions = {};
    let total = 0;
    if (!existsSync(dir)) return { total, regions };
    for (const region of readdirSync(dir)) {
        let count = 0;
        try { count = readdirSync(join(dir, region)).filter(name => name.endsWith('.gmap')).length; } catch { continue; }
        if (count) { regions[region] = count; total += count; }
    }
    return { total, regions };
}

/** The line of `npm start <game>` about players' bundles; reads the folder only, never the network */
export function sharedBundlesLine(local, id, show = p => p) {
    const { total, regions } = sharedBundles(local), dir = show(join(local, 'sessions', 'shared'));
    return total
        ? `Players' bundles: ${total} in ${dir} (${Object.entries(regions).map(([r, n]) => `${r} ${n}`).join(', ')}). More: npm run bundles:fetch ${id}`
        : `Players' bundles: none fetched. npm run bundles:fetch ${id} gets them (needs the GMAP_R2_ variables in .env.local)`;
}

/**
 * The command. `args`: game, region and options; `env`: the environment with .env.local; `log` and `fail` print.
 * Returns the exit code.
 */
export async function fetchBundles({ root, args, env = process.env, log = console.log, fail = console.error }) {
    const dryRun = args.includes('--dry-run'), [id, region, ...extra] = args.filter(a => !a.startsWith('--'));
    const unknown = args.filter(a => a.startsWith('--') && a !== '--dry-run');
    if (!id || extra.length || unknown.length) { fail(`usage: npm run bundles:fetch <game> [<region>] [-- --dry-run]${unknown.length ? ` (unknown: ${unknown.join(' ')})` : ''}`); return 1; }
    const manifestPath = join(root, 'games', id, 'game.json');
    if (!REGION_ID.test(id) || !existsSync(manifestPath)) { fail(`Error: there is no games/${id}: name a game of this repository`); return 1; }
    const regions = Object.keys(JSON.parse(readFileSync(manifestPath, 'utf-8')).regions ?? {});
    if (region && !regions.includes(region)) { fail(`Error: ${region} is not a region of ${id} (${regions.join(', ')})`); return 1; }
    const settings = settingsOf(env);
    if (settings.missing) {
        fail(`Error: ${settings.missing.join(', ')} ${settings.missing.length > 1 ? 'are' : 'is'} not set in .env.local. User sets them: a read-only R2 token for the bucket ${env.GMAP_R2_BUCKET?.trim() || DEFAULT_BUCKET} (README, "Work on a game"). Nothing was fetched`);
        return 1;
    }
    const local = localDir(root, id, env), shared = join(local, 'sessions', 'shared'), show = p => relative(root, p).replaceAll('\\', '/') || '.';
    const prefix = region ? `${id}/${region}/` : `${id}/`;
    let objects;
    try { objects = await listAll(settings, prefix); } catch (error) { fail(`Error: ${error.message}`); return 1; }
    const counts = { fresh: 0, skipped: 0, refused: 0, failed: 0, bytes: 0 }, folders = new Set();
    for (const { key, size: bytes } of objects) {
        const m = KEY.exec(key ?? '');
        if (!m || m[1] !== id || (region && m[2] !== region) || !Number.isSafeInteger(bytes) || bytes <= 0 || bytes > MAX_BYTES) {
            log(`  ? left out ${JSON.stringify(key)} (${bytes} bytes): not <game>/<region>/<session>.gmap of a bundle`);
            counts.refused++;
            continue;
        }
        const dir = join(shared, m[2]), path = join(dir, `${m[3]}.gmap`);
        if (existsSync(path) && statSync(path).size === bytes) { counts.skipped++; folders.add(m[2]); continue; }
        if (dryRun) { log(`  would fetch ${key} (${size(bytes)})`); counts.fresh++; counts.bytes += bytes; folders.add(m[2]); continue; }
        try {
            const data = Buffer.from(await (await get(settings, `/${key}`)).arrayBuffer());
            if (data.length !== bytes) throw new Error(`${data.length} bytes arrived, the list said ${bytes}`);
            mkdirSync(dir, { recursive: true });
            writeAtomic(path, data);
            log(`  fetched ${key} (${size(bytes)})`);
            counts.fresh++; counts.bytes += bytes; folders.add(m[2]);
        } catch (error) { fail(`  ! ${key}: ${error.message}`); counts.failed++; }
    }
    const where = `${settings.bucket}/${prefix}`;
    log(`${dryRun ? 'Would fetch' : 'Fetched'} ${counts.fresh} new bundle(s) (${size(counts.bytes)}) of ${objects.length} in ${where}; ${counts.skipped} already here${counts.refused ? `, ${counts.refused} left out` : ''}${counts.failed ? `, ${counts.failed} FAILED` : ''}`);
    if (!objects.length) log(`No bundles in ${where} yet.`);
    if (counts.fresh + counts.skipped && !dryRun) {
        log('Next:');
        for (const r of [...folders].sort()) {
            log(`  npm run bundles -- ${show(join(shared, r))} --help-wanted`);
            log(`  npm run trace -- ${show(join(shared, r))}/<session>.gmap --game=${id} --region=${r}`);
        }
    }
    return counts.failed ? 1 : 0;
}

if (import.meta.url === pathToFileURL(resolve(process.argv[1] ?? '')).href) {
    const root = resolve(import.meta.dirname, '..');
    if (existsSync(join(root, '.env.local'))) process.loadEnvFile(join(root, '.env.local'));
    process.exitCode = await fetchBundles({ root, args: process.argv.slice(2) });
}
