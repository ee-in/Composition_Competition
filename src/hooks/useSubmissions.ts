import { useQuery } from 'react-query'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'
import type { Submission } from '@/types/database'

async function fetchSubmissions(competitionId: string): Promise<Submission[]> {
  const supabase = createClientComponentClient()
  const { data, error } = await supabase
    .from('submissions')
    .select('*')
    .eq('competition_id', competitionId)

  if (error) {
    throw new Error('Failed to fetch submissions')
  }

  return data
}

export function useSubmissions(competitionId: string) {
  return useQuery(['submissions', competitionId], () =>
    fetchSubmissions(competitionId)
  )
}