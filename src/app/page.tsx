import AuthGuard from '@/components/auth/AuthGuard'
import CompetitionCard from '@/components/competition/CompetitionCard'
import CreateCompetitionModal from '@/components/competition/CreateCompetitionModal'
import JoinCompetitionModal from '@/components/competition/JoinCompetitionModal'
import { Button } from '@/components/ui/Button'
import { useCompetitions } from '@/hooks/useCompetitions'
import { useState } from 'react'

export default function Home() {
  const { data: competitions } = useCompetitions()
  const [isCreateModalOpen, setCreateModalOpen] = useState(false)
  const [isJoinModalOpen, setJoinModalOpen] = useState(false)

  return (
    <AuthGuard>
      <div className="container mx-auto p-4">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-2xl font-bold">Competitions</h1>
          <div className="space-x-2">
            <Button onClick={() => setCreateModalOpen(true)}>Create Competition</Button>
            <Button onClick={() => setJoinModalOpen(true)}>Join Competition</Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {competitions?.map((competition) => (
            <CompetitionCard key={competition.id} competition={competition} />
          ))}
        </div>

        <CreateCompetitionModal
          isOpen={isCreateModalOpen}
          onClose={() => setCreateModalOpen(false)}
        />
        <JoinCompetitionModal
          isOpen={isJoinModalOpen}
          onClose={() => setJoinModalOpen(false)}
        />
      </div>
    </AuthGuard>
  )
}