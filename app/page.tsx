import { Button } from '@/components/ui/button'
import Link from 'next/link'

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="container z-40 bg-background">
        <div className="flex h-20 items-center justify-between py-6">
          <Link href="/" className="items-center space-x-2">
            <span className="font-bold">Compete</span>
          </Link>
          <nav>
            <Link href="/dashboard">
              <Button>Get Started</Button>
            </Link>
          </nav>
        </div>
      </header>
      <main className="flex-1">
        <section className="space-y-6 pb-8 pt-6 md:pb-12 md:pt-10 lg:py-32">
          <div className="container flex max-w-[64rem] flex-col items-center gap-4 text-center">
            <h1 className="text-3xl font-bold sm:text-5xl md:text-6xl lg:text-7xl">
              The Ultimate Platform for Music Competitions
            </h1>
            <p className="max-w-[42rem] leading-normal text-muted-foreground sm:text-xl sm:leading-8">
              Discover, participate, and vote in music composition contests.
              Unleash your creativity and get recognized.
            </p>
            <div className="space-x-4">
              <Link href="/dashboard">
                <Button>Explore Competitions</Button>
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}