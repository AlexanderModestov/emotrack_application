# Stripe Paywall Design

## Summary

Add Stripe payment integration to EmoTrack. Day 1 is free; days 2-14 require a one-time payment. Uses Stripe Elements (embedded form) with webhooks for payment confirmation.

## Architecture

### New Database Tables

```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  access_token UUID NOT NULL,
  stripe_customer_id TEXT,
  has_paid BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE payments (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  stripe_payment_intent_id TEXT UNIQUE,
  amount INTEGER,
  currency TEXT,
  status TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Environment Variables

| Variable | Где взять | Формат |
|----------|-----------|--------|
| `STRIPE_SECRET_KEY` | [Stripe Dashboard](https://dashboard.stripe.com/apikeys) → API keys → Secret key | `sk_test_...` (test) / `sk_live_...` (prod) |
| `STRIPE_PUBLISHABLE_KEY` | [Stripe Dashboard](https://dashboard.stripe.com/apikeys) → API keys → Publishable key | `pk_test_...` (test) / `pk_live_...` (prod) |
| `STRIPE_WEBHOOK_SECRET` | **Локально:** `stripe listen --forward-to localhost:3000/api/webhook/stripe` (выводит секрет). **Production:** Dashboard → Developers → Webhooks → Add endpoint (`https://домен/api/webhook/stripe`, events: `payment_intent.succeeded`, `payment_intent.payment_failed`) → Signing secret | `whsec_...` |
| `STRIPE_PRICE_ID` | Dashboard → Products → создать Product → добавить Price (one-time, сумма, валюта) → скопировать Price ID | `price_...` |

## Payment Flow

1. User completes day 1 freely (no registration)
2. Clicks on day 2+ module -> payment modal opens
3. User enters email + card details (Stripe Elements `PaymentElement`)
4. Server creates Stripe Customer (if new) and PaymentIntent via `POST /api/payment/create-intent`
5. Stripe sends `payment_intent.succeeded` webhook -> server sets `has_paid = true`, generates UUID `access_token`
6. Frontend receives `access_token`, stores in `localStorage`
7. Subsequent requests to protected endpoints include `Authorization: Bearer <token>`

## API Endpoints

### `POST /api/payment/create-intent`

- Input: `{ email }`
- Creates Stripe Customer (if not exists) and PaymentIntent
- Returns `{ clientSecret }` for Stripe Elements
- If user already paid: returns existing `access_token` instead

### `POST /api/webhook/stripe`

- Receives Stripe events
- Uses `express.raw()` body parser (not JSON)
- Validates signature via `stripe.webhooks.constructEvent()`
- Handles:
  - `payment_intent.succeeded` -> create/update user, set `has_paid = true`, generate `access_token`, create payment record
  - `payment_intent.payment_failed` -> log failure, update payment status

### `GET /api/payment/status?token=xxx`

- Validates access token
- Returns `{ hasPaid: boolean, email: string }`
- Used on app load to verify stored token and as fallback after payment

### `GET /api/modules/:id` (modified)

- If `day_number > 1`: requires valid `access_token` in `Authorization` header
- Without valid token: returns 403 `{ error: 'payment_required' }`
- Day 1: always accessible without restrictions

## Frontend

### Locked Module Cards

- Modules 2-14 display `Lock` icon (lucide-react)
- Cards visually dimmed (opacity/grayscale)
- Click on locked module -> opens payment modal

### Payment Modal

- Title: "Unlock the full course"
- Brief benefits description (14 days, all materials, assignments)
- Email input field
- Stripe `PaymentElement` component
- "Pay" button
- States: loading, error, success

### Post-Payment Success

- Success animation (checkmark with motion)
- Save `access_token` to `localStorage`
- Remove all locks, activate cards
- Auto-navigate to the module user tried to open

### Access Check on App Load

- Check `localStorage` for `access_token`
- If found: `GET /api/payment/status?token=xxx` to validate
- If invalid: clear `localStorage`, show locks

## Security

- Webhook signature validation via `stripe.webhooks.constructEvent()`
- Module content for days 2-14 not served without valid token (server-side enforcement)
- `access_token` is UUID v4 (sufficient entropy)
- Double payment prevention: check `has_paid` before creating PaymentIntent

## Edge Cases

- **Double payment**: Check `has_paid` before creating PaymentIntent; if paid, return existing token
- **localStorage cleared**: No self-service recovery yet (future: magic link). Contact support
- **Webhook not delivered**: Frontend polls `GET /api/payment/status` after payment as fallback; server checks PaymentIntent status via Stripe API
- **Multiple devices**: One email = one `access_token`, works on any device where token is entered

## Out of Scope

- Access recovery via email (magic link) — future iteration
- Refund handling — manual via Stripe Dashboard
- Payment analytics in admin panel
