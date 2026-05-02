# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

### Backend
```bash
cd backend
npm install          # Install dependencies
npm run dev          # Start dev server with hot reload (tsx watch)
npm run build        # Compile TypeScript to dist/
npm run lint         # Run ESLint
npm start            # Run compiled server
```

### Frontend
```bash
cd frontend
npm install          # Install dependencies
npm run dev          # Start Vite dev server
npm run build        # TypeScript check + build for production
npm run lint         # Run ESLint
npm run preview      # Preview production build
```

## Architecture

### Backend (`backend/src/`)

**Module System:** ESM (`"type": "module"` in package.json)

**Structure:**
- `start.ts` - Entry point: launches Tor → waits for ready → starts Express server
- `server.ts` - Express app setup: middleware, route mounting, error handling
- `routes/` - REST API endpoints (auth, proxy, accounts, scripts, automation, tor, browser)
- `services/` - Business logic layer
- `middleware/` - Express middleware (auth)
- `generated/` - Auto-generated Prisma client (from `prisma generate`)
- `types/` - TypeScript type declarations for untyped packages

**Key Services:**
- `database.ts` - Prisma + libsql adapter singleton (SQLite via @libsql/client)
- `proxyService.ts` - Manages proxy pool with rotation, testing, and connection tracking
- `torService.ts` - Controls Tor via tor-proxy-agent, handles identity rotation with 10-second delay
- `torLauncher.ts` - Launches Tor Expert Bundle process on startup
- `stealthBrowser.ts` - Puppeteer browser with anti-detection (stealth plugin, randomized viewports, header spoofing)
- `accountCreator.ts` - Creates Google accounts using Tor + stealth browser with human-like behavior simulation
- `authService.ts` - JWT authentication: register, login, token verification

**Authentication Flow:**
- Public routes: `/api/auth/login`, `/api/auth/register`
- Protected routes: all others require `Authorization: Bearer <token>` header
- Middleware: `middleware/auth.ts` verifies JWT and attaches `req.user` (AuthPayload)
- JWT secret from `JWT_SECRET` env var (default: hardcoded fallback, change in production)
- Token expiry: 7 days

**Architecture Pattern:**
```
Routes -> Services -> External Systems (Tor, Puppeteer, APIs, Database)
```

**TypeScript Configuration:**
- Strict mode enabled: `strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`, `noImplicitReturns: true`, `noFallthroughCasesInSwitch: true`
- Target: ES2022, module: ESNext
- All route handlers must have explicit `return` statements
- Unused parameters must be prefixed with `_` (e.g., `_req`, `_next`)
- Exported types/interfaces must be explicitly exported
- Use `import type { ... }` for type-only imports

### Frontend (`frontend/src/`)

**Stack:** React 19 + TypeScript + Vite + TailwindCSS

**State Management:**
- `@tanstack/react-query` (v5) - Server state, caching, and API data fetching
- `zustand` (v5) - Client state management
- `axios` - HTTP client

**Routing:** `react-router-dom` v7 with protected routes via `ProtectedRoute` component

**Pages:**
- `Login.tsx` / `Register.tsx` - Authentication pages (token stored in localStorage)
- `Dashboard.tsx` - Overview with stats
- `ProxyPools.tsx` - Proxy management (add, test, rotate)
- `Accounts.tsx` - Account list and management
- `Scripts.tsx` - Script management (JS/Python)
- `Automation.tsx` - Scheduled job management
- `Settings.tsx` - Configuration

**App Name:** PROXY_CORE (shown in sidebar)

**Design System:**
- Dark theme (#131313 background, #333333 borders)
- Accent color: #e67e50 (orange)
- Sidebar navigation with Lucide React icons

## Database

**Provider:** SQLite via `@libsql/client` and `@prisma/adapter-libsql`

**Prisma Setup:**
- Schema: `backend/prisma/schema.prisma` (if exists) or configured in Prisma config
- Generated client: `backend/src/generated/prisma/` (run `npx prisma generate` to regenerate)
- Database file: `backend/dev.db` (SQLite)
- Prisma config: `backend/prisma.config.ts`

**Singleton Pattern:** `services/database.ts` exports `db` as a singleton Prisma client instance

## Tor Integration

The backend uses Tor for anonymous scraping/account creation via `tor-proxy-agent` with the Tor Expert Bundle.

### Setup

**Prerequisites:**
- Node.js >= 18
- Tor Expert Bundle (included in `backend/tor-expert-bundle/`)

**Tor Expert Bundle** is included in the project at `backend/tor-expert-bundle/`. The configuration is in `tor/torrc`:
- SOCKS5 proxy on port 9050
- ControlPort on port 9051
- HashedControlPassword authentication
- Cookie authentication enabled

### How It Works

1. **tor-proxy-agent**: Modern package that routes Node.js requests through Tor with NEWNYM support for identity rotation.

2. **Tor Launcher** (`torLauncher.ts`): Automatically starts the Tor Expert Bundle process when `npm run dev` or `npm start` is executed.

3. **Tor Service** (`torService.ts`):
   - Configures SOCKS5 proxy on port 9050 via `tor.setTorAddress()`
   - Authenticates to ControlPort (9051) using HashedControlPassword
   - Uses `tor.newTorSession()` to request new identity (NEWNYM signal)
   - **10-second delay after identity change** for circuit establishment (required by Tor)

4. **IP Rotation**:
   - Call `torService.newIdentity()` to get a new exit IP
   - Waits 10 seconds for Tor to establish new circuit
   - Automatic rotation based on request count via `rotateIfNeeded(maxRequestsPerIdentity)`

### API Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/auth/register` | POST | Register new user |
| `/api/auth/login` | POST | Login user |
| `/api/auth/me` | GET | Get current user (protected) |
| `/api/tor/connect` | POST | Initialize Tor service |
| `/api/tor/new-identity` | POST | Request new IP (10s delay) |
| `/api/tor/current-ip` | GET | Get current exit IP |
| `/api/tor/status` | GET | Check Tor connection status |
| `/api/tor/disconnect` | POST | Disconnect from Tor |
| `/api/browser/init` | POST | Launch browser with Tor routing |
| `/api/browser/scrape` | POST | Scrape URL through Tor |
| `/api/browser/rotate` | POST | Rotate browser identity |
| `/api/browser/close` | POST | Close browser and Tor |
| `/api/health` | GET | Health check (public) |

### Starting the Server

```bash
cd backend
npm run dev
```

This will:
1. Start the Tor Expert Bundle automatically via `torLauncher.ts`
2. Wait for Tor to be ready (checks ControlPort, max 30 seconds)
3. Start the Express server on port 4000

### Environment Variables

Optional `.env` file in `backend/`:
```
PORT=4000
JWT_SECRET=your-secret-key-change-in-production
```

Tor configuration is hardcoded in `torLauncher.ts` and `torService.ts`:
- Control Port: 9051
- SOCKS5 Port: 9050
- Password: matches HashedControlPassword in torrc

## Project Structure

```
accounts-service/
├── backend/
│   ├── src/
│   │   ├── start.ts              # Entry point - launches Tor then server
│   │   ├── server.ts             # Express app setup and middleware
│   │   ├── routes/               # API endpoints
│   │   │   ├── auth.ts
│   │   │   ├── proxy.ts
│   │   │   ├── accounts.ts
│   │   │   ├── scripts.ts
│   │   │   ├── automation.ts
│   │   │   ├── tor.ts
│   │   │   └── browser.ts
│   │   ├── services/             # Business logic
│   │   │   ├── database.ts
│   │   │   ├── authService.ts
│   │   │   ├── proxyService.ts
│   │   │   ├── torService.ts
│   │   │   ├── torLauncher.ts
│   │   │   ├── stealthBrowser.ts
│   │   │   └── accountCreator.ts
│   │   ├── middleware/            # Express middleware
│   │   │   └── auth.ts
│   │   ├── generated/            # Auto-generated Prisma client
│   │   └── types/                # Type declarations
│   │       └── tor-proxy-agent.d.ts
│   ├── prisma/                   # Prisma schema and config
│   │   └── prisma.config.ts
│   ├── tor-expert-bundle/        # Tor binary and config
│   │   └── tor/
│   │       ├── tor.exe           # Windows Tor binary
│   │       └── torrc             # Tor configuration
│   ├── tsconfig.json             # TypeScript config (strict mode)
│   ├── package.json
│   └── dist/                     # Compiled output (generated)
├── frontend/
│   ├── src/
│   │   ├── App.tsx               # Main layout with sidebar
│   │   ├── main.tsx              # Entry point with router + React Query
│   │   ├── pages/                # Page components
│   │   │   ├── Login.tsx
│   │   │   ├── Register.tsx
│   │   │   ├── Dashboard.tsx
│   │   │   ├── ProxyPools.tsx
│   │   │   ├── Accounts.tsx
│   │   │   ├── Scripts.tsx
│   │   │   ├── Automation.tsx
│   │   │   └── Settings.tsx
│   │   └── services/             # Frontend API services
│   └── package.json
└── CLAUDE.md                     # This file
```

## Important Files

- `backend/tsconfig.json` - TypeScript configuration (strict mode enabled)
- `backend/package.json` - Dependencies and scripts
- `backend/prisma.config.ts` - Prisma configuration
- `backend/src/start.ts` - Entry point that launches Tor then server
- `backend/src/server.ts` - Express app setup and middleware
- `backend/src/middleware/auth.ts` - JWT authentication middleware
- `backend/src/services/database.ts` - Prisma database singleton
- `backend/src/services/authService.ts` - Auth business logic
- `backend/src/services/torService.ts` - Tor integration core
- `backend/src/services/stealthBrowser.ts` - Puppeteer wrapper
- `backend/tor-expert-bundle/tor/torrc` - Tor configuration

## Notes

- All route handlers follow the pattern: validate input → call service → return response
- Services handle business logic and error handling
- Tor connection is initialized in `start.ts` before server starts
- Browser and Tor services use singleton pattern (stored in route module scope)
- Type safety is enforced - no `any` types except where absolutely necessary
- Tor Expert Bundle is Windows-specific; for Linux/Mac, install Tor system package and update `torLauncher.ts`
- Frontend stores auth token in localStorage, protected routes check for token presence
- No test framework is currently configured
