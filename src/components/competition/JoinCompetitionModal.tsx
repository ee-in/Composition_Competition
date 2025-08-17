'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'
import { useQueryClient } from 'react-query'

interface JoinCompetitionModalProps {
  isOpen: boolean
  onClose: () => void
}

export default function JoinCompetitionModal({ isOpen, onClose }: JoinCompetitionModalProps) {
  const [inviteCode, setInviteCode] = useState('')
  const supabase = createClientComponentClient()
  const queryClient = useQueryClient()

  const handleJoin = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    // Here you would typically call a serverless function to handle the logic
    // of joining a competition with an invite code.
    // For simplicity, we'll just alert the user.
    alert(`Joining competition with code: ${inviteCode}`)

    // Example of how you might call a function:
    // const { error } = await supabase.functions.invoke('join-competition', {
    //   body: { inviteCode },
    // })

    // if (error) {
    //   alert('Error joining competition: ' + error.message)
    // } else {
    //   alert('Successfully joined competition!')
    //   queryClient.invalidateQueries('competitions')
    //   onClose()
    // }
    onClose()
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Join Competition">
      <div className="space-y-4">
        <Input
          placeholder="Invite Code"
          value={inviteCode}
          onChange={(e) => setInviteCode(e.target.value)}
        />
        <Button onClick={handleJoin} className="w-full">
          Join
        </Button>
      </div>
    </Modal>
  )
}