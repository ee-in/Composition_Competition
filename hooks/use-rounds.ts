'use client'

import { useQuery } from '@tanstack/react-query'
import { createSupabaseBrowserClient } from '@/lib/supabase/client'
import { Tables } from '@/lib/supabase/database.types'

export function useRounds(competitionId: string) {
  const supabase = createSupabaseBrowserClient()

  return useQuery({
    queryKey: ['rounds', competitionId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('rounds')
        .select('*')
        .eq('competition_id', competitionId)
        .order('round_number', { ascending: true })

      if (error) {
        throw new Error(error.message)
      }

      return data as Tables<'rounds'>[]
    },
    enabled: !!competitionId,
  })
}