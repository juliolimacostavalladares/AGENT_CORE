import { Router } from 'express'
import { TorService } from '../services/torService.js'
import { StealthBrowser } from '../services/stealthBrowser.js'
import { AccountCreator } from '../services/accountCreator.js'

const router = Router()

// Singleton services
let torService: TorService | null = null
let stealthBrowser: StealthBrowser | null = null
let accountCreator: AccountCreator | null = null

// Inicializa serviços
router.post('/init', async (req, res) => {
  try {
    const { useTor, headless, maxRequestsPerIdentity } = req.body

    // Inicializa Tor se solicitado
    if (useTor) {
      torService = new TorService({
        controlPort: 9051,
        controlHost: '127.0.0.1',
        httpProxyPort: 9050
      })
      await torService.connect()
    }

    // Inicializa navegador stealth
    stealthBrowser = new StealthBrowser(
      torService!,
      maxRequestsPerIdentity || 10
    )

    await stealthBrowser.launch({
      headless: headless ?? true,
      useTor: useTor ?? true
    })

    // Inicializa criador de contas
    accountCreator = new AccountCreator(torService!, stealthBrowser)

    const ip = await stealthBrowser.getCurrentIP()

    return res.json({
      success: true,
      message: 'Services initialized successfully',
      currentIP: ip,
      useTor,
      headless: headless ?? true
    })
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: error.message
    })
  }
})

// Scraping de URL
router.post('/scrape', async (req, res) => {
  try {
    if (!stealthBrowser) {
      return res.status(400).json({ error: 'Browser not initialized. Call /init first.' })
    }

    const { url, waitForSelector, waitForTimeout, takeScreenshot, extractCookies, rotateIdentity } = req.body

    const result = await stealthBrowser.scrape(url, {
      waitForSelector,
      waitForTimeout,
      takeScreenshot,
      extractCookies,
      rotateIdentity
    })

    if (result.success) {
      return res.json({
        success: true,
        data: {
          url: result.url,
          ip: result.ip,
          html: result.html,
          cookies: result.cookies,
          timestamp: result.timestamp
        }
      })
    } else {
      return res.status(500).json({
        success: false,
        error: result.error
      })
    }
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: error.message
    })
  }
})

// Rotaciona identidade
router.post('/rotate', async (_req, res) => {
  try {
    if (!stealthBrowser) {
      return res.status(400).json({ error: 'Browser not initialized' })
    }

    const newIP = await stealthBrowser.rotateIdentity()

    return res.json({
      success: true,
      newIP,
      timestamp: new Date().toISOString()
    })
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: error.message
    })
  }
})

// Cria conta Google
router.post('/accounts/create/google', async (req, res) => {
  try {
    if (!accountCreator) {
      return res.status(400).json({ error: 'Services not initialized' })
    }

    const { emailPrefix, password, firstName, lastName, recoveryEmail } = req.body

    const result = await accountCreator.createGoogleAccount({
      emailPrefix,
      password,
      firstName,
      lastName,
      recoveryEmail
    })

    if (result.success) {
      return res.json({
        success: true,
        data: {
          email: result.email,
          accountId: result.accountId,
          ip: result.ip,
          timestamp: result.timestamp
        }
      })
    } else {
      return res.status(500).json({
        success: false,
        error: result.error
      })
    }
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: error.message
    })
  }
})

// Cria múltiplas contas
router.post('/accounts/create/bulk', async (req, res) => {
  try {
    if (!accountCreator) {
      return res.status(400).json({ error: 'Services not initialized' })
    }

    const { count, config, delayBetweenAccounts } = req.body

    const results = await accountCreator.createMultipleAccounts(
      count || 1,
      config || {},
      delayBetweenAccounts || 5000
    )

    const successCount = results.filter(r => r.success).length
    const failCount = results.filter(r => !r.success).length

    return res.json({
      success: true,
      summary: {
        total: results.length,
        success: successCount,
        failed: failCount
      },
      results: results.map(r => ({
        success: r.success,
        email: r.email,
        ip: r.ip,
        error: r.error,
        timestamp: r.timestamp
      }))
    })
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: error.message
    })
  }
})

// Verifica IP atual
router.get('/ip', async (_req, res) => {
  try {
    if (!stealthBrowser) {
      return res.status(400).json({ error: 'Browser not initialized' })
    }

    const ip = await stealthBrowser.getCurrentIP()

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

// Obtém estatísticas
router.get('/stats', (_req, res) => {
  try {
    if (!stealthBrowser) {
      return res.status(400).json({ error: 'Browser not initialized' })
    }

    const stats = stealthBrowser.getStats()

    return res.json({
      success: true,
      stats
    })
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: error.message
    })
  }
})

// Fecha navegador
router.post('/close', async (_req, res) => {
  try {
    if (stealthBrowser) {
      await stealthBrowser.close()
      stealthBrowser = null
    }

    if (torService) {
      torService.disconnect()
      torService = null
    }

    return res.json({
      success: true,
      message: 'Services closed successfully'
    })
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: error.message
    })
  }
})

export default router
