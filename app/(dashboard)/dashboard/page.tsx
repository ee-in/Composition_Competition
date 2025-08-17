'use client'

import { useUser } from '@clerk/nextjs'
import { redirect } from 'next/navigation'

export default function DashboardPage() {
  const { user } = useUser()

  if (user) {
    redirect('/competitions')
  }

  return (
    <div className="container mx-auto py-10">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <p>Please sign in to view your competitions.</p>
    </div>
  )
}