import { corsHeaders, jsonResponse, requireAuthenticatedUser } from '../_shared/razorpay.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  const { user, adminClient, error } = await requireAuthenticatedUser(req);
  if (error || !user) return jsonResponse({ error: 'Authentication required' }, 401);

  try {
    const { code, amount, targetType } = await req.json();
    if (!code || typeof amount !== 'number') {
      return jsonResponse({ valid: false, message: 'Coupon code and amount are required.' }, 400);
    }

    const { data, error: rpcErr } = await adminClient.rpc('validate_coupon_server', {
      p_code: code,
      p_user_id: user.id,
      p_amount: amount,
      p_target_type: targetType || 'courses',
    });

    if (rpcErr) return jsonResponse({ valid: false, message: rpcErr.message }, 400);
    return jsonResponse(data);
  } catch (err) {
    return jsonResponse({ valid: false, message: (err as Error).message }, 500);
  }
});
