import { Router } from 'express'
import { registerUser, loginUser, getUserById } from '../services/authService.js'
import { authenticate } from '../middleware/auth.js'

const router = Router()

/**
 * Register new user
 * POST /api/auth/register
 */
router.post('/register', async (req, res) => {
  try {
    const { email, password, name } = req.body

    // Validate input
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' })
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' })
    }

    // Register user
    const result = await registerUser(email, password, name)

    return res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: result
    })
  } catch (error: any) {
    return res.status(400).json({
      success: false,
      error: error.message
    })
  }
})

/**
 * Login user
 * POST /api/auth/login
 */
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body

    // Validate input
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' })
    }

    // Login user
    const result = await loginUser(email, password)

    return res.json({
      success: true,
      message: 'Login successful',
      data: result
    })
  } catch (error: any) {
    return res.status(401).json({
      success: false,
      error: error.message
    })
  }
})

/**
 * Get current user profile
 * GET /api/auth/me
 */
router.get('/me', authenticate, async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' })
    }

    const user = await getUserById(req.user.id)

    return res.json({
      success: true,
      data: user
    })
  } catch (error: any) {
    return res.status(404).json({
      success: false,
      error: error.message
    })
  }
})

export default router
