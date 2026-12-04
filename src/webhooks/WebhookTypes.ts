/**
 * Webhook event types.
 */
export enum WebhookEventType {
  REQUEST = 'request',
  DELIVERY = 'delivery',
  OPEN = 'open',
  CLICK = 'click',
  DROP = 'drop',
  SPAM_COMPLAINT = 'spam_complaint',
  UNSUBSCRIBE = 'unsubscribe',
  BOUNCE = 'bounce',
}

/**
 * Base webhook event interface with common fields.
 */
export interface BaseWebhookEvent {
  /** Unique event ID, unchanged when the same event is delivered again on retry. */
  id: string;
  email: string;
  event: WebhookEventType;
  lane_id: string;
  message_id: string;
  metadata: Record<string, unknown>;
  tag: string;
  timestamp: number;
  /** MX host of the recipient's domain, on events from the delivery pipeline. */
  mx_host?: string;
}

/**
 * Request event - Email send request accepted.
 */
export interface RequestEvent extends BaseWebhookEvent {
  event: WebhookEventType.REQUEST;
  mx_host: string;
}

/**
 * Delivery event - Email successfully delivered.
 */
export interface DeliveryEvent extends BaseWebhookEvent {
  event: WebhookEventType.DELIVERY;
  /**
   * Seconds from when Laneful accepted the email (or from its send_time, if scheduled)
   * until delivery, including time spent on retries.
   */
  queue_time_sec?: number;
  /** True when the email was delivered through a relay lane. */
  relay?: boolean;
}

/**
 * Open event - Email opened by recipient.
 */
export interface OpenEvent extends BaseWebhookEvent {
  event: WebhookEventType.OPEN;
  referer?: string;
  client_name?: string;
  client_os?: string;
  client_ip?: string;
  client_device?: string;
  /** True when the open looks automated (e.g. a security scanner or image proxy). */
  is_machine?: boolean;
}

/**
 * Click event - Link clicked in email.
 */
export interface ClickEvent extends BaseWebhookEvent {
  event: WebhookEventType.CLICK;
  url: string;
  referer?: string;
  client_name?: string;
  client_os?: string;
  client_ip?: string;
  client_device?: string;
  /** True when the click looks automated (e.g. a link scanner). */
  is_machine?: boolean;
}

/**
 * Drop event - Email dropped before sending.
 */
/**
 * Reasons Laneful gives for dropping an email. Other strings may be added later, so
 * handle unknown values.
 */
export enum DropReason {
  SUPPRESSED = 'suppressed',
  INVALID_X_LANEFUL_API_HEADER = 'invalid X-Laneful-API header',
  SMTP_LOOP = 'SMTP loop',
  UNKNOWN = 'unknown',
}

export interface DropEvent extends BaseWebhookEvent {
  event: WebhookEventType.DROP;
  /** One of DropReason, or a reason added after this SDK version. */
  reason: DropReason | string;
}

/**
 * Spam complaint event - Email marked as spam.
 */
export interface SpamComplaintEvent extends BaseWebhookEvent {
  event: WebhookEventType.SPAM_COMPLAINT;
  feedback_type: number;
  feedback_type_text: string;
  received_unix_timestamp: number;
}

/**
 * Unsubscribe event - Recipient unsubscribed.
 */
export interface UnsubscribeEvent extends BaseWebhookEvent {
  event: WebhookEventType.UNSUBSCRIBE;
  unsubscribe_group_id?: number;
}

/**
 * Bounce event - Email bounced back.
 */
export interface BounceEvent extends BaseWebhookEvent {
  event: WebhookEventType.BOUNCE;
  code: string;
  extended_code?: string;
  text: string;
  is_hard: boolean;
  /** True when the bounce was caused on the sending side (reputation, authentication or content). */
  deliverability_issue?: boolean;
  /** Bounce category, e.g. "Mailbox Unavailable". */
  classification?: string;
}

/**
 * Union type for all webhook events.
 */
export type WebhookEvent =
  | RequestEvent
  | DeliveryEvent
  | OpenEvent
  | ClickEvent
  | DropEvent
  | SpamComplaintEvent
  | UnsubscribeEvent
  | BounceEvent;

/**
 * Webhook payload can be either a single event or an array of events (batch mode).
 */
export type WebhookPayload = WebhookEvent | WebhookEvent[];

/**
 * Creates a WebhookEvent from webhook payload data.
 *
 * Every field in the payload is kept, including fields this SDK doesn't type yet, so new
 * fields Laneful sends reach handlers without an SDK update.
 */
export function createWebhookEvent(
  data: Record<string, unknown>
): WebhookEvent {
  const baseEvent: BaseWebhookEvent = {
    ...data,
    id: (data.id as string) ?? '',
    email: (data.email as string) ?? '',
    event: (data.event as WebhookEventType) ?? ('' as WebhookEventType),
    lane_id: (data.lane_id as string) ?? '',
    message_id: (data.message_id as string) ?? '',
    metadata: (data.metadata as Record<string, unknown>) ?? {},
    tag: (data.tag as string) ?? '',
    timestamp: (data.timestamp as number) ?? 0,
  };

  // Return event with specific type and additional fields
  switch (baseEvent.event) {
    case WebhookEventType.REQUEST:
      return {
        ...baseEvent,
        mx_host: (data.mx_host as string) ?? '',
      } as RequestEvent;

    case WebhookEventType.DELIVERY:
      return {
        ...baseEvent,
        queue_time_sec: data.queue_time_sec as number,
      } as DeliveryEvent;

    case WebhookEventType.OPEN:
      return {
        ...baseEvent,
        referer: data.referer as string,
        client_name: data.client_name as string,
        client_os: data.client_os as string,
        client_ip: data.client_ip as string,
        client_device: data.client_device as string,
      } as OpenEvent;

    case WebhookEventType.CLICK:
      return {
        ...baseEvent,
        url: (data.url as string) ?? '',
        referer: data.referer as string,
        client_name: data.client_name as string,
        client_os: data.client_os as string,
        client_ip: data.client_ip as string,
        client_device: data.client_device as string,
      } as ClickEvent;

    case WebhookEventType.DROP:
      return {
        ...baseEvent,
        reason: (data.reason as string) ?? '',
      } as DropEvent;

    case WebhookEventType.SPAM_COMPLAINT:
      return {
        ...baseEvent,
        feedback_type: (data.feedback_type as number) ?? 0,
        feedback_type_text: (data.feedback_type_text as string) ?? '',
        received_unix_timestamp: (data.received_unix_timestamp as number) ?? 0,
      } as SpamComplaintEvent;

    case WebhookEventType.UNSUBSCRIBE:
      return {
        ...baseEvent,
        unsubscribe_group_id: data.unsubscribe_group_id as number,
      } as UnsubscribeEvent;

    case WebhookEventType.BOUNCE:
      return {
        ...baseEvent,
        code: (data.code as string) ?? '',
        extended_code: data.extended_code as string,
        text: (data.text as string) ?? '',
        is_hard: (data.is_hard as boolean) ?? false,
        deliverability_issue: data.deliverability_issue as boolean,
      } as BounceEvent;

    default:
      return baseEvent as WebhookEvent;
  }
}

/**
 * Type for webhook event handler functions.
 */
export type WebhookEventHandler = (event: WebhookEvent) => void | Promise<void>;
