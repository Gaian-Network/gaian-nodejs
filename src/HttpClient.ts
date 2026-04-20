import { GaianError } from './GaianError';

export interface HttpClientConfig {
  userApiBaseUrl: string;
  paymentApiBaseUrl: string;
  apiKey: string;
  timeoutMs?: number;
}

export class HttpClient {
  private readonly config: Required<HttpClientConfig>;

  constructor(config: HttpClientConfig) {
    this.config = { timeoutMs: 30_000, ...config };
  }

  async get<T>(service: 'user' | 'payment', path: string, params?: Record<string, unknown>): Promise<T> {
    const url = this.buildUrl(service, path, params);
    return this.request<T>('GET', url, undefined);
  }

  async post<T>(service: 'user' | 'payment', path: string, body?: unknown): Promise<T> {
    const url = this.buildUrl(service, path);
    return this.request<T>('POST', url, body);
  }

  private buildUrl(service: 'user' | 'payment', path: string, params?: Record<string, unknown>): string {
    const base = service === 'user' ? this.config.userApiBaseUrl : this.config.paymentApiBaseUrl;
    const url = new URL(path, base.endsWith('/') ? base : base + '/');

    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v !== undefined) url.searchParams.set(k, String(v));
      }
    }

    return url.toString();
  }

  private async request<T>(method: string, url: string, body: unknown): Promise<T> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.config.timeoutMs);

    let response: Response;
    try {
      response = await fetch(url, {
        method,
        headers: {
          'x-api-key': this.config.apiKey,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: body !== undefined ? JSON.stringify(body) : null,
        signal: controller.signal,
      });
    } catch (err) {
      throw new GaianError(
        err instanceof Error ? err.message : 'Network request failed',
        'NETWORK_ERROR',
        undefined,
        err,
      );
    } finally {
      clearTimeout(timeout);
    }

    let responseBody: unknown;
    try {
      responseBody = await response.json();
    } catch {
      responseBody = null;
    }

    if (!response.ok) {
      throw GaianError.fromStatus(response.status, responseBody);
    }

    return responseBody as T;
  }
}
