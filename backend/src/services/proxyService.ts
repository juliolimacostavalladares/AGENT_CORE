import { db } from './database.js'
import net from 'net'
import https from 'https'

export interface ProxyData {
  host: string
  port: number
  username?: string
  password?: string
  location?: string
  provider?: string
}

export interface PoolConfig {
  rotationInterval: number
  maxConcurrent: number
  retryAttempts: number
  enabled: boolean
}

// Pool config stays in-memory (it's global server config, not user data)
let poolConfig: PoolConfig = {
  rotationInterval: 300000,
  maxConcurrent: 10,
  retryAttempts: 3,
  enabled: true
}

export class ProxyService {

  async getAll() {
    return db.proxy.findMany({ orderBy: { createdAt: 'desc' } })
  }

  async getById(id: string) {
    return db.proxy.findUnique({ where: { id } })
  }

  async add(data: ProxyData) {
    return db.proxy.create({
      data: {
        host: data.host,
        port: data.port,
        username: data.username ?? null,
        password: data.password ?? null,
        location: data.location ?? null,
        provider: data.provider ?? null,
        protocol: 'http',
        isActive: true,
        requestCount: 0,
        failureCount: 0,
      }
    })
  }

  async update(id: string, data: Record<string, any>) {
    try {
      return await db.proxy.update({ where: { id }, data })
    } catch {
      return undefined
    }
  }

  async delete(id: string): Promise<boolean> {
    try {
      await db.proxy.delete({ where: { id } })
      return true
    } catch {
      return false
    }
  }

  getPoolConfig(): PoolConfig {
    return poolConfig
  }

  updatePoolConfig(config: Partial<PoolConfig>): void {
    poolConfig = { ...poolConfig, ...config }
  }

  async testConnection(id: string): Promise<{ id: string; success: boolean; latency?: number; ip?: string; error?: string }> {
    const proxy = await db.proxy.findUnique({ where: { id } })
    if (!proxy) {
      return { id, success: false, error: 'Proxy not found' }
    }

    try {
      await db.proxy.update({ where: { id }, data: { testResult: 'testing' } })
      const startTime = Date.now()

      // Determine proxy protocol based on port/provider
      const isSocks = proxy.port === 9050 || proxy.port === 9150 ||
        (proxy.provider?.toLowerCase().includes('tor')) ||
        proxy.protocol === 'socks5'

      let proxyUrl: string
      if (proxy.username && proxy.password) {
        proxyUrl = `${isSocks ? 'socks5' : 'http'}://${proxy.username}:${proxy.password}@${proxy.host}:${proxy.port}`
      } else {
        proxyUrl = `${isSocks ? 'socks5' : 'http'}://${proxy.host}:${proxy.port}`
      }

      // Real HTTP request through the proxy to verify traffic routing
      const { SocksProxyAgent } = await import('socks-proxy-agent')
      const { HttpsProxyAgent } = await import('https-proxy-agent')

      const agent = isSocks
        ? new SocksProxyAgent(proxyUrl)
        : new HttpsProxyAgent(proxyUrl)

      const result = await new Promise<{ success: boolean; ip?: string; error?: string }>((resolve) => {
        const req = https.get({
          hostname: 'api.ipify.org',
          path: '/?format=json',
          agent,
          timeout: 15000,
        }, (res) => {
          let data = ''
          res.on('data', (chunk: Buffer) => { data += chunk.toString() })
          res.on('end', () => {
            try {
              const parsed = JSON.parse(data)
              resolve({ success: true, ip: parsed.ip })
            } catch {
              resolve({ success: true, ip: data.trim() })
            }
          })
        })
        req.on('error', (err) => resolve({ success: false, error: err.message }))
        req.on('timeout', () => { req.destroy(); resolve({ success: false, error: 'Connection timed out' }) })
      })

      const latency = Date.now() - startTime

      await db.proxy.update({
        where: { id },
        data: {
          isActive: result.success,
          testResult: result.success ? 'success' : 'failed',
          lastTested: new Date(),
        }
      })

      return { id, success: result.success, latency, ip: result.ip, error: result.error }
    } catch (error: any) {
      await db.proxy.update({ where: { id }, data: { testResult: 'failed', isActive: false } })
      return { id, success: false, error: error.message }
    }
  }

  async testAll() {
    const proxies = await db.proxy.findMany()
    const results = []
    for (const proxy of proxies) {
      const result = await this.testConnection(proxy.id)
      results.push(result)
    }
    return results
  }

  async getNextProxy() {
    return db.proxy.findFirst({
      where: { isActive: true },
      orderBy: { requestCount: 'asc' }
    })
  }
}
