import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Tables } from "@/lib/supabase/database.types"
import Link from "next/link"
import { Button } from "../ui/button"

interface CompetitionCardProps {
  competition: Tables<'competitions'>
}

export function CompetitionCard({ competition }: CompetitionCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{competition.name}</CardTitle>
        <CardDescription>{competition.description}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex justify-between">
          <div>
            <p className="text-sm font-medium">Starts</p>
            <p>{new Date(competition.start_date).toLocaleDateString()}</p>
          </div>
          <div>
            <p className="text-sm font-medium">Ends</p>
            <p>{new Date(competition.end_date).toLocaleDateString()}</p>
          </div>
        </div>
      </CardContent>
      <CardFooter className="flex justify-between">
        <Badge variant={competition.status === 'open' ? 'default' : 'secondary'}>
          {competition.status}
        </Badge>
        <Link href={`/competitions/${competition.id}`}>
          <Button>View Details</Button>
        </Link>
      </CardFooter>
    </Card>
  )
}