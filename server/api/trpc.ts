import { initTRPC, TRPCError } from '@trpc/server'
import { getAuth } from '@clerk/nextjs/server'
import type { NextRequest } from 'next/server'
import superjson from 'superjson'
import { ZodError } from 'zod'

interface CreateContextOptions {
  req: NextRequest
}

export const createInnerTRPCContext = (opts: CreateContextOptions) => {
  return {
    ...opts,
  }
}

export const createTRPCContext = (opts: { req: Request }) => {
  const { req } = opts
  const auth = getAuth(req as NextRequest)

  return {
    ...createInnerTRPCContext({ req: req as NextRequest }),
    auth,
  }
}

const t = initTRPC.context<typeof createTRPCContext>().create({
  transformer: superjson,
  errorFormatter: ({ shape, error }) => ({
    ...shape,
    data: {
      ...shape.data,
      zodError:
        error.cause instanceof ZodError ? error.cause.flatten() : null,
    },
  }),
})

export const createTRPCRouter = t.router
export const publicProcedure = t.procedure

const enforceUserIsAuthed = t.middleware(({ ctx, next }) => {
  if (!ctx.auth.userId) {
    throw new TRPCError({ code: 'UNAUTHORIZED' })
  }
  return next({
    ctx: {
      auth: {
        ...ctx.auth,
        userId: ctx.auth.userId,
      },
    },
  })
})

export const protectedProcedure = t.procedure.use(enforceUserIsAuthed)