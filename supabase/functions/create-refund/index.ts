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
    const { data: profile } = await adminClient
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (profile?.role !== 'admin') {
      return jsonResponse({ error: 'Admin privileges required.' }, 403);
    }

    const { orderId, reason, amount } = await req.json();
    if (!orderId || !reason) {
      return jsonResponse({ error: 'orderId and reason are required' }, 400);
    }

    const { data: order } = await adminClient
      .from('course_orders')
      .select('*, course:courses(title)')
      .eq('id', orderId)
      .single();

    if (!order || order.status !== 'paid') {
      return jsonResponse({ error: 'Only paid orders can be refunded.' }, 400);
    }

    const { data: tx } = await adminClient
      .from('payment_transactions')
      .select('*')
      .eq('order_id', order.id)
      .eq('status', 'captured')
      .limit(1)
      .maybeSingle();

    if (!tx?.razorpay_payment_id) {
      return jsonResponse({ error: 'Captured Razorpay payment not found for this order.' }, 404);
    }

    const refundAmount = amount ? Number(amount) : Number(order.final_amount);
    const rzpRefund = await razorpayFetch(`/payments/${tx.razorpay_payment_id}/refund`, 'POST', {
      amount: Math.round(refundAmount * 100),
      notes: { reason, admin_id: user.id },
    });

    const isFullRefund = refundAmount >= Number(order.final_amount);

    const { data: refundRow } = await adminClient
      .from('payment_refunds')
      .insert([
        {
          user_id: order.user_id,
          order_id: order.id,
          transaction_id: tx.id,
          razorpay_refund_id: rzpRefund.id,
          amount: refundAmount,
          reason,
          status: 'processed',
          processed_at: new Date().toISOString(),
          processed_by: user.id,
        },
      ])
      .select('*')
      .single();

    await adminClient
      .from('course_orders')
      .update({
        status: isFullRefund ? 'refunded' : 'partially_refunded',
        refunded_at: new Date().toISOString(),
      })
      .eq('id', order.id);

    if (isFullRefund) {
      await adminClient
        .from('student_enrollments')
        .update({ status: 'cancelled' })
        .eq('user_id', order.user_id)
        .eq('course_id', order.course_id)
        .eq('access_source', 'purchased');
    }

    await adminClient.from('payment_audit_logs').insert([
      {
        actor_id: user.id,
        action: 'refund_issued',
        entity_type: 'course_order',
        entity_id: order.id,
        details: { refund_id: refundRow?.id, razorpay_refund_id: rzpRefund.id, amount: refundAmount, reason },
      },
    ]);

    await adminClient.from('user_notifications').insert([
      {
        user_id: order.user_id,
        title: 'Refund Processed',
        message: `Your refund of ${order.currency} ${refundAmount} for ${order.course?.title} has been processed.`,
        link: '/billing',
        type: 'refund',
      },
    ]);

    return jsonResponse({ refunded: true, refund: refundRow });
  } catch (err) {
    return jsonResponse({ error: (err as Error).message }, 500);
  }
});
