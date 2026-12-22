import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { networkInterfaces } from 'node:os'
import { extname, join, normalize, sep } from 'node:path'
import { api, ladeEnv } from './api.ts'
import { hatSchluessel } from './ki.ts'
import { tageslimit } from './limit.ts'

ladeEnv()
const WURZEL = join(process.cwd(), 'dist')
const PORT = Number(process.env.PORT) || 8787
const imNetz = process.argv.includes('--netz')
const TYPEN: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.webmanifest': 'application/manifest+json' }

createServer(async (q, r) => {
  try {
    if (await api(q, r)) return
    let datei = join(WURZEL, normalize(decodeURIComponent((q.url ?? '/').split('?')[0])))
    if (datei !== WURZEL && !datei.startsWith(WURZEL + sep)) { r.writeHead(403).end(); return }
    if (!existsSync(datei) || statSync(datei).isDirectory()) datei = join(WURZEL, 'index.html')
    r.writeHead(200, { 'Content-Type': TYPEN[extname(datei)] ?? 'application/octet-stream', 'Cache-Control': datei.includes(`${sep}assets${sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache' })
    createReadStream(datei).pipe(r)
  } catch { if (!r.headersSent) r.writeHead(400); r.end() }
}).listen(PORT, imNetz ? '0.0.0.0' : '127.0.0.1', () => {
  console.log(`\nNachtsemester läuft: http://localhost:${PORT}`)
  if (imNetz) for (const n of Object.values(networkInterfaces()).flat()) if (n?.family === 'IPv4' && !n.internal) console.log(`Am Handy im selben WLAN: http://${n.address}:${PORT}`)
  console.log(hatSchluessel() ? `KI bereit, Tageslimit ${tageslimit()} Anfragen.` : 'Kein API-Schlüssel in .env gefunden: Das Spiel nutzt nur die festen Ereignisse.')
})
