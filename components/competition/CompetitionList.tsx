'use client'

import { CompetitionCard } from '@/components/competition/CompetitionCard'
import { CreateCompetitionModal } from '@/components/competition/CreateCompetitionModal'
import { JoinCompetitionModal } from '@/components/competition/JoinCompetitionModal'
import type { Tables } from '@/lib/supabase/database.types'

interface CompetitionListProps {
  competitions: Tables<'competitions'>[]
  userId: string
}

export function CompetitionList({
  competitions,
  userId,
}: CompetitionListProps) {
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Competitions</h1>
        <div className="flex space-x-2">
          <CreateCompetitionModal />
          <JoinCompetitionModal />
        </div>
      </div>

      {competitions.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {competitions.map((competition) => (
            <CompetitionCard
              key={competition.id}
              competition={competition}
            />
          ))}
        </div>
      ) : (
        <div className="text-center text-gray-500">
          <p>No competitions found.</p>
          <p>Create a new competition to get started.</p>
        </div>
      )}
    </div>
  )
}