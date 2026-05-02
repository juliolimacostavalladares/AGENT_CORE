import puppeteer from 'puppeteer-extra'
import type { Browser, Page, LaunchOptions } from 'puppeteer'
import StealthPlugin from 'puppeteer-extra-plugin-stealth'
import { TorService } from './torService.js'

// Adiciona plugin stealth para evitar detecção
puppeteer.use(StealthPlugin())

interface BrowserConfig extends LaunchOptions {
  useTor?: boolean
  torProxy?: string
  userDataDir?: string
}

interface ScrapingResult {
  success: boolean
  url: string
  ip: string
  html?: string
  screenshot?: Buffer
  cookies?: any[]
  error?: string
  timestamp: string
}

export class StealthBrowser {
  private browser: Browser | null = null
  private torService: TorService
  private currentIP: string = ''
  private requestCount: number = 0
  private maxRequestsPerIdentity: number

  constructor(torService: TorService, maxRequestsPerIdentity: number = 10) {
    this.torService = torService
    this.maxRequestsPerIdentity = maxRequestsPerIdentity
  }

  /**
   * Inicializa o navegador com configurações stealth
   */
  async launch(config?: BrowserConfig): Promise<Browser> {
    const defaultOptions: LaunchOptions = {
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--disable-gpu',
        '--window-size=1920,1080',
        '--disable-features=IsolateOrigins,site-per-process',
        '--disable-blink-features=AutomationControlled',
        '--disable-web-security',
        '--allow-running-insecure-content'
      ],
      userDataDir: config?.userDataDir
    }

    // Configura proxy Tor se necessário
    if (config?.useTor || config?.torProxy) {
      const proxyUrl = config.torProxy || 'socks5://127.0.0.1:9050'
      defaultOptions.args!.push(`--proxy-server=${proxyUrl}`)
    }

    this.browser = await puppeteer.launch({
      ...defaultOptions,
      ...config
    })

    // Monitora eventos do navegador
    this.browser.on('disconnected', () => {
      this.browser = null
      this.currentIP = ''
    })

    return this.browser
  }

  /**
   * Cria uma nova página com configurações anti-detecção
   */
  async createPage(): Promise<Page> {
    if (!this.browser) {
      throw new Error('Browser not launched. Call launch() first.')
    }

    const page = await this.browser.newPage()

    // Configura viewport aleatório para parecer mais humano
    const viewports = [
      { width: 1920, height: 1080 },
      { width: 1366, height: 768 },
      { width: 1536, height: 864 },
      { width: 1440, height: 900 },
      { width: 1280, height: 720 }
    ]
    const randomViewport = viewports[Math.floor(Math.random() * viewports.length)]
    await page.setViewport(randomViewport)

    // Remove flags de automação
    await page.evaluateOnNewDocument(() => {
      // Remove navigator.webdriver
      Object.defineProperty(navigator, 'webdriver', {
        get: () => undefined
      })

      // Override permissions
      const originalQuery = window.navigator.permissions.query
      window.navigator.permissions.query = (parameters: any) =>
        parameters.name === 'notifications'
          ? Promise.resolve({ state: Notification.permission } as PermissionStatus)
          : originalQuery(parameters)

      // Mock plugins
      Object.defineProperty(navigator, 'plugins', {
        get: () => [1, 2, 3, 4, 5]
      })

      // Mock languages
      Object.defineProperty(navigator, 'languages', {
        get: () => ['en-US', 'en']
      })

      // Remove automation flags
      delete (window as any).__playwright
      delete (window as any).__puppeteer
      delete (window as any).__selenium
    })

    // Intercepta requisições para adicionar headers aleatórios
    await page.setRequestInterception(true)

    page.on('request', (request: any) => {
      const headers = request.headers()

      // Adiciona headers comuns de navegadores reais
      headers['accept'] = 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8'
      headers['accept-language'] = 'en-US,en;q=0.9'
      headers['sec-ch-ua'] = '"Not A(Brand";v="99", "Google Chrome";v="121", "Chromium";v="121"'
      headers['sec-ch-ua-mobile'] = '?0'
      headers['sec-ch-ua-platform'] = '"Windows"'
      headers['upgrade-insecure-requests'] = '1'

      request.continue({ headers })
    })

    return page
  }

  /**
   * Rotaciona o IP do Tor e cria nova página
   */
  async createPageWithNewIdentity(): Promise<Page> {
    await this.rotateIdentity()
    return this.createPage()
  }

  /**
   * Rotaciona a identidade Tor
   */
  async rotateIdentity(): Promise<string> {
    await this.torService.newIdentity()

    // Aguarda o Tor estabelecer nova conexão
    await new Promise(resolve => setTimeout(resolve, 3000))

    // Verifica novo IP
    this.currentIP = await this.getCurrentIP()
    this.requestCount = 0

    return this.currentIP
  }

  /**
   * Obtém o IP atual através do proxy Tor
   */
  async getCurrentIP(): Promise<string> {
    try {
      const http = await import('http')
      const { SocksProxyAgent } = await import('socks-proxy-agent')

      return new Promise((resolve, reject) => {
        const agent = new SocksProxyAgent('socks5://127.0.0.1:9050')

        const options = {
          hostname: 'api.ipify.org',
          port: 80,
          path: '/',
          method: 'GET',
          agent,
          timeout: 10000
        }

        const req = http.get(options, (res: any) => {
          let data = ''
          res.on('data', (chunk: string) => data += chunk)
          res.on('end', () => resolve(data.trim()))
        })

        req.on('error', reject)
        req.on('timeout', () => {
          req.destroy()
          reject(new Error('IP check timeout'))
        })
      })
    } catch (error: any) {
      throw new Error(`Failed to get current IP: ${error.message}`)
    }
  }

  /**
   * Executa scraping em uma URL com rotação automática
   */
  async scrape(url: string, options?: {
    waitForSelector?: string
    waitForTimeout?: number
    takeScreenshot?: boolean
    extractCookies?: boolean
    rotateIdentity?: boolean
  }): Promise<ScrapingResult> {
    try {
      // Rotaciona identidade se necessário ou solicitado
      if (options?.rotateIdentity || this.requestCount >= this.maxRequestsPerIdentity) {
        await this.rotateIdentity()
      }

      this.requestCount++

      // Cria página
      const page = await this.createPage()

      try {
        // Navega para URL
        await page.goto(url, {
          waitUntil: 'networkidle2',
          timeout: 30000
        })

        // Espera seletor se especificado
        if (options?.waitForSelector) {
          await page.waitForSelector(options.waitForSelector)
        }

        // Espera timeout se especificado
        if (options?.waitForTimeout) {
          await new Promise(resolve => setTimeout(resolve, options.waitForTimeout))
        }

        // Captura HTML
        const html = await page.content()

        // Captura screenshot se solicitado
        let screenshot: Buffer | undefined
        if (options?.takeScreenshot) {
          screenshot = Buffer.from(await page.screenshot({ fullPage: true }))
        }

        // Extrai cookies se solicitado
        let cookies: any[] | undefined
        if (options?.extractCookies) {
          cookies = await page.cookies()
        }

        // Obtém IP atual
        const ip = this.currentIP || await this.getCurrentIP()

        return {
          success: true,
          url,
          ip,
          html,
          screenshot,
          cookies,
          timestamp: new Date().toISOString()
        }
      } finally {
        await page.close()
      }
    } catch (error: any) {
      return {
        success: false,
        url,
        ip: this.currentIP,
        error: error.message,
        timestamp: new Date().toISOString()
      }
    }
  }

  /**
   * Simula comportamento humano (delays aleatórios, movimentos de mouse)
   */
  async simulateHumanBehavior(page: Page): Promise<void> {
    // Delay aleatório
    const delay = Math.random() * 1000 + 500
    await new Promise(resolve => setTimeout(resolve, delay))

    // Simula movimento de mouse aleatório
    await page.evaluate(() => {
      const moves = [
        { x: Math.random() * 100, y: Math.random() * 100 },
        { x: Math.random() * 200, y: Math.random() * 200 },
        { x: Math.random() * 50, y: Math.random() * 50 }
      ]

      moves.forEach(move => {
        window.dispatchEvent(new MouseEvent('mousemove', {
          clientX: move.x,
          clientY: move.y
        }))
      })
    })
  }

  /**
   * Fecha o navegador
   */
  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close()
      this.browser = null
    }
  }

  /**
   * Obtém estatísticas
   */
  getStats() {
    return {
      isBrowserOpen: !!this.browser,
      currentIP: this.currentIP,
      requestCount: this.requestCount,
      maxRequestsPerIdentity: this.maxRequestsPerIdentity,
      torStats: this.torService.getStats()
    }
  }
}

export default StealthBrowser
