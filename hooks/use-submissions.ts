'use client'

import { useQuery } from '@tanstack/react-query'
import { createSupabaseBrowserClient } from '@/lib/supabase/client'
import { Tables } from '@/lib/supabase/database.types'

export function useSubmissions(roundId: string) {
  const supabase = createSupabaseBrowserClient()

  return useQuery({
    queryKey: ['submissions', roundId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('submissions')
        .select('*')
        .eq('round_id', roundId)
        .order('created_at', { ascending: true })

      if (error) {
        throw new Error(error.message)
      }

      return data as Tables<'submissions'>[]
    },
    enabled: !!roundId,
  })
}