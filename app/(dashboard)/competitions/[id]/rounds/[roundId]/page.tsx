'use client'

import { useParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { createSupabaseBrowserClient } from '@/lib/supabase/client'
import { Tables } from '@/lib/supabase/database.types'
import { useSubmissions } from '@/hooks/use-submissions'
import { SubmissionList } from '@/components/submission/SubmissionList'
import { SubmitEntryForm } from '@/components/submission/SubmitEntryForm'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { toast } from '@/components/ui/use-toast'

export default function RoundDetailPage() {
  const params = useParams()
  const { id: competitionId, roundId } = params
  const supabase = createSupabaseBrowserClient()

  const {
    data: round,
    isLoading: isLoadingRound,
    error: roundError,
  } = useQuery({
    queryKey: ['round', roundId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('rounds')
        .select('*')
        .eq('id', roundId as string)
        .single()

      if (error) {
        throw new Error(error.message)
      }
      return data as Tables<'rounds'>
    },
    enabled: !!roundId,
  })

  const {
    data: submissions,
    isLoading: isLoadingSubmissions,
    error: submissionsError,
  } = useSubmissions(roundId as string)

  const handleVote = (submissionId: string) => {
    console.log('Voted for', submissionId)
    toast({
      title: 'Feature not implemented',
      description: 'Voting is not yet available.',
    })
  }

  if (isLoadingRound || isLoadingSubmissions) {
    return <div>Loading...</div>
  }

  if (roundError) {
    return <div>Error loading round: {roundError.message}</div>
  }

  if (submissionsError) {
    return <div>Error loading submissions: {submissionsError.message}</div>
  }

  if (!round) {
    return <div>Round not found</div>
  }

  return (
    <div className="container mx-auto py-10">
      <div className="mb-8">
        <Button asChild variant="outline">
          <Link href={`/competitions/${competitionId}`}>
            Back to Competition
          </Link>
        </Button>
      </div>

      <div className="space-y-4">
        <h1 className="text-3xl font-bold">{round.name}</h1>
        <div className="flex space-x-4 text-sm text-muted-foreground">
          <span>Starts: {new Date(round.start_date).toLocaleDateString()}</span>
          <span>Ends: {new Date(round.end_date).toLocaleDateString()}</span>
        </div>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-12 md:grid-cols-2">
        <div>
          <h2 className="mb-4 text-2xl font-bold">Submit Your Entry</h2>
          <SubmitEntryForm
            competitionId={competitionId as string}
            roundId={roundId as string}
          />
        </div>
        <div>
          <SubmissionList
            submissions={submissions || []}
            onVote={handleVote}
          />
        </div>
      </div>
    </div>
  )
}