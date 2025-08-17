'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'
import { useMutation, useQueryClient } from 'react-query'

interface CreateRoundModalProps {
  isOpen: boolean
  onClose: () => void
  competitionId: string
}

async function createRound(newRound: {
  competition_id: string
  name: string
  start_date: string
  end_date: string
}) {
  const response = await fetch('/api/manage-round', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(newRound),
  })
  if (!response.ok) {
    throw new Error('Failed to create round')
  }
  return response.json()
}

export default function CreateRoundModal({
  isOpen,
  onClose,
  competitionId,
}: CreateRoundModalProps) {
  const [name, setName] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const queryClient = useQueryClient()

  const mutation = useMutation(createRound, {
    onSuccess: () => {
      queryClient.invalidateQueries(['rounds', competitionId])
      onClose()
    },
  })

  const handleCreate = () => {
    mutation.mutate({
      competition_id: competitionId,
      name,
      start_date: startDate,
      end_date: endDate,
    })
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create Round">
      <div className="space-y-4">
        <Input
          placeholder="Round Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
        />
        <Input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
        />
        <Button
          onClick={handleCreate}
          className="w-full"
          disabled={mutation.isLoading}
        >
          {mutation.isLoading ? 'Creating...' : 'Create'}
        </Button>
      </div>
    </Modal>
  )
}