import { Router } from 'express'
import { v4 as uuidv4 } from 'uuid'
import { db } from '../services/database.js'
import {
  runScriptWithBrowser,
  createRunEmitter,
  getRunEmitter,
  removeRunEmitter,
  stopScriptRun,
} from '../services/scriptRunner.js'
import type { LogEntry } from '../services/scriptRunner.js'

const router = Router()

// In-memory log cache (execution logs are ephemeral, not worth persisting)
interface LogRecord {
  timestamp: string
  status: 'success' | 'failed'
  duration: string
  output: string
}

const scriptLogs = new Map<string, LogRecord[]>()

// ─── CRUD (Prisma-backed) ────────────────────────────────────────────────────

router.get('/', async (_req, res) => {
  try {
    const scripts = await db.script.findMany({ orderBy: { createdAt: 'desc' } })
    return res.json(scripts)
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
})

router.get('/:id', async (req, res) => {
  try {
    const script = await db.script.findUnique({ where: { id: req.params.id } })
    if (!script) return res.status(404).json({ error: 'Script not found' })
    return res.json(script)
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
})

router.post('/', async (req, res) => {
  try {
    const { name, description, language, code } = req.body
    const script = await db.script.create({
      data: {
        name,
        description: description || '',
        language: language || 'javascript',
        code: code || '',
        enabled: true,
        executionCount: 0,
      }
    })
    return res.status(201).json(script)
  } catch (error: any) {
    return res.status(400).json({ error: error.message })
  }
})

router.put('/:id', async (req, res) => {
  try {
    const script = await db.script.update({
      where: { id: req.params.id },
      data: req.body,
    })
    return res.json(script)
  } catch (error: any) {
    return res.status(404).json({ error: 'Script not found' })
  }
})

router.delete('/:id', async (req, res) => {
  try {
    await db.script.delete({ where: { id: req.params.id } })
    return res.json({ message: 'Script deleted successfully' })
  } catch (error: any) {
    return res.status(404).json({ error: 'Script not found' })
  }
})

// ─── Simple run (mock, non-browser) ──────────────────────────────────────────

router.post('/:id/run', async (req, res) => {
  try {
    const script = await db.script.findUnique({ where: { id: req.params.id } })
    if (!script) return res.status(404).json({ error: 'Script not found' })

    const start = Date.now()
    await new Promise((r) => setTimeout(r, 800 + Math.random() * 1200))
    const duration = Date.now() - start

    await db.script.update({
      where: { id: script.id },
      data: {
        lastRun: new Date(),
        executionCount: { increment: 1 },
      }
    })

    const log: LogRecord = {
      timestamp: new Date().toISOString(),
      status: 'success',
      duration: `${duration}ms`,
      output: 'Script executed successfully',
    }
    const existing = scriptLogs.get(script.id) ?? []
    scriptLogs.set(script.id, [log, ...existing].slice(0, 50))

    return res.json({ success: true, duration: `${duration}ms`, output: 'Script executed successfully', timestamp: new Date().toISOString() })
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
})

router.get('/:id/logs', async (req, res) => {
  try {
    const script = await db.script.findUnique({ where: { id: req.params.id } })
    if (!script) return res.status(404).json({ error: 'Script not found' })

    const logs = scriptLogs.get(script.id) ?? []
    return res.json(logs)
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
})

// ─── Stop execution ──────────────────────────────────────────────────────────

router.post('/:id/run/:executionId/stop', (req, res) => {
  const { executionId } = req.params
  const success = stopScriptRun(executionId)
  if (success) {
    return res.json({ message: 'Script stopped successfully' })
  }
  return res.status(404).json({ error: 'Execution not found or already completed' })
})

// ─── Run with Browser via Proxy (SSE) ────────────────────────────────────────

/**
 * POST /api/scripts/:id/run-with-proxy
 * Body: { proxyUrl?: string, headless?: boolean, timeoutMs?: number }
 *
 * Returns immediately with { executionId } so the client can open
 * the SSE stream at GET /api/scripts/:id/run-stream/:executionId
 */
router.post('/:id/run-with-proxy', async (req, res) => {
  try {
    const script = await db.script.findUnique({ where: { id: req.params.id } })
    if (!script) return res.status(404).json({ error: 'Script not found' })

    const { proxyUrl, headless, timeoutMs } = req.body
    const executionId = uuidv4()

    // Create the emitter BEFORE responding so the SSE client can subscribe immediately
    createRunEmitter(executionId)

    // Run async — do not await
    runScriptWithBrowser(script.code, { proxyUrl, headless, timeoutMs }, executionId)
      .then(async (result) => {
        // Persist result as a log entry
        const log: LogRecord = {
          timestamp: new Date().toISOString(),
          status: result.success ? 'success' : 'failed',
          duration: `${(result.durationMs / 1000).toFixed(2)}s`,
          output: result.error ?? (result.success ? 'Completed successfully' : 'Execution failed'),
        }
        const existing = scriptLogs.get(script.id) ?? []
        scriptLogs.set(script.id, [log, ...existing].slice(0, 50))

        await db.script.update({
          where: { id: script.id },
          data: {
            lastRun: new Date(),
            executionCount: { increment: 1 },
          }
        })
      })
      .catch(() => {/* already handled inside runner */})

    return res.status(202).json({ executionId, message: 'Execution started — subscribe to SSE stream' })
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
})

/**
 * GET /api/scripts/:id/run-stream/:executionId
 * Server-Sent Events stream of log entries.
 *
 * Events:
 *   event: log    — data: LogEntry JSON
 *   event: done   — data: { success: boolean }
 *   event: error  — data: { error: string }
 */
router.get('/:id/run-stream/:executionId', (req, res) => {
  const { executionId } = req.params

  const emitter = getRunEmitter(executionId)!
  if (!emitter) {
    return res.status(404).json({ error: 'Execution not found or already completed' })
  }

  // SSE headers
  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Connection', 'keep-alive')
  res.setHeader('X-Accel-Buffering', 'no') // nginx: disable buffering
  res.flushHeaders()

  function sendEvent(event: string, data: unknown) {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
    if (typeof (res as any).flush === 'function') {
      (res as any).flush()
    }
  }

  // Heartbeat to keep connection alive
  const heartbeat = setInterval(() => {
    res.write(': heartbeat\n\n')
  }, 15_000)

  const onLog = (entry: LogEntry) => {
    sendEvent('log', entry)
  }

  const onDone = () => {
    sendEvent('done', { executionId, success: true })
    cleanup()
  }

  function cleanup() {
    clearInterval(heartbeat)
    emitter.off('log', onLog)
    emitter.off('done', onDone)
    removeRunEmitter(executionId)
    res.end()
  }

  emitter.on('log', onLog)
  emitter.once('done', onDone)

  // Client disconnected
  req.on('close', () => {
    clearInterval(heartbeat)
    emitter.off('log', onLog)
    emitter.off('done', onDone)
  })

  return
})

export default router
