# ForUs 💕

A private MERN application for two - featuring real-time chat, love letters, calendar, stories, and more with a beautiful romantic UI.

## Features

- 💬 **Real-time Chat** - Instant messaging with Socket.io, typing indicators, one-time view messages
- 💌 **Letters** - Write and send love letters with handwritten fonts
- 📅 **Calendar** - Shared events with push notification reminders
- 📖 **Stories** - Ephemeral Instagram-like stories (24h auto-delete)
- ✅ **To-Dos** - Shared task lists with assignments
- 🎟️ **Coupons** - Virtual redeemable coupons
- 🎲 **Bets** - Friendly wagers with resolution tracking
- 📍 **Locations** - Pin special places on a map
- 🎤 **Voice Notes** - Record and share audio messages
- 📊 **Stats** - Relationship analytics and streak tracking
- 🔔 **Push Notifications** - Web Push with VAPID

## Tech Stack

**Backend:** Node.js, Express, MongoDB, Socket.io, Web Push  
**Frontend:** React, Vite, Framer Motion, TanStack Query  
**Auth:** Magic link email with httpOnly JWT cookies

## Quick Start

### Prerequisites

- Node.js 18+
- MongoDB (local or Atlas)
- SMTP credentials (optional, for magic link emails)

### 1. Clone & Install

```bash
cd forus

# Install backend dependencies
cd backend
npm install
cp .env.example .env

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Configure Environment

Edit `backend/.env`:

```env
# MongoDB
MONGODB_URI=mongodb://localhost:27017/forus

# JWT Secret (change this!)
JWT_SECRET=your-super-secret-key

# Allowed users (comma-separated emails)
ALLOWED_USERS=you@example.com,partner@example.com

# Frontend URL
FRONTEND_URL=http://localhost:5173
```

### 3. Generate VAPID Keys (for Push Notifications)

```bash
cd infra
./gen_vapid_keys.sh
```

Add the generated keys to your `.env`:

```env
VAPID_PUBLIC_KEY=<generated public key>
VAPID_PRIVATE_KEY=<generated private key>
VAPID_EMAIL=mailto:you@example.com
```

### 4. Run Development Servers

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

Open http://localhost:5173

## Project Structure

```
forus/
├── backend/
│   ├── src/
│   │   ├── config/       # DB, Cloudinary, WebPush config
│   │   ├── middleware/   # Auth, error handling, upload
│   │   ├── models/       # Mongoose models
│   │   ├── routes/       # Express routes
│   │   ├── services/     # Business logic
│   │   ├── sockets/      # Socket.io handlers
│   │   └── server.js     # Entry point
│   └── package.json
│
├── frontend/
│   ├── public/           # Static assets, SW
│   ├── src/
│   │   ├── api/          # API client
│   │   ├── components/   # Reusable components
│   │   ├── context/      # Auth, Socket contexts
│   │   ├── pages/        # Route pages
│   │   └── styles/       # CSS design system
│   ├── vite.config.js    # Vite + PWA config
│   └── package.json
│
└── infra/
    ├── docker-compose.yml
    ├── gen_vapid_keys.sh
    └── Dockerfile.backend
```

## Deployment

### EC2 (Backend) + Vercel (Frontend)

**Backend on EC2:**
```bash
# On EC2 instance
git clone <repo>
cd forus/backend
npm install
npm start  # Or use PM2: pm2 start src/server.js
```

**Frontend on Vercel:**
1. Connect your repo to Vercel
2. Set root directory to `frontend`
3. Add environment variable: `VITE_API_URL=https://your-ec2-domain.com`

### Using Docker (Local)

```bash
cd infra
docker-compose up -d
```

This starts MongoDB and optionally the backend.

## API Reference

All endpoints prefixed with `/api/v1`

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/auth/request-magic-link` | POST | Send magic link email |
| `/auth/verify` | GET | Verify token, set cookie |
| `/auth/logout` | POST | Revoke session |
| `/auth/me` | GET | Get current user |
| `/conversations` | GET/POST | List/create conversations |
| `/conversations/:id/messages` | GET/POST | Messages in conversation |
| `/letters` | CRUD | Love letters |
| `/events` | CRUD | Calendar events |
| `/todos` | CRUD | Shared to-dos |
| `/stories` | CRUD | Ephemeral stories |
| `/push/subscribe` | POST | Subscribe to push |

## Design System

The app uses a "Soft Romance" theme with:

- **Colors:** Rose pink primary, lavender secondary, warm peach accents
- **Typography:** Playfair Display (headers), Inter (body), Caveat (handwritten)
- **Effects:** Glassmorphism, gradient backgrounds, soft shadows
- **Animations:** Framer Motion for page transitions, micro-interactions

## PWA Installation

1. Open the app in Chrome/Edge
2. Click the install icon in the address bar
3. Or on mobile: "Add to Home Screen"

## License

Private use only.
