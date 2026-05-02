import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import compression from 'compression'
import morgan from 'morgan'
import dotenv from 'dotenv'

import authRoutes from './routes/auth.js'
import proxyRoutes from './routes/proxy.js'
import accountRoutes from './routes/accounts.js'
import scriptRoutes from './routes/scripts.js'
import automationRoutes from './routes/automation.js'
import torRoutes from './routes/tor.js'
import browserRoutes from './routes/browser.js'
import { authenticate } from './middleware/auth.js'

dotenv.config()

const app = express()

// Middleware
app.use(helmet())
app.use(cors())
app.use(compression())
app.use(morgan('dev'))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Public routes (no authentication required)
app.use('/api/auth', authRoutes)

// Health check (public)
app.get('/api/health', (_req, res) => {
  return res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// Protected routes (authentication required)
app.use('/api/proxies', authenticate, proxyRoutes)
app.use('/api/accounts', authenticate, accountRoutes)
app.use('/api/scripts', authenticate, scriptRoutes)
app.use('/api/automation', authenticate, automationRoutes)
app.use('/api/tor', authenticate, torRoutes)
app.use('/api/browser', authenticate, browserRoutes)

// Error handling
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err.stack)
  return res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error'
  })
})

export default app
