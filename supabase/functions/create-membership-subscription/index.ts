import {
  corsHeaders,
  jsonResponse,
  razorpayFetch,
  requireAuthenticatedUser,
} from '../_shared/razorpay.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  const { user, adminClient, error } = await requireAuthenticatedUser(req);
  if (error || !user) return jsonResponse({ error: 'Authentication required' }, 401);

  try {
    const { planId } = await req.json();
    if (!planId) return jsonResponse({ error: 'planId is required' }, 400);

    const { data: plan, error: pErr } = await adminClient
      .from('membership_plans')
      .select('*')
      .eq('id', planId)
      .eq('is_active', true)
      .single();

    if (pErr || !plan) {
      return jsonResponse({ error: 'Membership plan is not available.' }, 404);
    }

    // Free zero-price plan activation
    if (Number(plan.price) === 0) {
      const { data: mem, error: mErr } = await adminClient
        .from('student_memberships')
        .insert([
          {
            user_id: user.id,
            plan_id: plan.id,
            status: 'active',
            started_at: new Date().toISOString(),
            current_period_start: new Date().toISOString(),
          },
        ])
        .select('*')
        .single();
      if (mErr) throw new Error(mErr.message);
      return jsonResponse({ activatedFree: true, membershipId: mem.id });
    }

    if (!plan.razorpay_plan_id) {
      return jsonResponse(
        { error: 'Razorpay Plan ID is not configured for this membership plan yet.' },
        400
      );
    }

    const totalCount = plan.billing_interval === 'yearly' ? 10 : 60;
    const rzpSub = await razorpayFetch('/subscriptions', 'POST', {
      plan_id: plan.razorpay_plan_id,
      total_count: totalCount,
      customer_notify: 1,
      notes: {
        user_id: user.id,
        plan_id: plan.id,
        plan_slug: plan.slug,
      },
    });

    const { data: membership, error: insErr } = await adminClient
      .from('student_memberships')
      .insert([
        {
          user_id: user.id,
          plan_id: plan.id,
          status: 'pending',
          razorpay_subscription_id: rzpSub.id,
        },
      ])
      .select('*')
      .single();

    if (insErr) throw new Error(insErr.message);

    return jsonResponse({
      membershipId: membership.id,
      razorpaySubscriptionId: rzpSub.id,
      keyId: Deno.env.get('RAZORPAY_KEY_ID') ?? '',
      planName: plan.name,
    });
  } catch (err) {
    return jsonResponse({ error: (err as Error).message }, 500);
  }
});
