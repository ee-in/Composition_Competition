// supabase/functions/_shared/rate-limit.ts
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'

interface RateLimitConfig {
  identifier: string
  action: string
  maxAttempts: number
  windowMinutes: number
}

export async function checkRateLimit(config: RateLimitConfig): Promise<boolean> {
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  )

  const windowStart = new Date(Date.now() - config.windowMinutes * 60 * 1000)

  // Count recent attempts
  const { data: existing, error } = await supabase
    .from('rate_limits')
    .select('count')
    .eq('identifier', config.identifier)
    .eq('action', config.action)
    .gte('window_start', windowStart.toISOString())
    .single()

  if (error && error.code !== 'PGRST116') {
    console.error('Rate limit check error:', error)
    return false
  }

  const currentCount = existing?.count || 0

  if (currentCount >= config.maxAttempts) {
    return false
  }

  // Record this attempt
  await supabase
    .from('rate_limits')
    .upsert({
      identifier: config.identifier,
      action: config.action,
      count: currentCount + 1,
      window_start: windowStart.toISOString(),
      expires_at: new Date(Date.now() + config.windowMinutes * 60 * 1000).toISOString()
    }, {
      onConflict: 'identifier,action,window_start'
    })

  return true
}