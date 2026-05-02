import { spawn } from 'child_process'
import { EventEmitter } from 'events'
import path from 'path'
import url from 'url'
import fs from 'fs'

// Needed to get __dirname in ES modules
const __dirname = path.dirname(url.fileURLToPath(import.meta.url))

export type LogLevel = 'info' | 'warn' | 'error' | 'success' | 'browser' | 'network' | 'system'

export interface LogEntry {
  ts: string
  level: LogLevel
  msg: string
}

export interface RunOptions {
  proxyUrl?: string   // e.g. "http://user:pass@host:port" or "socks5://host:port"
  headless?: boolean
  timeoutMs?: number
}

export interface RunResult {
  success: boolean
  logs: LogEntry[]
  durationMs: number
  error?: string
  ip?: string
}

const runEmitters = new Map<string, EventEmitter>()
import { ChildProcess } from 'child_process'
const activeProcesses = new Map<string, ChildProcess>()

export function stopScriptRun(executionId: string): boolean {
  const child = activeProcesses.get(executionId)
  if (child) {
    child.kill('SIGTERM')
    const emitter = runEmitters.get(executionId)
    if (emitter) {
      emitter.emit('error', '⚠️ Execução cancelada pelo usuário.')
      emitter.emit('system', '─'.repeat(40))
    }
    activeProcesses.delete(executionId)
    return true
  }
  return false
}

export function getRunEmitter(executionId: string): EventEmitter | undefined {
  return runEmitters.get(executionId)
}

export function createRunEmitter(executionId: string): EventEmitter {
  const emitter = new EventEmitter()
  runEmitters.set(executionId, emitter)
  return emitter
}

export function removeRunEmitter(executionId: string): void {
  runEmitters.delete(executionId)
}

export async function runScriptWithBrowser(
  scriptCode: string,
  options: RunOptions,
  executionId: string
): Promise<RunResult> {
  const emitter = runEmitters.get(executionId)
  const logs: LogEntry[] = []
  const startTime = Date.now()

  function emit(level: LogLevel, msg: string) {
    const entry: LogEntry = { ts: new Date().toISOString(), level, msg }
    logs.push(entry)
    emitter?.emit('log', entry)
  }

  try {
    emit('system', `🚀 Iniciando Agente de IA [id: ${executionId}]`)

    if (options.proxyUrl) {
      emit('system', `🌐 Proxy configurada: ${options.proxyUrl}`)
    } else {
      emit('system', '🌐 Sem proxy — usando IP direto')
    }

    emit('info', '▶ Executando instrução no Browser Use...')
    emit('system', '─'.repeat(40))

    const pythonScript = path.resolve(__dirname, '../../browser_agent/agent.py')
    let venvPython = path.resolve(__dirname, '../../browser_agent/venv/Scripts/python.exe')
    
    // Fallback for linux/mac if needed
    if (!fs.existsSync(venvPython)) {
      venvPython = path.resolve(__dirname, '../../browser_agent/venv/bin/python')
    }
    
    // Environment variables
    const env: Record<string, string> = {
      ...process.env as Record<string, string>,
      HEADLESS: options.headless !== false ? 'true' : 'false',
      PYTHONUNBUFFERED: '1'
    }
    
    if (options.proxyUrl) {
      env.PROXY_SERVER = options.proxyUrl
    }

    return await new Promise<RunResult>((resolve) => {
      const child = spawn(venvPython, [pythonScript, scriptCode], { env })
      activeProcesses.set(executionId, child)

      let errorOutput = ''

      child.stdout.on('data', (data) => {
        const lines = data.toString().split('\n')
        for (const line of lines) {
          const trimmed = line.trim()
          if (!trimmed) continue
          
          if (trimmed.startsWith('ERROR:')) {
            emit('error', trimmed)
          } else if (trimmed.startsWith('INFO:') || trimmed.startsWith('Starting task:') || trimmed.startsWith('Result:')) {
            emit('info', trimmed)
          } else {
            // General browser/agent logs
            emit('browser', trimmed)
          }
        }
      })

      child.stderr.on('data', (data) => {
        const text = data.toString()
        errorOutput += text
        // Most Python logging goes to stderr
        const lines = text.split('\n')
        for (const line of lines) {
          const trimmed = line.trim()
          if (trimmed) {
            emit('system', trimmed)
          }
        }
      })

      const timeoutMs = options.timeoutMs ?? 300_000 // default 5 minutes for AI agent
      const timeoutHandle = setTimeout(() => {
        emit('error', `Timeout: agente excedeu ${timeoutMs / 1000}s`)
        child.kill() // Kill the process
      }, timeoutMs)

      child.on('close', (code) => {
        activeProcesses.delete(executionId)
        clearTimeout(timeoutHandle)
        emit('system', '─'.repeat(40))
        
        if (code === 0) {
          emit('success', `✅ Agente concluiu a tarefa em ${((Date.now() - startTime) / 1000).toFixed(2)}s`)
          resolve({
            success: true,
            logs,
            durationMs: Date.now() - startTime,
          })
        } else {
          emit('error', `❌ Falha na execução (code ${code})`)
          resolve({
            success: false,
            logs,
            durationMs: Date.now() - startTime,
            error: `Process exited with code ${code}. ${errorOutput}`,
          })
        }
        emitter?.emit('done')
      })
    })

  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    emit('error', `❌ Erro inesperado: ${msg}`)
    emitter?.emit('done')
    return {
      success: false,
      logs,
      durationMs: Date.now() - startTime,
      error: msg,
    }
  }
}
