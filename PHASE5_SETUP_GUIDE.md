# Phase 5 Setup & Deployment Guide — Razorpay Payments & Memberships

## 1. Database Migration
Run the SQL migrations in order in **Supabase Dashboard → SQL Editor**:
1. `setup_phase1_student_platform.sql`
2. `setup_phase2_course_marketplace.sql`
3. `setup_phase3_learning_experience.sql`
4. `setup_phase4_certification_projects.sql`
5. `setup_phase5_memberships_payments.sql`

## 2. Supabase Edge Function Secrets
Never expose Razorpay secrets in `.env.local` or `VITE_*` variables. Set them strictly as Supabase Edge Function secrets:

```bash
supabase secrets set RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxx
supabase secrets set RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxxxxxx
supabase secrets set RAZORPAY_WEBHOOK_SECRET=whsec_xxxxxxxxxxxx
```

*(Supabase automatically provides `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` to Edge Functions.)*

## 3. Deploy Edge Functions
```bash
supabase functions deploy verify-coupon
supabase functions deploy create-course-order
supabase functions deploy verify-course-payment
supabase functions deploy create-membership-subscription
supabase functions deploy verify-membership-payment
supabase functions deploy cancel-membership
supabase functions deploy create-refund
supabase functions deploy razorpay-webhook --no-verify-jwt
```
> **Important:** `razorpay-webhook` MUST be deployed with `--no-verify-jwt` because Razorpay servers call it directly using `x-razorpay-signature` HMAC verification instead of a user JWT.

## 4. Razorpay Test Mode Configuration
1. Log in to **Razorpay Dashboard** and switch to **Test Mode**.
2. Generate Test API Keys under **Account & Settings → API Keys** (`Key ID` + `Key Secret`).
3. For Membership Subscriptions:
   - Create Plans in **Razorpay Dashboard → Subscriptions → Plans** (monthly/yearly).
   - Copy each Razorpay `plan_...` ID into **Admin Panel → Payments & Plans → Membership Plans**.

## 5. Razorpay Webhook Configuration
1. Go to **Razorpay Dashboard → Account & Settings → Webhooks → + Add New Webhook**.
2. **Webhook URL**: `https://<YOUR_SUPABASE_PROJECT_REF>.supabase.co/functions/v1/razorpay-webhook`
3. **Secret**: Set a strong secret and store the exact same value in `RAZORPAY_WEBHOOK_SECRET`.
4. **Active Events**:
   - `payment.captured`
   - `payment.failed`
   - `subscription.activated`
   - `subscription.charged`
   - `subscription.pending`
   - `subscription.halted`
   - `subscription.cancelled`
   - `subscription.completed`
   - `refund.processed`

## 6. Testing Checklist (Test Mode)
1. Configure a paid course price in **Admin → Course Catalog** and publish it.
2. Create a test coupon in **Admin → Coupons** and test applying it on `/app/courses/:slug`.
3. Complete checkout using Razorpay Test UPI/Card; verify `course_orders.status = 'paid'`, `payment_transactions`, `billing_invoices`, and course access in `/app/my-learning`.
4. Test Membership subscription & cancellation in `/app/plans`.
5. Test Admin Refund in **Admin → Refunds** and verify Razorpay refund + entitlement update.

## 7. Production Checklist
- Switch Razorpay Dashboard to **Live Mode**, update `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and live `razorpay_plan_id` values.
- Deploy frontend (`npm run build`) to Vercel.
