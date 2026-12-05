# HISAAB — Social Editorial × Digital Ledger

**Good Times Are Better When Money Is Sorted.**
HISAAB is a full-stack squad-based shared expense, debt simplification, and settlement platform built with a warm editorial design language.

---

## 1. Architecture & Folder Structure

```text
Hisaab-Splitwise/
├── client/                         # React + TypeScript + Vite + Tailwind CSS v4
│   ├── src/
│   │   ├── components/
│   │   │   ├── navbar/             # Hanging Bookmark Ribbon Navbar + Notifications
│   │   │   ├── squads/             # Create & Join Squad modals
│   │   │   └── ui/                 # Logo, Avatar, Button, Badge, Modal, EmptyState
│   │   ├── context/                # AuthContext, HisaabContext (Socket.IO + API), ToastContext
│   │   ├── layouts/                # PublicLayout, AppLayout
│   │   ├── pages/                  # Home, Auth, Dashboard, Squads, Expenses, Settlements, Activity, Analytics, Settings
│   │   ├── services/               # REST API client (api.ts) & Socket.IO client (socket.ts)
│   │   ├── types/                  # Shared TypeScript interfaces
│   │   └── utils/                  # INR currency formatting, client balance helpers & Vitest unit tests
│   ├── vercel.json                 # SPA rewrite configuration for Vercel
│   └── .env.example
├── server/                         # Node.js + Express + MongoDB + Mongoose + Socket.IO
│   ├── src/
│   │   ├── config/                 # Environment & MongoDB connection
│   │   ├── controllers/            # Auth, Squad, Expense, Settlement, Activity, Analytics, Notification, Upload
│   │   ├── middleware/             # JWT Auth, Zod validate, Rate Limiter, NoSQL/XSS Sanitizer, Error Handler
│   │   ├── models/                 # User, Squad, Expense, Settlement, Activity, Notification
│   │   ├── routes/                 # Modular Express routers
│   │   ├── services/               # Split Engine, Balance Service, Debt Simplifier, Invite Code, Storage, Transactions
│   │   ├── sockets/                # JWT-authenticated Socket.IO with squad room authorization
│   │   └── validators/             # Zod request schemas
│   ├── tests/                      # Vitest + Supertest + MongoMemoryServer test suite
│   └── .env.example
├── e2e/                            # Playwright end-to-end tests
├── playwright.config.ts
└── render.yaml                     # Render deployment blueprint
```

---

## 2. MongoDB Relationship Design

- **User**: Stores `name`, unique `email`, `passwordHash` (bcrypt, `select: false`), `profileImage`, and password reset token hash/expiry.
- **Squad**: References `User` in `createdBy` and `members[].userId` (`role`: `owner | admin | member`, `membershipStatus`: `active | pending | left`). Enforces unique `inviteCode` (`HISAAB-XXXXXX`).
- **Expense**: References `Squad` (`squadId`), `User` (`paidBy`, `createdBy`), and `participants[].userId` with `shareAmount`, `percentage`, and `shares`. Indexed on `{ squadId: 1, expenseDate: -1 }`.
- **Settlement**: References `Squad` (`squadId`), `User` (`fromUser`, `toUser`), `amount`, `status` (`pending | completed | disputed | cancelled`), `paymentMethod`, `note`, `settledAt`.
- **Activity**: Immutable audit log referencing `Squad`, `User`, `actionType`, and `relatedEntityId`. Indexed on `{ squadId: 1, createdAt: -1 }`.
- **Notification**: Per-user real-time notifications referencing `User` and `Squad` with `isRead` status.

---

## 3. Core Financial Algorithms

### A. Expense Splitting Engine (`server/src/services/splitEngine.js`)
All monetary math converts INR to **integer paise** (`1 INR = 100 paise`) to eliminate floating-point drift:
1. **Equal**: Divides `totalPaise` by participant count (`Math.floor`), distributing any remaining paise (`1` paisa each) to the first `remainder` participants.
2. **Exact**: Validates every participant has a non-negative `shareAmount` and `sum(toPaise(shareAmount)) === totalPaise`.
3. **Percentage**: Validates percentages sum to `100%` and distributes integer paise using Hamilton's largest-remainder method.
4. **Shares**: Computes proportional shares (`totalPaise * shares / totalShares`) and distributes remainder paise via largest-remainder so the sum always equals `totalPaise`.

### B. Balance Calculation (`server/src/services/balanceService.js`)
For every squad member:
```text
netBalance = (Total Paid in Expenses - Total Owed in Splits)
           + (Completed Settlements Paid - Completed Settlements Received)
```
- Positive: Member is owed money (creditor).
- Negative: Member owes money (debtor).
- Zero: Member is settled.

### C. Debt Simplification (`server/src/services/debtSimplifier.js`)
Uses greedy creditor-debtor matching in integer paise:
1. Separates members into creditors (`netPaise > 0`) and debtors (`netPaise < 0`).
2. Sorts both lists descending by magnitude.
3. Matches the largest debtor with the largest creditor, transferring `min(debt, credit)`.
4. Updates balances and repeats until all balances reach zero—preserving net zero sum, never generating negative amounts, and never suggesting self-payments.

---

## 4. API Overview (`/api`)

- **Auth (`/api/auth`)**: `POST /register`, `POST /login`, `POST /logout`, `GET /me`, `PATCH /me`, `PATCH /change-password`, `POST /forgot-password`, `POST /reset-password`
- **Squads (`/api/squads`)**: `POST /`, `GET /`, `POST /join`, `GET /:id`, `PATCH /:id`, `DELETE /:id`, `POST /:id/leave`, `POST /:id/members`, `DELETE /:id/members/:userId`, `PATCH /:id/members/:userId/role`
- **Expenses (`/api/expenses`)**: `POST /`, `GET /`, `GET /:id`, `PATCH /:id`, `DELETE /:id`
- **Settlements (`/api/settlements`)**: `GET /suggestions/:squadId`, `POST /`, `GET /`, `PATCH /:id`
- **Analytics (`/api/analytics`)**: `GET /?squadId=...&range=7d|30d|90d|all|custom`
- **Notifications (`/api/notifications`)**: `GET /`, `PATCH /read-all`, `PATCH /:id/read`, `DELETE /`
- **Uploads (`/api/uploads`)**: `POST /receipt`

---

## 5. Installation & Local Setup

### Prerequisites
- Node.js `v20+`
- `pnpm`
- MongoDB (local instance or MongoDB Atlas URI)

### 1. Backend (`server/`)
```bash
cd server
cp .env.example .env
# Edit .env with your MONGODB_URI and JWT_SECRET
pnpm install
pnpm dev
```

### 2. Frontend (`client/`)
```bash
cd client
cp .env.example .env
# Set VITE_API_URL=http://localhost:5000
pnpm install
pnpm dev
```

### 3. Run Both Frontend & Backend Together (Root)
From the project root (`Hisaab-Splitwise/`):
```bash
npm install
npm run dev
```
This uses `concurrently` to run both the Express API (`server/`) and Vite dev server (`client/`) together in a single terminal.

---

## 5. Environment Variables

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

## 6. Testing Instructions

- **Backend Unit & Integration Tests** (Vitest + Supertest + MongoDB Memory Server):
  ```bash
  cd server
  pnpm test
  ```
- **Frontend Unit Tests** (Vitest):
  ```bash
  cd client
  pnpm test
  ```
- **End-to-End Tests** (Playwright — with client & server running locally):
  ```bash
  npx playwright test
  ```

---

## 7. Production Deployment Guide

1. **Database (MongoDB Atlas)**:
   - Create a cluster, add a database user, allow network access (`0.0.0.0/0` or Render egress IPs), and copy the `mongodb+srv://` URI.
2. **Backend (Render)**:
   - Connect your GitHub repository and use `render.yaml` (rootDir: `server`, build: `pnpm install --frozen-lockfile`, start: `pnpm start`).
   - Set `MONGODB_URI`, `CLIENT_ORIGIN` (your Vercel URL), and `COOKIE_SECURE=true`.
3. **Frontend (Vercel)**:
   - Import the repo in Vercel with Root Directory set to `client`.
   - Set `VITE_API_URL` to your Render backend URL.
   - `client/vercel.json` handles SPA client-side routing automatically.
