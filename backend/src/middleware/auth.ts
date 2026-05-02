import type { Request, Response, NextFunction } from 'express'
import { verifyToken, type AuthPayload } from '../services/authService.js'

// Extend Express Request type to include user
declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload
    }
  }
}

/**
 * Authentication middleware
 * Verifies JWT token and attaches user to request
 */
export function authenticate(req: Request, res: Response, next: NextFunction) {
  try {
    // Support token via Authorization header OR ?token= query param (for EventSource/SSE)
    let token: string | undefined

    const authHeader = req.headers.authorization
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7)
    } else if (typeof req.query.token === 'string' && req.query.token) {
      token = req.query.token
    }

    if (!token) {
      return res.status(401).json({ error: 'No token provided' })
    }

    // Verify token
    const payload = verifyToken(token)

    if (!payload) {
      return res.status(401).json({ error: 'Invalid or expired token' })
    }

    // Attach user to request
    req.user = payload

    return next()
  } catch (error: any) {
    return res.status(401).json({ error: 'Authentication failed' })
  }
}

/**
 * Authorization middleware
 * Checks if user has required role
 */
export function authorize(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' })
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' })
    }

    return next()
  }
}
