import { Injectable, OnModuleDestroy, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import Redis from 'ioredis'

@Injectable()
export class CacheService implements OnModuleDestroy {
  private readonly client: Redis
  private readonly logger = new Logger(CacheService.name)
  private readonly prefix = 'ifal:'

  constructor(private readonly config: ConfigService) {
    const url = this.config.get<string>('REDIS_URL', 'redis://localhost:6379')
    this.client = new Redis(url, { maxRetriesPerRequest: 3 })
    this.client.on('connect', () => this.logger.log('Redis connected'))
    this.client.on('error', (e: Error) => this.logger.error('Redis error', e.message))
  }

  async onModuleDestroy() { await this.client.quit() }

  private key(k: string) { return `${this.prefix}${k}` }

  async get<T>(k: string): Promise<T | null> {
    try {
      const raw = await this.client.get(this.key(k))
      return raw ? (JSON.parse(raw) as T) : null
    } catch { return null }
  }

  async set(k: string, value: unknown, ttl: number): Promise<void> {
    try { await this.client.setex(this.key(k), ttl, JSON.stringify(value)) } catch { /* non-critical */ }
  }

  async del(k: string): Promise<void> {
    try { await this.client.del(this.key(k)) } catch { /* non-critical */ }
  }

  async getOrSet<T>(k: string, loader: () => Promise<T>, ttl: number): Promise<T> {
    const cached = await this.get<T>(k)
    if (cached !== null) return cached
    const fresh = await loader()
    await this.set(k, fresh, ttl)
    return fresh
  }

  async healthCheck(): Promise<boolean> {
    try { await this.client.ping(); return true } catch { return false }
  }
}
