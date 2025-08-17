'use client'

import { useState } from 'react'
import { useAuth } from './AuthProvider'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

export default function ProfileSetup() {
  const { session } = useAuth()
  const supabase = createClientComponentClient()
  const [username, setUsername] = useState('')
  const [fullName, setFullName] = useState('')

  const handleProfileSetup = async () => {
    if (!session) return

    const { error } = await supabase
      .from('profiles')
      .update({
        username,
        full_name: fullName,
        updated_at: new Date().toISOString(),
      })
      .eq('id', session.user.id)

    if (error) {
      alert('Error updating profile: ' + error.message)
    } else {
      alert('Profile updated successfully!')
      // You might want to redirect the user or update the UI state here
    }
  }

  return (
    <div className="flex items-center justify-center h-screen">
      <div className="w-full max-w-md p-8 space-y-6 bg-white rounded-lg shadow-md">
        <div className="text-center">
          <h1 className="text-3xl font-bold">Setup Your Profile</h1>
          <p className="text-gray-500">Complete your profile to continue</p>
        </div>

        <div className="space-y-4">
          <Input
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          <Input
            placeholder="Full Name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
          <Button onClick={handleProfileSetup} className="w-full">
            Save Profile
          </Button>
        </div>
      </div>
    </div>
  )
}