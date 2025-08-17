'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

export default function LoginForm() {
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [authMethod, setAuthMethod] = useState<'email' | 'phone'>('email')
  const [isOtpSent, setIsOtpSent] = useState(false)

  const handleMagicLink = async () => {
    await fetch('/api/auth/magic-link', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    })
    alert('Check your email for a login link!')
  }

  const handlePhoneOtp = async () => {
    if (isOtpSent) {
      // Verify OTP
      await fetch('/api/auth/phone-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, otp }),
      })
      // On success, the user will be logged in and the AuthGuard will re-render.
    } else {
      // Send OTP
      await fetch('/api/auth/phone-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      })
      setIsOtpSent(true)
      alert('Enter the OTP sent to your phone.')
    }
  }

  return (
    <div className="flex items-center justify-center h-screen">
      <div className="w-full max-w-md p-8 space-y-6 bg-white rounded-lg shadow-md">
        <div className="text-center">
          <h1 className="text-3xl font-bold">Welcome</h1>
          <p className="text-gray-500">Sign in to continue</p>
        </div>

        <div className="flex justify-center space-x-4">
          <Button
            onClick={() => setAuthMethod('email')}
            variant={authMethod === 'email' ? 'default' : 'outline'}
          >
            Email
          </Button>
          <Button
            onClick={() => setAuthMethod('phone')}
            variant={authMethod === 'phone' ? 'default' : 'outline'}
          >
            Phone
          </Button>
        </div>

        {authMethod === 'email' ? (
          <div className="space-y-4">
            <Input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Button onClick={handleMagicLink} className="w-full">
              Send Magic Link
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <Input
              type="tel"
              placeholder="+1234567890"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={isOtpSent}
            />
            {isOtpSent && (
              <Input
                type="text"
                placeholder="123456"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
              />
            )}
            <Button onClick={handlePhoneOtp} className="w-full">
              {isOtpSent ? 'Verify OTP' : 'Send OTP'}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}