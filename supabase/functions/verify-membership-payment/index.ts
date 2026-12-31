import {
  corsHeaders,
  jsonResponse,
  razorpayFetch,
  requireAuthenticatedUser,
  verifyHmacSha256,
} from '../_shared/razorpay.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  const { user, adminClient, error } = await requireAuthenticatedUser(req);
  if (error || !user) return jsonResponse({ error: 'Authentication required' }, 401);

  try {
    const { razorpay_payment_id, razorpay_subscription_id, razorpay_signature } = await req.json();
    if (!razorpay_payment_id || !razorpay_subscription_id || !razorpay_signature) {
      return jsonResponse({ error: 'Missing subscription verification parameters.' }, 400);
    }

    const secret = Deno.env.get('RAZORPAY_KEY_SECRET') ?? '';
    const isValidSig = await verifyHmacSha256(
      `${razorpay_payment_id}|${razorpay_subscription_id}`,
      secret,
      razorpay_signature
    );

    if (!isValidSig) {
      return jsonResponse({ error: 'Invalid subscription payment signature.' }, 400);
    }

    const { data: membership, error: mErr } = await adminClient
      .from('student_memberships')
      .select('*, plan:membership_plans(*)')
      .eq('razorpay_subscription_id', razorpay_subscription_id)
      .eq('user_id', user.id)
      .single();

    if (mErr || !membership) {
      return jsonResponse({ error: 'Membership record not found.' }, 404);
    }

    const rzpSub = await razorpayFetch(`/subscriptions/${razorpay_subscription_id}`, 'GET');
    const rzpPayment = await razorpayFetch(`/payments/${razorpay_payment_id}`, 'GET');

    if (!['active', 'authenticated'].includes(rzpSub.status)) {
      return jsonResponse({ error: `Subscription status is ${rzpSub.status}.` }, 400);
    }

    const periodStart = rzpSub.current_start
      ? new Date(rzpSub.current_start * 1000).toISOString()
      : new Date().toISOString();
    const periodEnd = rzpSub.current_end
      ? new Date(rzpSub.current_end * 1000).toISOString()
      : null;
    const nextBilling = rzpSub.charge_at ? new Date(rzpSub.charge_at * 1000).toISOString() : periodEnd;

    await adminClient
      .from('student_memberships')
      .update({
        status: 'active',
        started_at: membership.started_at || new Date().toISOString(),
        current_period_start: periodStart,
        current_period_end: periodEnd,
        next_billing_at: nextBilling,
        updated_at: new Date().toISOString(),
      })
      .eq('id', membership.id);

    const { data: tx } = await adminClient
      .from('payment_transactions')
      .upsert(
        [
          {
            user_id: user.id,
            membership_id: membership.id,
            razorpay_payment_id,
            amount: Number(rzpPayment.amount || 0) / 100,
            currency: rzpPayment.currency || membership.plan?.currency || 'INR',
            status: rzpPayment.status === 'captured' ? 'captured' : 'authorized',
            payment_method: rzpPayment.method || null,
            gateway: 'razorpay',
            gateway_response: { id: rzpPayment.id, status: rzpPayment.status, subscription_id: razorpay_subscription_id },
          },
        ],
        { onConflict: 'razorpay_payment_id' }
      )
      .select('*')
      .single();

    await adminClient.from('billing_invoices').insert([
      {
        user_id: user.id,
        membership_id: membership.id,
        transaction_id: tx?.id || null,
        description: `Membership Subscription: ${membership.plan?.name}`,
        billing_email: user.email,
        currency: membership.plan?.currency || 'INR',
        total_amount: Number(rzpPayment.amount || 0) / 100,
      },
    ]);

    await adminClient.from('user_notifications').insert([
      {
        user_id: user.id,
        title: 'Membership Activated!',
        message: `Your ${membership.plan?.name} membership is now active.`,
        link: '/plans',
        type: 'membership',
      },
    ]);

    return jsonResponse({ verified: true, membershipId: membership.id });
  } catch (err) {
    return jsonResponse({ error: (err as Error).message }, 500);
  }
});
