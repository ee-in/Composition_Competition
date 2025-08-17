'use client'

import { useCompetitions } from '@/hooks/use-competitions'
import { CompetitionList } from '@/components/competition/CompetitionList'
import { useUser } from '@clerk/nextjs'

export default function CompetitionsPage() {
  const { data: competitions, isLoading, error } = useCompetitions()
  const { user } = useUser()

  if (isLoading) {
    return <div>Loading...</div>
  }

  if (error) {
    return <div>Error: {error.message}</div>
  }

  if (!user) {
    return <div>Please sign in to view competitions.</div>
  }

  return (
    <div className="container mx-auto py-10">
      <CompetitionList competitions={competitions || []} userId={user.id} />
    </div>
  )
}