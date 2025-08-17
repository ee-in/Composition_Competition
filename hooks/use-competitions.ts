'use client'

import { useQuery } from '@tanstack/react-query'
import { createSupabaseBrowserClient } from '@/lib/supabase/client'
import { Tables } from '@/lib/supabase/database.types'

export function useCompetitions() {
  const supabase = createSupabaseBrowserClient()

  return useQuery({
    queryKey: ['competitions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('competitions')
        .select('*')
        .order('start_date', { ascending: true })

      if (error) {
        throw new Error(error.message)
      }

      return data as Tables<'competitions'>[]
    },
  })
}