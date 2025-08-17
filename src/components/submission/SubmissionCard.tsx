import type { Submission } from '@/types/database'
import { Button } from '@/components/ui/Button'
import { useMutation, useQueryClient } from 'react-query'

interface SubmissionCardProps {
  submission: Submission
}

async function castVote(submissionId: string) {
  const response = await fetch('/api/cast-vote', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ submission_id: submissionId }),
  })
  if (!response.ok) {
    throw new Error('Failed to cast vote')
  }
  return response.json()
}

export default function SubmissionCard({ submission }: SubmissionCardProps) {
  const queryClient = useQueryClient()
  const mutation = useMutation(() => castVote(submission.id), {
    onSuccess: () => {
      queryClient.invalidateQueries('submissions')
      queryClient.invalidateQueries('votes')
    },
  })

  return (
    <div className="p-4 border rounded-lg">
      <h3 className="text-xl font-bold">{submission.song_title}</h3>
      <p className="text-gray-500">by {submission.artist_name}</p>
      {/* Add an audio player here */}
      <div className="mt-4">
        <Button
          onClick={() => mutation.mutate()}
          disabled={mutation.isLoading}
        >
          {mutation.isLoading ? 'Voting...' : 'Vote'}
        </Button>
      </div>
    </div>
  )
}