import app from './server.js'
import { startTor, waitForTorReady } from './services/torLauncher.js'

const PORT = process.env.PORT || 4000

async function start() {
  console.log('🚀 Starting Tor...')

  const { process: torProcess } = startTor()

  // Aguarda Tor estar pronto (max 30 segundos)
  const torReady = await waitForTorReady(9051, 30000)

  if (!torReady) {
    console.error('❌ Tor failed to start in time')
    process.exit(1)
  }

  console.log('✅ Tor is ready!')

  // Inicia o servidor
  const server = app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`)
  })

  server.on('error', (err: any) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`❌ Port ${PORT} is already in use`)
      console.error(`Try: PORT=3000 npm run dev`)
      if (torProcess && !torProcess.killed) {
        torProcess.kill('SIGTERM')
      }
      process.exit(1)
    }
    throw err
  })

  // Graceful shutdown
  process.on('SIGTERM', () => {
    console.log('SIGTERM received, shutting down...')
    if (torProcess && !torProcess.killed) {
      torProcess.kill('SIGTERM')
    }
    process.exit(0)
  })

  process.on('SIGINT', () => {
    console.log('SIGINT received, shutting down...')
    if (torProcess && !torProcess.killed) {
      torProcess.kill('SIGTERM')
    }
    process.exit(0)
  })
}

start().catch(console.error)
