'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'
import { useQueryClient } from 'react-query'

interface CreateCompetitionModalProps {
  isOpen: boolean
  onClose: () => void
}

export default function CreateCompetitionModal({ isOpen, onClose }: CreateCompetitionModalProps) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const supabase = createClientComponentClient()
  const queryClient = useQueryClient()

  const handleCreate = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { error } = await supabase
      .from('competitions')
      .insert([{ name, description, owner_id: user.id }])

    if (error) {
      alert('Error creating competition: ' + error.message)
    } else {
      alert('Competition created successfully!')
      queryClient.invalidateQueries('competitions')
      onClose()
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create Competition">
      <div className="space-y-4">
        <Input
          placeholder="Competition Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Input
          placeholder="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <Button onClick={handleCreate} className="w-full">
          Create
        </Button>
      </div>
    </Modal>
  )
}