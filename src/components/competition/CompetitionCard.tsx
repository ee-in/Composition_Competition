import Link from 'next/link'
import type { Competition } from '@/types/database'

interface CompetitionCardProps {
  competition: Competition
}

export default function CompetitionCard({ competition }: CompetitionCardProps) {
  return (
    <Link href={`/competitions/${competition.id}`}>
      <a className="block p-4 border rounded-lg hover:shadow-lg transition-shadow">
        <h3 className="text-xl font-bold">{competition.name}</h3>
        <p className="text-gray-500">{competition.description}</p>
      </a>
    </Link>
  )
}