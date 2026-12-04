import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { QueryItems } from '../models/index.js';
import {
  LanefulError,
  LanefulAPIError,
  LanefulAuthError,
  LanefulValidationError,
} from '../exceptions/index.js';
import { VERSION } from '../version.js';

const DEFAULT_USER_AGENT = `laneful-nodejs/${VERSION}`;

/**
 * Logger interface for custom logging.
 */
export interface Logger {
  debug(message: string, data?: unknown): void;
  info(message: string, data?: unknown): void;
  warn(message: string, data?: unknown): void;
  error(message: string, error?: unknown): void;
}

/**
 * Retry configuration options.
 */
export interface RetryOptions {
  /** Maximum number of retry attempts (default: 3) */
  maxRetries?: number;
  /** Initial delay between retries in milliseconds (default: 1000) */
  baseDelay?: number;
  /** Maximum delay between retries in milliseconds (default: 10000) */
  maxDelay?: number;
  /** Backoff multiplier for exponential backoff (default: 2) */
  backoffMultiplier?: number;
  /** Jitter factor to add randomness to delays (default: 0.1) */
  jitter?: number;
}

/**
 * Rate limiting configuration options.
 */
export interface RateLimitOptions {
  /** Maximum number of requests per time window */
  maxRequests: number;
  /** Time window in milliseconds */
  windowMs: number;
}

/**
 * Configuration options for the Laneful client.
 */
export interface LanefulClientOptions {
  /** Request timeout in milliseconds (default: 30000) */
  timeout?: number;
  /** Whether to verify SSL certificates (default: true) */
  verifySsl?: boolean;
  /** Custom user agent string */
  userAgent?: string;
  /** Custom logger for debugging and monitoring */
  logger?: Logger;
  /** Retry configuration for failed requests */
  retry?: RetryOptions;
  /** Rate limiting configuration */
  rateLimit?: RateLimitOptions;
}

/**
 * Shared HTTP handling for {@link LanefulClient} and {@link LanefulOrgClient}:
 * authentication, retries, rate limiting and error mapping.
 */
export abstract class BaseClient {
  protected readonly httpClient: AxiosInstance;
  protected readonly baseUrl: string;
  protected readonly logger: Logger | undefined;
  private readonly retryOptions: Required<RetryOptions>;
  private readonly rateLimitOptions: RateLimitOptions | undefined;
  private requestCount = 0;
  private windowStart = Date.now();

  /**
   * Initialize the client.
   *
   * @param baseUrl - The API host
   * @param authToken - Your API key
   * @param options - Additional configuration options
   */
  constructor(
    baseUrl: string,
    authToken: string,
    options: LanefulClientOptions = {}
  ) {
    if (!baseUrl || typeof baseUrl !== 'string') {
      throw new LanefulValidationError('Base URL must be a non-empty string');
    }

    if (!authToken || typeof authToken !== 'string') {
      throw new LanefulValidationError('Auth token must be a non-empty string');
    }

    this.baseUrl = baseUrl.replace(/\/$/, ''); // Remove trailing slash
    this.logger = options.logger;
    this.rateLimitOptions = options.rateLimit;

    // Set retry defaults
    this.retryOptions = {
      maxRetries: options.retry?.maxRetries ?? 3,
      baseDelay: options.retry?.baseDelay ?? 1000,
      maxDelay: options.retry?.maxDelay ?? 10000,
      backoffMultiplier: options.retry?.backoffMultiplier ?? 2,
      jitter: options.retry?.jitter ?? 0.1,
    };

    const { timeout = 30000, userAgent = DEFAULT_USER_AGENT } = options;

    this.httpClient = axios.create({
      baseURL: `${this.baseUrl}/v1`,
      timeout,
      headers: {
        Authorization: `Bearer ${authToken}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'User-Agent': userAgent,
      },
      // Note: axios doesn't have a direct equivalent to requests' verify_ssl
      // SSL verification is handled by Node.js and can be controlled via environment variables
      validateStatus: () => true, // Don't throw for HTTP error status codes
    });

    this.logger?.debug('Laneful client initialized', {
      baseUrl: this.baseUrl,
      retryOptions: this.retryOptions,
      rateLimit: this.rateLimitOptions,
    });
  }

  /**
   * Check rate limits before making a request.
   * @throws {LanefulError} If rate limit is exceeded
   */
  protected checkRateLimit(): void {
    if (!this.rateLimitOptions) {
      return;
    }

    const now = Date.now();
    const windowElapsed = now - this.windowStart;

    // Reset window if it has elapsed
    if (windowElapsed >= this.rateLimitOptions.windowMs) {
      this.windowStart = now;
      this.requestCount = 0;
    }

    // Check if we've exceeded the rate limit
    if (this.requestCount >= this.rateLimitOptions.maxRequests) {
      const waitTime = this.rateLimitOptions.windowMs - windowElapsed;
      throw new LanefulError(
        `Rate limit exceeded. Try again in ${Math.ceil(waitTime / 1000)} seconds.`
      );
    }

    this.requestCount++;
  }

  /**
   * Calculate delay for exponential backoff with jitter.
   */
  protected calculateRetryDelay(attempt: number): number {
    const exponentialDelay = Math.min(
      this.retryOptions.baseDelay *
        Math.pow(this.retryOptions.backoffMultiplier, attempt),
      this.retryOptions.maxDelay
    );

    // Add jitter to prevent thundering herd
    const jitter = exponentialDelay * this.retryOptions.jitter * Math.random();
    return Math.floor(exponentialDelay + jitter);
  }

  /**
   * Determine if an error is retryable.
   */
  protected isRetryableError(error: unknown): boolean {
    if (axios.isAxiosError(error)) {
      // Network errors
      if (
        error.code === 'ECONNABORTED' ||
        error.code === 'ECONNREFUSED' ||
        error.code === 'ENOTFOUND' ||
        error.code === 'ETIMEDOUT'
      ) {
        return true;
      }

      // Server errors (5xx) except 501 Not Implemented
      if (
        error.response?.status &&
        error.response.status >= 500 &&
        error.response.status !== 501
      ) {
        return true;
      }

      // Rate limit (429)
      if (error.response?.status === 429) {
        return true;
      }
    }

    return false;
  }

  /**
   * Determine if a failed request should be retried. The default retries every retryable
   * error; {@link LanefulOrgClient} narrows this for requests that change data.
   */
  protected shouldRetry(
    _method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    error: unknown
  ): boolean {
    return this.isRetryableError(error);
  }

  /**
   * Sleep for specified milliseconds.
   */
  protected async sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Make an HTTP request to the API with retry logic.
   *
   * @param method - HTTP method
   * @param endpoint - API endpoint path
   * @param data - Request data to send as JSON
   * @param params - Query string items (repeated keys supported)
   * @returns Promise resolving to response data
   * @throws {LanefulAuthError} If authentication fails
   * @throws {LanefulAPIError} If the API returns an error
   * @throws {LanefulError} For other client errors
   */
  protected async makeRequest(
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    endpoint: string,
    data?: Record<string, unknown>,
    params?: QueryItems
  ): Promise<Record<string, unknown>> {
    this.checkRateLimit();

    let lastError: unknown;

    for (let attempt = 0; attempt <= this.retryOptions.maxRetries; attempt++) {
      try {
        this.logger?.debug('Making request', {
          method,
          endpoint,
          attempt: attempt + 1,
          maxRetries: this.retryOptions.maxRetries + 1,
        });

        const response: AxiosResponse = await this.httpClient.request({
          method,
          url: endpoint,
          ...(data !== undefined ? { data } : {}),
          ...(params && params.length > 0
            ? { params: this.toSearchParams(params) }
            : {}),
        });

        this.logger?.debug('Request completed', {
          method,
          endpoint,
          status: response.status,
          attempt: attempt + 1,
        });

        return this.processResponse(response);
      } catch (error) {
        lastError = error;

        this.logger?.warn('Request failed', {
          method,
          endpoint,
          attempt: attempt + 1,
          error: error instanceof Error ? error.message : String(error),
        });

        // Don't retry on the last attempt
        if (attempt === this.retryOptions.maxRetries) {
          break;
        }

        // Don't retry if it's not a retryable error
        if (!this.shouldRetry(method, error)) {
          break;
        }

        // Calculate and apply delay
        const delay = this.calculateRetryDelay(attempt);
        this.logger?.debug('Retrying after delay', {
          method,
          endpoint,
          delayMs: delay,
          nextAttempt: attempt + 2,
        });

        await this.sleep(delay);
      }
    }

    // Process the final error
    if (axios.isAxiosError(lastError)) {
      if (lastError.code === 'ECONNABORTED') {
        throw new LanefulError('Request timed out');
      }
      if (lastError.code === 'ECONNREFUSED' || lastError.code === 'ENOTFOUND') {
        throw new LanefulError('Failed to connect to Laneful API');
      }
      // If it's an axios error but we got a response, process it
      if (lastError.response) {
        return this.processResponse(lastError.response);
      }
    }

    // Re-throw Laneful errors to preserve their type
    if (lastError instanceof LanefulError) {
      throw lastError;
    }

    throw new LanefulError(
      `Request failed after ${this.retryOptions.maxRetries + 1} attempts: ${lastError}`
    );
  }

  /**
   * Process HTTP response and handle errors.
   *
   * @param response - Axios response object
   * @returns Processed response data
   * @throws {LanefulAuthError} If authentication fails
   * @throws {LanefulAPIError} If the API returns an error
   */
  protected processResponse(response: AxiosResponse): Record<string, unknown> {
    const { status: statusCode, data } = response;

    // Parse response data
    let responseData: Record<string, unknown>;
    if (typeof data === 'string') {
      try {
        responseData = JSON.parse(data) as Record<string, unknown>;
      } catch {
        responseData = { message: data };
      }
    } else if (typeof data === 'object' && data !== null) {
      responseData = data as Record<string, unknown>;
    } else {
      responseData = { data };
    }

    // Handle authentication errors (401)
    if (statusCode === 401) {
      throw new LanefulAuthError('Invalid authentication token');
    }

    // Handle API errors (400 and other 4xx/5xx)
    if (statusCode >= 400) {
      // Most errors are {"error": "..."}; request-validation errors and unknown routes on the
      // organization API are {"message": "..."}; a failed lane creation has both, an error
      // code and a message.
      const text = (value: unknown): string | undefined =>
        typeof value === 'string' && value !== '' ? value : undefined;
      const error = text(responseData.error);
      const message = text(responseData.message);
      const errorMessage =
        error && message && error !== message
          ? `${error}: ${message}`
          : (error ?? message ?? `HTTP ${statusCode}`);
      throw new LanefulAPIError(errorMessage, statusCode, responseData);
    }

    return responseData;
  }

  /**
   * URL-encode a path segment (RFC 3986 unreserved: A-Z a-z 0-9 - . _ ~).
   */
  protected encodePath(value: string): string {
    return encodeURIComponent(value).replace(/[!'()*]/g, (char) => {
      return `%${char.charCodeAt(0).toString(16).toUpperCase()}`;
    });
  }

  /**
   * Convert query items to URLSearchParams so repeated keys are preserved.
   */
  protected toSearchParams(params: QueryItems): URLSearchParams {
    const search = new URLSearchParams();
    for (const [key, value] of params) {
      search.append(key, value);
    }
    return search;
  }
}
