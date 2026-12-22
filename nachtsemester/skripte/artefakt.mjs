// Baut das Spiel als eine einzige HTML-Datei (Claude-Artefakt): artefakt/index.html
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { build } from 'vite'
await build({ logLevel: 'warn', build: { outDir: 'artefakt/bau', emptyOutDir: true, assetsInlineLimit: 1e7, copyPublicDir: false } })
const o = 'artefakt/bau/assets/'
const lies = (e) => readdirSync(o).filter((f) => f.endsWith(e)).map((f) => readFileSync(o + f, 'utf8')).join('\n')
const css = lies('.css').replace(/,\s*url\(["']?data:font\/woff;[^)]*\)\s*format\(["']?woff["']?\)/g, '')
const js = lies('.js').replace(/<\/script/gi, '<\\/script')
const html = `<!DOCTYPE html>
<html lang="de"><head><meta charset="UTF-8"><title>Nachtsemester</title>
<meta name="claude:search" content="Nachtsemester ist ein deutsches Handyspiel: eine Lebenssimulation an der Sturmwarte, einer Universität für Wettermagie über einem Wolkenmeer. Man spielt sieben Studienjahre über Buttons, mit Prüfungen, Freundschaften, Dating unter Erwachsenen, Blitzfang, Nebenjobs und einem Geheimnis. Illustrierter Nachthimmel, Werte als Wettergläser. Textabenteuer, Lebenssimulator, Rollenspiel.">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="theme-color" content="#0b1a2b">
<style>${css}</style></head><body><div id="root"></div><script type="module">${js}</script></body></html>
`
mkdirSync('artefakt', { recursive: true })
writeFileSync('artefakt/index.html', html)
console.log('artefakt/index.html', Math.round(html.length / 1024), 'KB, externe Verweise:', (html.match(/(src|href)="[^#"]/g) ?? []).length, 'woff:', (html.match(/font\/woff;/g) ?? []).length, 'woff2:', (html.match(/font\/woff2;/g) ?? []).length)
