# register_course — masterclass registration pages

Two course registration pages with one working REST API behind them. The form
on each page (Name, Email, WhatsApp Number) posts to the backend, which
validates and saves the registration.

- **The Complete AI Horror Content Masterclass** by Rohit Bamola, The Creator
  Hub — 06 December (Sunday), 03 PM, ₹21 — at `/`
- **AI Website Development Masterclass** by Navneet Kumar — Build Professional
  Websites Using AI, No Coding Required, 3 hours, live online, ₹29 — at
  `/website`

## Structure

```
register_course/
├── frontend/   # React + Vite pages (port 5174)
│   └── src/
│       ├── data/courses.js               # content for both courses
│       ├── components/RegisterPage.jsx   # the registration page (one per course)
│       ├── components/AdminPage.jsx      # /admin — list of saved registrations
│       └── services/apiService.js        # REST calls (POST /api/register)
├── backend/    # Express REST API (port 5002)
│   └── src/
│       ├── routes/registrationRoutes.js
│       ├── controllers/registrationController.js
│       └── services/registrationService.js  # validation + JSON store
└── README.md
```

## Quick start

```bash
# 1. Install everything (needs Node.js / npm first)
npm run install:all

# 2. Run the backend (port 5002) and frontend (port 5174) — two terminals
npm run dev:backend
npm run dev:frontend
```

Open http://localhost:5174 (horror masterclass) or http://localhost:5174/website
(website masterclass), fill the form, and click Register. Open
http://localhost:5174/admin to see the saved registrations.

## REST API

- `GET /api/health` — backend health check
- `GET /api/courses` — both courses (title, price)
- `GET /api/course/:id` — one course, e.g. `ai-website-development-masterclass` (₹29)
- `POST /api/register` — body `{ name, email, whatsapp, courseId }` → `201 { registration }`
  - Validates: name (min 2 chars), email format, 10-digit Indian WhatsApp number
    (you may type it with or without +91). Same email twice for the *same*
    course → `409 already registered`. One person can register for both courses.
- `GET /api/registrations` — list all registrations, newest first

## Razorpay payments (₹21 horror / ₹29 website)

The Register button saves the registration first, then opens the secure
Razorpay Checkout (UPI, cards, netbanking) for that course's price. After
payment, the backend verifies the Razorpay signature with the Key Secret
before marking the registration paid — the frontend's word alone is never
trusted.

**Setup — use TEST keys first (no real money moves):**

1. Create an account at https://razorpay.com and log in to the dashboard.
2. Go to **Settings → API Keys** and click **Generate Test Key** (make sure you
   are in **Test Mode** — the toggle at the top of the dashboard).
3. Copy the **Key ID** (starts with `rzp_test_`) and the **Key Secret**.
4. On the machine running the backend, open `backend/.env` and add:
   ```
   RAZORPAY_KEY_ID=rzp_test_your-key-id-here
   RAZORPAY_KEY_SECRET=your-key-secret-here
   ```
   Never paste the secret in chat, in frontend code, or in git.
5. Restart the backend (`npm run dev:backend`).
6. Test it: register with any name/email/number, pay with Razorpay's test UPI
   (`success@razorpay`) or test card `4111 1111 1111 1111`, and check that the
   page shows "Payment successful" and `/admin` shows ✅ Paid.
7. Only when that works, generate **Live** keys the same way and swap them in
   `backend/.env` to take real ₹21 payments.

If Razorpay is not configured, the page still works: registration saves and
the page says the creator will share the payment link on WhatsApp.

**Payment API:**

- `GET /api/payment/key` — publishable Key ID for Checkout (`{ configured, keyId }`)
- `POST /api/payment/order` — body `{ registrationId }` → `{ orderId, amount, currency }`
- `POST /api/payment/verify` — body `{ registrationId, razorpay_order_id, razorpay_payment_id, razorpay_signature }` → verifies the signature, marks the registration paid

Registrations are stored in `backend/data/registrations.json` on the machine
running the backend. That folder is gitignored, so real sign-ups are never
pushed to GitHub.

## Notes

- Both posters on the pages are CSS recreations — the horror one (dark horror
  theme, LIVE badge, title, feature chips) and the website one (purple theme,
  title, Navneet Kumar, feature chips, ₹29 badge) — no image was copied from
  the original pages. The website poster image the organizer sent was used
  only as a reference for the content and is not embedded in the site.
- **Payment:** real ₹21 / ₹29 payments go through Razorpay Checkout (see above).
  Until Razorpay keys are added, the button saves the registration and the
  page says the creator will share the payment link on WhatsApp.
- The `/admin` page has no login — it is a local demo view. Do not publish it
  as-is on a public site.
- The frontend backend URL is in `frontend/src/services/apiService.js` — change
  `VITE_API_URL` for production.
