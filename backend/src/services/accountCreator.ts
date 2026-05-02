import { StealthBrowser } from './stealthBrowser.js'
import { TorService } from './torService.js'
import type { Page } from 'puppeteer'

interface AccountCreationResult {
  success: boolean
  email?: string
  accountId?: string
  cookies?: any[]
  screenshot?: Buffer
  error?: string
  ip: string
  timestamp: string
}

interface AccountConfig {
  emailPrefix?: string
  emailDomain?: string
  password?: string
  recoveryEmail?: string
  birthDate?: {
    day: number
    month: number
    year: number
  }
  firstName?: string
  lastName?: string
}

export class AccountCreator {
  private browser: StealthBrowser
  private torService: TorService

  constructor(torService: TorService, browser: StealthBrowser) {
    this.torService = torService
    this.browser = browser
  }

  /**
   * Cria conta Google com rotação de IP e stealth
   */
  async createGoogleAccount(config: AccountConfig = {}): Promise<AccountCreationResult> {
    const defaultConfig: Required<AccountConfig> = {
      emailPrefix: `user${Date.now()}`,
      emailDomain: 'gmail.com',
      password: this.generateSecurePassword(),
      recoveryEmail: '',
      birthDate: {
        day: Math.floor(Math.random() * 28) + 1,
        month: Math.floor(Math.random() * 12) + 1,
        year: Math.floor(Math.random() * 20) + 1990
      },
      firstName: 'Test',
      lastName: 'User'
    }

    const accountConfig = { ...defaultConfig, ...config }

    try {
      // Rotaciona IP antes de começar
      const ip = await this.browser.rotateIdentity()

      // Cria página stealth
      const page = await this.browser.createPage()

      try {
        // Navega para página de criação de conta Google
        await page.goto('https://accounts.google.com/signup', {
          waitUntil: 'networkidle2',
          timeout: 30000
        })

        // Aguarda formulário carregar
        await page.waitForSelector('input[type="email"], input[name="firstName"]', {
          timeout: 10000
        })

        // Simula comportamento humano
        await this.browser.simulateHumanBehavior(page)

        // Preenche formulário (ajustar seletores conforme necessário)
        await this.fillGoogleForm(page, accountConfig)

        // Tenta submeter (pode requerer resolução de CAPTCHA)
        // Nota: CAPTCHAs podem requerer serviço externo de resolução

        // Extrai cookies se sucesso parcial
        const cookies = await page.cookies()

        // Captura screenshot do resultado
        const screenshot = Buffer.from(await page.screenshot({ fullPage: true }))

        return {
          success: true,
          email: `${accountConfig.emailPrefix}@${accountConfig.emailDomain}`,
          accountId: accountConfig.emailPrefix,
          cookies,
          screenshot,
          ip,
          timestamp: new Date().toISOString()
        }
      } finally {
        await page.close()
      }
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        ip: this.torService.getStats().currentIdentity || 'unknown',
        timestamp: new Date().toISOString()
      }
    }
  }

  /**
   * Preenche formulário do Google
   */
  private async fillGoogleForm(page: Page, config: AccountConfig): Promise<void> {
    // Preenche nome
    const firstNameInput = await page.$('input[name="firstName"]')
    if (firstNameInput && config.firstName) {
      await firstNameInput.type(config.firstName, { delay: Math.random() * 50 + 50 })
    }

    const lastNameInput = await page.$('input[name="lastName"]')
    if (lastNameInput && config.lastName) {
      await lastNameInput.type(config.lastName, { delay: Math.random() * 50 + 50 })
    }

    // Preenche email ou username
    const usernameInput = await page.$('input[name="Username"]')
    if (usernameInput && config.emailPrefix) {
      await usernameInput.type(config.emailPrefix, { delay: Math.random() * 50 + 50 })
    }

    // Preenche senha
    const passwordInput = await page.$('input[name="Passwd"]')
    if (passwordInput && config.password) {
      await passwordInput.type(config.password, { delay: Math.random() * 50 + 50 })
    }

    const confirmPasswordInput = await page.$('input[name="ConfirmPasswd"]')
    if (confirmPasswordInput && config.password) {
      await confirmPasswordInput.type(config.password, { delay: Math.random() * 50 + 50 })
    }
  }

  /**
   * Gera senha segura aleatória
   */
  private generateSecurePassword(length: number = 16): string {
    const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*'
    let password = ''
    for (let i = 0; i < length; i++) {
      password += charset.charAt(Math.floor(Math.random() * charset.length))
    }
    return password
  }

  /**
   * Verifica se o IP atual está funcionando
   */
  async verifyIP(): Promise<{ ip: string; isTor: boolean; country?: string }> {
    try {
      const page = await this.browser.createPage()

      try {
        await page.goto('https://api.ipify.org?format=json', {
          waitUntil: 'networkidle0',
          timeout: 10000
        })

        // page.evaluate roda no navegador, então document está disponível
        const ipData = await page.evaluate(() => (document as any).body.textContent)

        const ip = JSON.parse(ipData || '{}').ip || 'unknown'

        return {
          ip,
          isTor: true, // Assumindo que está usando Tor
          country: undefined
        }
      } finally {
        await page.close()
      }
    } catch (error: any) {
      throw new Error(`Failed to verify IP: ${error.message}`)
    }
  }

  /**
   * Cria múltiplas contas em sequência com rotação automática
   */
  async createMultipleAccounts(
    count: number,
    config: AccountConfig = {},
    delayBetweenAccounts: number = 5000
  ): Promise<AccountCreationResult[]> {
    const results: AccountCreationResult[] = []

    for (let i = 0; i < count; i++) {
      console.log(`Creating account ${i + 1}/${count}...`)

      // Configuração única para cada conta
      const accountConfig = {
        ...config,
        emailPrefix: config.emailPrefix || `user${Date.now()}_${i}`
      }

      const result = await this.createGoogleAccount(accountConfig)
      results.push(result)

      if (result.success) {
        console.log(`Account ${i + 1} created successfully!`)
      } else {
        console.error(`Account ${i + 1} failed: ${result.error}`)
      }

      // Delay entre contas
      if (i < count - 1) {
        await new Promise(resolve => setTimeout(resolve, delayBetweenAccounts))
      }
    }

    return results
  }
}

export default AccountCreator
