// supabase/functions/submit-entry/index.ts
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'
import { corsHeaders, handleCors } from '../_shared/cors.ts'
import { verifyAuth } from '../_shared/auth.ts'
import { checkRateLimit } from '../_shared/rate-limit.ts'

const BUCKET_NAME = 'submissions'
const MAX_FILE_SIZE_MB = 10
const ALLOWED_MIME_TYPES = ['audio/mpeg', 'audio/wav', 'audio/ogg']

Deno.serve(async (req) => {
  const corsResponse = handleCors(req)
  if (corsResponse) {
    return corsResponse
  }

  try {
    const user = await verifyAuth(req)

    const rateLimited = await checkRateLimit({
      identifier: user.id,
      action: 'submit_entry',
      maxAttempts: 5,
      windowMinutes: 60,
    })

    if (!rateLimited) {
      return new Response(JSON.stringify({ error: 'Rate limit exceeded' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 429,
      })
    }

    const formData = await req.formData()
    const file = formData.get('file') as File
    const competitionId = formData.get('competition_id') as string
    const title = formData.get('title') as string

    if (!file || !competitionId || !title) {
      return new Response(JSON.stringify({ error: 'Missing required fields' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      })
    }

    if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      return new Response(JSON.stringify({ error: 'File exceeds size limit' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      })
    }

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return new Response(JSON.stringify({ error: 'Invalid file type' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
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

    const filePath = `${user.id}/${competitionId}/${Date.now()}-${file.name}`

    const { error: uploadError } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filePath, file)

    if (uploadError) {
      throw new Error(`Storage error: ${uploadError.message}`)
    }

    const { data: submission, error: insertError } = await supabase
      .from('submissions')
      .insert({
        competition_id: competitionId,
        user_id: user.id,
        title: title,
        file_path: filePath,
        status: 'pending',
      })
      .select()
      .single()

    if (insertError) {
      // Attempt to delete the uploaded file if the DB insert fails
      await supabase.storage.from(BUCKET_NAME).remove([filePath])
      throw new Error(`Database error: ${insertError.message}`)
    }

    return new Response(JSON.stringify({ submission }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 201,
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    })
  }
})