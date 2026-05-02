import { Router } from 'express'
import { ProxyService } from '../services/proxyService.js'

const router = Router()
const proxyService = new ProxyService()

// Get all proxies
router.get('/', async (_req, res) => {
  try {
    const proxies = await proxyService.getAll()
    // Map DB fields to frontend expected shape
    return res.json(proxies.map(p => ({
      id: p.id,
      host: p.host,
      port: p.port,
      username: p.username,
      password: p.password,
      location: p.location ?? '',
      provider: p.provider ?? '',
      status: p.isActive ? 'active' : (p.testResult === 'failed' ? 'failed' : 'testing'),
      latency: 0,
      bandwidthUsed: 0,
      usageCount: p.requestCount,
      lastTested: p.lastTested?.toISOString() ?? null,
      createdAt: p.createdAt.toISOString(),
    })))
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
})

// Get proxy by ID
router.get('/:id', async (req, res) => {
  const proxy = await proxyService.getById(req.params.id)
  if (!proxy) {
    return res.status(404).json({ error: 'Proxy not found' })
  }
  return res.json(proxy)
})

// Add new proxy
router.post('/', async (req, res) => {
  const { host, port, username, password, location, provider } = req.body
  try {
    const proxy = await proxyService.add({ host, port: Number(port), username, password, location, provider })
    return res.status(201).json({
      id: proxy.id,
      host: proxy.host,
      port: proxy.port,
      username: proxy.username,
      password: proxy.password,
      location: proxy.location ?? '',
      provider: proxy.provider ?? '',
      status: 'active',
      latency: 0,
      bandwidthUsed: 0,
      usageCount: 0,
      lastTested: null,
      createdAt: proxy.createdAt.toISOString(),
    })
  } catch (error: any) {
    return res.status(400).json({ error: error.message })
  }
})

// Test proxy connection
router.post('/:id/test', async (req, res) => {
  try {
    const result = await proxyService.testConnection(req.params.id)
    return res.json(result)
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
})

// Update proxy
router.put('/:id', async (req, res) => {
  const updated = await proxyService.update(req.params.id, req.body)
  if (!updated) {
    return res.status(404).json({ error: 'Proxy not found' })
  }
  return res.json(updated)
})

// Delete proxy
router.delete('/:id', async (req, res) => {
  const deleted = await proxyService.delete(req.params.id)
  if (!deleted) {
    return res.status(404).json({ error: 'Proxy not found' })
  }
  return res.json({ message: 'Proxy deleted successfully' })
})

// Get pool configuration
router.get('/config/pool', (_req, res) => {
  return res.json(proxyService.getPoolConfig())
})

// Update pool configuration
router.put('/config/pool', (req, res) => {
  const { rotationInterval, maxConcurrent, retryAttempts } = req.body
  proxyService.updatePoolConfig({ rotationInterval, maxConcurrent, retryAttempts })
  return res.json({ message: 'Pool configuration updated' })
})

// Test all proxies
router.post('/test-all', async (_req, res) => {
  try {
    const results = await proxyService.testAll()
    return res.json(results)
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
})

export default router
