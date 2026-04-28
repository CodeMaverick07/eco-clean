# 🌿 EcoClean — AI-Powered Community Cleanup Platform

> Clean Earth Starts With You

EcoClean is a full-stack web application that empowers communities to organize, participate in, and track environmental cleanup events. It uses AI for waste detection, content generation, and real-time impact tracking.

---

## ✨ Features

### 🎯 Core
- **Event Management** — Create, browse, join, and manage cleanup events with map integration
- **Role-Based Access** — Volunteer / Organizer / Admin roles with protected routes
- **Interactive Maps** — Leaflet-based maps with event markers and user geolocation

### 🤖 AI-Powered
- **Waste Detection** — Upload images for AI-powered waste classification and weight estimation
- **Content Generator** — GPT-4o-mini generates event descriptions, social posts, and awareness text
- **Support Chatbot** — Streaming AI chatbot for volunteer questions

### 📊 Impact & Gamification
- **Leaderboard** — Points-based ranking with podium, badges, and period filters
- **Public Stats** — Real-time environmental impact dashboard with interactive charts
- **Certificates** — Auto-generated PDF certificates on event completion
- **Photo Gallery** — Community photo gallery with lightbox and filters

### 🔍 Search & Discovery
- **Full-text Search** — By event title, location, or organizer name
- **Advanced Filters** — Date range, distance (Haversine), sort (soonest/nearest/most popular)
- **Organizer Profiles** — Trust profiles with ratings, reviews, and verification badges

### 🛡️ Admin
- **Organizer Verification** — Admin panel to verify/unverify organizer profiles
- **Fraud Detection** — Duplicate image detection and validation for waste reports

### 📱 UX
- **Mobile Responsive** — Slide-in drawer nav on mobile, responsive grids
- **Loading Skeletons** — Route-level skeleton screens
- **Error Boundaries** — Graceful error recovery per route segment
- **Toast Notifications** — Success/error feedback via react-hot-toast
- **Training Hub** — Interactive training modules for waste handling and safety

---

## 🏗️ Tech Stack

| Layer         | Technology                                        |
|---------------|---------------------------------------------------|
| Framework     | Next.js 14 (App Router)                           |
| Language      | TypeScript                                        |
| Database      | PostgreSQL 16                                     |
| ORM           | Prisma                                            |
| Auth          | NextAuth.js v5 (Google, GitHub, Credentials)      |
| AI            | OpenAI GPT-4o-mini (`ai` + `@ai-sdk/openai`)     |
| Maps          | Leaflet + react-leaflet                           |
| Charts        | Recharts                                          |
| Styling       | Tailwind CSS                                      |
| Toasts        | react-hot-toast                                   |
| PDF           | jsPDF                                             |
| Gallery       | yet-another-react-lightbox                        |
| Icons         | lucide-react                                      |
| Container     | Docker + Docker Compose                           |

---

## 🚀 Getting Started

### Prerequisites
- Node.js 20+
- Docker & Docker Compose
- OpenAI API key

### 1. Clone

```bash
git clone https://github.com/your-username/ecoclean.git
cd ecoclean
```

### 2. Environment Variables

Create a `.env` file in the project root:

```env
# Database
DATABASE_URL="postgresql://ecoclean:ecoclean123@localhost:5432/ecoclean_db"

# NextAuth
NEXTAUTH_SECRET="your-random-secret"
NEXTAUTH_URL="http://localhost:3000"

# OAuth (Google)
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"

# OAuth (GitHub)
GITHUB_CLIENT_ID="your-github-client-id"
GITHUB_CLIENT_SECRET="your-github-client-secret"

# OpenAI
OPENAI_API_KEY="sk-..."
```

### 3. Start the Database

```bash
docker-compose up -d postgres
```

### 4. Install Dependencies & Migrate

```bash
npm install
npx prisma migrate dev --name init
npx prisma generate
```

### 5. Run the Dev Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## 🔧 Environment Variables

| Variable              | Required | Description                                |
|-----------------------|----------|--------------------------------------------|
| `DATABASE_URL`        | ✅       | PostgreSQL connection string               |
| `NEXTAUTH_SECRET`     | ✅       | Random secret for NextAuth session tokens  |
| `NEXTAUTH_URL`        | ✅       | App base URL (e.g. `http://localhost:3000`) |
| `GOOGLE_CLIENT_ID`    | ⬜       | Google OAuth client ID                     |
| `GOOGLE_CLIENT_SECRET`| ⬜       | Google OAuth client secret                 |
| `GITHUB_CLIENT_ID`    | ⬜       | GitHub OAuth client ID                     |
| `GITHUB_CLIENT_SECRET`| ⬜       | GitHub OAuth client secret                 |
| `OPENAI_API_KEY`      | ✅       | OpenAI API key for AI features             |

---

## 🐳 Docker

### Development (database only)

```bash
docker-compose up -d postgres
```

### Full Stack (app + database)

```bash
docker-compose up -d
```

The app will be available at `http://localhost:3000` and Postgres at `localhost:5432`.

---

## 📁 Project Structure

```
src/
├── app/              # Next.js App Router pages & API routes
│   ├── api/          # REST API endpoints
│   ├── dashboard/    # Protected dashboard pages
│   ├── events/       # Event listing, detail, creation
│   ├── admin/        # Admin verification panel
│   ├── organizers/   # Public organizer profiles
│   ├── leaderboard/  # Rankings & gamification
│   ├── stats/        # Public impact dashboard
│   └── training/     # Training & safety modules
├── components/       # Reusable React components
│   ├── ui/           # Button, Card, Badge, Modal, Spinner, etc.
│   ├── layout/       # Navbar, Footer, Sidebar
│   ├── maps/         # Leaflet map components
│   ├── chat/         # AI chatbot
│   └── stats/        # Charts (Recharts)
├── lib/              # Utilities (auth, prisma, actions)
└── types/            # TypeScript type definitions
prisma/
└── schema.prisma     # Database schema
```

---

## 📝 License

MIT

---

## 🔌 API Routes (Selected)

- `POST /api/content/generate` — Generate organizer event text content
- `POST /api/content/generate-poster` — Generate AI event poster (DALL·E 3)
- `GET /api/events` — Browse events with filters (`status`, distance, sort)
- `POST /api/events/[id]/join` — Join event
- `POST /api/gallery/upload` — Upload event gallery image (`BEFORE`/`AFTER`/`DURING`)
- `POST /api/contributions/verify` — AI verify before/after contribution and compute impact
- `POST /api/certificates/claim` — Submit downloaded certificate PDF to claim impact points
