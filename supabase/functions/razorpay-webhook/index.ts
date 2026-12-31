import { getSupabaseClients, jsonResponse, verifyHmacSha256 } from '../_shared/razorpay.ts';

Deno.serve(async (req) => {
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405);

  const rawBody = await req.text();
  const signature = req.headers.get('x-razorpay-signature') ?? '';
  const webhookSecret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET') ?? '';

  const isValid = await verifyHmacSha256(rawBody, webhookSecret, signature);
  if (!isValid) {
    return jsonResponse({ error: 'Invalid webhook signature' }, 401);
  }

  const { adminClient } = getSupabaseClients(req);
  let payload: Record<string, any>;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return jsonResponse({ error: 'Invalid JSON payload' }, 400);
  }

  const eventType = payload.event || 'unknown';
  const eventId =
    req.headers.get('x-razorpay-event-id') ||
    `${eventType}:${payload?.payload?.payment?.entity?.id || payload?.payload?.subscription?.entity?.id || payload?.payload?.refund?.entity?.id || payload.created_at}`;

  // Idempotency check
  const { data: existingEvent } = await adminClient
    .from('payment_webhook_events')
    .select('id')
    .eq('gateway', 'razorpay')
    .eq('event_id', eventId)
    .maybeSingle();

  if (existingEvent) {
    return jsonResponse({ status: 'duplicate_ignored' });
  }

  let processingStatus = 'processed';
  let errorMessage: string | null = null;

  try {
    const paymentEntity = payload?.payload?.payment?.entity;
    const subEntity = payload?.payload?.subscription?.entity;
    const refundEntity = payload?.payload?.refund?.entity;

    if (eventType === 'payment.captured' && paymentEntity?.order_id) {
      const { data: order } = await adminClient
        .from('course_orders')
        .select('*, course:courses(id, title, slug)')
        .eq('razorpay_order_id', paymentEntity.order_id)
        .maybeSingle();

      if (order && order.status !== 'paid') {
        await adminClient
          .from('course_orders')
          .update({ status: 'paid', paid_at: new Date().toISOString() })
          .eq('id', order.id);

        await adminClient.from('payment_transactions').upsert(
          [
            {
              user_id: order.user_id,
              order_id: order.id,
              razorpay_payment_id: paymentEntity.id,
              razorpay_order_id: paymentEntity.order_id,
              amount: Number(paymentEntity.amount || 0) / 100,
              currency: paymentEntity.currency || 'INR',
              status: 'captured',
              payment_method: paymentEntity.method || null,
              gateway: 'razorpay',
            },
          ],
          { onConflict: 'razorpay_payment_id' }
        );

        await adminClient.from('student_enrollments').upsert(
          [
            {
              user_id: order.user_id,
              course_id: order.course_id,
              course_slug: order.course?.slug,
              course_title: order.course?.title,
              status: 'enrolled',
              access_source: 'purchased',
              progress_percent: 0,
            },
          ],
          { onConflict: 'user_id,course_slug' }
        );
      }
    } else if (eventType === 'payment.failed' && paymentEntity?.order_id) {
      await adminClient
        .from('course_orders')
        .update({ status: 'failed' })
        .eq('razorpay_order_id', paymentEntity.order_id)
        .eq('status', 'pending');
    } else if (
      ['subscription.activated', 'subscription.charged', 'subscription.pending', 'subscription.halted', 'subscription.cancelled', 'subscription.completed'].includes(
        eventType
      ) &&
      subEntity?.id
    ) {
      const statusMap: Record<string, string> = {
        'subscription.activated': 'active',
        'subscription.charged': 'active',
        'subscription.pending': 'past_due',
        'subscription.halted': 'halted',
        'subscription.cancelled': 'cancelled',
        'subscription.completed': 'expired',
      };
      const nextStatus = statusMap[eventType] || 'active';

      const { data: mem } = await adminClient
        .from('student_memberships')
        .select('*')
        .eq('razorpay_subscription_id', subEntity.id)
        .maybeSingle();

      if (mem) {
        await adminClient
          .from('student_memberships')
          .update({
            status: nextStatus,
            current_period_start: subEntity.current_start
              ? new Date(subEntity.current_start * 1000).toISOString()
              : mem.current_period_start,
            current_period_end: subEntity.current_end
              ? new Date(subEntity.current_end * 1000).toISOString()
              : mem.current_period_end,
            next_billing_at: subEntity.charge_at
              ? new Date(subEntity.charge_at * 1000).toISOString()
              : mem.next_billing_at,
            ended_at: nextStatus === 'expired' ? new Date().toISOString() : mem.ended_at,
            updated_at: new Date().toISOString(),
          })
          .eq('id', mem.id);
      }
    } else if (eventType === 'refund.processed' && refundEntity?.payment_id) {
      await adminClient
        .from('payment_refunds')
        .update({ status: 'processed', processed_at: new Date().toISOString() })
        .eq('razorpay_refund_id', refundEntity.id);
    } else {
      processingStatus = 'ignored';
    }
  } catch (err) {
    processingStatus = 'failed';
    errorMessage = (err as Error).message;
  }

  await adminClient.from('payment_webhook_events').insert([
    {
      gateway: 'razorpay',
      event_id: eventId,
      event_type: eventType,
      payload: { event: eventType, id: eventId },
      processing_status: processingStatus,
      error_message: errorMessage,
    },
  ]);

  return jsonResponse({ received: true, processingStatus });
});
