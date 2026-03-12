# Stripe Paywall Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add Stripe payment integration so day 1 is free and days 2-14 require a one-time payment via embedded Stripe Elements form.

**Architecture:** New `users` and `payments` tables in PostgreSQL. Server creates PaymentIntent, validates webhook, issues UUID access tokens. Frontend stores token in localStorage, shows locked cards with payment modal for unpaid users. Existing `isLocked` logic is preserved — paywall is an additional gate on top of sequential unlock.

**Tech Stack:** Stripe Node SDK (`stripe`), Stripe React SDK (`@stripe/react-stripe-js`, `@stripe/stripe-js`), Express raw body parser for webhooks, UUID via `crypto.randomUUID()`.

---

### Task 1: Install Dependencies

**Step 1: Install npm packages**

Run:
```bash
npm install stripe @stripe/stripe-js @stripe/react-stripe-js
```

**Step 2: Commit**

```bash
git add package.json package-lock.json
git commit -m "chore: add stripe dependencies"
```

---

### Task 2: Database Tables — users and payments

**Files:**
- Modify: `server.ts:31-85` (inside `initDb()` function)

**Step 1: Add users and payments tables to initDb()**

Add after the `settings` table creation (after line 79) inside `initDb()`:

```typescript
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      access_token TEXT NOT NULL,
      stripe_customer_id TEXT,
      has_paid BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS payments (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id),
      stripe_payment_intent_id TEXT UNIQUE,
      amount INTEGER,
      currency TEXT,
      status TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
```

**Step 2: Run the app to verify tables are created**

Run: `npm run dev`
Expected: App starts without errors, tables created in PostgreSQL.

**Step 3: Commit**

```bash
git add server.ts
git commit -m "feat: add users and payments database tables"
```

---

### Task 3: Stripe Initialization and Env Variables

**Files:**
- Modify: `server.ts:1-9` (imports section)
- Modify: `server.ts:13-18` (env validation section)
- Modify: `vite.config.ts:11` (define section)

**Step 1: Add Stripe import and initialization in server.ts**

Add import at top of `server.ts` (after line 8):
```typescript
import Stripe from "stripe";
```

Add after `pool` initialization (after line 23), before the uploads directory check:
```typescript
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
  apiVersion: "2025-04-30.basil",
});
```

**Step 2: Expose STRIPE_PUBLISHABLE_KEY to frontend via Vite**

In `vite.config.ts`, add to the `define` object (line 11-12):
```typescript
'process.env.STRIPE_PUBLISHABLE_KEY': JSON.stringify(env.STRIPE_PUBLISHABLE_KEY),
```

**Step 3: Add a new API endpoint to serve Stripe config to frontend**

Add after the existing admin verify route (after line 1301 in `server.ts`):
```typescript
app.get("/api/config", (req, res) => {
  res.json({
    stripePublishableKey: process.env.STRIPE_PUBLISHABLE_KEY || "",
  });
});
```

**Step 4: Commit**

```bash
git add server.ts vite.config.ts
git commit -m "feat: initialize Stripe SDK and expose publishable key"
```

---

### Task 4: Server — Payment Endpoints

**Files:**
- Modify: `server.ts` — add new routes after existing API routes (after line 1447, before `/uploads` static)

**Step 1: Add webhook raw body middleware**

The Stripe webhook needs the raw request body. Add this BEFORE `app.use(express.json())` (line 1290):
```typescript
// Stripe webhook needs raw body — must be before express.json()
app.post("/api/webhook/stripe", express.raw({ type: "application/json" }), async (req, res) => {
  const sig = req.headers["stripe-signature"] as string;
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET || "");
  } catch (err: any) {
    console.error("Webhook signature verification failed:", err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === "payment_intent.succeeded") {
    const paymentIntent = event.data.object as Stripe.PaymentIntent;
    const email = paymentIntent.metadata.email;
    if (!email) {
      console.error("No email in payment intent metadata");
      return res.status(400).send("No email in metadata");
    }

    const accessToken = crypto.randomUUID();

    // Upsert user
    const { rows } = await pool.query(
      `INSERT INTO users (email, access_token, stripe_customer_id, has_paid)
       VALUES ($1, $2, $3, TRUE)
       ON CONFLICT (email) DO UPDATE SET has_paid = TRUE, access_token = $2, stripe_customer_id = $3
       RETURNING id`,
      [email, accessToken, paymentIntent.customer]
    );

    // Record payment
    await pool.query(
      `INSERT INTO payments (user_id, stripe_payment_intent_id, amount, currency, status)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (stripe_payment_intent_id) DO NOTHING`,
      [rows[0].id, paymentIntent.id, paymentIntent.amount, paymentIntent.currency, "succeeded"]
    );

    console.log(`Payment succeeded for ${email}, token: ${accessToken}`);
  }

  if (event.type === "payment_intent.payment_failed") {
    const paymentIntent = event.data.object as Stripe.PaymentIntent;
    console.error(`Payment failed for ${paymentIntent.metadata.email}: ${paymentIntent.last_payment_error?.message}`);
  }

  res.json({ received: true });
});
```

Add `import crypto from "crypto";` at the top of `server.ts` if not already there.

**Step 2: Add create-intent endpoint**

Add after existing API routes (after settings POST route, around line 1447):
```typescript
app.post("/api/payment/create-intent", async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: "Email is required" });

  // Check if already paid
  const { rows: existingUsers } = await pool.query("SELECT * FROM users WHERE email = $1 AND has_paid = TRUE", [email]);
  if (existingUsers.length > 0) {
    return res.json({ alreadyPaid: true, accessToken: existingUsers[0].access_token });
  }

  try {
    // Find or create Stripe customer
    const customers = await stripe.customers.list({ email, limit: 1 });
    let customer: Stripe.Customer;
    if (customers.data.length > 0) {
      customer = customers.data[0];
    } else {
      customer = await stripe.customers.create({ email });
    }

    // Create PaymentIntent using price from Stripe
    const price = await stripe.prices.retrieve(process.env.STRIPE_PRICE_ID || "");
    const paymentIntent = await stripe.paymentIntents.create({
      amount: price.unit_amount!,
      currency: price.currency,
      customer: customer.id,
      metadata: { email },
    });

    res.json({ clientSecret: paymentIntent.client_secret });
  } catch (err: any) {
    console.error("Error creating payment intent:", err.message);
    res.status(500).json({ error: "Failed to create payment intent" });
  }
});
```

**Step 3: Add payment status endpoint**

Add right after create-intent:
```typescript
app.get("/api/payment/status", async (req, res) => {
  const token = req.query.token as string;
  if (!token) return res.status(400).json({ error: "Token is required" });

  const { rows } = await pool.query("SELECT email, has_paid FROM users WHERE access_token = $1", [token]);
  if (rows.length === 0) return res.json({ hasPaid: false });

  res.json({ hasPaid: rows[0].has_paid, email: rows[0].email });
});
```

**Step 4: Protect module detail endpoint**

Modify `GET /api/modules/:id` (line 1332-1336) to check payment for days 2+:

```typescript
app.get("/api/modules/:id", async (req, res) => {
  const { rows: [module] } = await pool.query("SELECT * FROM modules WHERE id = $1", [req.params.id]);
  if (!module) return res.status(404).json({ error: "Module not found" });

  // Day 2+ requires payment
  if (module.day_number > 1) {
    const authHeader = req.headers.authorization;
    const token = authHeader?.replace("Bearer ", "");
    if (token) {
      const { rows: users } = await pool.query("SELECT has_paid FROM users WHERE access_token = $1", [token]);
      if (users.length === 0 || !users[0].has_paid) {
        return res.status(403).json({ error: "payment_required" });
      }
    } else {
      return res.status(403).json({ error: "payment_required" });
    }
  }

  const { rows: userContent } = await pool.query("SELECT * FROM user_content WHERE module_id = $1 ORDER BY created_at DESC", [req.params.id]);
  res.json({ ...module, userContent });
});
```

**Step 5: Commit**

```bash
git add server.ts
git commit -m "feat: add Stripe payment endpoints and webhook handler"
```

---

### Task 5: Frontend — Payment State Management

**Files:**
- Modify: `src/App.tsx` — add state variables and helper functions in the main `App` component (around line 690)

**Step 1: Add payment state variables**

Add after existing state declarations (after line 701):
```typescript
const [hasPaid, setHasPaid] = useState(false);
const [accessToken, setAccessToken] = useState<string | null>(null);
const [showPaymentModal, setShowPaymentModal] = useState(false);
const [pendingModuleId, setPendingModuleId] = useState<number | null>(null);
```

**Step 2: Add payment check on app load**

Add a new `useEffect` after the existing one (after line 718):
```typescript
useEffect(() => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    setAccessToken(token);
    fetch(`/api/payment/status?token=${token}`)
      .then(res => res.json())
      .then(data => {
        if (data.hasPaid) {
          setHasPaid(true);
        } else {
          localStorage.removeItem('accessToken');
          setAccessToken(null);
        }
      })
      .catch(() => {
        localStorage.removeItem('accessToken');
        setAccessToken(null);
      });
  }
}, []);
```

**Step 3: Add helper to get auth headers**

Add after `handleAdminLogin` (after line 765):
```typescript
const getAuthHeaders = (): Record<string, string> => {
  const token = accessToken || localStorage.getItem('accessToken');
  if (token) return { 'Authorization': `Bearer ${token}` };
  return {};
};
```

**Step 4: Modify fetchModuleDetail to include auth token and handle payment_required**

Replace the existing `fetchModuleDetail` function (lines 789-797):
```typescript
const fetchModuleDetail = async (id: number) => {
  try {
    const res = await fetch(`/api/modules/${id}`, {
      headers: getAuthHeaders(),
    });
    if (res.status === 403) {
      const data = await res.json();
      if (data.error === 'payment_required') {
        setPendingModuleId(id);
        setShowPaymentModal(true);
        return;
      }
    }
    const data = await res.json();
    setSelectedModule(data);
    setActiveTab('modules');
  } catch (err) {
    console.error(err);
  }
};
```

**Step 5: Update isLocked to consider payment status for days 2+**

Modify the `isLocked` function (lines 799-820). Add a paywall check at the beginning, after the admin check:
```typescript
const isLocked = (mod: Module) => {
  if (isAdmin) return false;
  if (mod.day_number === 1) return false;

  // Paywall: days 2+ require payment
  if (!hasPaid) return true;

  const prevMod = modules.find(m => m.day_number === mod.day_number - 1);
  if (!prevMod) return true;
  // ... rest of existing logic unchanged
```

**Step 6: Update getLockMessage to show payment message**

Modify `getLockMessage` (lines 822-848). Add paywall message after admin/day1 checks:
```typescript
const getLockMessage = (mod: Module) => {
  if (isAdmin) return null;
  if (mod.day_number === 1) return null;

  // Paywall message
  if (!hasPaid) return "Разблокируйте полный курс";

  const prevMod = modules.find(m => m.day_number === mod.day_number - 1);
  // ... rest unchanged
```

**Step 7: Commit**

```bash
git add src/App.tsx
git commit -m "feat: add payment state management and auth headers"
```

---

### Task 6: Frontend — Payment Modal Component

**Files:**
- Modify: `src/App.tsx` — add PaymentModal component before the main App component (around line 688)

**Step 1: Add Stripe imports at top of App.tsx**

Add after the existing imports (line 35):
```typescript
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
```

Add Stripe promise initialization after imports:
```typescript
const stripePromise = loadStripe(process.env.STRIPE_PUBLISHABLE_KEY || '');
```

**Step 2: Create CheckoutForm inner component**

Add before the main `App` component (before line 688):
```typescript
const CheckoutForm = ({ onSuccess, onCancel }: { onSuccess: (token: string) => void, onCancel: () => void }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setProcessing(true);
    setError(null);

    const { error: submitError } = await elements.submit();
    if (submitError) {
      setError(submitError.message || 'Ошибка при отправке формы');
      setProcessing(false);
      return;
    }

    const { error: confirmError, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: 'if_required',
    });

    if (confirmError) {
      setError(confirmError.message || 'Ошибка при оплате');
      setProcessing(false);
      return;
    }

    if (paymentIntent?.status === 'succeeded') {
      // Poll for access token (webhook creates it)
      const email = (paymentIntent as any).metadata?.email;
      let attempts = 0;
      const poll = async () => {
        attempts++;
        try {
          const res = await fetch(`/api/payment/status?email=${encodeURIComponent(email || '')}`);
          const data = await res.json();
          if (data.hasPaid && data.accessToken) {
            onSuccess(data.accessToken);
            return;
          }
        } catch {}
        if (attempts < 10) {
          setTimeout(poll, 1000);
        } else {
          setError('Оплата прошла, но токен не получен. Попробуйте обновить страницу.');
          setProcessing(false);
        }
      };
      poll();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PaymentElement />
      {error && <p className="text-red-500 text-sm">{error}</p>}
      <div className="flex gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 py-3 rounded-2xl border border-emerald-200 text-emerald-700 font-medium hover:bg-emerald-50 transition-colors"
        >
          Отмена
        </button>
        <button
          type="submit"
          disabled={!stripe || processing}
          className="flex-1 py-3 rounded-2xl bg-emerald-600 text-white font-medium hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {processing ? 'Обработка...' : 'Оплатить'}
        </button>
      </div>
    </form>
  );
};
```

**Step 3: Create PaymentModal component**

Add right after CheckoutForm:
```typescript
const PaymentModal = ({ onSuccess, onClose }: { onSuccess: (token: string) => void, onClose: () => void }) => {
  const [email, setEmail] = useState('');
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleEmailSubmit = async () => {
    if (!email) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/payment/create-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();

      if (data.alreadyPaid) {
        onSuccess(data.accessToken);
        return;
      }

      if (data.clientSecret) {
        setClientSecret(data.clientSecret);
      } else {
        setError('Не удалось создать платёж');
      }
    } catch {
      setError('Ошибка соединения');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-[32px] p-8 max-w-md w-full shadow-2xl"
      >
        <div className="text-center mb-6">
          <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-4">
            <Sparkles className="text-emerald-600" size={28} />
          </div>
          <h2 className="text-2xl font-serif text-emerald-900">Разблокируй полный курс</h2>
          <p className="text-emerald-800/60 mt-2 text-sm">14 дней практик, заданий и материалов для управления тревогой</p>
        </div>

        <div className="space-y-3 mb-6 text-sm text-emerald-800/70">
          <div className="flex items-center gap-3">
            <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
            <span>Все 14 дней курса с научными техниками</span>
          </div>
          <div className="flex items-center gap-3">
            <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
            <span>Практические задания и трекер прогресса</span>
          </div>
          <div className="flex items-center gap-3">
            <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
            <span>Бессрочный доступ после оплаты</span>
          </div>
        </div>

        {!clientSecret ? (
          <div className="space-y-3">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Ваш email"
              className="w-full px-4 py-3 rounded-2xl border border-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-emerald-900"
              onKeyDown={(e) => e.key === 'Enter' && handleEmailSubmit()}
            />
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="flex-1 py-3 rounded-2xl border border-emerald-200 text-emerald-700 font-medium hover:bg-emerald-50 transition-colors"
              >
                Отмена
              </button>
              <button
                onClick={handleEmailSubmit}
                disabled={!email || loading}
                className="flex-1 py-3 rounded-2xl bg-emerald-600 text-white font-medium hover:bg-emerald-700 transition-colors disabled:opacity-50"
              >
                {loading ? 'Загрузка...' : 'Продолжить'}
              </button>
            </div>
          </div>
        ) : (
          <Elements stripe={stripePromise} options={{ clientSecret }}>
            <CheckoutForm
              onSuccess={onSuccess}
              onCancel={() => { setClientSecret(null); setError(null); }}
            />
          </Elements>
        )}
      </motion.div>
    </motion.div>
  );
};
```

**Step 4: Commit**

```bash
git add src/App.tsx
git commit -m "feat: add PaymentModal and CheckoutForm components"
```

---

### Task 7: Frontend — Wire Payment Modal Into App

**Files:**
- Modify: `src/App.tsx` — main App component render section

**Step 1: Add payment success handler in App component**

Add after `getAuthHeaders` function:
```typescript
const handlePaymentSuccess = (token: string) => {
  localStorage.setItem('accessToken', token);
  setAccessToken(token);
  setHasPaid(true);
  setShowPaymentModal(false);
  // Open the pending module if any
  if (pendingModuleId) {
    fetchModuleDetail(pendingModuleId);
    setPendingModuleId(null);
  }
};
```

**Step 2: Add PaymentModal to the render**

In the return JSX, add after `{showCertificate && <Certificate .../>}` (around line 860):
```tsx
<AnimatePresence>
  {showPaymentModal && (
    <PaymentModal
      onSuccess={handlePaymentSuccess}
      onClose={() => { setShowPaymentModal(false); setPendingModuleId(null); }}
    />
  )}
</AnimatePresence>
```

**Step 3: Make locked cards clickable to open paywall for unpaid users**

Modify the module card `onClick` (line 917). Change from:
```typescript
onClick={() => !locked && fetchModuleDetail(mod.id)}
```
to:
```typescript
onClick={() => {
  if (!locked) {
    fetchModuleDetail(mod.id);
  } else if (!hasPaid && mod.day_number > 1) {
    setPendingModuleId(mod.id);
    setShowPaymentModal(true);
  }
}}
```

Apply the same change to the bonus modules card onClick (line 983).

**Step 4: Commit**

```bash
git add src/App.tsx
git commit -m "feat: wire payment modal into app with success handler"
```

---

### Task 8: Server — Payment Status by Email (Polling Fallback)

**Files:**
- Modify: `server.ts` — update `/api/payment/status` endpoint

**Step 1: Extend payment status to support email query parameter**

The CheckoutForm polls by email after payment succeeds. Update the endpoint to also accept `email` param:

```typescript
app.get("/api/payment/status", async (req, res) => {
  const token = req.query.token as string;
  const email = req.query.email as string;

  if (!token && !email) return res.status(400).json({ error: "Token or email is required" });

  let rows;
  if (token) {
    ({ rows } = await pool.query("SELECT email, has_paid, access_token FROM users WHERE access_token = $1", [token]));
  } else {
    ({ rows } = await pool.query("SELECT email, has_paid, access_token FROM users WHERE email = $1 AND has_paid = TRUE", [email]));
  }

  if (rows.length === 0) return res.json({ hasPaid: false });

  res.json({ hasPaid: rows[0].has_paid, email: rows[0].email, accessToken: rows[0].access_token });
});
```

**Step 2: Commit**

```bash
git add server.ts
git commit -m "feat: extend payment status endpoint to support email lookup"
```

---

### Task 9: End-to-End Testing

**Step 1: Verify env variables are set**

Create a `.env.local` file (or update existing) with test Stripe keys:
```
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRICE_ID=price_...
```

**Step 2: Start the app**

Run: `npm run dev`

**Step 3: Manual test — free day 1**

- Open the app in browser
- Click Day 1 → should open without any payment prompt
- Verify content loads normally

**Step 4: Manual test — paywall on day 2**

- Complete Day 1 (submit content, mark complete)
- Wait for Day 2 to become available (or test as admin first)
- Click Day 2 → should show payment modal
- Verify locked cards show "Разблокируйте полный курс" message

**Step 5: Manual test — Stripe test payment**

- Enter test email in payment modal
- Use Stripe test card: `4242 4242 4242 4242`, any future date, any CVC
- Submit payment → should succeed
- Verify all locks removed after payment
- Verify localStorage contains accessToken
- Refresh page → verify access persists

**Step 6: Manual test — Stripe webhook (use Stripe CLI)**

Run:
```bash
stripe listen --forward-to localhost:3000/api/webhook/stripe
```
- Complete a test payment
- Verify webhook received and processed in server logs

**Step 7: Commit any fixes found during testing**

---

### Task 10: Final Cleanup and Commit

**Step 1: Review all changes**

Run: `git diff --stat`

Verify:
- `server.ts` — new tables, Stripe init, webhook, payment endpoints, protected module route
- `src/App.tsx` — payment state, PaymentModal, CheckoutForm, updated isLocked/getLockMessage
- `vite.config.ts` — STRIPE_PUBLISHABLE_KEY exposed
- `package.json` — stripe dependencies

**Step 2: Final commit if any remaining changes**

```bash
git add -A
git commit -m "feat: complete Stripe paywall integration"
```
