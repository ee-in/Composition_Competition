'use client'

import { useAuth } from './AuthProvider'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import LoginForm from './LoginForm'

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const { session } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (session === null) {
      // The session is still being loaded.
      // You might want to show a loading spinner here.
    } else if (!session) {
      // The user is not authenticated.
      // You could redirect them to a login page,
      // but for this example, we'll show the LoginForm.
    }
  }, [session, router])

  if (!session) {
    return <LoginForm />
  }

  return <>{children}</>
}