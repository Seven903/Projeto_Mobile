import { z } from 'zod'

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(4000),
  DATABASE_PATH: z.string().default('./data/datahub.sqlite'),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  JWT_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  DEFAULT_LAT: z.coerce.number().default(-9.6659),
  DEFAULT_LNG: z.coerce.number().default(-35.7350),
  OPEN_METEO_BASE_URL: z.string().default('https://api.open-meteo.com/v1'),
  OPENAQ_BASE_URL: z.string().default('https://api.openaq.org/v3'),
  OPENAQ_API_KEY: z.string().optional(),
  INMET_BASE_URL: z.string().default('https://apitempo.inmet.gov.br'),
  ANA_BASE_URL: z.string().default('https://telemetriaws1.ana.gov.br'),
  THROTTLE_TTL_SEC: z.coerce.number().default(60),
  THROTTLE_LIMIT: z.coerce.number().default(200),
  // Mobile CORS — comma-separated origins or * for dev
  CORS_ORIGINS: z.string().default('*'),
})

export type AppConfig = z.infer<typeof envSchema>

export function validateConfig(config: Record<string, unknown>): AppConfig {
  const result = envSchema.safeParse(config)
  if (!result.success) {
    const errors = result.error.flatten().fieldErrors
    throw new Error(`Invalid env vars:\n${JSON.stringify(errors, null, 2)}`)
  }
  return result.data
}
