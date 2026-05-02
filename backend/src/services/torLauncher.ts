import { spawn } from 'child_process'
import path from 'path'
import { fileURLToPath } from 'url'
import net from 'net'
import { mkdirSync, existsSync } from 'fs'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

/**
 * Starts the Tor Expert Bundle process
 * Returns the child process and the data directory path
 */
export function startTor(): {
  process: any
  dataDir: string
  controlPort: number
  socksPort: number
} {
  const torPath = path.join(__dirname, '..', '..', 'tor-expert-bundle', 'tor', 'tor.exe')
  const dataDir = path.join(__dirname, '..', '..', 'tor-expert-bundle', 'data')

  // Ensure data directory exists
  if (!existsSync(dataDir)) {
    mkdirSync(dataDir, { recursive: true })
  }

  const controlPort = 9051
  const socksPort = 9050

  const args = ['-f', path.join(__dirname, '..', '..', 'tor-expert-bundle', 'tor', 'torrc')]

  console.log(`[Tor] Starting Tor from: ${torPath}`)
  console.log(`[Tor] Data directory: ${dataDir}`)
  console.log(`[Tor] ControlPort: ${controlPort}, SocksPort: ${socksPort}`)

  const torProcess = spawn(torPath, args, {
    cwd: path.join(__dirname, '..', '..', 'tor-expert-bundle', 'tor'),
    detached: false,
    stdio: ['ignore', 'pipe', 'pipe']
  })

  torProcess.stdout.on('data', (data: Buffer) => {
    const output = data.toString().trim()
    if (output) {
      console.log(`[Tor] ${output}`)
    }
  })

  torProcess.stderr.on('data', (data: Buffer) => {
    console.error(`[Tor Error] ${data.toString().trim()}`)
  })

  torProcess.on('close', (code: number) => {
    console.log(`[Tor] Process exited with code ${code}`)
  })

  torProcess.on('error', (err: Error) => {
    console.error(`[Tor] Failed to start: ${err.message}`)
  })

  return {
    process: torProcess,
    dataDir,
    controlPort,
    socksPort
  }
}

/**
 * Waits for Tor to be ready by checking if it's listening on ports
 */
export function waitForTorReady(controlPort: number, timeout: number = 30000): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = new net.Socket()

    let ready = false

    const checkInterval = setInterval(() => {
      socket.connect(controlPort, '127.0.0.1', () => {
        ready = true
        socket.destroy()
        clearInterval(checkInterval)
        resolve(true)
      })

      socket.on('error', () => {
        // Port not ready yet
      })
    }, 500)

    setTimeout(() => {
      clearInterval(checkInterval)
      if (!ready) {
        socket.destroy()
        resolve(false)
      }
    }, timeout)
  })
}

export default { startTor, waitForTorReady }
