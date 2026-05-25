import { Injectable, UnauthorizedException, SetMetadata, createParamDecorator, type ExecutionContext } from '@nestjs/common'
import { AuthGuard } from '@nestjs/passport'
import { Reflector } from '@nestjs/core'
import type { UserRole } from '../enums'
import type { FastifyRequest } from 'fastify'

export interface JwtPayload {
  sub: string
  email: string
  name: string
  role: UserRole
  iat?: number
  exp?: number
}

// ─── JWT Auth Guard ────────────────────────────────────────

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  override handleRequest<T extends JwtPayload>(err: Error | null, user: T | false): T {
    if (err || !user) throw err ?? new UnauthorizedException('Token inválido ou expirado')
    return user
  }
}

// ─── Roles ─────────────────────────────────────────────────

export const ROLES_KEY = 'roles'
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles)

// ─── Roles Guard ───────────────────────────────────────────

@Injectable()
export class RolesGuard {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [ctx.getHandler(), ctx.getClass()])
    if (!required?.length) return true
    const req = ctx.switchToHttp().getRequest<FastifyRequest & { user: JwtPayload }>()
    const hierarchy: Record<UserRole, number> = { admin: 3, analyst: 2, viewer: 1 }
    const userLevel = hierarchy[req.user.role] ?? 0
    const minRequired = Math.min(...required.map((r) => hierarchy[r] ?? 99))
    return userLevel >= minRequired
  }
}

// ─── CurrentUser decorator ─────────────────────────────────

export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): JwtPayload => {
    const req = ctx.switchToHttp().getRequest<FastifyRequest & { user: JwtPayload }>()
    return req.user
  },
)
