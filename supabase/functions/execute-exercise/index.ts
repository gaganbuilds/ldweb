// Isolated Code Execution Edge Function (Judge0 CE / Self-Hosted Judge0)
// Requires Supabase Edge Function secrets:
//   JUDGE0_API_URL (e.g. https://judge0-ce.p.rapidapi.com)
//   JUDGE0_API_KEY (optional if self-hosted without auth)
//   JUDGE0_API_HOST (optional RapidAPI host header)

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const JUDGE0_LANGUAGE_IDS: Record<string, number> = {
  python: 71,
  javascript: 63,
  java: 62,
  c: 50,
  cpp: 54,
  sql: 82,
  bash: 46,
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const judge0Url = Deno.env.get('JUDGE0_API_URL');
    if (!judge0Url) {
      return new Response(
        JSON.stringify({
          error:
            'Isolated code execution provider is not configured. Set JUDGE0_API_URL in Supabase Edge Function secrets.',
          providerConfigured: false,
        }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const authHeader = req.headers.get('Authorization') || '';
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') || '';

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user },
      error: authErr,
    } = await userClient.auth.getUser();

    if (authErr || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { exerciseId, code, mode = 'run' } = await req.json();
    if (!exerciseId || typeof code !== 'string') {
      return new Response(JSON.stringify({ error: 'exerciseId and code are required.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const adminClient = createClient(supabaseUrl, serviceKey);

    const { data: ex, error: exErr } = await adminClient
      .from('practical_exercises')
      .select('*')
      .eq('id', exerciseId)
      .single();

    if (exErr || !ex || ex.publication_status !== 'published') {
      return new Response(JSON.stringify({ error: 'Exercise not found or unpublished.' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (ex.course_id) {
      const { data: enroll } = await adminClient
        .from('student_enrollments')
        .select('id')
        .eq('user_id', user.id)
        .eq('course_id', ex.course_id)
        .neq('status', 'cancelled')
        .maybeSingle();

      if (!enroll) {
        return new Response(JSON.stringify({ error: 'Course enrollment required.' }), {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    const langId = JUDGE0_LANGUAGE_IDS[ex.programming_language];
    if (!langId) {
      return new Response(
        JSON.stringify({ error: `Execution language "${ex.programming_language}" is not supported.` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: tests } = await adminClient
      .from('exercise_test_cases')
      .select('*')
      .eq('exercise_id', exerciseId)
      .order('display_order', { ascending: true });

    const targetTests =
      mode === 'submit'
        ? tests || []
        : (tests || []).filter((t: { visibility: string }) => t.visibility === 'public').slice(0, 3);

    const judge0Key = Deno.env.get('JUDGE0_API_KEY') || '';
    const judge0Host = Deno.env.get('JUDGE0_API_HOST') || '';
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (judge0Key) headers['X-RapidAPI-Key'] = judge0Key;
    if (judge0Host) headers['X-RapidAPI-Host'] = judge0Host;

    const runSingle = async (stdin: string) => {
      const resp = await fetch(`${judge0Url}/submissions?base64_encoded=false&wait=true`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          source_code: code,
          language_id: langId,
          stdin,
          cpu_time_limit: 5,
          memory_limit: 128000,
          enable_network: false,
        }),
      });
      return resp.json();
    };

    const publicResults = [];
    let hiddenPassed = 0;
    let hiddenTotal = 0;
    let marksAwarded = 0;

    for (const tc of targetTests) {
      const out = await runSingle(tc.input_data || '');
      const stdout = String(out.stdout || '');
      const actual = tc.match_mode === 'exact' ? stdout : stdout.trim();
      const expected = tc.match_mode === 'exact' ? tc.expected_output : tc.expected_output.trim();
      const passed = actual === expected && out.status?.id === 3;

      if (passed) marksAwarded += Number(tc.marks || 0);

      if (tc.visibility === 'hidden') {
        hiddenTotal += 1;
        if (passed) hiddenPassed += 1;
      } else {
        publicResults.push({
          title: tc.title,
          passed,
          stdout: stdout.slice(0, 2000),
          stderr: String(out.stderr || out.compile_output || '').slice(0, 2000),
          time: out.time,
        });
      }
    }

    if (mode === 'submit') {
      const allPassed =
        targetTests.length > 0 &&
        publicResults.every((r) => r.passed) &&
        hiddenPassed === hiddenTotal;

      const { count: prevCount } = await adminClient
        .from('exercise_submissions')
        .select('id', { count: 'exact', head: true })
        .eq('exercise_id', exerciseId)
        .eq('user_id', user.id)
        .eq('is_draft', false);

      await adminClient.from('exercise_submissions').insert([
        {
          exercise_id: exerciseId,
          user_id: user.id,
          course_id: ex.course_id,
          attempt_number: (prevCount || 0) + 1,
          submitted_code: code,
          execution_status: allPassed ? 'passed' : 'failed',
          evaluation_status: allPassed ? 'approved' : 'pending',
          marks_awarded: Math.min(marksAwarded, Number(ex.max_marks || 10)),
          max_marks: ex.max_marks,
          test_summary: { publicResults, hiddenPassed, hiddenTotal },
          is_draft: false,
        },
      ]);
    }

    return new Response(
      JSON.stringify({
        publicResults,
        hiddenSummary: { passed: hiddenPassed, total: hiddenTotal },
        marksAwarded,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message || 'Execution error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
