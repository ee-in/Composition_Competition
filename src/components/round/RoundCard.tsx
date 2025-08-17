import type { Round } from '@/types/database'

interface RoundCardProps {
  round: Round
}

export default function RoundCard({ round }: RoundCardProps) {
  return (
    <div className="p-4 border rounded-lg">
      <h3 className="text-xl font-bold">{round.name}</h3>
      <p className="text-gray-500">
        {new Date(round.start_date).toLocaleDateString()} - {new Date(round.end_date).toLocaleDateString()}
      </p>
    </div>
  )
}