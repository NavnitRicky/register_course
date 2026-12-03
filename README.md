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

## WhatsApp notifications (automated)

Registration, payment and reminder messages go out over the WhatsApp
Business Cloud API. Everything is built and wired in; **messages only
start sending once you finish the Meta setup below**. Until then every
attempt is logged as "skipped" and registration/payment keep working
normally — nothing is faked.

### How it works

| Trigger | Template | When |
|---|---|---|
| Registration saved | `registration_payment_pending` | Immediately, if the user consented |
| Payment verified (checkout or webhook) | `registration_confirmed` | Only on the pending/failed → paid transition |
| Razorpay reports a failed payment | `payment_failed` | Via webhook, once per failed payment |
| 24h / 1h before the class | `masterclass_reminder` | Scheduler, paid + consented users only |
| Refund confirmed | `payment_refunded` | Via webhook |

- **Consent:** the form has a WhatsApp updates checkbox (checked by
  default). No consent = no messages, ever.
- **No duplicates:** every message is claimed once per
  (registration, template, payment/event id) — a re-delivered webhook
  or a double verify cannot send twice.
- **Retries:** a failed send is retried once for network/5xx errors,
  then logged as failed with the error (see the admin stats).
- **Logs:** every attempt is stored in MongoDB (`whatsapp_messages`
  collection) or `backend/data/whatsapp_messages.json` when MongoDB is
  not configured. Each registration also carries `whatsappMessageStatus`.

### 1. Meta / WhatsApp Business setup

1. Go to https://developers.facebook.com → **Create App** → choose
   **Other** → **Business** → create it.
2. In the app, **Add Product → WhatsApp** → **Set up**.
3. **API Setup** gives you a test phone number and a temporary token.
   For production you need a real number: **WhatsApp Manager →
   Phone Numbers → Add phone number**, then verify it.
4. **Permanent access token:** Meta → **Business Settings → Users →
   System Users** → create one with the `whatsapp_business_messaging`
   permission → **Generate New Token** → copy it as
   `WHATSAPP_ACCESS_TOKEN`. (The token from API Setup expires in 24h.)
5. Copy the **Phone Number ID** from API Setup as
   `WHATSAPP_PHONE_NUMBER_ID`, and the **WhatsApp Business Account ID**
   as `WHATSAPP_BUSINESS_ACCOUNT_ID`.
6. **Create the message templates** in **WhatsApp Manager → Message
   Templates** (category **Utility**, language **English**). The names
   must match the env vars exactly. Copy the bodies below, keeping the
   `{{1}}`, `{{2}}` … placeholders — the backend fills them in order.

**`registration_payment_pending`** — parameters: 1 = name, 2 = payment link
> Hello {{1}}! 👋 Thank you for registering for our AI Website Development Masterclass! 🚀 Your registration details have been successfully received. 📌 Registration Status: Payment Pending 💰 Masterclass Fee: ₹29 📚 Duration: 3 Hours. Your seat is not confirmed yet. Please complete your ₹29 payment using the link below to confirm your registration. 👉 {{2}} We're excited to see you! 😊 – Team AI Website Masterclass

**`registration_confirmed`** — parameters: 1 = name, 2 = date, 3 = time, 4 = community link
> 🎉 Congratulations {{1}}! Your payment was successful, and your registration for the AI Website Development Masterclass is CONFIRMED! 🚀 ✅ Payment Status: Successful 💰 Amount Paid: ₹29 📚 Duration: 3 Hours 📅 Date: {{2}} ⏰ Time: {{3}} 💻 Mode: Live Online. Join our WhatsApp community to receive workshop updates and joining instructions. 👉 {{4}} Get ready to build professional websites using AI without coding! See you in the masterclass! 🔥 – Team AI Website Masterclass

**`payment_failed`** — parameters: 1 = name, 2 = payment retry link
> Hi {{1}}! 👋 We noticed that your payment of ₹29 for the AI Website Development Masterclass was not completed successfully. Don't worry! Your registration details are still available. You can try completing your payment again using this link: 👉 {{2}} If the amount was deducted from your bank account, please don't make another payment immediately. Contact our support team for verification. We're here to help! 😊 – Team AI Website Masterclass

**`masterclass_reminder`** — parameters: 1 = name, 2 = date, 3 = time, 4 = meeting link
> ⏰ Hey {{1}}! Just a friendly reminder! Your AI Website Development Masterclass is approaching! 🚀 📅 Date: {{2}} ⏰ Time: {{3}} 💻 Mode: Live Online. Make sure you have: ✅ A laptop or computer ✅ Stable internet connection ✅ A notebook for important points. Joining Link: 👉 {{4}} Get ready to create your first professional website using AI! See you soon! 🎯 – Team AI Website Masterclass

**`payment_refunded`** — parameters: 1 = name, 2 = amount
> Hi {{1}}! 👋 Your payment of {{2}} for the AI Website Development Masterclass has been refunded. The amount will reach your original payment method in 5–7 business days. If you have any questions, contact our support team. – Team AI Website Masterclass

Templates usually get approved in minutes to a few hours. Messages
cannot send until their template shows **Approved**.

7. Add all the `WHATSAPP_*` variables to `backend/.env` locally and to
   **Vercel → Settings → Environment Variables** (Production), then
   restart / redeploy. Also set `MASTERCLASS_DATE` (e.g. `2026-12-06`),
   `MASTERCLASS_TIME` (e.g. `03:00 PM`), `WHATSAPP_COMMUNITY_LINK` and
   `MASTERCLASS_MEETING_LINK`.

### 2. Razorpay webhook setup

1. Razorpay dashboard → **Settings → Webhooks** → **Add New Webhook**.
2. **Webhook URL:** `https://registercourse.vercel.app/api/payment/webhook`
3. **Secret:** generate one, save it as `RAZORPAY_WEBHOOK_SECRET` in
   `backend/.env` and in Vercel (same value both places), then redeploy.
4. **Events:** tick `payment.captured`, `payment.failed`,
   `refund.created`, `refund.processed`.
5. The backend verifies the `x-razorpay-signature` on every call and
   only then updates MongoDB. Unverified calls are rejected with 401.

### 3. Reminder scheduler setup

Vercel's free plan cannot run an hourly cron, so use an external
scheduler (free): https://cron-job.org

1. Create a free account → **Create cronjob**.
2. **URL:** `https://registercourse.vercel.app/api/reminders/run`
3. **Schedule:** every 15 minutes.
4. **Request method:** POST. **Headers:** add `x-cron-secret` =
   your `CRON_SECRET` value (set the same value in Vercel env vars).
5. The endpoint only sends when a reminder is due (24h / 1h before the
   class), only to paid + consented users, and only once each.

Locally you can run the same check with
`node backend/scripts/send-reminders.js`.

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
