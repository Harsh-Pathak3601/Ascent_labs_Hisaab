# Hisaab — Social Editorial × Digital Ledger

> **Good Times Are Better When Money Is Sorted.**

**Hisaab** is a full-stack, squad-based shared expense, debt simplification, and settlement platform. Designed with a warm **Social Editorial × Digital Ledger** aesthetic, it replaces messy spreadsheets and awkward payment reminders with a calm, collaborative space for trips, roommates, and supper clubs.

---

## Key Features

- **Squad-First Collaboration**: Create dedicated spaces for trips, apartments, or dinner crews. Share unique `HISAAB-XXXXXX` invitation codes or add registered friends by email.
- **Four Precision Splitting Methods**: Split any expense **Equally**, by **Exact Amounts**, by **Percentages**, or by **Custom Shares**—all computed in integer paise (`1 INR = 100 paise`) with largest-remainder distribution so splits always total 100% accurately.
- **Automatic Balance Calculation & Debt Simplification**: Real-time net balance tracking (`Total Paid - Total Owed + Completed Settlements`) paired with a greedy creditor-debtor matching algorithm that minimizes the number of transfers required to settle a squad.
- **Settlement Workflow**: Record pending or completed payments (UPI, Bank Transfer, Cash), confirm or dispute pending settlements, and maintain a complete settlement history.
- **Real-Time Updates (Socket.IO)**: Live synchronization across squad rooms for new expenses, edits, deletions, member joins, settlements, and in-app notifications.
- **Spending Analytics**: MongoDB aggregation pipelines powering category breakdowns, monthly & weekly spending trends, individual member contributions, and date-range filtering (`7d`, `30d`, `90d`, `All time`, `Custom`).
- **Receipt Attachments**: Modular receipt upload supporting JPEG, PNG, WEBP, and PDF files (up to 5 MB) with MIME/size validation.
- **Security**: `bcrypt` password hashing, JWT + `httpOnly` cookie authentication, Zod request validation, `helmet`, `express-rate-limit`, NoSQL injection & XSS input sanitization, and strict squad membership authorization.

---

## Visual Design System

Hisaab uses a restrained, warm editorial palette without generic SaaS templates or permanent sidebars:

| Token | Hex | Role |
| :--- | :--- | :--- |
| **Warm Ivory** | `#F4EEE5` | Primary canvas & surfaces |
| **Champagne** | `#E6D5BE` | Secondary cards & ledger strips |
| **Espresso Brown** | `#352A28` | Primary typography & dark surfaces |
| **Deep Burgundy** | `#702C43` | Primary brand accent & CTAs |
| **Dusty Rose** | `#C58F91` | Secondary accent & highlights |
| **Muted Clay** | `#B8755A` | Outgoing balances & subtle callouts |

- **Typography**: `Syne` (brand wordmark), `Cormorant Garamond` (editorial display headings), `Plus Jakarta Sans` (UI copy), and `IBM Plex Mono` (`tabular-nums` for financial figures and invite codes).

---

## Tech Stack

- **Frontend (`client/`)**: React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, React Router v7, Recharts, Socket.IO Client, Lucide Icons.
- **Backend (`server/`)**: Node.js (ESM), Express.js, MongoDB, Mongoose, Socket.IO, JWT, `bcrypt`, `zod`, `multer`, `helmet`, `express-rate-limit`.
- **Testing**: Vitest (frontend & backend), Supertest + `mongodb-memory-server` (API integration).
- **Tooling & Deployment**: `concurrently` (monorepo dev runner), Vercel (frontend), Render (backend), MongoDB Atlas (database).

---

## Project Structure

```text
Hisaab-Splitwise/
├── client/                         # React + TypeScript + Vite frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── navbar/             # Hanging Bookmark Ribbon Navbar + Notifications
│   │   │   ├── squads/             # Create & Join Squad modals
│   │   │   └── ui/                 # Logo, Avatar, Button, Badge, Modal, EmptyState
│   │   ├── context/                # AuthContext, HisaabContext (API + Socket.IO), ToastContext
│   │   ├── layouts/                # PublicLayout, AppLayout
│   │   ├── pages/                  # Home, Auth, Dashboard, Squads, Expenses, Settlements, Activity, Analytics, Settings
│   │   ├── services/               # REST API client (api.ts) & Socket.IO client (socket.ts)
│   │   ├── types/                  # TypeScript domain interfaces
│   │   └── utils/                  # INR formatting, balance helpers & Vitest unit tests
│   ├── vercel.json                 # SPA routing rewrite for Vercel
│   └── .env.example
├── server/                         # Node.js + Express + MongoDB + Socket.IO backend
│   ├── src/
│   │   ├── config/                 # Environment & MongoDB connection
│   │   ├── controllers/            # Auth, Squad, Expense, Settlement, Activity, Analytics, Notification, Upload
│   │   ├── middleware/             # JWT Auth, Zod validate, Rate Limiter, NoSQL/XSS Sanitizer, Error Handler
│   │   ├── models/                 # User, Squad, Expense, Settlement, Activity, Notification
│   │   ├── routes/                 # Modular Express routers
│   │   ├── services/               # Split Engine, Balance Service, Debt Simplifier, Invite Code, Storage, Transactions
│   │   ├── sockets/                # JWT-authenticated Socket.IO with squad room authorization
│   │   ├── utils/                  # ApiError, asyncHandler, integer-paise money utilities
│   │   └── validators/             # Zod request schemas
│   ├── tests/                      # Vitest + Supertest + MongoMemoryServer test suite
│   └── .env.example
├── package.json                    # Root scripts using concurrently
└── render.yaml                     # Render deployment blueprint
```

---

## Database Relationships (MongoDB + Mongoose)

- **User**: `name`, unique `email`, `passwordHash` (`select: false`), `profileImage`, password reset token hash/expiry.
- **Squad**: References `User` in `createdBy` and `members[].userId` (`role`: `owner | admin | member`, `membershipStatus`: `active | pending | left`). Enforces unique `inviteCode` (`HISAAB-XXXXXX`).
- **Expense**: References `Squad` (`squadId`), `User` (`paidBy`, `createdBy`), and `participants[].userId` with `shareAmount`, `percentage`, and `shares`. Indexed on `{ squadId: 1, expenseDate: -1 }`.
- **Settlement**: References `Squad` (`squadId`), `User` (`fromUser`, `toUser`), `amount`, `status` (`pending | completed | disputed | cancelled`), `paymentMethod`, `note`, `settledAt`.
- **Activity**: Immutable audit log referencing `Squad`, `User`, `actionType`, and `relatedEntityId`. Indexed on `{ squadId: 1, createdAt: -1 }`.
- **Notification**: Per-user real-time notifications referencing `User` and `Squad` with `isRead` status.

---

## Core Financial Algorithms

### 1. Expense Splitting Engine (`server/src/services/splitEngine.js`)
All calculations convert INR to **integer paise** (`1 INR = 100 paise`) to prevent floating-point rounding drift:
- **Equal**: Divides `totalPaise` by participant count (`Math.floor`), distributing any remaining paise (`1` paisa each) to the first `remainder` participants.
- **Exact**: Validates every participant has a non-negative `shareAmount` and `sum(toPaise(shareAmount)) === totalPaise`.
- **Percentage**: Validates percentages sum to `100%` and distributes integer paise via Hamilton's largest-remainder method.
- **Shares**: Computes proportional shares (`totalPaise * shares / totalShares`) and distributes remainder paise via largest-remainder so the sum always equals `totalPaise`.

### 2. Balance Calculation (`server/src/services/balanceService.js`)
For every squad member:
```text
netBalance = (Total Paid in Expenses - Total Owed in Splits)
           + (Completed Settlements Paid - Completed Settlements Received)
```
- **Positive**: Member is owed money (creditor).
- **Negative**: Member owes money (debtor).
- **Zero**: Member is settled.

### 3. Debt Simplification (`server/src/services/debtSimplifier.js`)
Greedy creditor-debtor matching in integer paise:
1. Separates members into creditors (`netPaise > 0`) and debtors (`netPaise < 0`), sorted descending by magnitude.
2. Matches the largest debtor with the largest creditor, transferring `min(debt, credit)`.
3. Updates balances and repeats until all reach zero—preserving net zero sum, never generating negative amounts, and never suggesting self-payments.

---

## REST API Overview (`/api`)

- **Auth (`/api/auth`)**: `POST /register`, `POST /login`, `POST /logout`, `GET /me`, `PATCH /me`, `PATCH /change-password`, `POST /forgot-password`, `POST /reset-password`
- **Squads (`/api/squads`)**: `POST /`, `GET /`, `POST /join`, `GET /:id`, `PATCH /:id`, `DELETE /:id`, `POST /:id/leave`, `POST /:id/members`, `DELETE /:id/members/:userId`, `PATCH /:id/members/:userId/role`
- **Expenses (`/api/expenses`)**: `POST /`, `GET /`, `GET /:id`, `PATCH /:id`, `DELETE /:id`
- **Settlements (`/api/settlements`)**: `GET /suggestions/:squadId`, `POST /`, `GET /`, `PATCH /:id`
- **Activities (`/api/activities`)**: `GET /?squadId=...&page=...&limit=...`
- **Analytics (`/api/analytics`)**: `GET /?squadId=...&range=7d|30d|90d|all|custom`
- **Notifications (`/api/notifications`)**: `GET /`, `PATCH /read-all`, `PATCH /:id/read`, `DELETE /`
- **Uploads (`/api/uploads`)**: `POST /receipt`

---

## Getting Started

### Prerequisites
- Node.js `v20+`
- `npm` or `pnpm`
- MongoDB (local instance or MongoDB Atlas URI)

### 1. Configure Environment Variables
```bash
# Backend
cp server/.env.example server/.env
# Edit server/.env with your MONGODB_URI and JWT_SECRET

# Frontend
cp client/.env.example client/.env
# Set VITE_API_URL=http://localhost:5000
```

### 2. Install Dependencies
```bash
npm install
npm --prefix server install
npm --prefix client install
```

### 3. Run Both Frontend & Backend Together
From the project root (`Hisaab-Splitwise/`):
```bash
npm run dev
```
This uses `concurrently` to start both the Express API (`server/`, default `http://localhost:5000`) and the Vite dev server (`client/`, default `http://localhost:5173`) in one terminal.

---

## Environment Variables

### Backend (`server/.env`)
| Variable | Description | Example |
| :--- | :--- | :--- |
| `PORT` | Express server port | `5000` |
| `NODE_ENV` | `development` or `production` | `production` |
| `MONGODB_URI` | MongoDB connection string | `mongodb+srv://...` |
| `JWT_SECRET` | Secret key for signing JWTs | `long-random-secret` |
| `JWT_EXPIRES_IN` | Token lifetime | `7d` |
| `CLIENT_ORIGIN` | Allowed CORS origin | `https://hisaab.vercel.app` |
| `COOKIE_SECURE` | Set `true` over HTTPS in production | `true` |

### Frontend (`client/.env`)
| Variable | Description | Example |
| :--- | :--- | :--- |
| `VITE_API_URL` | Deployed backend base URL | `https://hisaab-api.onrender.com` |

---

## Testing

Run all backend and frontend tests from the project root:
```bash
npm test
```

Or run them individually:
- **Backend Unit & Integration Tests** (Vitest + Supertest + `mongodb-memory-server`):
  ```bash
  cd server
  pnpm test
  ```
- **Frontend Unit Tests** (Vitest):
  ```bash
  cd client
  pnpm test
  ```

---

## Deployment

1. **Database (MongoDB Atlas)**: Create a cluster, configure a database user and network access, and copy your `mongodb+srv://` URI.
2. **Backend (Render)**: Deploy using `render.yaml` (`rootDir: server`, `startCommand: pnpm start`) and set `MONGODB_URI`, `CLIENT_ORIGIN`, and `COOKIE_SECURE=true`.
3. **Frontend (Vercel)**: Import the repository with Root Directory set to `client` and set `VITE_API_URL` to your Render backend URL (`client/vercel.json` handles SPA routing).
