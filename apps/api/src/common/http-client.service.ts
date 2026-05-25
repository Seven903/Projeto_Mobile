import { Injectable, Logger } from '@nestjs/common'
import axios, { type AxiosInstance } from 'axios'

@Injectable()
export class HttpClientService {
  private readonly logger = new Logger(HttpClientService.name)

  createClient(opts: { baseURL: string; timeoutMs?: number; headers?: Record<string, string> }): AxiosInstance {
    const client = axios.create({
      baseURL: opts.baseURL,
      timeout: opts.timeoutMs ?? 10_000,
      headers: { Accept: 'application/json', 'User-Agent': 'ifal-datahub/2.0', ...opts.headers },
    })
    client.interceptors.response.use(
      (r) => r,
      (e: unknown) => {
        const err = e as { config?: { baseURL?: string }; message?: string }
        this.logger.error(`HTTP error [${err.config?.baseURL ?? ''}]: ${err.message ?? 'unknown'}`)
        return Promise.reject(e)
      },
    )
    return client
  }

  async getWithRetry<T>(client: AxiosInstance, url: string, params?: Record<string, unknown>, retries = 2): Promise<T> {
    let last: unknown
    for (let i = 0; i <= retries; i++) {
      try {
        const { data } = await client.get<T>(url, { params })
        return data
      } catch (err) {
        last = err
        if (!axios.isAxiosError(err) || (err.response?.status ?? 0) < 500) break
        if (i < retries) await new Promise((r) => setTimeout(r, 500 * 2 ** i))
      }
    }
    throw last
  }
}
