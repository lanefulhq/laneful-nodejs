/** Query string items (repeated keys supported). */
export type QueryItems = Array<[string, string]>;

function queryValue(key: string, value?: string | number | null): QueryItems {
  if (value === undefined || value === null || value === '') {
    return [];
  }
  return [[key, String(value)]];
}

function queryLimit(limit?: number): QueryItems {
  if (limit !== undefined && limit > 0) {
    return [['limit', String(limit)]];
  }
  return [];
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : {};
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : value == null ? '' : String(value);
}

function asNumber(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function asBoolean(value: unknown): boolean {
  return value === true;
}

function asArray(value: unknown): Array<Record<string, unknown>> {
  return Array.isArray(value) ? value.map(asRecord) : [];
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.map(asString) : [];
}

function nextCursor(data: Record<string, unknown>): { nextCursor?: string } {
  const cursor = data.next_cursor ?? asRecord(data.pagination).next_cursor;
  return typeof cursor === 'string' ? { nextCursor: cursor } : {};
}

function queryWorkspaceIds(ids?: number[]): QueryItems {
  return (ids ?? []).map((id): [string, string] => [
    'workspace_ids',
    String(id),
  ]);
}

function queryPage(params: { cursor?: string; limit?: number }): QueryItems {
  return [...queryValue('cursor', params.cursor), ...queryLimit(params.limit)];
}

export interface UnsubscribeGroup {
  unsubscribeGroupId: number;
  name: string;
  createdAt: number;
}

export function unsubscribeGroupFromApi(
  data: Record<string, unknown>
): UnsubscribeGroup {
  return {
    unsubscribeGroupId: asNumber(data.unsubscribe_group_id),
    name: asString(data.name),
    createdAt: asNumber(data.created_at),
  };
}

export function parseUnsubscribeGroup(
  data: Record<string, unknown>
): UnsubscribeGroup {
  const payload = data.unsubscribe_group;
  if (payload && typeof payload === 'object') {
    return unsubscribeGroupFromApi(payload as Record<string, unknown>);
  }
  return unsubscribeGroupFromApi(data);
}

export interface ListUnsubscribeGroupsResponse {
  unsubscribeGroups: UnsubscribeGroup[];
  nextCursor?: string;
}

export function listUnsubscribeGroupsResponseFromApi(
  data: Record<string, unknown>
): ListUnsubscribeGroupsResponse {
  const groups = Array.isArray(data.unsubscribe_groups)
    ? data.unsubscribe_groups.map((item) =>
        unsubscribeGroupFromApi(asRecord(item))
      )
    : [];
  const response: ListUnsubscribeGroupsResponse = {
    unsubscribeGroups: groups,
  };
  if (typeof data.next_cursor === 'string') {
    response.nextCursor = data.next_cursor;
  }
  return response;
}

export interface ListUnsubscribeGroupsParams {
  cursor?: string;
  limit?: number;
  search?: string;
}

export function listUnsubscribeGroupsParamsToQuery(
  params: ListUnsubscribeGroupsParams
): QueryItems {
  return [
    ...queryValue('cursor', params.cursor),
    ...queryLimit(params.limit),
    ...queryValue('search', params.search),
  ];
}

export interface Domain {
  domain: string;
  tracking: string;
  returnPath: string;
  verified: boolean;
  trackingVerified: boolean;
  returnPathVerified: boolean;
  dkim1Verified: boolean;
  dkim2Verified: boolean;
  dmarcVerified: boolean;
  requireTls: boolean;
  emailTrackId: string;
  /**
   * The DNS records to publish for this domain, with whether each one passed the last
   * verification. Names and CNAME values are fully qualified and end with a dot.
   */
  dnsRecords: DnsRecord[];
}

/** What a domain DNS record is for. */
export type DnsRecordPurpose =
  | 'return_path'
  | 'dkim1'
  | 'dkim2'
  | 'dmarc'
  | 'tracking';

/** Result of a DNS record check, returned by verifyDomain. */
export type DnsRecordStatus =
  | 'verified'
  | 'missing'
  | 'invalid'
  | 'multiple_records';

export interface DnsRecord {
  purpose: DnsRecordPurpose;
  /** DNS record type to publish: 'CNAME' or 'TXT'. */
  type: 'CNAME' | 'TXT';
  /** Fully qualified record name. */
  name: string;
  /**
   * Record value. For 'dmarc' it is a suggested record: if the domain already has one,
   * keep it (only one may exist).
   */
  value: string;
  /** Whether the record is needed for the domain to be verified (only 'tracking' isn't). */
  required: boolean;
  /** Whether the record passed the last verification. */
  verified: boolean;
  /** Result of this check; returned only by verifyDomain. */
  status?: DnsRecordStatus;
  /** 'dmarc' only, from verifyDomain: whether the record's rua sends reports to Laneful. */
  reportsToLaneful?: boolean;
}

export function dnsRecordFromApi(data: Record<string, unknown>): DnsRecord {
  const record: DnsRecord = {
    purpose: asString(data.purpose) as DnsRecordPurpose,
    type: asString(data.type) as DnsRecord['type'],
    name: asString(data.name),
    value: asString(data.value),
    required: asBoolean(data.required),
    verified: asBoolean(data.verified),
  };
  if (typeof data.status === 'string') {
    record.status = data.status as DnsRecordStatus;
  }
  if (typeof data.reports_to_laneful === 'boolean') {
    record.reportsToLaneful = data.reports_to_laneful;
  }
  return record;
}

export function domainFromApi(data: Record<string, unknown>): Domain {
  const payload =
    data.domain && typeof data.domain === 'object'
      ? (data.domain as Record<string, unknown>)
      : data;
  return {
    domain: asString(payload.domain),
    tracking: asString(payload.tracking),
    returnPath: asString(payload.return_path),
    verified: asBoolean(payload.verified),
    trackingVerified: asBoolean(payload.tracking_verified),
    returnPathVerified: asBoolean(payload.return_path_verified),
    dkim1Verified: asBoolean(payload.dkim1_verified),
    dkim2Verified: asBoolean(payload.dkim2_verified),
    dmarcVerified: asBoolean(payload.dmarc_verified),
    requireTls: asBoolean(payload.require_tls),
    emailTrackId: asString(payload.email_track_id),
    dnsRecords: asArray(payload.dns_records).map(dnsRecordFromApi),
  };
}

export interface ListDomainsResponse {
  domains: Domain[];
  nextCursor?: string;
}

export function listDomainsResponseFromApi(
  data: Record<string, unknown>
): ListDomainsResponse {
  const pagination = asRecord(data.pagination);
  const response: ListDomainsResponse = {
    domains: Array.isArray(data.domains)
      ? data.domains.map((item) => domainFromApi(asRecord(item)))
      : [],
  };
  if (typeof pagination.next_cursor === 'string') {
    response.nextCursor = pagination.next_cursor;
  }
  return response;
}

export interface ListDomainsParams {
  cursor?: string;
  limit?: number;
  filterDomain?: string;
}

export function listDomainsParamsToQuery(
  params: ListDomainsParams
): QueryItems {
  return [
    ...queryValue('cursor', params.cursor),
    ...queryLimit(params.limit),
    ...queryValue('filter[domain]', params.filterDomain),
  ];
}

export interface CreateDomainRequest {
  domain: string;
  tracking: string;
  returnPath: string;
  requireTls?: boolean;
  emailTrackId?: string;
}

export function createDomainRequestToApi(
  request: CreateDomainRequest
): Record<string, unknown> {
  const result: Record<string, unknown> = {
    domain: request.domain,
    tracking: request.tracking,
    return_path: request.returnPath,
  };
  if (request.requireTls !== undefined) {
    result.require_tls = request.requireTls;
  }
  if (request.emailTrackId) {
    result.email_track_id = request.emailTrackId;
  }
  return result;
}

/**
 * Update a domain's email track.
 * Omit emailTrackId to leave it unchanged, pass "" to clear it, or a UUID to set it.
 */
export interface UpdateDomainRequest {
  emailTrackId?: string;
}

export function updateDomainRequestToApi(
  request: UpdateDomainRequest
): Record<string, unknown> {
  if (request.emailTrackId === undefined) {
    return {};
  }
  return { email_track_id: request.emailTrackId };
}

export interface SuccessResponse {
  message: string;
}

export function successResponseFromApi(
  data: Record<string, unknown>
): SuccessResponse {
  return { message: asString(data.message) };
}

export interface DomainSpamRatioRadar {
  workspaceId: number;
  domain: string;
  esp: string;
  spamRatio: number;
  date: string;
}

export function domainSpamRatioRadarFromApi(
  data: Record<string, unknown>
): DomainSpamRatioRadar {
  return {
    workspaceId: asNumber(data.workspace_id),
    domain: asString(data.domain),
    esp: asString(data.esp),
    spamRatio: asNumber(data.spam_ratio),
    date: asString(data.date),
  };
}

export interface ListDomainSpamRatioRadarResponse {
  radar: DomainSpamRatioRadar[];
  nextCursor?: string;
}

export function listDomainSpamRatioRadarResponseFromApi(
  data: Record<string, unknown>
): ListDomainSpamRatioRadarResponse {
  const response: ListDomainSpamRatioRadarResponse = {
    radar: Array.isArray(data.radar)
      ? data.radar.map((item) => domainSpamRatioRadarFromApi(asRecord(item)))
      : [],
  };
  if (typeof data.next_cursor === 'string') {
    response.nextCursor = data.next_cursor;
  }
  return response;
}

export interface ListDomainSpamRatioRadarParams {
  workspaceIds?: number[];
  domain?: string;
  startDate?: string;
  endDate?: string;
  cursor?: string;
  limit?: number;
}

export function listDomainSpamRatioRadarParamsToQuery(
  params: ListDomainSpamRatioRadarParams
): QueryItems {
  return [
    ...(params.workspaceIds ?? []).map((id): [string, string] => [
      'workspace_ids',
      String(id),
    ]),
    ...queryValue('domain', params.domain),
    ...queryValue('start_date', params.startDate),
    ...queryValue('end_date', params.endDate),
    ...queryValue('cursor', params.cursor),
    ...queryLimit(params.limit),
  ];
}

export interface GooglePostmasterSpamReport {
  workspaceId: number;
  domain: string;
  date: string;
  spamRatio: number;
}

export function googlePostmasterSpamReportFromApi(
  data: Record<string, unknown>
): GooglePostmasterSpamReport {
  return {
    workspaceId: asNumber(data.workspace_id),
    domain: asString(data.domain),
    date: asString(data.date),
    spamRatio: asNumber(data.spam_ratio),
  };
}

export interface ListGooglePostmasterSpamReportsResponse {
  spamReports: GooglePostmasterSpamReport[];
  nextCursor?: string;
}

export function listGooglePostmasterSpamReportsResponseFromApi(
  data: Record<string, unknown>
): ListGooglePostmasterSpamReportsResponse {
  const response: ListGooglePostmasterSpamReportsResponse = {
    spamReports: Array.isArray(data.spam_reports)
      ? data.spam_reports.map((item) =>
          googlePostmasterSpamReportFromApi(asRecord(item))
        )
      : [],
  };
  if (typeof data.next_cursor === 'string') {
    response.nextCursor = data.next_cursor;
  }
  return response;
}

export interface ListGooglePostmasterSpamReportsParams {
  workspaceIds?: number[];
  domain?: string;
  startDate?: string;
  endDate?: string;
  cursor?: string;
  limit?: number;
}

export function listGooglePostmasterSpamReportsParamsToQuery(
  params: ListGooglePostmasterSpamReportsParams
): QueryItems {
  return [
    ...(params.workspaceIds ?? []).map((id): [string, string] => [
      'workspace_ids',
      String(id),
    ]),
    ...queryValue('domain', params.domain),
    ...queryValue('start_date', params.startDate),
    ...queryValue('end_date', params.endDate),
    ...queryValue('cursor', params.cursor),
    ...queryLimit(params.limit),
  ];
}

export const SNDS_FILTER_UNKNOWN = '';
export const SNDS_FILTER_GREEN = 'GREEN';
export const SNDS_FILTER_YELLOW = 'YELLOW';
export const SNDS_FILTER_RED = 'RED';

export interface SndsReport {
  ip: string;
  date: string;
  rcptCommands: number;
  dataCommands: number;
  messageRecipients: number;
  filterResult: string;
  complaintRate: number;
  trapHits: number;
}

export function sndsReportFromApi(data: Record<string, unknown>): SndsReport {
  return {
    ip: asString(data.ip),
    date: asString(data.date),
    rcptCommands: asNumber(data.rcpt_commands),
    dataCommands: asNumber(data.data_commands),
    messageRecipients: asNumber(data.message_recipients),
    filterResult: asString(data.filter_result) || SNDS_FILTER_UNKNOWN,
    complaintRate: asNumber(data.complaint_rate),
    trapHits: asNumber(data.trap_hits),
  };
}

export interface ListSndsReportsResponse {
  sndsReports: SndsReport[];
  nextCursor?: string;
}

export function listSndsReportsResponseFromApi(
  data: Record<string, unknown>
): ListSndsReportsResponse {
  const response: ListSndsReportsResponse = {
    sndsReports: Array.isArray(data.snds_reports)
      ? data.snds_reports.map((item) => sndsReportFromApi(asRecord(item)))
      : [],
  };
  if (typeof data.next_cursor === 'string') {
    response.nextCursor = data.next_cursor;
  }
  return response;
}

export interface ListSndsReportsParams {
  ip?: string;
  startDate?: string;
  endDate?: string;
  cursor?: string;
  limit?: number;
}

export function listSndsReportsParamsToQuery(
  params: ListSndsReportsParams
): QueryItems {
  return [
    ...queryValue('ip', params.ip),
    ...queryValue('start_date', params.startDate),
    ...queryValue('end_date', params.endDate),
    ...queryValue('cursor', params.cursor),
    ...queryLimit(params.limit),
  ];
}

// ---------------------------------------------------------------------------
// Workspaces
// ---------------------------------------------------------------------------

export interface Workspace {
  workspaceId: number;
  name: string;
}

export function workspaceFromApi(data: Record<string, unknown>): Workspace {
  return {
    workspaceId: asNumber(data.workspace_id),
    name: asString(data.name),
  };
}

export interface ListWorkspacesParams {
  cursor?: string;
  /** Maximum number of workspaces to return (default 50, max 1000). */
  limit?: number;
  /** Filter workspaces by name (the filter[name] query parameter). */
  filterName?: string;
}

export function listWorkspacesParamsToQuery(
  params: ListWorkspacesParams
): QueryItems {
  return [
    ...queryPage(params),
    ...queryValue('filter[name]', params.filterName),
  ];
}

export interface ListWorkspacesResponse {
  workspaces: Workspace[];
  nextCursor?: string;
}

export function listWorkspacesResponseFromApi(
  data: Record<string, unknown>
): ListWorkspacesResponse {
  return {
    workspaces: asArray(data.workspaces).map(workspaceFromApi),
    ...nextCursor(data),
  };
}

// ---------------------------------------------------------------------------
// Lanes and tracks
// ---------------------------------------------------------------------------

export interface Lane {
  laneId: string;
  organizationId: number;
  createdAt: number;
  title: string;
  /** Set for IP lanes: the IP assigned by Laneful. */
  ipLane?: { ip: string };
  /** Set for relay lanes. The password is never returned. */
  relayLane?: {
    hostname: string;
    username: string;
    port: number;
    useTls: boolean;
  };
}

export function laneFromApi(data: Record<string, unknown>): Lane {
  const lane: Lane = {
    laneId: asString(data.lane_id),
    organizationId: asNumber(data.organization_id),
    createdAt: asNumber(data.created_at),
    title: asString(data.title),
  };
  if (data.ip_lane && typeof data.ip_lane === 'object') {
    lane.ipLane = { ip: asString(asRecord(data.ip_lane).ip) };
  }
  if (data.relay_lane && typeof data.relay_lane === 'object') {
    const relay = asRecord(data.relay_lane);
    lane.relayLane = {
      hostname: asString(relay.hostname),
      username: asString(relay.username),
      port: asNumber(relay.port),
      useTls: asBoolean(relay.use_tls),
    };
  }
  return lane;
}

/**
 * Creates an IP lane (`ipLane: {}`; the IP is assigned automatically) or a relay lane
 * (`relayLane` with SMTP credentials). Set exactly one.
 */
export interface CreateLaneRequest {
  title: string;
  ipLane?: Record<string, never>;
  relayLane?: {
    hostname: string;
    username: string;
    password: string;
    port: number;
    /**
     * true: TLS from the start of the connection (implicit TLS, usually port 465).
     * false (the default): plain connection upgraded with STARTTLS (usually port 587).
     */
    useTls?: boolean;
  };
}

export function createLaneRequestToApi(
  request: CreateLaneRequest
): Record<string, unknown> {
  const result: Record<string, unknown> = { title: request.title };
  if (request.ipLane) {
    result.ip_lane = {};
  }
  if (request.relayLane) {
    const { useTls, ...relay } = request.relayLane;
    result.relay_lane = {
      ...relay,
      ...(useTls !== undefined ? { use_tls: useTls } : {}),
    };
  }
  return result;
}

export interface ListLanesParams {
  /** Filter by lane type. Ignored by listTrackLanes. */
  type?: 'ip' | 'relay';
  cursor?: string;
  /** Maximum number of lanes to return (max 100). */
  limit?: number;
}

export function listLanesParamsToQuery(params: ListLanesParams): QueryItems {
  return [...queryValue('type', params.type), ...queryPage(params)];
}

export interface ListLanesResponse {
  lanes: Lane[];
  nextCursor?: string;
}

export function listLanesResponseFromApi(
  data: Record<string, unknown>
): ListLanesResponse {
  return { lanes: asArray(data.lanes).map(laneFromApi), ...nextCursor(data) };
}

export interface Track {
  trackId: string;
  title: string;
  /** Track type; currently always 'email'. */
  type: string;
  tags: string[];
  /** Most emails the track's IP lanes may send per hour. */
  hourlyLimit: number;
  createdAt: number;
}

export function trackFromApi(data: Record<string, unknown>): Track {
  const payload =
    data.track && typeof data.track === 'object' ? asRecord(data.track) : data;
  return {
    trackId: asString(payload.track_id),
    title: asString(payload.title),
    type: asString(payload.type),
    tags: asStringArray(payload.tags),
    hourlyLimit: asNumber(payload.hourly_limit),
    createdAt: asNumber(payload.created_at),
  };
}

export interface CreateTrackRequest {
  title: string;
  /** Defaults to 'email'. */
  type?: 'email';
  tags?: string[];
  laneIds?: string[];
}

export function createTrackRequestToApi(
  request: CreateTrackRequest
): Record<string, unknown> {
  return {
    title: request.title,
    ...(request.type !== undefined ? { type: request.type } : {}),
    ...(request.tags !== undefined ? { tags: request.tags } : {}),
    ...(request.laneIds !== undefined ? { lane_ids: request.laneIds } : {}),
  };
}

/** Changes a track; omitted fields are unchanged. `tags` replaces the tags. */
export interface UpdateTrackRequest {
  title?: string;
  addLaneIds?: string[];
  removeLaneIds?: string[];
  tags?: string[];
}

export function updateTrackRequestToApi(
  request: UpdateTrackRequest
): Record<string, unknown> {
  return {
    ...(request.title !== undefined ? { title: request.title } : {}),
    ...(request.addLaneIds !== undefined
      ? { add_lane_ids: request.addLaneIds }
      : {}),
    ...(request.removeLaneIds !== undefined
      ? { remove_lane_ids: request.removeLaneIds }
      : {}),
    ...(request.tags !== undefined ? { tags: request.tags } : {}),
  };
}

export interface ListTracksResponse {
  tracks: Track[];
  nextCursor?: string;
}

export function listTracksResponseFromApi(
  data: Record<string, unknown>
): ListTracksResponse {
  return {
    tracks: asArray(data.tracks).map(trackFromApi),
    ...nextCursor(data),
  };
}

// ---------------------------------------------------------------------------
// Email usage and stats
// ---------------------------------------------------------------------------

/**
 * Filters for getEmailUsage and getEmailStats. By default all workspaces are counted
 * from the first day of the current UTC month through today, per day. The range can
 * span at most 90 days per day and 365 days per month.
 */
export interface TimeSeriesParams {
  /** Count only these workspaces (at most 100). */
  workspaceIds?: number[];
  /** First UTC day counted, YYYY-MM-DD. */
  startDate?: string;
  /** Last UTC day counted, YYYY-MM-DD. */
  endDate?: string;
  granularity?: 'day' | 'month';
}

export function timeSeriesParamsToQuery(params: TimeSeriesParams): QueryItems {
  return [
    ...queryWorkspaceIds(params.workspaceIds),
    ...queryValue('start_date', params.startDate),
    ...queryValue('end_date', params.endDate),
    ...queryValue('granularity', params.granularity),
  ];
}

export interface EmailUsageEntry {
  startDate: string;
  endDate: string;
  sent: number;
}

/** Emails sent over a range. `usage` has one entry per day or month, oldest first. */
export interface EmailUsage {
  startDate: string;
  endDate: string;
  granularity: 'day' | 'month';
  total: { sent: number };
  usage: EmailUsageEntry[];
}

export function emailUsageFromApi(data: Record<string, unknown>): EmailUsage {
  return {
    startDate: asString(data.start_date),
    endDate: asString(data.end_date),
    granularity: asString(data.granularity) as EmailUsage['granularity'],
    total: { sent: asNumber(asRecord(data.total).sent) },
    usage: asArray(data.usage).map((entry) => ({
      startDate: asString(entry.start_date),
      endDate: asString(entry.end_date),
      sent: asNumber(entry.sent),
    })),
  };
}

/**
 * Email event counts. Events are counted on the UTC day they happened, so `delivered`
 * can exceed `sent` for an entry.
 */
export interface EmailStatsCounts {
  sent: number;
  delivered: number;
  hardBounces: number;
  softBounces: number;
  drops: number;
  spamComplaints: number;
  unsubscribes: number;
  opens: number;
  clicks: number;
}

export interface EmailStatsEntry extends EmailStatsCounts {
  startDate: string;
  endDate: string;
}

/** Email events over a range. `stats` has one entry per day or month, oldest first. */
export interface EmailStats {
  startDate: string;
  endDate: string;
  granularity: 'day' | 'month';
  total: EmailStatsCounts;
  stats: EmailStatsEntry[];
}

function emailStatsCountsFromApi(
  data: Record<string, unknown>
): EmailStatsCounts {
  return {
    sent: asNumber(data.sent),
    delivered: asNumber(data.delivered),
    hardBounces: asNumber(data.hard_bounces),
    softBounces: asNumber(data.soft_bounces),
    drops: asNumber(data.drops),
    spamComplaints: asNumber(data.spam_complaints),
    unsubscribes: asNumber(data.unsubscribes),
    opens: asNumber(data.opens),
    clicks: asNumber(data.clicks),
  };
}

export function emailStatsFromApi(data: Record<string, unknown>): EmailStats {
  return {
    startDate: asString(data.start_date),
    endDate: asString(data.end_date),
    granularity: asString(data.granularity) as EmailStats['granularity'],
    total: emailStatsCountsFromApi(asRecord(data.total)),
    stats: asArray(data.stats).map((entry) => ({
      startDate: asString(entry.start_date),
      endDate: asString(entry.end_date),
      ...emailStatsCountsFromApi(entry),
    })),
  };
}

// ---------------------------------------------------------------------------
// Webhook configurations (Organization API)
// ---------------------------------------------------------------------------

/** Payload format of webhook deliveries. */
export type WebhookTransformationType = 'laneful' | 'mailgun' | 'sendgrid';

export interface WebhookConfig {
  webhookId: number;
  workspaceId: number;
  webhookUrl: string;
  /** Subscribed event types; empty means all events. */
  eventTypes: string[];
  batchMode: boolean;
  transformationType: WebhookTransformationType;
  createdAt: number;
}

export function webhookConfigFromApi(
  data: Record<string, unknown>
): WebhookConfig {
  const payload =
    data.webhook && typeof data.webhook === 'object'
      ? asRecord(data.webhook)
      : data;
  return {
    webhookId: asNumber(payload.webhook_id),
    workspaceId: asNumber(payload.workspace_id),
    webhookUrl: asString(payload.webhook_url),
    eventTypes: asStringArray(payload.event_types),
    batchMode: asBoolean(payload.batch_mode),
    transformationType: asString(
      payload.transformation_type
    ) as WebhookTransformationType,
    createdAt: asNumber(payload.created_at),
  };
}

/**
 * Creates or replaces a webhook. `webhookUrl` must use https:// and be publicly
 * reachable. `eventTypes` may hold 'request', 'delivery', 'open', 'click', 'drop',
 * 'spam_complaint', 'unsubscribe' and 'bounce' (empty subscribes to all events).
 *
 * updateWebhook replaces the whole configuration: omitted `batchMode` and
 * `transformationType` reset to false and 'laneful', so send them to keep other values.
 */
export interface WebhookConfigRequest {
  webhookUrl: string;
  eventTypes: string[];
  batchMode?: boolean;
  transformationType?: WebhookTransformationType;
}

export function webhookConfigRequestToApi(
  request: WebhookConfigRequest
): Record<string, unknown> {
  return {
    webhook_url: request.webhookUrl,
    event_types: request.eventTypes,
    ...(request.batchMode !== undefined
      ? { batch_mode: request.batchMode }
      : {}),
    ...(request.transformationType !== undefined
      ? { transformation_type: request.transformationType }
      : {}),
  };
}

/** A new webhook and its signing secret, which only createWebhook and getWebhookSecret return. */
export interface CreateWebhookResponse {
  webhook: WebhookConfig;
  signingSecret: string;
}

export function createWebhookResponseFromApi(
  data: Record<string, unknown>
): CreateWebhookResponse {
  return {
    webhook: webhookConfigFromApi(asRecord(data.webhook)),
    signingSecret: asString(data.signing_secret),
  };
}

// ---------------------------------------------------------------------------
// Bounces and unsubscribes
// ---------------------------------------------------------------------------

export interface Bounce {
  email: string;
  /** SMTP response code, or 'spam-complaint' for a spam complaint. */
  code: string;
  extendedCode: string;
  text: string;
  /** Permanent failure. Only hard bounces suppress sends. */
  isHard: boolean;
  /** Caused on the sending side (reputation, authentication or content). */
  deliverabilityIssue: boolean;
  createdAt: number;
  profileId?: number;
}

export function bounceFromApi(data: Record<string, unknown>): Bounce {
  return {
    email: asString(data.email),
    code: asString(data.code),
    extendedCode: asString(data.extended_code),
    text: asString(data.text),
    isHard: asBoolean(data.is_hard),
    deliverabilityIssue: asBoolean(data.deliverability_issue),
    createdAt: asNumber(data.created_at),
    ...(typeof data.profile_id === 'number'
      ? { profileId: data.profile_id }
      : {}),
  };
}

export interface ListBouncesParams {
  cursor?: string;
  /** Maximum number of bounces to return (default 50, max 1000). */
  limit?: number;
  /** Filter by address. */
  email?: string;
}

export function listBouncesParamsToQuery(
  params: ListBouncesParams
): QueryItems {
  return [...queryPage(params), ...queryValue('email', params.email)];
}

export interface ListBouncesResponse {
  bounces: Bounce[];
  nextCursor?: string;
}

export function listBouncesResponseFromApi(
  data: Record<string, unknown>
): ListBouncesResponse {
  return {
    bounces: asArray(data.bounces).map(bounceFromApi),
    ...nextCursor(data),
  };
}

export interface Unsubscribe {
  email: string;
  /** Groups the address unsubscribed from. */
  unsubscribeGroups: UnsubscribeGroup[];
  createdAt: number;
}

export interface ListUnsubscribesParams {
  cursor?: string;
  /** Maximum number of unsubscribes to return (default 50, max 1000). */
  limit?: number;
  unsubscribeGroupId?: number;
}

export function listUnsubscribesParamsToQuery(
  params: ListUnsubscribesParams
): QueryItems {
  return [
    ...queryPage(params),
    ...queryValue('unsubscribe_group_id', params.unsubscribeGroupId),
  ];
}

export interface ListUnsubscribesResponse {
  unsubscribes: Unsubscribe[];
  nextCursor?: string;
}

export function listUnsubscribesResponseFromApi(
  data: Record<string, unknown>
): ListUnsubscribesResponse {
  return {
    unsubscribes: asArray(data.unsubscribes).map((item) => ({
      email: asString(item.email),
      unsubscribeGroups: asArray(item.unsubscribe_groups).map(
        unsubscribeGroupFromApi
      ),
      createdAt: asNumber(item.created_at),
    })),
    ...nextCursor(data),
  };
}

// ---------------------------------------------------------------------------
// API keys
// ---------------------------------------------------------------------------

/** A workspace API key, used to send email for that workspace. */
export interface ApiKey {
  apiKeyId: string;
  workspaceId: number;
  name: string;
  /** Track email sent with the key goes through (a domain's emailTrackId overrides it). */
  trackId: string;
  /** IPv4 addresses or CIDR ranges allowed to use the key; empty means any IP. */
  allowedIps: string[];
  createdAt: number;
  /** The secret key, returned only by createApiKey. */
  key?: string;
}

export function apiKeyFromApi(data: Record<string, unknown>): ApiKey {
  const payload =
    data.api_key && typeof data.api_key === 'object'
      ? asRecord(data.api_key)
      : data;
  return {
    apiKeyId: asString(payload.api_key_id),
    workspaceId: asNumber(payload.workspace_id),
    name: asString(payload.name),
    trackId: asString(payload.track_id),
    allowedIps: asStringArray(payload.allowed_ips),
    createdAt: asNumber(payload.created_at),
    ...(typeof payload.key === 'string' ? { key: payload.key } : {}),
  };
}

export interface CreateApiKeyRequest {
  name: string;
  trackId: string;
  allowedIps?: string[];
}

/** Changes an API key; omitted fields are unchanged. An empty allowedIps allows any IP. */
export interface UpdateApiKeyRequest {
  name?: string;
  trackId?: string;
  allowedIps?: string[];
}

export function apiKeyRequestToApi(
  request: CreateApiKeyRequest | UpdateApiKeyRequest
): Record<string, unknown> {
  return {
    ...(request.name !== undefined ? { name: request.name } : {}),
    ...(request.trackId !== undefined ? { track_id: request.trackId } : {}),
    ...(request.allowedIps !== undefined
      ? { allowed_ips: request.allowedIps }
      : {}),
  };
}

// ---------------------------------------------------------------------------
// More analytics
// ---------------------------------------------------------------------------

export type HealthBand = 'critical' | 'watch' | 'healthy' | 'nodata';

export interface DomainFleetReason {
  /**
   * Signal the evidence came from: 'outlook_snds', 'postmaster_spam', 'event_spam',
   * 'soft_bounce_warning', 'bounce_critical', 'hard_bounce', 'dmarc_auth' or 'dmarc_policy'.
   */
  source: string;
  /** Band this evidence on its own argues for. */
  band: HealthBand;
  /** UTC day observed, YYYY-MM-DD. */
  day: string;
  value: string;
  detail: string;
  metric?: string;
}

export interface DomainFleetEntry {
  domain: string;
  /** Null when the domain could not be resolved to a workspace. */
  workspaceId: number | null;
  /** Messages sent from the domain over the whole window. */
  volume: number;
  /** Worst band the domain reached on any day of the window. */
  health: HealthBand;
  /** One band per day of the window, oldest first. */
  dailyBands: HealthBand[];
  /** Evidence, worst band first, then most recent day first. */
  reasons: DomainFleetReason[];
  /** Fewer than 100 messages per day: the bands rest on thin data. */
  lowVolume: boolean;
  /** Earliest day already in the current band; null when healthy or nodata. */
  firstInBandAt: string | null;
  /** When the radar was computed (ISO 8601). */
  computedAt: string;
}

export function domainFleetEntryFromApi(
  data: Record<string, unknown>
): DomainFleetEntry {
  return {
    domain: asString(data.domain),
    workspaceId:
      typeof data.workspace_id === 'number' ? data.workspace_id : null,
    volume: asNumber(data.volume),
    health: asString(data.health) as HealthBand,
    dailyBands: asStringArray(data.daily_bands) as HealthBand[],
    reasons: asArray(data.reasons).map((r) => ({
      source: asString(r.source),
      band: asString(r.band) as HealthBand,
      day: asString(r.day),
      value: asString(r.value),
      detail: asString(r.detail),
      ...(typeof r.metric === 'string' ? { metric: r.metric } : {}),
    })),
    lowVolume: asBoolean(data.low_volume),
    firstInBandAt:
      typeof data.first_in_band_at === 'string' ? data.first_in_band_at : null,
    computedAt: asString(data.computed_at),
  };
}

export interface ListDomainFleetRadarParams {
  /** Window length in UTC days ending today (default 3, max 7). */
  days?: number;
  cursor?: string;
  /** Maximum number of results to return (default 50, max 200). */
  limit?: number;
}

export function listDomainFleetRadarParamsToQuery(
  params: ListDomainFleetRadarParams
): QueryItems {
  return [...queryValue('days', params.days), ...queryPage(params)];
}

export interface ListDomainFleetRadarResponse {
  /** Worst band first, then highest volume first. */
  domains: DomainFleetEntry[];
  nextCursor?: string;
}

export function listDomainFleetRadarResponseFromApi(
  data: Record<string, unknown>
): ListDomainFleetRadarResponse {
  return {
    domains: asArray(data.domains).map(domainFleetEntryFromApi),
    ...nextCursor(data),
  };
}

/** Mail currently queued for delivery. */
export interface QueueDepth {
  /** False when queue depth isn't enabled (enterprise only); tracks is then empty. */
  enabled: boolean;
  /** False when some queued mail couldn't be counted; counts are then a lower bound. */
  complete: boolean;
  /**
   * Keyed by track ID. `isp` is keyed by mailbox provider ('Gmail', 'Outlook', ...,
   * 'Other'). Only tracks and providers with queued mail appear.
   */
  tracks: Record<string, { total: number; isp: Record<string, number> }>;
}

export function queueDepthFromApi(data: Record<string, unknown>): QueueDepth {
  const tracks: QueueDepth['tracks'] = {};
  for (const [trackId, value] of Object.entries(asRecord(data.tracks))) {
    const track = asRecord(value);
    const isp: Record<string, number> = {};
    for (const [provider, count] of Object.entries(asRecord(track.isp))) {
      isp[provider] = asNumber(count);
    }
    tracks[trackId] = { total: asNumber(track.total), isp };
  }
  return {
    enabled: asBoolean(data.enabled),
    complete: asBoolean(data.complete),
    tracks,
  };
}

export interface GooglePostmasterParams {
  workspaceIds?: number[];
  domain?: string;
  /** YYYY-MM-DD */
  startDate?: string;
  /** YYYY-MM-DD */
  endDate?: string;
  cursor?: string;
  /** Maximum number of results to return (default 50, max 200). */
  limit?: number;
}

export function googlePostmasterParamsToQuery(
  params: GooglePostmasterParams & { latestOnly?: boolean }
): QueryItems {
  return [
    ...queryWorkspaceIds(params.workspaceIds),
    ...queryValue('domain', params.domain),
    ...queryValue('start_date', params.startDate),
    ...queryValue('end_date', params.endDate),
    ...queryPage(params),
    ...(params.latestOnly ? ([['latest_only', 'true']] as QueryItems) : []),
  ];
}

/** Daily Google Postmaster Tools stats for a domain. Rates are percentages (0.05 = 0.05%). */
export interface GooglePostmasterDomainStats {
  workspaceId: number;
  domain: string;
  date: string;
  spamRate: number;
  deliveryErrorRate: number;
  rejectLowIpReputationRate: number;
  rejectLowDomainReputationRate: number;
  rejectIpInRblsRate: number;
  rejectSpammyContentRate: number;
  rejectBadPtrRecordRate: number;
  rejectBadAttachmentRate: number;
  rejectStampPolicyRate: number;
  rejectOtherRate: number;
  tempFailAnomalousTrafficRate: number;
  tempFailOtherRate: number;
  spfSuccessRate: number;
  dkimSuccessRate: number;
  dmarcSuccessRate: number;
  tlsOutboundRate: number;
}

export function googlePostmasterDomainStatsFromApi(
  d: Record<string, unknown>
): GooglePostmasterDomainStats {
  return {
    workspaceId: asNumber(d.workspace_id),
    domain: asString(d.domain),
    date: asString(d.date),
    spamRate: asNumber(d.spam_rate),
    deliveryErrorRate: asNumber(d.delivery_error_rate),
    rejectLowIpReputationRate: asNumber(d.reject_low_ip_reputation_rate),
    rejectLowDomainReputationRate: asNumber(
      d.reject_low_domain_reputation_rate
    ),
    rejectIpInRblsRate: asNumber(d.reject_ip_in_rbls_rate),
    rejectSpammyContentRate: asNumber(d.reject_spammy_content_rate),
    rejectBadPtrRecordRate: asNumber(d.reject_bad_ptr_record_rate),
    rejectBadAttachmentRate: asNumber(d.reject_bad_attachment_rate),
    rejectStampPolicyRate: asNumber(d.reject_stamp_policy_rate),
    rejectOtherRate: asNumber(d.reject_other_rate),
    tempFailAnomalousTrafficRate: asNumber(d.temp_fail_anomalous_traffic_rate),
    tempFailOtherRate: asNumber(d.temp_fail_other_rate),
    spfSuccessRate: asNumber(d.spf_success_rate),
    dkimSuccessRate: asNumber(d.dkim_success_rate),
    dmarcSuccessRate: asNumber(d.dmarc_success_rate),
    tlsOutboundRate: asNumber(d.tls_outbound_rate),
  };
}

export interface ListGooglePostmasterDomainStatsResponse {
  domainStats: GooglePostmasterDomainStats[];
  nextCursor?: string;
}

/** Google's verdict on one Gmail bulk-sender requirement for a domain. */
export interface GooglePostmasterComplianceReport {
  workspaceId: number;
  domain: string;
  date: string;
  /** As named by Google, e.g. 'DMARC_POLICY'; the overall verdict is 'DELIVERABILITY_STATUS'. */
  requirement: string;
  /** As named by Google, e.g. 'COMPLIANT' or 'NEEDS_WORK'. */
  status: string;
  reason: string;
}

export interface ListGooglePostmasterComplianceReportsParams
  extends GooglePostmasterParams {
  /** Return only each domain's reports on its latest date (its current state). */
  latestOnly?: boolean;
}

export interface ListGooglePostmasterComplianceReportsResponse {
  complianceReports: GooglePostmasterComplianceReport[];
  nextCursor?: string;
}

export function listGooglePostmasterDomainStatsResponseFromApi(
  data: Record<string, unknown>
): ListGooglePostmasterDomainStatsResponse {
  return {
    domainStats: asArray(data.domain_stats).map(
      googlePostmasterDomainStatsFromApi
    ),
    ...nextCursor(data),
  };
}

export function listGooglePostmasterComplianceReportsResponseFromApi(
  data: Record<string, unknown>
): ListGooglePostmasterComplianceReportsResponse {
  return {
    complianceReports: asArray(data.compliance_reports).map((r) => ({
      workspaceId: asNumber(r.workspace_id),
      domain: asString(r.domain),
      date: asString(r.date),
      requirement: asString(r.requirement),
      status: asString(r.status),
      reason: asString(r.reason),
    })),
    ...nextCursor(data),
  };
}
