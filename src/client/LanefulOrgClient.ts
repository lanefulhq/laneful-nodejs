import {
  ApiKey,
  CreateApiKeyRequest,
  CreateLaneRequest,
  CreateTrackRequest,
  CreateWebhookResponse,
  EmailStats,
  EmailUsage,
  GooglePostmasterParams,
  Lane,
  ListBouncesParams,
  ListBouncesResponse,
  ListDomainFleetRadarParams,
  ListDomainFleetRadarResponse,
  ListGooglePostmasterComplianceReportsParams,
  ListGooglePostmasterComplianceReportsResponse,
  ListGooglePostmasterDomainStatsResponse,
  ListLanesParams,
  ListLanesResponse,
  ListTracksResponse,
  ListUnsubscribesParams,
  ListUnsubscribesResponse,
  ListWorkspacesParams,
  ListWorkspacesResponse,
  QueueDepth,
  TimeSeriesParams,
  Track,
  UpdateApiKeyRequest,
  UpdateTrackRequest,
  WebhookConfig,
  WebhookConfigRequest,
  Workspace,
  apiKeyFromApi,
  apiKeyRequestToApi,
  createLaneRequestToApi,
  createTrackRequestToApi,
  createWebhookResponseFromApi,
  emailStatsFromApi,
  emailUsageFromApi,
  googlePostmasterParamsToQuery,
  laneFromApi,
  listBouncesParamsToQuery,
  listBouncesResponseFromApi,
  listDomainFleetRadarParamsToQuery,
  listDomainFleetRadarResponseFromApi,
  listGooglePostmasterComplianceReportsResponseFromApi,
  listGooglePostmasterDomainStatsResponseFromApi,
  listLanesParamsToQuery,
  listLanesResponseFromApi,
  listTracksResponseFromApi,
  listUnsubscribesParamsToQuery,
  listUnsubscribesResponseFromApi,
  listWorkspacesParamsToQuery,
  listWorkspacesResponseFromApi,
  queueDepthFromApi,
  timeSeriesParamsToQuery,
  trackFromApi,
  updateTrackRequestToApi,
  webhookConfigFromApi,
  webhookConfigRequestToApi,
  workspaceFromApi,
  CreateDomainRequest,
  Domain,
  ListDomainSpamRatioRadarParams,
  ListDomainSpamRatioRadarResponse,
  ListDomainsParams,
  ListDomainsResponse,
  ListGooglePostmasterSpamReportsParams,
  ListGooglePostmasterSpamReportsResponse,
  ListSndsReportsParams,
  ListSndsReportsResponse,
  ListUnsubscribeGroupsParams,
  ListUnsubscribeGroupsResponse,
  SuccessResponse,
  UnsubscribeGroup,
  UpdateDomainRequest,
  createDomainRequestToApi,
  domainFromApi,
  listDomainSpamRatioRadarParamsToQuery,
  listDomainSpamRatioRadarResponseFromApi,
  listDomainsParamsToQuery,
  listDomainsResponseFromApi,
  listGooglePostmasterSpamReportsParamsToQuery,
  listGooglePostmasterSpamReportsResponseFromApi,
  listSndsReportsParamsToQuery,
  listSndsReportsResponseFromApi,
  listUnsubscribeGroupsParamsToQuery,
  listUnsubscribeGroupsResponseFromApi,
  parseUnsubscribeGroup,
  successResponseFromApi,
  updateDomainRequestToApi,
} from '../models/index.js';
import axios from 'axios';
import { BaseClient, LanefulClientOptions } from './BaseClient.js';

/** Host of the organization API. */
export const DEFAULT_ORG_BASE_URL = 'https://api.laneful.net';

/**
 * Options for {@link LanefulOrgClient}.
 */
export interface LanefulOrgClientOptions extends LanefulClientOptions {
  /** Organization API host (default: https://api.laneful.net), e.g. a test server */
  baseUrl?: string;
}

/**
 * Laneful organization API client: workspaces, lanes, tracks, domains,
 * unsubscribe groups, webhooks, bounces and unsubscribes, API keys, usage
 * and deliverability analytics.
 *
 * It needs an `api_only`, `read_only` or `full_access` API key. A key scoped to one
 * workspace can only call that workspace's endpoints.
 *
 * @example
 * ```typescript
 * const org = new LanefulOrgClient('your-org-api-key');
 * const { domains } = await org.listDomains(workspaceId);
 * ```
 */
export class LanefulOrgClient extends BaseClient {
  /**
   * Initialize the organization API client.
   *
   * @param authToken - An `api_only`, `read_only` or `full_access` API key
   * @param options - Additional configuration options, including `baseUrl`
   */
  constructor(authToken: string, options: LanefulOrgClientOptions = {}) {
    const { baseUrl = DEFAULT_ORG_BASE_URL, ...rest } = options;
    super(baseUrl, authToken, rest);
  }

  /**
   * Only GET requests are retried after a timeout or a server error: a POST, PUT, PATCH or
   * DELETE may already have been applied (a second create would make a duplicate workspace,
   * API key or webhook). Requests that never reached the API (connection refused, unknown
   * host) and 429 rate-limit responses are retried for every method.
   */
  protected override shouldRetry(
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    error: unknown
  ): boolean {
    if (!this.isRetryableError(error)) {
      return false;
    }
    if (method === 'GET' || !axios.isAxiosError(error)) {
      return method === 'GET';
    }
    return (
      error.code === 'ECONNREFUSED' ||
      error.code === 'ENOTFOUND' ||
      error.response?.status === 429
    );
  }

  /**
   * List unsubscribe groups for a workspace.
   */
  async listUnsubscribeGroups(
    workspaceId: number,
    params?: ListUnsubscribeGroupsParams
  ): Promise<ListUnsubscribeGroupsResponse> {
    return listUnsubscribeGroupsResponseFromApi(
      await this.makeRequest(
        'GET',
        `/workspaces/${workspaceId}/unsubscribe-groups`,
        undefined,
        params ? listUnsubscribeGroupsParamsToQuery(params) : undefined
      )
    );
  }

  /**
   * Create an unsubscribe group in a workspace.
   */
  async createUnsubscribeGroup(
    workspaceId: number,
    name: string
  ): Promise<UnsubscribeGroup> {
    return parseUnsubscribeGroup(
      await this.makeRequest(
        'POST',
        `/workspaces/${workspaceId}/unsubscribe-groups`,
        { name }
      )
    );
  }

  /**
   * Update an unsubscribe group.
   */
  async updateUnsubscribeGroup(
    workspaceId: number,
    unsubscribeGroupId: number,
    name: string
  ): Promise<UnsubscribeGroup> {
    return parseUnsubscribeGroup(
      await this.makeRequest(
        'PATCH',
        `/workspaces/${workspaceId}/unsubscribe-groups/${unsubscribeGroupId}`,
        { name }
      )
    );
  }

  /**
   * List sending domains for a workspace.
   */
  async listDomains(
    workspaceId: number,
    params?: ListDomainsParams
  ): Promise<ListDomainsResponse> {
    return listDomainsResponseFromApi(
      await this.makeRequest(
        'GET',
        `/workspaces/${workspaceId}/domains`,
        undefined,
        params ? listDomainsParamsToQuery(params) : undefined
      )
    );
  }

  /**
   * Get a single sending domain by name.
   */
  async getDomain(workspaceId: number, domain: string): Promise<Domain> {
    const encoded = this.encodePath(domain);
    return domainFromApi(
      await this.makeRequest(
        'GET',
        `/workspaces/${workspaceId}/domains/${encoded}`
      )
    );
  }

  /**
   * Create a sending domain in a workspace.
   */
  async createDomain(
    workspaceId: number,
    request: CreateDomainRequest
  ): Promise<Domain> {
    return domainFromApi(
      await this.makeRequest(
        'POST',
        `/workspaces/${workspaceId}/domains`,
        createDomainRequestToApi(request)
      )
    );
  }

  /**
   * Update a domain's mutable settings (currently the email track).
   */
  async updateDomain(
    workspaceId: number,
    domain: string,
    request: UpdateDomainRequest
  ): Promise<Domain> {
    const encoded = this.encodePath(domain);
    return domainFromApi(
      await this.makeRequest(
        'PATCH',
        `/workspaces/${workspaceId}/domains/${encoded}`,
        updateDomainRequestToApi(request)
      )
    );
  }

  /**
   * Trigger DNS verification for a domain. Each of the returned domain's dnsRecords
   * carries a `status`.
   *
   * Once the domain is verified and its tracking CNAME points to Laneful, this also
   * issues the tracking hostname's HTTPS certificate. If that fails the domain stays
   * verified and a LanefulAPIError is thrown with statusCode 400 (e.g. a CAA record
   * blocks letsencrypt.org), 429 (rate limited) or 503 (not issued yet); verify again.
   */
  async verifyDomain(workspaceId: number, domain: string): Promise<Domain> {
    const encoded = this.encodePath(domain);
    return domainFromApi(
      await this.makeRequest(
        'POST',
        `/workspaces/${workspaceId}/domains/${encoded}/verify`
      )
    );
  }

  /**
   * Delete a sending domain from a workspace.
   */
  async deleteDomain(
    workspaceId: number,
    domain: string
  ): Promise<SuccessResponse> {
    const encoded = this.encodePath(domain);
    return successResponseFromApi(
      await this.makeRequest(
        'DELETE',
        `/workspaces/${workspaceId}/domains/${encoded}`
      )
    );
  }

  /**
   * List domains whose spam complaint ratio reached a critical level.
   */
  async listDomainSpamRatioRadar(
    params?: ListDomainSpamRatioRadarParams
  ): Promise<ListDomainSpamRatioRadarResponse> {
    return listDomainSpamRatioRadarResponseFromApi(
      await this.makeRequest(
        'GET',
        '/analytics/radar/domain-spam-ratio',
        undefined,
        params ? listDomainSpamRatioRadarParamsToQuery(params) : undefined
      )
    );
  }

  /**
   * List daily Google Postmaster Tools spam-rate reports.
   */
  async listGooglePostmasterSpamReports(
    params?: ListGooglePostmasterSpamReportsParams
  ): Promise<ListGooglePostmasterSpamReportsResponse> {
    return listGooglePostmasterSpamReportsResponseFromApi(
      await this.makeRequest(
        'GET',
        '/analytics/google-postmaster/spam-reports',
        undefined,
        params
          ? listGooglePostmasterSpamReportsParamsToQuery(params)
          : undefined
      )
    );
  }

  /**
   * List daily Microsoft SNDS reports for the organization's sending IPs.
   */
  async listSndsReports(
    params?: ListSndsReportsParams
  ): Promise<ListSndsReportsResponse> {
    return listSndsReportsResponseFromApi(
      await this.makeRequest(
        'GET',
        '/analytics/microsoft-snds/reports',
        undefined,
        params ? listSndsReportsParamsToQuery(params) : undefined
      )
    );
  }

  // -------------------------------------------------------------------------
  // Workspaces (organization API host)
  // -------------------------------------------------------------------------

  /** List the organization's workspaces. */
  async listWorkspaces(
    params?: ListWorkspacesParams
  ): Promise<ListWorkspacesResponse> {
    return listWorkspacesResponseFromApi(
      await this.makeRequest(
        'GET',
        '/workspaces',
        undefined,
        params && listWorkspacesParamsToQuery(params)
      )
    );
  }

  /** Create a workspace. */
  async createWorkspace(name: string): Promise<Workspace> {
    return workspaceFromApi(
      await this.makeRequest('POST', '/workspaces', { name })
    );
  }

  /** Rename a workspace. */
  async updateWorkspace(
    workspaceId: number,
    name: string
  ): Promise<SuccessResponse> {
    return successResponseFromApi(
      await this.makeRequest('PUT', '/workspaces', {
        workspace_id: workspaceId,
        name,
      })
    );
  }

  /**
   * Delete a workspace. Its API keys, domains and webhooks are deleted immediately; its
   * remaining data (bounces, unsubscribes, groups, templates, logs, settings) 30 days later.
   */
  async deleteWorkspace(workspaceId: number): Promise<SuccessResponse> {
    return successResponseFromApi(
      await this.makeRequest('DELETE', `/workspaces/${workspaceId}`)
    );
  }

  // -------------------------------------------------------------------------
  // Lanes and tracks (organization API host)
  // -------------------------------------------------------------------------

  /** List the organization's lanes. */
  async listLanes(params?: ListLanesParams): Promise<ListLanesResponse> {
    return listLanesResponseFromApi(
      await this.makeRequest(
        'GET',
        '/lanes',
        undefined,
        params && listLanesParamsToQuery(params)
      )
    );
  }

  /** Create an IP or relay lane and return its ID. */
  async createLane(request: CreateLaneRequest): Promise<{ laneId: string }> {
    const data = await this.makeRequest(
      'POST',
      '/lanes',
      createLaneRequestToApi(request)
    );
    return { laneId: String(data.lane_id ?? '') };
  }

  /** Get a lane. */
  async getLane(laneId: string): Promise<Lane> {
    return laneFromApi(
      await this.makeRequest('GET', `/lanes/${this.encodePath(laneId)}`)
    );
  }

  /** Delete a lane. Fails with 400 while the lane is in use. */
  async deleteLane(laneId: string): Promise<SuccessResponse> {
    return successResponseFromApi(
      await this.makeRequest('DELETE', `/lanes/${this.encodePath(laneId)}`)
    );
  }

  /** List the organization's tracks. */
  async listTracks(params?: {
    cursor?: string;
    limit?: number;
  }): Promise<ListTracksResponse> {
    return listTracksResponseFromApi(
      await this.makeRequest(
        'GET',
        '/tracks',
        undefined,
        params && listLanesParamsToQuery(params)
      )
    );
  }

  /** Create a track, optionally with lanes. */
  async createTrack(request: CreateTrackRequest): Promise<Track> {
    return trackFromApi(
      await this.makeRequest(
        'POST',
        '/tracks',
        createTrackRequestToApi(request)
      )
    );
  }

  /** Get a track. */
  async getTrack(trackId: string): Promise<Track> {
    return trackFromApi(
      await this.makeRequest('GET', `/tracks/${this.encodePath(trackId)}`)
    );
  }

  /** Rename a track, add or remove lanes, or replace its tags. */
  async updateTrack(
    trackId: string,
    request: UpdateTrackRequest
  ): Promise<Track> {
    return trackFromApi(
      await this.makeRequest(
        'PATCH',
        `/tracks/${this.encodePath(trackId)}`,
        updateTrackRequestToApi(request)
      )
    );
  }

  /** Delete a track. Fails with 400 while the track is in use. */
  async deleteTrack(trackId: string): Promise<SuccessResponse> {
    return successResponseFromApi(
      await this.makeRequest('DELETE', `/tracks/${this.encodePath(trackId)}`)
    );
  }

  /** List a track's lanes. */
  async listTrackLanes(
    trackId: string,
    params?: { cursor?: string; limit?: number }
  ): Promise<ListLanesResponse> {
    return listLanesResponseFromApi(
      await this.makeRequest(
        'GET',
        `/tracks/${this.encodePath(trackId)}/lanes`,
        undefined,
        params && listLanesParamsToQuery(params)
      )
    );
  }

  // -------------------------------------------------------------------------
  // Usage and stats (organization API host)
  // -------------------------------------------------------------------------

  /**
   * How many emails the organization sent, per UTC day or month. An email counts as
   * sent when Laneful accepts the send request.
   */
  async getEmailUsage(params?: TimeSeriesParams): Promise<EmailUsage> {
    return emailUsageFromApi(
      await this.makeRequest(
        'GET',
        '/usage/emails',
        undefined,
        params && timeSeriesParamsToQuery(params)
      )
    );
  }

  /**
   * Deliveries, bounces, drops, spam complaints, unsubscribes, opens and clicks of the
   * organization's email, per UTC day or month.
   */
  async getEmailStats(params?: TimeSeriesParams): Promise<EmailStats> {
    return emailStatsFromApi(
      await this.makeRequest(
        'GET',
        '/stats/emails',
        undefined,
        params && timeSeriesParamsToQuery(params)
      )
    );
  }

  // -------------------------------------------------------------------------
  // Webhook configurations (organization API host)
  // -------------------------------------------------------------------------

  /** List a workspace's webhooks. */
  async listWebhooks(workspaceId: number): Promise<WebhookConfig[]> {
    const data = await this.makeRequest(
      'GET',
      `/workspaces/${workspaceId}/webhooks`
    );
    return Array.isArray(data.webhooks)
      ? data.webhooks.map((w) =>
          webhookConfigFromApi(w as Record<string, unknown>)
        )
      : [];
  }

  /**
   * Create a webhook (at most 5 per workspace) and return it with its signing secret,
   * used to verify the X-Webhook-Signature header of deliveries.
   */
  async createWebhook(
    workspaceId: number,
    request: WebhookConfigRequest
  ): Promise<CreateWebhookResponse> {
    return createWebhookResponseFromApi(
      await this.makeRequest(
        'POST',
        `/workspaces/${workspaceId}/webhooks`,
        webhookConfigRequestToApi(request)
      )
    );
  }

  /** Get a webhook. */
  async getWebhook(
    workspaceId: number,
    webhookId: number
  ): Promise<WebhookConfig> {
    return webhookConfigFromApi(
      await this.makeRequest(
        'GET',
        `/workspaces/${workspaceId}/webhooks/${webhookId}`
      )
    );
  }

  /**
   * Replace a webhook's configuration. Omitted batchMode and transformationType reset to
   * false and 'laneful'.
   */
  async updateWebhook(
    workspaceId: number,
    webhookId: number,
    request: WebhookConfigRequest
  ): Promise<WebhookConfig> {
    return webhookConfigFromApi(
      await this.makeRequest(
        'PATCH',
        `/workspaces/${workspaceId}/webhooks/${webhookId}`,
        webhookConfigRequestToApi(request)
      )
    );
  }

  /** Delete a webhook. */
  async deleteWebhook(
    workspaceId: number,
    webhookId: number
  ): Promise<SuccessResponse> {
    return successResponseFromApi(
      await this.makeRequest(
        'DELETE',
        `/workspaces/${workspaceId}/webhooks/${webhookId}`
      )
    );
  }

  /** Read a webhook's signing secret. Read Only organization keys can't call this. */
  async getWebhookSecret(
    workspaceId: number,
    webhookId: number
  ): Promise<string> {
    const data = await this.makeRequest(
      'GET',
      `/workspaces/${workspaceId}/webhooks/${webhookId}/secret`
    );
    return String(data.signing_secret ?? '');
  }

  // -------------------------------------------------------------------------
  // Bounces, unsubscribes and API keys (organization API host)
  // -------------------------------------------------------------------------

  /** List a workspace's bounces. */
  async listBounces(
    workspaceId: number,
    params?: ListBouncesParams
  ): Promise<ListBouncesResponse> {
    return listBouncesResponseFromApi(
      await this.makeRequest(
        'GET',
        `/workspaces/${workspaceId}/bounces`,
        undefined,
        params && listBouncesParamsToQuery(params)
      )
    );
  }

  /** Remove addresses from a workspace's bounce list, so email is sent to them again. */
  async deleteBounces(
    workspaceId: number,
    emails: string[]
  ): Promise<SuccessResponse> {
    return successResponseFromApi(
      await this.makeRequest('DELETE', `/workspaces/${workspaceId}/bounces`, {
        emails,
      })
    );
  }

  /** List a workspace's unsubscribes. */
  async listUnsubscribes(
    workspaceId: number,
    params?: ListUnsubscribesParams
  ): Promise<ListUnsubscribesResponse> {
    return listUnsubscribesResponseFromApi(
      await this.makeRequest(
        'GET',
        `/workspaces/${workspaceId}/unsubscribes`,
        undefined,
        params && listUnsubscribesParamsToQuery(params)
      )
    );
  }

  /** Remove addresses from a workspace's unsubscribe list. */
  async deleteUnsubscribes(
    workspaceId: number,
    emails: string[]
  ): Promise<SuccessResponse> {
    return successResponseFromApi(
      await this.makeRequest(
        'DELETE',
        `/workspaces/${workspaceId}/unsubscribes`,
        { emails }
      )
    );
  }

  /** List a workspace's API keys (without their secrets). */
  async listApiKeys(workspaceId: number): Promise<ApiKey[]> {
    const data = await this.makeRequest(
      'GET',
      `/workspaces/${workspaceId}/api_keys`
    );
    return Array.isArray(data.api_keys)
      ? data.api_keys.map((k) => apiKeyFromApi(k as Record<string, unknown>))
      : [];
  }

  /** Create an API key. The returned `key` is the only time the secret is returned. */
  async createApiKey(
    workspaceId: number,
    request: CreateApiKeyRequest
  ): Promise<ApiKey> {
    return apiKeyFromApi(
      await this.makeRequest(
        'POST',
        `/workspaces/${workspaceId}/api_keys`,
        apiKeyRequestToApi(request)
      )
    );
  }

  /** Get an API key (without its secret). */
  async getApiKey(workspaceId: number, apiKeyId: string): Promise<ApiKey> {
    return apiKeyFromApi(
      await this.makeRequest(
        'GET',
        `/workspaces/${workspaceId}/api_keys/${this.encodePath(apiKeyId)}`
      )
    );
  }

  /** Change an API key's name, track or allowed IPs. */
  async updateApiKey(
    workspaceId: number,
    apiKeyId: string,
    request: UpdateApiKeyRequest
  ): Promise<ApiKey> {
    return apiKeyFromApi(
      await this.makeRequest(
        'PATCH',
        `/workspaces/${workspaceId}/api_keys/${this.encodePath(apiKeyId)}`,
        apiKeyRequestToApi(request)
      )
    );
  }

  /** Delete an API key. */
  async deleteApiKey(
    workspaceId: number,
    apiKeyId: string
  ): Promise<SuccessResponse> {
    return successResponseFromApi(
      await this.makeRequest(
        'DELETE',
        `/workspaces/${workspaceId}/api_keys/${this.encodePath(apiKeyId)}`
      )
    );
  }

  // -------------------------------------------------------------------------
  // More analytics (organization API host)
  // -------------------------------------------------------------------------

  /**
   * Deliverability health of every sending domain over the last `days` UTC days, with
   * the evidence (SNDS, Postmaster, delivery events, DMARC) behind each assessment.
   */
  async listDomainFleetRadar(
    params?: ListDomainFleetRadarParams
  ): Promise<ListDomainFleetRadarResponse> {
    return listDomainFleetRadarResponseFromApi(
      await this.makeRequest(
        'GET',
        '/analytics/radar/domain-fleet',
        undefined,
        params && listDomainFleetRadarParamsToQuery(params)
      )
    );
  }

  /**
   * Mail currently queued for delivery, per track and mailbox provider (enterprise
   * only). Pass a trackId to read one track.
   */
  async getQueueDepth(trackId?: string): Promise<QueueDepth> {
    return queueDepthFromApi(
      await this.makeRequest(
        'GET',
        '/analytics/queue-depth',
        undefined,
        trackId ? [['track_id', trackId]] : undefined
      )
    );
  }

  /** Daily Google Postmaster Tools stats (spam, rejection, authentication, TLS rates). */
  async listGooglePostmasterDomainStats(
    params?: GooglePostmasterParams
  ): Promise<ListGooglePostmasterDomainStatsResponse> {
    return listGooglePostmasterDomainStatsResponseFromApi(
      await this.makeRequest(
        'GET',
        '/analytics/google-postmaster/domain-stats',
        undefined,
        params && googlePostmasterParamsToQuery(params)
      )
    );
  }

  /** Google Postmaster Tools verdicts on the Gmail bulk-sender requirements. */
  async listGooglePostmasterComplianceReports(
    params?: ListGooglePostmasterComplianceReportsParams
  ): Promise<ListGooglePostmasterComplianceReportsResponse> {
    return listGooglePostmasterComplianceReportsResponseFromApi(
      await this.makeRequest(
        'GET',
        '/analytics/google-postmaster/compliance-reports',
        undefined,
        params && googlePostmasterParamsToQuery(params)
      )
    );
  }
}
