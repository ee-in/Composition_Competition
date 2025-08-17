'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from '@/components/ui/use-toast'

export function JoinCompetitionModal() {
  const [isOpen, setIsOpen] = useState(false)

  const handleJoin = () => {
    // In a real application, you would handle the logic
    // to join a competition with a code.
    toast({
      title: 'Feature not implemented',
      description: 'Joining competitions by code is not yet available.',
    })
    setIsOpen(false)
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">Join a Competition</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Join Competition</DialogTitle>
          <DialogDescription>
            Enter the competition code to join.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="code" className="text-right">
              Code
            </Label>
            <Input id="code" placeholder="Competition code" className="col-span-3" />
          </div>
        </div>
        <DialogFooter>
          <Button onClick={handleJoin}>Join</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}