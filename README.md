# Account Manager Platform

Platform for automated account creation with proxy rotation and script automation.

## Features

- 🔄 Proxy Pool Management with automatic rotation
- 👥 Account Management (Google, Outlook, etc.)
- 📜 Script Automation (JavaScript/Python)
- 📊 Real-time Dashboard
- 🔐 API Key Management

## Tech Stack

### Frontend
- React 18
- TypeScript
- Vite
- TailwindCSS
- Shadcn/ui

### Backend
- Node.js
- Express
- TypeScript
- Puppeteer (for automation)
- Proxy rotation service

## Getting Started

```bash
# Install dependencies
npm install

# Run development servers
npm run dev

# Build for production
npm run build
```

## Project Structure

```
├── frontend/          # React frontend application
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── hooks/
│   │   └── services/
├── backend/           # Node.js backend API
│   ├── src/
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── models/
│   │   └── routes/
```

## License

MIT
