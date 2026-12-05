import express from 'express';
import type { Request, Response } from 'express';
import dns from 'node:dns/promises';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MAX_UNIVERSE_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_REDIRECTS = 4;

const ALLOWED_UNIVERSE_HOSTS = new Set<string>([
  'raw.githubusercontent.com',
  'github.com',
  'www.github.com',
  'gist.github.com',
  'gist.githubusercontent.com',
  'pastebin.com',
  'www.pastebin.com',
  'hastebin.com',
  'paste.ee',
  'dpaste.com',
  'rentry.co',
  'rentry.org',
  'dropbox.com',
  'www.dropbox.com',
  'dl.dropboxusercontent.com',
  'drive.google.com',
  'drive.usercontent.google.com',
  'docs.google.com',
  'gitlab.com',
  'bitbucket.org',
  'antdroid.dev',
  'www.antdroid.dev',
]);

function normalizeUniverseUrlServer(rawInput: string): string {
  const trimmed = rawInput.trim();
  const parsed = new URL(trimmed);
  const host = parsed.hostname.toLowerCase();

  if (host === 'github.com' || host === 'www.github.com') {
    const parts = parsed.pathname.split('/').filter(Boolean);
    if (parts.length >= 5 && (parts[2] === 'blob' || parts[2] === 'raw')) {
      return `https://raw.githubusercontent.com/${parts[0]}/${parts[1]}/${parts.slice(3).join('/')}`;
    }
  }

  if (host === 'gist.github.com') {
    const parts = parsed.pathname.split('/').filter(Boolean);
    if (parts.length >= 2 && !parts.includes('raw')) {
      return `https://gist.githubusercontent.com/${parts[0]}/${parts[1]}/raw`;
    }
  }

  if ((host === 'pastebin.com' || host === 'www.pastebin.com') && !parsed.pathname.startsWith('/raw/')) {
    const pasteId = parsed.pathname.split('/').filter(Boolean)[0];
    if (pasteId) {
      return `https://pastebin.com/raw/${pasteId}`;
    }
  }

  if (host === 'dropbox.com' || host === 'www.dropbox.com') {
    parsed.searchParams.set('dl', '1');
    return parsed.toString();
  }

  if (host === 'drive.google.com') {
    const fileMatch = parsed.pathname.match(/\/file\/d\/([^/]+)/);
    const id = fileMatch?.[1] || parsed.searchParams.get('id');
    if (id) {
      return `https://drive.google.com/uc?export=download&id=${encodeURIComponent(id)}`;
    }
  }

  return parsed.toString();
}

function isPrivateOrReservedIPv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local & metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 192 && b === 0 && parts[2] === 0) return true; // 192.0.0.0/24
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 benchmark
  if (a >= 224) return true; // multicast & reserved
  return false;
}

function isPrivateOrReservedIP(ip: string): boolean {
  const lower = ip.toLowerCase();
  if (net.isIPv4(lower)) {
    return isPrivateOrReservedIPv4(lower);
  }
  if (net.isIPv6(lower)) {
    if (lower === '::' || lower === '::1') return true;
    if (lower.startsWith('::ffff:')) {
      const mapped = lower.slice(7);
      if (net.isIPv4(mapped)) return isPrivateOrReservedIPv4(mapped);
    }
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // ULA fc00::/7
    if (lower.startsWith('fe8') || lower.startsWith('fe9') || lower.startsWith('fea') || lower.startsWith('feb')) {
      return true; // link-local fe80::/10
    }
    if (lower.startsWith('ff')) return true; // multicast
    return false;
  }
  return true;
}

async function validatePublicUniverseUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Invalid URL format.');
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Only http:// and https:// URLs are allowed.');
  }
  if (parsed.username || parsed.password) {
    throw new Error('URLs with embedded credentials are not allowed.');
  }
  if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
    throw new Error('Custom ports are not allowed.');
  }

  const host = parsed.hostname.toLowerCase();
  if (net.isIP(host)) {
    throw new Error('Direct IP address URLs are not allowed.');
  }
  if (!ALLOWED_UNIVERSE_HOSTS.has(host)) {
    throw new Error(
      `Host "${host}" is not supported by the proxy. Supported links include GitHub, Gist, Pastebin, Dropbox, Google Drive, GitLab, Bitbucket, and Rentry.`
    );
  }

  const records = await dns.lookup(host, { all: true });
  if (!records.length || records.some((r) => isPrivateOrReservedIP(r.address))) {
    throw new Error('Resolved destination IP is blocked.');
  }

  return parsed;
}

async function fetchTextSafely(initialUrl: string): Promise<{ text: string; finalUrl: string }> {
  let currentUrl = normalizeUniverseUrlServer(initialUrl);

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const validated = await validatePublicUniverseUrl(currentUrl);
    const resp = await fetch(validated.toString(), {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(8000),
      headers: {
        Accept: 'text/plain, text/csv, */*',
        'User-Agent': 'CFB-Coach-Web/1.3.16',
      },
    });

    if (resp.status >= 300 && resp.status < 400) {
      const location = resp.headers.get('location');
      if (!location) {
        throw new Error(`Redirect response (${resp.status}) missing location.`);
      }
      currentUrl = new URL(location, validated).toString();
      continue;
    }

    if (!resp.ok) {
      throw new Error(`Remote server returned HTTP ${resp.status}.`);
    }

    const lenHeader = Number(resp.headers.get('content-length') || 0);
    if (lenHeader > MAX_UNIVERSE_BYTES) {
      throw new Error('Universe file exceeds the 2 MB limit.');
    }

    const reader = resp.body?.getReader();
    if (!reader) {
      const text = await resp.text();
      if (Buffer.byteLength(text, 'utf8') > MAX_UNIVERSE_BYTES) {
        throw new Error('Universe file exceeds the 2 MB limit.');
      }
      return { text, finalUrl: validated.toString() };
    }

    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > MAX_UNIVERSE_BYTES) {
          await reader.cancel();
          throw new Error('Universe file exceeds the 2 MB limit.');
        }
        chunks.push(value);
      }
    }

    const combined = Buffer.concat(chunks.map((c) => Buffer.from(c)));
    return { text: combined.toString('utf8'), finalUrl: validated.toString() };
  }

  throw new Error('Too many redirects while fetching universe file.');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16kb' }));

  app.post('/api/fetch-universe', async (req: Request, res: Response) => {
    const rawUrl = req.body?.url;
    if (typeof rawUrl !== 'string' || !rawUrl.trim() || rawUrl.length > 2048) {
      res.status(400).json({ ok: false, error: 'Please provide a valid URL.' });
      return;
    }

    try {
      const { text, finalUrl } = await fetchTextSafely(rawUrl);
      if (/^\s*<(?:!doctype|html)\b/i.test(text)) {
        res.status(422).json({
          ok: false,
          error: 'The link returned an HTML webpage instead of a raw .txt/.csv universe file.',
        });
        return;
      }
      res.json({ ok: true, text, finalUrl });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch universe link.';
      res.status(400).json({ ok: false, error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CFB Coach server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
