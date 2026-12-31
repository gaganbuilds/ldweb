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
    const { courseId, couponCode } = await req.json();
    if (!courseId) return jsonResponse({ error: 'courseId is required' }, 400);

    // 1. Fetch authoritative course from DB
    const { data: course, error: cErr } = await adminClient
      .from('courses')
      .select('id, title, slug, access_type, price, currency, publication_status')
      .eq('id', courseId)
      .single();

    if (cErr || !course || course.publication_status !== 'published') {
      return jsonResponse({ error: 'Course is not available for purchase.' }, 404);
    }
    if (course.access_type !== 'paid' || !course.price || Number(course.price) <= 0) {
      return jsonResponse({ error: 'This course is not configured for paid checkout.' }, 400);
    }

    // 2. Prevent duplicate purchase
    const { data: existingPaid } = await adminClient
      .from('course_orders')
      .select('id')
      .eq('user_id', user.id)
      .eq('course_id', course.id)
      .eq('status', 'paid')
      .maybeSingle();

    if (existingPaid) {
      return jsonResponse({ error: 'You already own this course.' }, 409);
    }

    // 3. Server-side coupon validation
    let baseAmount = Number(course.price);
    let discountAmount = 0;
    let finalAmount = baseAmount;
    let couponId: string | null = null;

    if (couponCode && String(couponCode).trim()) {
      const { data: couponRes } = await adminClient.rpc('validate_coupon_server', {
        p_code: String(couponCode).trim(),
        p_user_id: user.id,
        p_amount: baseAmount,
        p_target_type: 'courses',
      });
      if (!couponRes?.valid) {
        return jsonResponse({ error: couponRes?.message || 'Invalid coupon' }, 400);
      }
      couponId = couponRes.coupon_id;
      discountAmount = Number(couponRes.discount_amount || 0);
      finalAmount = Number(couponRes.final_amount);
    }

    if (finalAmount <= 0) {
      return jsonResponse({ error: 'Final payable amount must be greater than zero.' }, 400);
    }

    const amountSubunits = Math.round(finalAmount * 100);
    const rzpOrder = await razorpayFetch('/orders', 'POST', {
      amount: amountSubunits,
      currency: course.currency || 'INR',
      receipt: `lda_course_${Date.now()}`,
      notes: {
        user_id: user.id,
        course_id: course.id,
        course_slug: course.slug,
      },
    });

    const { data: order, error: oErr } = await adminClient
      .from('course_orders')
      .insert([
        {
          user_id: user.id,
          course_id: course.id,
          amount: baseAmount,
          currency: course.currency || 'INR',
          coupon_id: couponId,
          discount_amount: discountAmount,
          final_amount: finalAmount,
          status: 'pending',
          razorpay_order_id: rzpOrder.id,
        },
      ])
      .select('*')
      .single();

    if (oErr) throw new Error(oErr.message);

    return jsonResponse({
      orderId: order.id,
      razorpayOrderId: rzpOrder.id,
      amount: amountSubunits,
      currency: course.currency || 'INR',
      keyId: Deno.env.get('RAZORPAY_KEY_ID') ?? '',
      courseTitle: course.title,
    });
  } catch (err) {
    return jsonResponse({ error: (err as Error).message }, 500);
  }
});
