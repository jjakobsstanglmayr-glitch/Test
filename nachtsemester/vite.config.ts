import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { api, ladeEnv } from './server/api.ts'

/** Im Entwicklungsmodus läuft dieselbe KI-Schnittstelle direkt im Vite-Server mit. */
const kiServer = (): Plugin => ({
  name: 'nachtsemester-ki',
  configureServer(server) {
    ladeEnv()
    server.middlewares.use((q, r, weiter) => { api(q, r).then((erledigt) => { if (!erledigt) weiter() }, weiter) })
  },
})
export default defineConfig({ plugins: [react(), kiServer()] })
