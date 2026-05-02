import { Router } from 'express'
import { db } from '../services/database.js'

const router = Router()

// Get all accounts
router.get('/', async (_req, res) => {
  try {
    const accounts = await db.account.findMany({
      orderBy: { createdAt: 'desc' }
    })
    return res.json(accounts)
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
})

// Get account by ID
router.get('/:id', async (req, res) => {
  try {
    const account = await db.account.findUnique({
      where: { id: req.params.id }
    })
    if (!account) {
      return res.status(404).json({ error: 'Account not found' })
    }
    return res.json(account)
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
})

// Create account
router.post('/', async (req, res) => {
  try {
    const { email, provider, proxyId, notes, password, firstName, lastName, recoveryEmail } = req.body

    const account = await db.account.create({
      data: {
        email,
        provider: provider || 'google',
        proxyId,
        notes,
        password,
        firstName,
        lastName,
        recoveryEmail,
        status: 'pending',
        cookies: null,
        tokens: null
      }
    })

    return res.status(201).json(account)
  } catch (error: any) {
    return res.status(400).json({ error: error.message })
  }
})

// Update account
router.put('/:id', async (req, res) => {
  try {
    const account = await db.account.update({
      where: { id: req.params.id },
      data: req.body
    })
    return res.json(account)
  } catch (error: any) {
    return res.status(404).json({ error: 'Account not found' })
  }
})

// Delete account
router.delete('/:id', async (req, res) => {
  try {
    await db.account.delete({
      where: { id: req.params.id }
    })
    return res.json({ message: 'Account deleted successfully' })
  } catch (error: any) {
    return res.status(404).json({ error: 'Account not found' })
  }
})

// Bulk delete
router.post('/bulk/delete', async (req, res) => {
  try {
    const { ids } = req.body
    const result = await db.account.deleteMany({
      where: { id: { in: ids } }
    })
    return res.json({ message: `Deleted ${result.count} accounts` })
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
})

// Export accounts
router.get('/export/json', async (_req, res) => {
  try {
    const accounts = await db.account.findMany()
    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Content-Disposition', 'attachment; filename=accounts.json')
    return res.json(accounts)
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
})

// Import accounts
router.post('/import', async (req, res) => {
  try {
    const imported = req.body
    if (!Array.isArray(imported)) {
      return res.status(400).json({ error: 'Invalid format' })
    }

    const created = await db.account.createMany({
      data: imported
    })

    return res.json({ message: `Imported ${created.count} accounts` })
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
})

export default router
