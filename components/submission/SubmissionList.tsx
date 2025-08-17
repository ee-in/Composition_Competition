'use client'

import { Tables } from '@/lib/supabase/database.types'
import { Button } from '../ui/button'

interface SubmissionListProps {
  submissions: Tables<'submissions'>[]
  onVote: (submissionId: string) => void
}

export function SubmissionList({
  submissions,
  onVote,
}: SubmissionListProps) {
  return (
    <div className="space-y-4">
      <h3 className="text-xl font-bold">Submissions</h3>
      {submissions.length > 0 ? (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {submissions.map((submission) => (
            <li
              key={submission.id}
              className="rounded-lg border bg-card p-4 text-card-foreground shadow-sm"
            >
              <div className="flex items-center justify-between">
                <h4 className="font-semibold">{submission.title}</h4>
                <Button onClick={() => onVote(submission.id)}>Vote</Button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p>No submissions for this round yet.</p>
      )}
    </div>
  )
}