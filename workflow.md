# EcoClean — Project Workflow & Role Documentation

## Overview

EcoClean is an environmental cleanup platform built with **Next.js 14**, **Prisma**, **PostgreSQL**, and **Gemini AI**. It connects volunteers with organizers for community cleanup events, tracks waste collection with AI-powered image analysis, and gamifies participation with points, badges, and leaderboards.

---

## Roles & Permissions

### 🟢 Volunteer (`VOLUNTEER`)

The default user role. Volunteers participate in cleanup events and earn rewards.

| Capability                 | Route / Action                          | Description                                               |
| -------------------------- | --------------------------------------- | --------------------------------------------------------- |
| Browse events              | `GET /events`                           | Search, filter (status, date, distance), and sort events  |
| Join events                | `joinEvent()` action                    | Register for a cleanup event                              |
| View joined events         | `/dashboard/events`                     | See all events they've registered for, filter by status   |
| Upload waste reports       | `submitWasteReport()` action            | Upload waste photos → AI detects waste types → auto-validation |
| AI waste detection         | `POST /api/waste/detect`                | Image analyzed by Roboflow/OpenAI/simulated for waste classification |
| Fraud validation           | `POST /api/waste/validate`              | Auto-checks for duplicate images, timing anomalies, participation |
| View leaderboard           | `/leaderboard`                          | See rankings by points, waste collected, events attended   |
| Complete safety training   | `completeTraining()` action             | One-time training → earns 20 bonus points                 |
| Upload event gallery       | `uploadGalleryImage()` action           | Upload before/during/after photos for events              |
| View & download certs      | `/dashboard/certificates`               | PDF certificates for completed events                     |
| Edit profile               | `updateProfile()` action                | Update name and avatar                                    |
| Support chat               | `/dashboard/support`                    | AI chatbot powered by Gemini 2.5 Flash                    |
| Earn points                | Automated                               | 10 pts/kg waste + 50 pts validation bonus + 20 pts training |
| Earn badges                | Automated                               | 7 badge types (see Gamification section below)            |

---

### 🔵 Organizer (`ORGANIZER`)

Organizers have all volunteer permissions **plus** the ability to create and manage events.

| Capability               | Route / Action                          | Description                                               |
| ------------------------- | --------------------------------------- | --------------------------------------------------------- |
| Create events             | `createEvent()` action / `POST /events` | Create cleanup events with location, date, waste goals    |
| Manage my events          | `/dashboard/organizer`                  | View all organized events with participant/waste stats    |
| Mark events complete      | `POST /api/events/[id]/complete`        | Completes an event → auto-generates certificates for all participants |
| AI content generator      | `/dashboard/organizer/content`          | Generate social media posts, event descriptions via AI    |
| Verification badge        | Granted by Admin                        | Trust badge shown on profile when admin-verified          |

---

### 🔴 Admin (`ADMIN`)

Admins have all organizer permissions **plus** platform administration.

| Capability               | Route / Action                          | Description                                               |
| ------------------------- | --------------------------------------- | --------------------------------------------------------- |
| Verify organizers         | `/admin` + `POST /api/admin/verify-organizer` | Toggle verification badges for organizer profiles     |
| List all organizers       | `GET /api/admin/organizers`             | View all organizer accounts with event counts             |
| Complete any event        | `POST /api/events/[id]/complete`        | Can mark any event complete (not just their own)          |

---

## Application Workflow

### 1. Registration & Login

```
User registers → Assigned VOLUNTEER role → Redirected to /dashboard
                → Organizers assigned ORGANIZER role by system
```

- Credentials provider via NextAuth.js
- Passwords hashed with bcrypt
- Session stored in JWT

### 2. Event Lifecycle

```mermaid
graph TD
    A[Organizer creates event] --> B[Event status: UPCOMING]
    B --> C[Volunteers browse & join]
    C --> D[Event day: status changes to ONGOING]
    D --> E[Volunteers upload waste reports]
    E --> F[AI detects waste types from photo]
    F --> G[Fraud validation checks]
    G --> H{Valid?}
    H -->|Yes| I[Points awarded: 10pts/kg + 50 bonus]
    H -->|No| J[Report flagged]
    I --> K[Organizer marks event COMPLETED]
    J --> K
    K --> L[Certificates auto-generated for all participants]
    L --> M[Leaderboard & badges recalculated]
```

### 3. Waste Report Pipeline

```
Photo upload → AI Detection (Roboflow → OpenAI → Simulated fallback)
           → WasteReport created in DB
           → Validation (duplicate hash, timing, participation checks)
           → Points awarded if valid
           → Leaderboard updated
```

### 4. Gamification Flow

Points are earned through:
- **Waste reports**: 10 points per kg collected
- **Validation bonus**: +50 points for verified reports
- **Training**: +20 points one-time bonus

Badges are evaluated after point changes:

| Badge          | Emoji | Criteria                           |
| -------------- | ----- | ---------------------------------- |
| First Step     | 🌱    | Attended 1+ event                  |
| Eco Warrior    | ⚔️    | Attended 10+ events                |
| Waste Buster   | 💪    | Cleaned 100+ kg total              |
| Top Cleaner    | 🏆    | Ranked in top 10                   |
| Verified Hero  | ✅    | 5+ validated waste reports         |
| Century Club   | 💯    | Earned 1000+ total points          |
| Team Player    | 🤝    | Left feedback on 5+ events        |

---

## API Route Map

| Method | Endpoint                          | Auth  | Role      | Purpose                        |
| ------ | --------------------------------- | ----- | --------- | ------------------------------ |
| GET    | `/api/events`                     | No    | Any       | List events (paginated, filtered) |
| POST   | `/api/events`                     | Yes   | ORGANIZER | Create event                   |
| POST   | `/api/events/[id]/join`           | Yes   | Any       | Join an event                  |
| POST   | `/api/events/[id]/complete`       | Yes   | ORGANIZER/ADMIN | Mark event completed     |
| POST   | `/api/events/[id]/certificate`    | Yes   | Any       | Save certificate record        |
| POST   | `/api/waste/detect`               | Yes   | Any       | AI waste classification        |
| POST   | `/api/waste/validate`             | Yes   | Any       | Fraud validation               |
| POST   | `/api/chat`                       | No    | Any       | Gemini chatbot (edge runtime)  |
| POST   | `/api/content/generate`           | Yes   | Any       | AI content generation          |
| GET    | `/api/leaderboard/update`         | Yes   | Any       | Recalculate leaderboard        |
| GET    | `/api/stats`                      | No    | Any       | Platform-wide statistics       |
| GET    | `/api/admin/organizers`           | Yes   | ADMIN     | List organizers                |
| POST   | `/api/admin/verify-organizer`     | Yes   | ADMIN     | Toggle organizer verification  |
| GET    | `/api/organizers/[id]`            | No    | Any       | Get organizer profile          |

---

## Suggested New Features

### High Priority

1. **Event Comments & Discussion Board**
   Allow participants to discuss events, share tips, and coordinate logistics before/during events.

2. **Real-time Notifications**
   Push notifications for event reminders, certificate issuance, badge unlocks, and leaderboard rank changes. (WebSocket or Server-Sent Events)

3. **Event Edit & Cancel**
   Let organizers edit event details (title, date, location) or cancel events with automatic participant notifications.

4. **Admin Dashboard with Analytics**
   Expand the admin panel beyond organizer verification: platform-wide stats (total waste collected, active users, top events), user management, and event moderation.

5. **Team / Group Events**
   Allow volunteers to form teams, compete in team-based leaderboards, and track team waste collection.

### Medium Priority

6. **Event Feedback & Ratings**
   Post-event rating system where volunteers rate the event and organizer (1–5 stars + text feedback).

7. **Social Sharing**
   One-click sharing of badges, certificates, and leaderboard achievements to Twitter/Instagram/WhatsApp.

8. **Map-based Event Discovery**
   Interactive map showing nearby events with clustering, filters by date/distance, and one-click join.

9. **Email Notifications**
   Transactional emails for: registration confirmation, event reminders (24h before), certificate ready, weekly digest.

10. **Recurring Events**
    Allow organizers to create weekly/monthly recurring events with auto-scheduling.

### Nice to Have

11. **Volunteer Hours Tracking**
    Log check-in/check-out times for events, generate volunteer hours reports (useful for school credits or company CSR).

12. **Impact Dashboard**
    Visual dashboard showing personal and community environmental impact: CO₂ offset, plastic diverted from oceans, trees equivalent.

13. **Multi-language Support (i18n)**
    Expand to non-English speaking communities.

14. **PWA / Mobile App**
    Progressive Web App support for offline waste report drafts, push notifications, and home screen install.

15. **Sponsor & Donation Integration**
    Allow organizations to sponsor events and volunteers to receive micro-donations per kg collected.
