import { Router } from 'express'
import { db } from '../services/database.js'

const router = Router()

// Get all automation jobs
router.get('/jobs', async (_req, res) => {
  try {
    const jobs = await db.automationJob.findMany({
      orderBy: { createdAt: 'desc' },
      include: { script: true }
    })
    return res.json(jobs.map(job => ({
      ...job,
      scriptName: job.script?.name || 'Unknown Script'
    })))
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
})

// Create automation job
router.post('/jobs', async (req, res) => {
  try {
    const { name, scriptId, schedule, enabled, config } = req.body

    if (!name || !scriptId) {
      return res.status(400).json({ error: 'Name and scriptId are required' })
    }

    // Verify script exists
    const script = await db.script.findUnique({
      where: { id: scriptId }
    })
    if (!script) {
      return res.status(404).json({ error: 'Script not found' })
    }

    const job = await db.automationJob.create({
      data: {
        name,
        scriptId,
        schedule: schedule || '*/5 * * * *',
        enabled: enabled !== false,
        status: 'pending',
        config: config ? JSON.stringify(config) : null
      },
      include: { script: true }
    })

    return res.status(201).json({
      ...job,
      scriptName: job.script?.name || 'Unknown Script'
    })
  } catch (error: any) {
    return res.status(400).json({ error: error.message })
  }
})

// Update job
router.put('/jobs/:id', async (req, res) => {
  try {
    const job = await db.automationJob.update({
      where: { id: req.params.id },
      data: req.body,
      include: { script: true }
    })
    return res.json({
      ...job,
      scriptName: job.script?.name || 'Unknown Script'
    })
  } catch (error: any) {
    return res.status(404).json({ error: 'Job not found' })
  }
})

// Delete job
router.delete('/jobs/:id', async (req, res) => {
  try {
    await db.automationJob.delete({
      where: { id: req.params.id }
    })
    return res.json({ message: 'Job deleted successfully' })
  } catch (error: any) {
    return res.status(404).json({ error: 'Job not found' })
  }
})

// Toggle job
router.post('/jobs/:id/toggle', async (req, res) => {
  try {
    const job = await db.automationJob.findUnique({
      where: { id: req.params.id }
    })
    if (!job) {
      return res.status(404).json({ error: 'Job not found' })
    }

    const updated = await db.automationJob.update({
      where: { id: req.params.id },
      data: { enabled: !job.enabled },
      include: { script: true }
    })

    return res.json({
      message: `Job ${updated.enabled ? 'enabled' : 'disabled'}`,
      ...updated,
      scriptName: updated.script?.name || 'Unknown Script'
    })
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
})

// Get automation stats
router.get('/stats', async (_req, res) => {
  try {
    const [totalJobs, activeJobs, runningJobs] = await Promise.all([
      db.automationJob.count(),
      db.automationJob.count({ where: { enabled: true } }),
      db.automationJob.count({ where: { status: 'running' } })
    ])

    // Get today's completed and failed jobs
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    const [completedToday, failedToday] = await Promise.all([
      db.automationJob.count({
        where: {
          status: 'completed',
          updatedAt: { gte: today, lt: tomorrow }
        }
      }),
      db.automationJob.count({
        where: {
          status: 'failed',
          updatedAt: { gte: today, lt: tomorrow }
        }
      })
    ])

    return res.json({
      totalJobs,
      activeJobs,
      runningJobs,
      completedToday,
      failedToday
    })
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
})

export default router
