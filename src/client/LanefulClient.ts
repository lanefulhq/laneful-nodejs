import { randomUUID } from 'crypto';
import {
  Email,
  MailSettings,
  SendEmailResponse,
  emailToApiFormat,
  mailSettingsToApiFormat,
  sendEmailResponseFromApi,
} from '../models/index.js';
import { LanefulValidationError } from '../exceptions/index.js';
import { BaseClient, LanefulClientOptions } from './BaseClient.js';

/**
 * Laneful client for sending email.
 *
 * Create it with your account's sending host
 * (https://your-endpoint.send.laneful.net) and a `send_only` or `full_access`
 * API key. Workspaces, domains, lanes and the other organization resources
 * are on {@link LanefulOrgClient}.
 *
 * @example
 * ```typescript
 * const client = new LanefulClient(
 *   'https://custom-endpoint.send.laneful.net',
 *   'your-auth-token'
 * );
 *
 * const email: Email = {
 *   from: { email: 'sender@example.com', name: 'Your Name' },
 *   to: [{ email: 'recipient@example.com', name: 'Recipient Name' }],
 *   subject: 'Hello from Laneful',
 *   textContent: 'This is a test email.',
 *   htmlContent: '<h1>This is a test email.</h1>',
 * };
 *
 * const response = await client.sendEmail(email);
 * console.log(`Email sent successfully: ${response.status}`);
 * ```
 */
export class LanefulClient extends BaseClient {
  /**
   * Initialize the sending client.
   *
   * @param baseUrl - Your account's sending host
   * @param authToken - A `send_only` or `full_access` API key
   * @param options - Additional configuration options
   */
  constructor(
    baseUrl: string,
    authToken: string,
    options: LanefulClientOptions = {}
  ) {
    super(baseUrl, authToken, options);
  }

  /**
   * Send a single email.
   *
   * @param email - Email object to send
   * @param settings - Optional mail settings for this request
   * @returns Promise resolving to {@link SendEmailResponse} with request status
   * @throws {LanefulAuthError} If authentication fails
   * @throws {LanefulAPIError} If the API returns an error
   */
  async sendEmail(
    email: Email,
    settings?: MailSettings
  ): Promise<SendEmailResponse> {
    return this.sendEmails([email], settings);
  }

  /**
   * Send multiple emails.
   *
   * Every call is sent with an idempotency key (`settings.idempotencyKey`, or a random
   * UUID when none is given), and retries reuse it, so a retried send is delivered once.
   *
   * @param emails - Array of Email objects to send
   * @param settings - Optional mail settings for this request
   * @returns Promise resolving to {@link SendEmailResponse} with request status
   * @throws {LanefulValidationError} If email list is empty or the idempotency key is invalid
   * @throws {LanefulAuthError} If authentication fails
   * @throws {LanefulAPIError} If the API returns an error
   */
  async sendEmails(
    emails: Email[],
    settings?: MailSettings
  ): Promise<SendEmailResponse> {
    this.validateEmailsList(emails);

    const idempotencyKey = settings?.idempotencyKey ?? randomUUID();
    this.validateIdempotencyKey(idempotencyKey);

    // Built once, so every retry in makeRequest sends the same idempotency key.
    const requestData: Record<string, unknown> = {
      emails: emails.map((email) => emailToApiFormat(email)),
      mail_settings: mailSettingsToApiFormat({ ...settings, idempotencyKey }),
    };

    const responseData = await this.makeRequest(
      'POST',
      '/email/send',
      requestData
    );

    const response = sendEmailResponseFromApi(responseData);

    this.logger?.info('Email send completed', {
      totalEmails: emails.length,
      status: response.status,
    });

    return response;
  }

  /**
   * Validate that emails list is not empty.
   *
   * @param emails - List of emails to validate
   * @throws {LanefulValidationError} If list is empty
   */
  private validateEmailsList(emails: Email[]): void {
    if (!Array.isArray(emails) || emails.length === 0) {
      throw new LanefulValidationError('Email list cannot be empty');
    }
  }

  /**
   * Validate an idempotency key against the API's 1 to 36 byte limit.
   *
   * @param key - Idempotency key to validate
   * @throws {LanefulValidationError} If the key is empty or longer than 36 bytes
   */
  private validateIdempotencyKey(key: string): void {
    const length = Buffer.byteLength(key, 'utf8');
    if (length < 1 || length > 36) {
      throw new LanefulValidationError(
        'idempotencyKey must contain between 1 and 36 bytes'
      );
    }
  }
}
