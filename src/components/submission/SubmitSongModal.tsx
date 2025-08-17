'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'
import { useMutation, useQueryClient } from 'react-query'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'

interface SubmitSongModalProps {
  isOpen: boolean
  onClose: () => void
  competitionId: string
}

async function submitSong(newSubmission: {
  competition_id: string
  song_title: string
  artist_name: string
  // In a real app, you'd handle file uploads here
}) {
  const supabase = createClientComponentClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { data, error } = await supabase
    .from('submissions')
    .insert([{ ...newSubmission, user_id: user.id }])
    .select()

  if (error) {
    throw new Error('Failed to submit song: ' + error.message)
  }
  return data
}

export default function SubmitSongModal({
  isOpen,
  onClose,
  competitionId,
}: SubmitSongModalProps) {
  const [songTitle, setSongTitle] = useState('')
  const [artistName, setArtistName] = useState('')
  const queryClient = useQueryClient()

  const mutation = useMutation(submitSong, {
    onSuccess: () => {
      queryClient.invalidateQueries(['submissions', competitionId])
      onClose()
    },
  })

  const handleSubmit = () => {
    mutation.mutate({
      competition_id: competitionId,
      song_title: songTitle,
      artist_name: artistName,
    })
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Submit a Song">
      <div className="space-y-4">
        <Input
          placeholder="Song Title"
          value={songTitle}
          onChange={(e) => setSongTitle(e.target.value)}
        />
        <Input
          placeholder="Artist Name"
          value={artistName}
          onChange={(e) => setArtistName(e.target.value)}
        />
        {/* Add a file input for the song file here */}
        <Button
          onClick={handleSubmit}
          className="w-full"
          disabled={mutation.isLoading}
        >
          {mutation.isLoading ? 'Submitting...' : 'Submit'}
        </Button>
      </div>
    </Modal>
  )
}