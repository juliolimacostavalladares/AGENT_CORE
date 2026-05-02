import { Router } from 'express'
import { TorService } from '../services/torService.js'

const router = Router()

// Singleton do serviço Tor
let torService: TorService | null = null

// Inicializa serviço Tor
router.post('/connect', async (req, res) => {
  try {
    const { controlPort, controlHost, password, httpProxyPort } = req.body

    torService = new TorService({
      controlPort: controlPort || 9051,
      controlHost: controlHost || '127.0.0.1',
      password,
      httpProxyPort: httpProxyPort || 9050
    })

    // Event listeners
    torService.on('connected', () => {
      console.log('✅ Tor connected')
    })

    torService.on('disconnected', () => {
      console.log('❌ Tor disconnected')
    })

    torService.on('identityChanged', (data) => {
      console.log('🔄 Identity changed:', data)
    })

    torService.on('error', (err) => {
      console.error('Tor error:', err)
    })

    await torService.connect()

    return res.json({
      success: true,
      message: 'Connected to Tor service',
      config: torService.getStats()
    })
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: error.message
    })
  }
})

// Solicita nova identidade (muda IP)
router.post('/new-identity', async (_req, res) => {
  try {
    if (!torService) {
      return res.status(400).json({ error: 'Tor not connected' })
    }

    const result = await torService.newIdentity()

    return res.json({
      success: result,
      message: 'New identity requested',
      stats: torService.getStats()
    })
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: error.message
    })
  }
})

// Obtém IP atual
router.get('/current-ip', async (_req, res) => {
  try {
    if (!torService) {
      return res.status(400).json({ error: 'Tor not connected' })
    }

    const ip = await torService.getCurrentIP()

    return res.json({
      success: true,
      ip,
      timestamp: new Date().toISOString()
    })
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: error.message
    })
  }
})

// Verifica status do Tor
router.get('/status', async (_req, res) => {
  try {
    if (!torService) {
      return res.json({
        connected: false,
        message: 'Tor service not initialized'
      })
    }

    const isReady = await torService.isTorReady()
    const stats = torService.getStats()

    return res.json({
      connected: isReady,
      stats
    })
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: error.message
    })
  }
})

// Rotação automática baseada em requisições
router.post('/rotate-if-needed', async (req, res) => {
  try {
    if (!torService) {
      return res.status(400).json({ error: 'Tor not connected' })
    }

    const { maxRequestsPerIdentity } = req.body
    const rotated = await torService.rotateIfNeeded(maxRequestsPerIdentity || 10)

    return res.json({
      success: true,
      rotated,
      stats: torService.getStats()
    })
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: error.message
    })
  }
})

// Desconecta do Tor
router.post('/disconnect', async (_req, res) => {
  try {
    if (torService) {
      torService.disconnect()
      torService = null
    }

    return res.json({
      success: true,
      message: 'Disconnected from Tor'
    })
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: error.message
    })
  }
})

export default router
