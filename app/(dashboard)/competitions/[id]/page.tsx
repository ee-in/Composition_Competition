'use client'

import { useParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { createSupabaseBrowserClient } from '@/lib/supabase/client'
import { Tables } from '@/lib/supabase/database.types'
import { useRounds } from '@/hooks/use-rounds'
import { RoundList } from '@/components/round/RoundList'
import { Button } from '@/components/ui/button'
import Link from 'next/link'

export default function CompetitionDetailPage() {
  const params = useParams()
  const { id } = params
  const supabase = createSupabaseBrowserClient()

  const {
    data: competition,
    isLoading: isLoadingCompetition,
    error: competitionError,
  } = useQuery({
    queryKey: ['competition', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('competitions')
        .select('*')
        .eq('id', id as string)
        .single()

      if (error) {
        throw new Error(error.message)
      }
      return data as Tables<'competitions'>
    },
    enabled: !!id,
  })

  const {
    data: rounds,
    isLoading: isLoadingRounds,
    error: roundsError,
  } = useRounds(id as string)

  if (isLoadingCompetition || isLoadingRounds) {
    return <div>Loading...</div>
  }

  if (competitionError) {
    return <div>Error loading competition: {competitionError.message}</div>
  }

  if (roundsError) {
    return <div>Error loading rounds: {roundsError.message}</div>
  }

  if (!competition) {
    return <div>Competition not found</div>
  }

  return (
    <div className="container mx-auto py-10">
      <div className="mb-8">
        <Button asChild variant="outline">
          <Link href="/competitions">Back to Competitions</Link>
        </Button>
      </div>
      <div className="space-y-4">
        <h1 className="text-3xl font-bold">{competition.name}</h1>
        <p className="text-lg text-muted-foreground">
          {competition.description}
        </p>
        <div className="flex space-x-4 text-sm text-muted-foreground">
          <span>
            Starts: {new Date(competition.start_date).toLocaleDateString()}
          </span>
          <span>
            Ends: {new Date(competition.end_date).toLocaleDateString()}
          </span>
        </div>
      </div>

      <div className="mt-12">
        <RoundList rounds={rounds || []} competitionId={competition.id} />
      </div>
    </div>
  )
}