/**
 * Additional settings for sending email.
 */
export interface MailSettings {
  /**
   * Key for duplicate send protection, 1 to 36 bytes. Laneful accepts a key once per
   * organization for one hour: a repeated request with the same key is answered with
   * status 'accepted' (and no message IDs) and sends nothing. The client generates a
   * random key for every send call when none is given, and reuses it on retries.
   */
  idempotencyKey?: string;
  /**
   * When enabled, the request is accepted without validating the emails or the API key,
   * and nothing is stored or sent.
   */
  sandboxMode?: boolean;
  /**
   * When enabled, the response includes messageIds, one per email in request order.
   * Every email must then have exactly one recipient across to, cc and bcc.
   */
  returnMessageIds?: boolean;
  /**
   * When enabled, every email in the request is sent even to recipients on the
   * suppression list (hard bounces and unsubscribes, global or from the email's
   * unsubscribe group). Use it only for mail the recipient must get regardless, such as
   * password resets or legal notices: it can hurt sender reputation, and sending
   * marketing mail to unsubscribed addresses can break anti-spam laws. The suppression
   * list itself doesn't change, and unsubscribe links and headers still follow
   * tracking.unsubscribes.
   */
  skipSuppressions?: boolean;
}

/**
 * Converts MailSettings to API request format.
 */
export function mailSettingsToApiFormat(
  settings: MailSettings
): Record<string, boolean | string> {
  const result: Record<string, boolean | string> = {};

  if (settings.idempotencyKey !== undefined) {
    result.idempotency_key = settings.idempotencyKey;
  }

  if (settings.sandboxMode !== undefined) {
    result.sandbox_mode = settings.sandboxMode;
  }

  if (settings.returnMessageIds !== undefined) {
    result.return_message_ids = settings.returnMessageIds;
  }

  if (settings.skipSuppressions !== undefined) {
    result.skip_suppressions = settings.skipSuppressions;
  }

  return result;
}
