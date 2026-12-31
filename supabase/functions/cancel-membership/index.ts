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
    const { membershipId } = await req.json();
    if (!membershipId) return jsonResponse({ error: 'membershipId is required' }, 400);

    const { data: membership, error: mErr } = await adminClient
      .from('student_memberships')
      .select('*, plan:membership_plans(name)')
      .eq('id', membershipId)
      .eq('user_id', user.id)
      .single();

    if (mErr || !membership) {
      return jsonResponse({ error: 'Membership not found.' }, 404);
    }

    if (membership.razorpay_subscription_id) {
      await razorpayFetch(`/subscriptions/${membership.razorpay_subscription_id}/cancel`, 'POST', {
        cancel_at_cycle_end: 1,
      });
    }

    await adminClient
      .from('student_memberships')
      .update({
        status: 'cancelled',
        cancel_at_period_end: true,
        cancelled_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', membership.id);

    await adminClient.from('user_notifications').insert([
      {
        user_id: user.id,
        title: 'Subscription Cancellation Scheduled',
        message: `Your ${membership.plan?.name || 'membership'} will remain active until the end of your current billing period.`,
        link: '/plans',
        type: 'membership',
      },
    ]);

    return jsonResponse({ cancelled: true });
  } catch (err) {
    return jsonResponse({ error: (err as Error).message }, 500);
  }
});
