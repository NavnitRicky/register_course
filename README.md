# register_course — AI Website Development Masterclass registration page

A course registration page with a working REST API behind it. The form on the
page (Full Name, Email Address, WhatsApp Number) posts to the backend, which
validates and saves the registration.

**AI Website Development Masterclass** by Navneet Kumar — Build Professional
Websites Using AI, No Coding Required, 3 hours, live online, ₹29.

## Structure

```
register_course/
├── frontend/   # React + Vite page (port 5174)
│   └── src/
│       ├── data/courses.js               # course content
│       ├── data/posterWebsiteImage.js    # poster image (data URI)
│       ├── components/RegisterPage.jsx   # the registration page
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

Open http://localhost:5174, fill the form, and click **REGISTER NOW AT ₹29**.
Open http://localhost:5174/admin to see the saved registrations.

## REST API

- `GET /api/health` — backend health check
- `GET /api/courses` — the course (title, price ₹29)
- `GET /api/course/:id` — one course, e.g. `ai-website-development-masterclass` (₹29)
- `POST /api/register` — body `{ name, email, whatsapp, courseId }` → `201 { registration }`
  - Validates: name (min 2 chars), email format, 10-digit Indian WhatsApp number
    (you may type it with or without +91). Same email twice → `409 already registered`.
- `GET /api/registrations` — list all registrations, newest first

## Razorpay payments (₹29)

The Register button saves the registration first, then opens the secure
Razorpay Checkout (UPI, cards, netbanking) for ₹29. After payment, the
backend verifies the Razorpay signature with the Key Secret before marking
the registration paid — the frontend's word alone is never trusted.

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
   `backend/.env` to take real ₹29 payments.

If Razorpay is not configured, the page still works: registration saves and
the page says the creator will share the payment link on WhatsApp.

**Payment API:**

- `GET /api/payment/key` — publishable Key ID for Checkout (`{ configured, keyId }`)
- `POST /api/payment/order` — body `{ registrationId }` → `{ orderId, amount, currency }`
- `POST /api/payment/verify` — body `{ registrationId, razorpay_order_id, razorpay_payment_id, razorpay_signature }` → verifies the signature, marks the registration paid

Registrations are stored in `backend/data/registrations.json` on the machine
running the backend. That folder is gitignored, so real sign-ups are never
pushed to GitHub.

## Admin password

The `/admin` registrations page is password-protected. The password is the
`ADMIN_PASSWORD` environment variable — the backend checks it on every
`GET /api/registrations` request, so the data is locked even if someone
calls the API directly. Registration itself stays public.

1. Choose a password (any strong one — do not share it in chat).
2. **Live site:** in Vercel → your project → **Settings → Environment
   Variables** → add `ADMIN_PASSWORD` = your password → **Redeploy**.
3. **Locally:** add `ADMIN_PASSWORD=your-password` to `backend/.env` and
   restart the backend.
4. Open `<your-live-link>/admin`, enter the password once — the tab
   remembers it until you close it (Log out clears it).

Until the variable is set, `/admin` shows "Admin password is not
configured on the server" and returns no data.

## Store registrations in MongoDB

By default registrations are saved to a JSON file (temporary on Vercel).
To store them permanently, use a free MongoDB Atlas cluster:

1. Go to https://cloud.mongodb.com → create a free account → **Build a
   Database** → choose the free **M0** cluster → create it.
2. **Database Access** → **Add New Database User** → set a username and
   password (save the password — you will need it in the connection string).
3. **Network Access** → **Add IP Address** → **Allow Access from Anywhere**
   (`0.0.0.0/0`) — Vercel's servers have no fixed IP, so this is required.
4. **Database** → your cluster → **Connect** → **Drivers** → copy the
   connection string (`mongodb+srv://...`). Replace `<password>` in it with
   the database user's password from step 2.
5. **Live site:** in Vercel → your project → **Settings → Environment
   Variables** → add `MONGODB_URI` = the connection string → **Redeploy**.
6. **Locally:** add the same `MONGODB_URI=...` line to `backend/.env` and
   restart the backend.

How it works: when `MONGODB_URI` is set, registrations go to MongoDB
(database `register_course`, collection `registrations`); one registration
per email per course is enforced by a unique index. When it is not set,
the backend falls back to the JSON file. If your Mac already has
registrations in `backend/data/registrations.json`, copy them into MongoDB
once with `MONGODB_URI='...' node backend/scripts/migrate-json-to-mongo.js`
(it skips anything already stored, so running it twice is safe).

## Deploy on Vercel

The repo deploys as one Vercel project with two services (see `vercel.json`):
`backend` (Express, root `backend/`, internal — only reachable through the
`/api/*` rewrite) and `frontend` (Vite, root `frontend/`, public — serves the
whole site). The browser calls the API same-origin at `/api/*`, so no
service-to-service binding is needed.

1. Go to https://vercel.com → **Add New → Project** → **Import** the
   `NavnitRicky/register_course` repo from GitHub.
2. Choose **Import multi-service project** — the services come from
   `vercel.json`, nothing to type.
3. In **Environment Variables** add (use **Test** keys first):
   - `RAZORPAY_KEY_ID` = `rzp_test_...`
   - `RAZORPAY_KEY_SECRET` = your test key secret
   (Variables are shared by both services; only the backend reads them.)
4. Click **Deploy**. Vercel gives you one live link like
   `https://register-course.vercel.app` — the registration page, the REST API
   and the Razorpay checkout all run on that one link.
5. Test it on the live link: register, pay with test UPI `success@razorpay`,
   and check the congratulations screen and `/admin`.
6. When test payments work, swap the two variables to your **Live** keys
   (Settings → Environment Variables → redeploy) to take real ₹29 payments.

⚠️ **Important — registrations on Vercel are temporary for now.** Vercel's
serverless functions have no permanent disk: registrations are written to a
temporary folder and can disappear when Vercel restarts the function. The
page, registration and payment all work live, but before sharing the link
widely, move the data to a database (e.g. Supabase) so no registration is
ever lost. Locally (your Mac) nothing changes — registrations keep saving to
`backend/data/registrations.json` permanently.

## Notes

- The page uses the organizer's poster image
  (`frontend/src/data/posterWebsiteImage.js`, embedded as a data URI — the
  GitHub push tool only accepts text files, so the JPEG is embedded).
- **Payment:** real ₹29 payments go through Razorpay Checkout (see above).
  Until Razorpay keys are added, the button saves the registration and the
  page says the creator will share the payment link on WhatsApp.
- The `/admin` page has no login — it is a local demo view. Do not publish it
  as-is on a public site.
- The frontend backend URL is in `frontend/src/services/apiService.js` — change
  `VITE_API_URL` for production.
