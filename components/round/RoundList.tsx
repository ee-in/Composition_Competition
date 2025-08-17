'use client'

import { Tables } from '@/lib/supabase/database.types'
import { CreateRoundModal } from './CreateRoundModal'
import { Badge } from '../ui/badge'

interface RoundListProps {
  rounds: Tables<'rounds'>[]
  competitionId: string
}

export function RoundList({ rounds, competitionId }: RoundListProps) {
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Rounds</h2>
        <CreateRoundModal competitionId={competitionId} />
      </div>

      {rounds.length > 0 ? (
        <ul className="space-y-4">
          {rounds.map((round) => (
            <li
              key={round.id}
              className="rounded-lg border bg-card p-4 text-card-foreground shadow-sm"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">{round.name}</h3>
                <Badge
                  variant={round.status === 'voting' ? 'default' : 'secondary'}
                >
                  {round.status}
                </Badge>
              </div>
              <div className="mt-2 flex justify-between text-sm text-muted-foreground">
                <span>
                  Starts: {new Date(round.start_date).toLocaleDateString()}
                </span>
                <span>
                  Ends: {new Date(round.end_date).toLocaleDateString()}
                </span>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="text-center text-gray-500">
          <p>No rounds found for this competition.</p>
          <p>Create a new round to get started.</p>
        </div>
      )}
    </div>
  )
}