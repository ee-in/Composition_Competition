// supabase/functions/vote/index.ts
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'
import { corsHeaders, handleCors } from '../_shared/cors.ts'
import { verifyAuth } from '../_shared/auth.ts'
import { checkRateLimit } from '../_shared/rate-limit.ts'
import { createHmac } from 'https://deno.land/std@0.168.0/node/crypto.ts'

Deno.serve(async (req) => {
  const corsResponse = handleCors(req)
  if (corsResponse) {
    return corsResponse
  }

  try {
    const user = await verifyAuth(req)

    const rateLimited = await checkRateLimit({
      identifier: user.id,
      action: 'vote',
      maxAttempts: 20,
      windowMinutes: 60,
    })

    if (!rateLimited) {
      return new Response(JSON.stringify({ error: 'Rate limit exceeded' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 429,
      })
    }

    const { submission_id, round_id, signature } = await req.json()

    if (!submission_id || !round_id || !signature) {
      return new Response(JSON.stringify({ error: 'Missing required fields' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      })
    }

    // Verify HMAC signature
    const secret = Deno.env.get('VOTE_HMAC_SECRET')
    if (!secret) {
      throw new Error('VOTE_HMAC_SECRET is not set')
    }

    const dataToSign = `${user.id}:${submission_id}:${round_id}`
    const expectedSignature = createHmac('sha256', secret)
      .update(dataToSign)
      .digest('hex')

    if (signature !== expectedSignature) {
      return new Response(JSON.stringify({ error: 'Invalid signature' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 403,
      })
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    )

    const { data, error } = await supabase.rpc('cast_vote', {
      p_submission_id: submission_id,
      p_round_id: round_id,
    })

    if (error) {
      throw new Error(`Database error: ${error.message}`)
    }

    return new Response(JSON.stringify({ success: true, data }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    })
  }
})