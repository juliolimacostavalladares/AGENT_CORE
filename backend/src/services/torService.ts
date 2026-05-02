import { EventEmitter } from 'events'
import { Socket } from 'net'
import { promises as fs } from 'fs'
import { join } from 'path'
import { fileURLToPath } from 'url'
import torProxyAgent from 'tor-proxy-agent'

// Extract the API methods from the default export
const { setTorAddress, request } = torProxyAgent

// Get __dirname equivalent in ES modules
const __filename = fileURLToPath(import.meta.url)
const __dirname = join(__filename, '..')

interface TorConfig {
  controlPort: number
  controlHost: string
  password?: string
  httpProxyPort: number
}

export interface TorStats {
  isConnected: boolean
  currentIdentity: string
  identityChanges: number
  lastIdentityChange: string | null
  httpProxyPort: number
  controlPort: number
}

export class TorService extends EventEmitter {
  private config: TorConfig
  private currentIdentity: string = ''
  private identityChanges: number = 0
  private lastIdentityChange: Date | null = null
  private isConnected: boolean = false
  private identityCounter: number = 0

  constructor(config?: Partial<TorConfig>) {
    super()
    this.config = {
      controlPort: config?.controlPort || 9051,
      controlHost: config?.controlHost || '127.0.0.1',
      password: config?.password || process.env.TOR_CONTROL_PORT_PASSWORD,
      httpProxyPort: config?.httpProxyPort || 9050
    }
  }

  /**
   * Inicia o Tor configurando o proxy SOCKS
   * O tor-proxy-agent requer que o Tor já esteja rodando
   */
  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        // Configura o endereço do Tor SOCKS proxy
        setTorAddress(this.config.controlHost, this.config.httpProxyPort, 5) // 5 = socks5

        // Verifica se o Tor está respondendo no ControlPort
        this.checkControlPort().then(() => {
          this.isConnected = true
          this.emit('connected')
          resolve()
        }).catch(reject)
      } catch (err) {
        this.isConnected = false
        this.emit('error', err)
        reject(new Error(`Failed to connect to Tor: ${err instanceof Error ? err.message : String(err)}`))
      }
    })
  }

  /**
   * Verifica se o ControlPort está respondendo e autentica se necessário
   */
  private async checkControlPort(): Promise<void> {
    // Lê o cookie de autenticação do arquivo gerado pelo Tor
    // O torrc está configurado com CookieAuthentication 1
    const cookiePath = join(__dirname, '../../tor-expert-bundle/tor/data/control_auth_cookie')

    let cookie = ''
    try {
      const buffer = await fs.readFile(cookiePath)
      cookie = buffer.toString('hex').trim()
    } catch (err) {
      throw new Error(`Failed to read Tor cookie: ${err instanceof Error ? err.message : String(err)}`)
    }

    return new Promise((resolve, reject) => {
      const socket = new Socket()

      socket.on('connect', () => {
        // Autentica usando o cookie em formato hexadecimal
        socket.write(`AUTHENTICATE ${cookie}\r\n`)

        socket.once('data', (data: Buffer) => {
          const response = data.toString()
          socket.destroy()

          if (response.startsWith('250')) {
            resolve()
          } else {
            reject(new Error(`Authentication failed: ${response}`))
          }
        })

        socket.on('error', (err: Error) => {
          socket.destroy()
          reject(new Error(`Failed to connect to ControlPort: ${err.message}`))
        })
      })

      socket.on('error', (err: Error) => {
        reject(new Error(`Failed to connect to ControlPort: ${err.message}`))
      })

      socket.connect(this.config.controlPort, this.config.controlHost)
    })
  }

  /**
   * Solicita nova identidade ao Tor (muda o IP de saída)
   * Implementação própria usando cookie authentication
   */
  async newIdentity(): Promise<boolean> {
    if (!this.isConnected) {
      throw new Error('Not connected to Tor')
    }

    try {
      // Lê o cookie de autenticação
      const cookiePath = join(__dirname, '../../tor-expert-bundle/tor/data/control_auth_cookie')
      const buffer = await fs.readFile(cookiePath)
      const cookie = buffer.toString('hex').trim()

      // Envia comando NEWNYM via ControlPort
      await this.sendControlCommand(cookie, 'SIGNAL NEWNYM')

      // Aguarda Tor estabelecer nova conexão
      await new Promise(resolve => setTimeout(resolve, 10000))

      this.identityChanges++
      this.lastIdentityChange = new Date()
      this.currentIdentity = this.generateIdentityId()
      this.identityCounter = 0

      this.emit('identityChanged', {
        identity: this.currentIdentity,
        timestamp: this.lastIdentityChange,
        totalChanges: this.identityChanges
      })

      return true
    } catch (err) {
      throw new Error(`Failed to get new identity: ${err instanceof Error ? err.message : String(err)}`)
    }
  }

  /**
   * Envia comando para o Tor ControlPort
   */
  private sendControlCommand(cookie: string, command: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const socket = new Socket()

      socket.on('connect', () => {
        // Autentica e envia comando
        socket.write(`AUTHENTICATE ${cookie}\r\n`)
        socket.write(`${command}\r\n`)
        socket.write('QUIT\r\n')

        let data = ''
        socket.on('data', (chunk: Buffer) => {
          data += chunk.toString()
        })

        socket.on('end', () => {
          socket.destroy()

          // Verifica se todos os comandos foram bem-sucedidos (250)
          const lines = data.split(/\r?\n/).filter(l => l.trim())
          const allSuccess = lines.every(l => !l || l.startsWith('250'))

          if (allSuccess) {
            resolve()
          } else {
            reject(new Error(`Command failed: ${data}`))
          }
        })

        socket.on('error', (err: Error) => {
          socket.destroy()
          reject(err)
        })
      })

      socket.on('error', (err: Error) => {
        reject(new Error(`Failed to connect to ControlPort: ${err.message}`))
      })

      socket.connect(this.config.controlPort, this.config.controlHost)
    })
  }

  /**
   * Obtém o IP atual do proxy Tor
   */
  async getCurrentIP(): Promise<string> {
    try {
      const response = await request({
        url: 'https://api.ipify.org?format=json',
        timeout: 10000
      })

      if (response.err) {
        throw response.err
      }

      return response.body.trim()
    } catch (err) {
      throw new Error(`Failed to get current IP: ${err instanceof Error ? err.message : String(err)}`)
    }
  }

  /**
   * Verifica se o Tor está conectado à rede
   */
  async isTorReady(): Promise<boolean> {
    try {
      const response = await request({
        url: 'https://check.torproject.org/api/ip',
        timeout: 10000
      })

      if (response.err) {
        return false
      }

      return response.body.includes('"IsTor":true') || !response.body.includes('"IsTor": false')
    } catch {
      return false
    }
  }

  /**
   * Rotação automática baseada em número de requisições
   */
  async rotateIfNeeded(maxRequestsPerIdentity: number = 10): Promise<boolean> {
    this.identityCounter++

    if (this.identityCounter >= maxRequestsPerIdentity) {
      this.identityCounter = 0
      await this.newIdentity()
      return true
    }
    return false
  }

  /**
   * Gera um ID único para a identidade
   */
  private generateIdentityId(): string {
    return `tor_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  /**
   * Obtém estatísticas do serviço Tor
   */
  getStats(): TorStats {
    return {
      isConnected: this.isConnected,
      currentIdentity: this.currentIdentity,
      identityChanges: this.identityChanges,
      lastIdentityChange: this.lastIdentityChange?.toISOString() || null,
      httpProxyPort: this.config.httpProxyPort,
      controlPort: this.config.controlPort
    }
  }

  /**
   * Desconecta do serviço Tor
   */
  disconnect(): void {
    this.isConnected = false
    this.emit('disconnected')
  }
}

export default TorService
