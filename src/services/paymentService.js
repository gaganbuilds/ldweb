import { supabase } from '../admin/services/supabase';

let razorpayLoadPromise = null;

export function loadRazorpayScript() {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  if (razorpayLoadPromise) return razorpayLoadPromise;

  razorpayLoadPromise = new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

  return razorpayLoadPromise;
}

export const paymentService = {
  async verifyCoupon({ code, amount, targetType = 'courses' }) {
    const { data, error } = await supabase.functions.invoke('verify-coupon', {
      body: { code, amount: Number(amount), targetType },
    });
    if (error) return { valid: false, message: error.message || 'Could not validate coupon.' };
    return data;
  },

  async startCourseCheckout({ course, couponCode = '', userProfile, onSuccess, onError, onDismiss }) {
    const sdkReady = await loadRazorpayScript();
    if (!sdkReady) {
      onError?.('Could not load Razorpay Checkout. Please check your internet connection.');
      return;
    }

    const { data, error } = await supabase.functions.invoke('create-course-order', {
      body: { courseId: course.id, couponCode: couponCode || null },
    });

    if (error || data?.error) {
      onError?.(data?.error || error?.message || 'Could not initiate order.');
      return;
    }

    const options = {
      key: data.keyId,
      amount: data.amount,
      currency: data.currency,
      name: 'LearnDepth Academy',
      description: data.courseTitle || course.title,
      order_id: data.razorpayOrderId,
      prefill: {
        name: userProfile?.full_name || '',
        email: userProfile?.email || '',
        contact: userProfile?.phone || '',
      },
      theme: { color: '#004E35' },
      modal: {
        ondismiss: () => onDismiss?.(),
      },
      handler: async (response) => {
        const { data: verifyData, error: verifyErr } = await supabase.functions.invoke(
          'verify-course-payment',
          { body: response }
        );
        if (verifyErr || verifyData?.error || !verifyData?.verified) {
          onError?.(
            verifyData?.error ||
              verifyErr?.message ||
              'Payment verification failed. Contact support if amount was debited.'
          );
          return;
        }
        onSuccess?.(verifyData);
      },
    };

    const rzp = new window.Razorpay(options);
    rzp.on('payment.failed', (resp) => {
      onError?.(resp?.error?.description || 'Payment failed. Please try again.');
    });
    rzp.open();
  },

  async getBillingHistory(userId) {
    if (!userId) return { transactions: [], invoices: [], refunds: [] };
    const [txRes, invRes, refRes] = await Promise.all([
      supabase
        .from('payment_transactions')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false }),
      supabase
        .from('billing_invoices')
        .select('*')
        .eq('user_id', userId)
        .order('issued_at', { ascending: false }),
      supabase
        .from('payment_refunds')
        .select('*')
        .eq('user_id', userId)
        .order('requested_at', { ascending: false }),
    ]);

    return {
      transactions: txRes.data || [],
      invoices: invRes.data || [],
      refunds: refRes.data || [],
    };
  },

  // Admin Payments, Coupons & Refunds
  async adminGetPaymentsOverview() {
    const [ordersRes, txRes] = await Promise.all([
      supabase
        .from('course_orders')
        .select('*, course:courses(title, slug), student:profiles!course_orders_user_id_fkey(full_name, email)')
        .order('created_at', { ascending: false }),
      supabase
        .from('payment_transactions')
        .select('*')
        .order('created_at', { ascending: false }),
    ]);

    let orders = ordersRes.data || [];
    if (ordersRes.error) {
      const fb = await supabase
        .from('course_orders')
        .select('*, course:courses(title, slug)')
        .order('created_at', { ascending: false });
      orders = fb.data || [];
    }

    const txs = txRes.data || [];
    const captured = txs.filter((t) => t.status === 'captured');
    const totalCollected = captured.reduce((s, t) => s + Number(t.amount || 0), 0);
    const courseSales = captured.filter((t) => t.order_id).reduce((s, t) => s + Number(t.amount || 0), 0);
    const membershipRev = captured.filter((t) => t.membership_id).reduce((s, t) => s + Number(t.amount || 0), 0);

    return {
      stats: {
        totalCollected,
        courseSales,
        membershipRev,
        successfulCount: captured.length,
        pendingCount: orders.filter((o) => o.status === 'pending').length,
        failedCount: orders.filter((o) => o.status === 'failed').length,
        refundedCount: orders.filter((o) => ['refunded', 'partially_refunded'].includes(o.status)).length,
      },
      orders,
      transactions: txs,
      error: ordersRes.error && txRes.error ? ordersRes.error : null,
    };
  },

  async adminGetCoupons() {
    const { data, error } = await supabase
      .from('coupons')
      .select('*')
      .order('created_at', { ascending: false });
    return { data: data || [], error };
  },

  async adminSaveCoupon(payload, id = null) {
    if (id) return supabase.from('coupons').update(payload).eq('id', id).select('*').single();
    return supabase.from('coupons').insert([payload]).select('*').single();
  },

  async adminGetRefunds() {
    const { data, error } = await supabase
      .from('payment_refunds')
      .select('*, order:course_orders(id, final_amount, currency, razorpay_order_id)')
      .order('requested_at', { ascending: false });
    return { data: data || [], error };
  },

  async adminProcessRefund({ orderId, reason, amount }) {
    const { data, error } = await supabase.functions.invoke('create-refund', {
      body: { orderId, reason, amount: amount ? Number(amount) : undefined },
    });
    if (error || data?.error) {
      return { data: null, error: new Error(data?.error || error?.message || 'Refund failed') };
    }
    return { data, error: null };
  },
};
