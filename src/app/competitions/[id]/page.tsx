'use client'

import { useParams } from 'next/navigation'
import AuthGuard from '@/components/auth/AuthGuard'
import RoundCard from '@/components/round/RoundCard'
import CreateRoundModal from '@/components/round/CreateRoundModal'
import SubmissionCard from '@/components/submission/SubmissionCard'
import SubmitSongModal from '@/components/submission/SubmitSongModal'
import { Button } from '@/components/ui/Button'
import { useRounds } from '@/hooks/useRounds'
import { useSubmissions } from '@/hooks/useSubmissions'
import { useState } from 'react'

export default function CompetitionPage() {
  const params = useParams()
  const competitionId = params.id as string
  const { data: rounds } = useRounds(competitionId)
  const { data: submissions } = useSubmissions(competitionId)
  const [isCreateRoundModalOpen, setCreateRoundModalOpen] = useState(false)
  const [isSubmitSongModalOpen, setSubmitSongModalOpen] = useState(false)

  return (
    <AuthGuard>
      <div className="container mx-auto p-4">
        <h1 className="text-2xl font-bold mb-4">Competition Details</h1>

        <section>
          <div className="flex justify-between items-center mb-2">
            <h2 className="text-xl font-semibold">Rounds</h2>
            <Button onClick={() => setCreateRoundModalOpen(true)}>Create Round</Button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {rounds?.map((round) => (
              <RoundCard key={round.id} round={round} />
            ))}
          </div>
        </section>

        <section className="mt-8">
          <div className="flex justify-between items-center mb-2">
            <h2 className="text-xl font-semibold">Submissions</h2>
            <Button onClick={() => setSubmitSongModalOpen(true)}>Submit Song</Button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {submissions?.map((submission) => (
              <SubmissionCard key={submission.id} submission={submission} />
            ))}
          </div>
        </section>

        <CreateRoundModal
          isOpen={isCreateRoundModalOpen}
          onClose={() => setCreateRoundModalOpen(false)}
          competitionId={competitionId}
        />
        <SubmitSongModal
          isOpen={isSubmitSongModalOpen}
          onClose={() => setSubmitSongModalOpen(false)}
          competitionId={competitionId}
        />
      </div>
    </AuthGuard>
  )
}