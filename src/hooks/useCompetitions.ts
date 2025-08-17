import { useQuery } from 'react-query'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'
import type { Competition } from '@/types/database'

async function fetchCompetitions(): Promise<Competition[]> {
  const supabase = createClientComponentClient()
  const { data, error } = await supabase.from('competitions').select('*')

  if (error) {
    throw new Error('Failed to fetch competitions')
  }

  return data
}

export function useCompetitions() {
  return useQuery('competitions', fetchCompetitions)
}