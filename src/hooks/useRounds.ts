import { useQuery } from 'react-query'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'
import type { Round } from '@/types/database'

async function fetchRounds(competitionId: string): Promise<Round[]> {
  const supabase = createClientComponentClient()
  const { data, error } = await supabase
    .from('rounds')
    .select('*')
    .eq('competition_id', competitionId)

  if (error) {
    throw new Error('Failed to fetch rounds')
  }

  return data
}

export function useRounds(competitionId: string) {
  return useQuery(['rounds', competitionId], () => fetchRounds(competitionId))
}