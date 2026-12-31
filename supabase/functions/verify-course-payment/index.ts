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
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = await req.json();
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return jsonResponse({ error: 'Missing Razorpay payment verification fields.' }, 400);
    }

    const secret = Deno.env.get('RAZORPAY_KEY_SECRET') ?? '';
    const isValidSig = await verifyHmacSha256(
      `${razorpay_order_id}|${razorpay_payment_id}`,
      secret,
      razorpay_signature
    );

    if (!isValidSig) {
      return jsonResponse({ error: 'Invalid payment signature.' }, 400);
    }

    // Fetch order owned by this user
    const { data: order, error: oErr } = await adminClient
      .from('course_orders')
      .select('*, course:courses(id, title, slug)')
      .eq('razorpay_order_id', razorpay_order_id)
      .eq('user_id', user.id)
      .single();

    if (oErr || !order) {
      return jsonResponse({ error: 'Order not found for authenticated user.' }, 404);
    }

    // Independently verify payment with Razorpay API
    const rzpPayment = await razorpayFetch(`/payments/${razorpay_payment_id}`, 'GET');
    const expectedSubunits = Math.round(Number(order.final_amount) * 100);

    if (
      rzpPayment.order_id !== razorpay_order_id ||
      Number(rzpPayment.amount) !== expectedSubunits ||
      !['captured', 'authorized'].includes(rzpPayment.status)
    ) {
      return jsonResponse({ error: 'Payment amount or status verification failed.' }, 400);
    }

    if (order.status !== 'paid') {
      await adminClient
        .from('course_orders')
        .update({ status: 'paid', paid_at: new Date().toISOString(), updated_at: new Date().toISOString() })
        .eq('id', order.id);

      const { data: tx } = await adminClient
        .from('payment_transactions')
        .upsert(
          [
            {
              user_id: user.id,
              order_id: order.id,
              razorpay_payment_id,
              razorpay_order_id,
              amount: order.final_amount,
              currency: order.currency,
              status: rzpPayment.status === 'captured' ? 'captured' : 'authorized',
              payment_method: rzpPayment.method || null,
              gateway: 'razorpay',
              gateway_response: { id: rzpPayment.id, method: rzpPayment.method, status: rzpPayment.status },
            },
          ],
          { onConflict: 'razorpay_payment_id' }
        )
        .select('*')
        .single();

      if (order.coupon_id) {
        await adminClient.from('coupon_redemptions').upsert(
          [
            {
              coupon_id: order.coupon_id,
              user_id: user.id,
              order_id: order.id,
              discount_amount: order.discount_amount,
            },
          ],
          { onConflict: 'coupon_id,order_id' }
        );
        const { data: cData } = await adminClient
          .from('coupons')
          .select('used_count')
          .eq('id', order.coupon_id)
          .single();
        if (cData) {
          await adminClient
            .from('coupons')
            .update({ used_count: (cData.used_count || 0) + 1 })
            .eq('id', order.coupon_id);
        }
      }

      // Grant permanent course entitlement
      await adminClient.from('student_enrollments').upsert(
        [
          {
            user_id: user.id,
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

      // Issue billing receipt
      const { data: prof } = await adminClient
        .from('profiles')
        .select('full_name, email')
        .eq('id', user.id)
        .maybeSingle();

      await adminClient.from('billing_invoices').insert([
        {
          user_id: user.id,
          order_id: order.id,
          transaction_id: tx?.id || null,
          description: `Course Purchase: ${order.course?.title}`,
          billing_name: prof?.full_name || null,
          billing_email: prof?.email || user.email,
          currency: order.currency,
          total_amount: order.final_amount,
        },
      ]);

      await adminClient.from('user_notifications').insert([
        {
          user_id: user.id,
          title: 'Course Purchased!',
          message: `You now have permanent access to ${order.course?.title}.`,
          link: `/courses/${order.course?.slug}/learn`,
          type: 'payment',
        },
      ]);
    }

    return jsonResponse({ verified: true, orderId: order.id });
  } catch (err) {
    return jsonResponse({ error: (err as Error).message }, 500);
  }
});
