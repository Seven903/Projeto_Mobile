import { Injectable, UnauthorizedException, Module, Controller, Post, Get, Body, UseGuards, HttpCode, HttpStatus } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtService, JwtModule } from '@nestjs/jwt'
import { PassportModule } from '@nestjs/passport'
import { PassportStrategy } from '@nestjs/passport'
import { ExtractJwt, Strategy as JwtStrategy } from 'passport-jwt'
import { Strategy as LocalStrategy } from 'passport-local'
import { IsEmail, IsString, MinLength } from 'class-validator'
import * as argon2 from 'argon2'
import { randomBytes, createHash } from 'crypto'
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger'
import { DatabaseService } from '../../database/database.service'
import { JwtAuthGuard, CurrentUser, type JwtPayload } from '../../common/guards/auth.guards'
import { Op } from 'sequelize'
import { User } from '../../database/models/user.model'

export class LoginDto {
  @IsEmail() email!: string
  @IsString() @MinLength(6) password!: string
}

export class RegisterDto {
  @IsEmail() email!: string
  @IsString() @MinLength(2) name!: string
  @IsString() @MinLength(6) password!: string
}

export class RefreshDto {
  @IsString() refreshToken!: string
}

@Injectable()
export class AuthService {
  constructor(
    private readonly db: DatabaseService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async validateUser(email: string, password: string): Promise<JwtPayload> {
    const user = await this.db.models.user.findOne({ where: { email, isActive: true } })
    if (!user) throw new UnauthorizedException('Credenciais inválidas')
    const valid = await argon2.verify(user.passwordHash, password)
    if (!valid) throw new UnauthorizedException('Credenciais inválidas')
    await user.update({ lastLoginAt: new Date() })
    return { sub: user.id, email: user.email, name: user.name, role: user.role as never }
  }

  async register(email: string, name: string, password: string): Promise<{ accessToken: string; refreshToken: string; expiresIn: number }> {
    const existing = await this.db.models.user.findOne({ where: { email } })
    if (existing) throw new UnauthorizedException('E-mail já cadastrado')
    const passwordHash = await argon2.hash(password, { type: argon2.argon2id })
    const user = await this.db.models.user.create({ email, name, passwordHash, role: 'viewer' })
    return this.login({ sub: user.id, email: user.email, name: user.name, role: 'viewer' as never })
  }

  async login(payload: JwtPayload): Promise<{ accessToken: string; refreshToken: string; expiresIn: number }> {
    const user = await this.db.models.user.findByPk(payload.sub)
    const name = user?.name ?? payload.name
    const jwtPayload = { ...payload, name }
    const accessToken = this.jwt.sign(jwtPayload, { secret: this.config.getOrThrow('JWT_SECRET'), expiresIn: this.config.get('JWT_EXPIRES_IN', '15m') })
    const raw = randomBytes(64).toString('hex')
    const tokenHash = createHash('sha256').update(raw).digest('hex')
    const expiresAt = new Date(Date.now() + 7 * 86_400_000)
    await this.db.models.refreshToken.create({ userId: payload.sub, tokenHash, expiresAt })
    return { accessToken, refreshToken: raw, expiresIn: 900 }
  }

  async refresh(raw: string): Promise<{ accessToken: string; expiresIn: number }> {
    const tokenHash = createHash('sha256').update(raw).digest('hex')
    const record = await this.db.models.refreshToken.findOne({ where: { tokenHash, revokedAt: null, expiresAt: { [Op.gt]: new Date() } }, include: [User] })
    if (!record?.user.isActive) throw new UnauthorizedException('Refresh token inválido')
    const payload: JwtPayload = { sub: record.user.id, email: record.user.email, name: record.user.name, role: record.user.role as never }
    const accessToken = this.jwt.sign(payload, { secret: this.config.getOrThrow('JWT_SECRET'), expiresIn: this.config.get('JWT_EXPIRES_IN', '15m') })
    return { accessToken, expiresIn: 900 }
  }

  async logout(raw: string): Promise<void> {
    const tokenHash = createHash('sha256').update(raw).digest('hex')
    await this.db.models.refreshToken.update({ revokedAt: new Date() }, { where: { tokenHash } })
  }
}

@Injectable()
export class JwtPassportStrategy extends PassportStrategy(JwtStrategy, 'jwt') {
  constructor(config: ConfigService) {
    super({ jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(), secretOrKey: config.getOrThrow<string>('JWT_SECRET'), ignoreExpiration: false })
  }
  validate(payload: JwtPayload): JwtPayload { return payload }
}

@Injectable()
export class LocalPassportStrategy extends PassportStrategy(LocalStrategy, 'local') {
  constructor(private readonly authService: AuthService) {
    super({ usernameField: 'email' })
  }
  async validate(email: string, password: string): Promise<JwtPayload> {
    return this.authService.validateUser(email, password)
  }
}

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly db: DatabaseService,
  ) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Cadastrar novo usuário' })
  async register(@Body() dto: RegisterDto) {
    return this.authService.register(dto.email, dto.name, dto.password)
  }

  @Post('login')
  @UseGuards({ canActivate: (ctx: any) => new (require('@nestjs/passport').AuthGuard('local'))().canActivate(ctx) })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login e obter tokens JWT' })
  async login(@CurrentUser() user: JwtPayload) {
    return this.authService.login(user)
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Renovar access token' })
  async refresh(@Body() dto: RefreshDto) {
    return this.authService.refresh(dto.refreshToken)
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Revogar refresh token' })
  async logout(@Body() dto: RefreshDto) {
    await this.authService.logout(dto.refreshToken)
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Perfil do usuário autenticado' })
  async me(@CurrentUser() user: JwtPayload) {
    const record = await this.db.models.user.findByPk(user.sub, { attributes: ['id', 'email', 'name', 'role', 'avatarUrl', 'createdAt'] })
    return record ?? user
  }
}

@Module({
  imports: [
    PassportModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (c: ConfigService) => ({ secret: c.getOrThrow('JWT_SECRET'), signOptions: { expiresIn: c.get('JWT_EXPIRES_IN', '15m') } }),
    }),
  ],
  providers: [AuthService, JwtPassportStrategy, LocalPassportStrategy],
  controllers: [AuthController],
  exports: [AuthService],
})
export class AuthModule {}
