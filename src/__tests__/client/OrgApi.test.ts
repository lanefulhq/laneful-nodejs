import axios from 'axios';
import { LanefulClient } from '../../client/LanefulClient';
import {
  DEFAULT_ORG_BASE_URL,
  LanefulOrgClient,
} from '../../client/LanefulOrgClient';
import { LanefulAPIError } from '../../exceptions';
import { createWebhookEvent, DropReason } from '../../webhooks';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

type Case = [
  string,
  (c: LanefulOrgClient) => Promise<unknown>,
  string,
  string,
  string,
  unknown,
];

describe('organization API coverage', () => {
  let client: LanefulOrgClient;

  beforeEach(() => {
    jest.clearAllMocks();
    mockedAxios.create.mockReturnValue(mockedAxios);
    mockedAxios.request.mockResolvedValue({ status: 200, data: {} });
    client = new LanefulOrgClient('token');
  });

  const cases: Case[] = [
    [
      'listWorkspaces',
      (c) => c.listWorkspaces({ limit: 10, filterName: 'prod' }),
      'GET',
      '/workspaces',
      'limit=10&filter%5Bname%5D=prod',
      undefined,
    ],
    [
      'createWorkspace',
      (c) => c.createWorkspace('w'),
      'POST',
      '/workspaces',
      '',
      { name: 'w' },
    ],
    [
      'updateWorkspace',
      (c) => c.updateWorkspace(3, 'w'),
      'PUT',
      '/workspaces',
      '',
      { workspace_id: 3, name: 'w' },
    ],
    [
      'deleteWorkspace',
      (c) => c.deleteWorkspace(3),
      'DELETE',
      '/workspaces/3',
      '',
      undefined,
    ],
    [
      'listLanes',
      (c) => c.listLanes({ type: 'relay' }),
      'GET',
      '/lanes',
      'type=relay',
      undefined,
    ],
    [
      'createLane ip',
      (c) => c.createLane({ title: 't', ipLane: {} }),
      'POST',
      '/lanes',
      '',
      { title: 't', ip_lane: {} },
    ],
    [
      'createLane relay',
      (c) =>
        c.createLane({
          title: 't',
          relayLane: {
            hostname: 'h',
            username: 'u',
            password: 'p',
            port: 465,
            useTls: true,
          },
        }),
      'POST',
      '/lanes',
      '',
      {
        title: 't',
        relay_lane: {
          hostname: 'h',
          username: 'u',
          password: 'p',
          port: 465,
          use_tls: true,
        },
      },
    ],
    ['getLane', (c) => c.getLane('l1'), 'GET', '/lanes/l1', '', undefined],
    [
      'deleteLane',
      (c) => c.deleteLane('l1'),
      'DELETE',
      '/lanes/l1',
      '',
      undefined,
    ],
    [
      'listTracks',
      (c) => c.listTracks({ cursor: 'c' }),
      'GET',
      '/tracks',
      'cursor=c',
      undefined,
    ],
    [
      'createTrack',
      (c) => c.createTrack({ title: 't', laneIds: ['l1'] }),
      'POST',
      '/tracks',
      '',
      { title: 't', lane_ids: ['l1'] },
    ],
    ['getTrack', (c) => c.getTrack('t1'), 'GET', '/tracks/t1', '', undefined],
    [
      'updateTrack',
      (c) => c.updateTrack('t1', { addLaneIds: ['l2'], tags: [] }),
      'PATCH',
      '/tracks/t1',
      '',
      { add_lane_ids: ['l2'], tags: [] },
    ],
    [
      'deleteTrack',
      (c) => c.deleteTrack('t1'),
      'DELETE',
      '/tracks/t1',
      '',
      undefined,
    ],
    [
      'listTrackLanes',
      (c) => c.listTrackLanes('t1', { limit: 5 }),
      'GET',
      '/tracks/t1/lanes',
      'limit=5',
      undefined,
    ],
    [
      'getEmailUsage',
      (c) =>
        c.getEmailUsage({
          workspaceIds: [1, 2],
          startDate: '2026-11-01',
          granularity: 'month',
        }),
      'GET',
      '/usage/emails',
      'workspace_ids=1&workspace_ids=2&start_date=2026-11-01&granularity=month',
      undefined,
    ],
    [
      'getEmailStats',
      (c) => c.getEmailStats(),
      'GET',
      '/stats/emails',
      '',
      undefined,
    ],
    [
      'listWebhooks',
      (c) => c.listWebhooks(1),
      'GET',
      '/workspaces/1/webhooks',
      '',
      undefined,
    ],
    [
      'createWebhook',
      (c) => c.createWebhook(1, { webhookUrl: 'https://x', eventTypes: [] }),
      'POST',
      '/workspaces/1/webhooks',
      '',
      { webhook_url: 'https://x', event_types: [] },
    ],
    [
      'getWebhook',
      (c) => c.getWebhook(1, 9),
      'GET',
      '/workspaces/1/webhooks/9',
      '',
      undefined,
    ],
    [
      'updateWebhook',
      (c) =>
        c.updateWebhook(1, 9, {
          webhookUrl: 'https://x',
          eventTypes: ['bounce'],
          batchMode: true,
          transformationType: 'sendgrid',
        }),
      'PATCH',
      '/workspaces/1/webhooks/9',
      '',
      {
        webhook_url: 'https://x',
        event_types: ['bounce'],
        batch_mode: true,
        transformation_type: 'sendgrid',
      },
    ],
    [
      'deleteWebhook',
      (c) => c.deleteWebhook(1, 9),
      'DELETE',
      '/workspaces/1/webhooks/9',
      '',
      undefined,
    ],
    [
      'getWebhookSecret',
      (c) => c.getWebhookSecret(1, 9),
      'GET',
      '/workspaces/1/webhooks/9/secret',
      '',
      undefined,
    ],
    [
      'listBounces',
      (c) => c.listBounces(1, { email: 'a@b.c' }),
      'GET',
      '/workspaces/1/bounces',
      'email=a%40b.c',
      undefined,
    ],
    [
      'deleteBounces',
      (c) => c.deleteBounces(1, ['a@b.c']),
      'DELETE',
      '/workspaces/1/bounces',
      '',
      { emails: ['a@b.c'] },
    ],
    [
      'listUnsubscribes',
      (c) => c.listUnsubscribes(1, { unsubscribeGroupId: 4 }),
      'GET',
      '/workspaces/1/unsubscribes',
      'unsubscribe_group_id=4',
      undefined,
    ],
    [
      'deleteUnsubscribes',
      (c) => c.deleteUnsubscribes(1, ['a@b.c']),
      'DELETE',
      '/workspaces/1/unsubscribes',
      '',
      { emails: ['a@b.c'] },
    ],
    [
      'listApiKeys',
      (c) => c.listApiKeys(1),
      'GET',
      '/workspaces/1/api_keys',
      '',
      undefined,
    ],
    [
      'createApiKey',
      (c) => c.createApiKey(1, { name: 'k', trackId: 't1' }),
      'POST',
      '/workspaces/1/api_keys',
      '',
      { name: 'k', track_id: 't1' },
    ],
    [
      'getApiKey',
      (c) => c.getApiKey(1, 'k1'),
      'GET',
      '/workspaces/1/api_keys/k1',
      '',
      undefined,
    ],
    [
      'updateApiKey',
      (c) => c.updateApiKey(1, 'k1', { allowedIps: [] }),
      'PATCH',
      '/workspaces/1/api_keys/k1',
      '',
      { allowed_ips: [] },
    ],
    [
      'deleteApiKey',
      (c) => c.deleteApiKey(1, 'k1'),
      'DELETE',
      '/workspaces/1/api_keys/k1',
      '',
      undefined,
    ],
    [
      'listDomainFleetRadar',
      (c) => c.listDomainFleetRadar({ days: 7 }),
      'GET',
      '/analytics/radar/domain-fleet',
      'days=7',
      undefined,
    ],
    [
      'getQueueDepth',
      (c) => c.getQueueDepth('t1'),
      'GET',
      '/analytics/queue-depth',
      'track_id=t1',
      undefined,
    ],
    [
      'listGooglePostmasterDomainStats',
      (c) =>
        c.listGooglePostmasterDomainStats({
          domain: 'example.com',
          endDate: '2026-11-01',
        }),
      'GET',
      '/analytics/google-postmaster/domain-stats',
      'domain=example.com&end_date=2026-11-01',
      undefined,
    ],
    [
      'listGooglePostmasterComplianceReports',
      (c) => c.listGooglePostmasterComplianceReports({ latestOnly: true }),
      'GET',
      '/analytics/google-postmaster/compliance-reports',
      'latest_only=true',
      undefined,
    ],
  ];

  it.each(cases)(
    '%s sends the right request',
    async (_name, call, method, url, query, data) => {
      await call(client);
      const req = mockedAxios.request.mock.calls[0]?.[0];
      expect(req?.method).toBe(method);
      expect(req?.url).toBe(url);
      expect(req?.params ? req.params.toString() : '').toBe(query);
      expect(req?.data).toEqual(data);
    }
  );

  it('decodes dns records from verifyDomain', async () => {
    mockedAxios.request.mockResolvedValue({
      status: 200,
      data: {
        domain: 'example.com',
        dns_records: [
          {
            purpose: 'dmarc',
            type: 'TXT',
            name: '_dmarc.example.com.',
            value: 'v=DMARC1;p=none;',
            required: true,
            verified: true,
            status: 'verified',
            reports_to_laneful: false,
          },
        ],
      },
    });
    const domain = await client.verifyDomain(1, 'example.com');
    expect(domain.dnsRecords).toEqual([
      {
        purpose: 'dmarc',
        type: 'TXT',
        name: '_dmarc.example.com.',
        value: 'v=DMARC1;p=none;',
        required: true,
        verified: true,
        status: 'verified',
        reportsToLaneful: false,
      },
    ]);
  });

  it('throws the status code when the certificate is not issued yet', async () => {
    mockedAxios.request.mockResolvedValue({
      status: 503,
      data: { error: 'not issued yet' },
    });
    await expect(client.verifyDomain(1, 'example.com')).rejects.toMatchObject({
      constructor: LanefulAPIError,
      statusCode: 503,
    });
  });

  it.each([
    [
      400,
      { message: 'request body has an error' },
      'request body has an error',
    ],
    [
      400,
      { error: 'relay_auth_failed', message: 'SMTP authentication failed' },
      'relay_auth_failed: SMTP authentication failed',
    ],
    [404, { code: 404, error: 'Workspace not found' }, 'Workspace not found'],
  ])(
    'reads the error message of a %i response',
    async (status, data, expected) => {
      mockedAxios.request.mockResolvedValue({ status, data });
      await expect(client.deleteWorkspace(9)).rejects.toMatchObject({
        constructor: LanefulAPIError,
        statusCode: status,
        message: expected,
      });
    }
  );

  describe('retries', () => {
    const retrying = () =>
      new LanefulOrgClient('token', { retry: { baseDelay: 1, maxDelay: 1 } });

    afterEach(() => mockedAxios.isAxiosError.mockReset());

    it('retries a GET after a timeout', async () => {
      mockedAxios.isAxiosError.mockReturnValue(true);
      mockedAxios.request
        .mockRejectedValueOnce({ code: 'ECONNABORTED' })
        .mockResolvedValueOnce({ status: 200, data: { workspaces: [] } });
      await retrying().listWorkspaces();
      expect(mockedAxios.request).toHaveBeenCalledTimes(2);
    });

    it('does not retry a create after a timeout', async () => {
      mockedAxios.isAxiosError.mockReturnValue(true);
      mockedAxios.request.mockRejectedValueOnce({ code: 'ECONNABORTED' });
      await expect(retrying().createWorkspace('w')).rejects.toThrow(
        'Request timed out'
      );
      expect(mockedAxios.request).toHaveBeenCalledTimes(1);
    });

    it('retries a create that never reached the API', async () => {
      mockedAxios.isAxiosError.mockReturnValue(true);
      mockedAxios.request
        .mockRejectedValueOnce({ code: 'ECONNREFUSED' })
        .mockResolvedValueOnce({
          status: 200,
          data: { workspace: { workspace_id: 1, name: 'w' } },
        });
      await retrying().createWorkspace('w');
      expect(mockedAxios.request).toHaveBeenCalledTimes(2);
    });
  });

  it('returns the signing secret from createWebhook', async () => {
    mockedAxios.request.mockResolvedValue({
      status: 200,
      data: {
        webhook: {
          webhook_id: 9,
          webhook_url: 'https://x',
          event_types: [],
          batch_mode: false,
          transformation_type: 'laneful',
        },
        signing_secret: 's3cr3t',
      },
    });
    const created = await client.createWebhook(1, {
      webhookUrl: 'https://x',
      eventTypes: [],
    });
    expect(created.signingSecret).toBe('s3cr3t');
    expect(created.webhook.webhookId).toBe(9);
  });

  it('decodes stats, queue depth and fleet entries', async () => {
    mockedAxios.request.mockResolvedValueOnce({
      status: 200,
      data: {
        start_date: '2026-11-01',
        end_date: '2026-11-01',
        granularity: 'day',
        total: { sent: 5, delivered: 4, hard_bounces: 1 },
        stats: [
          {
            start_date: '2026-11-01',
            end_date: '2026-11-01',
            sent: 5,
            delivered: 4,
            hard_bounces: 1,
          },
        ],
      },
    });
    const stats = await client.getEmailStats();
    expect(stats.total.hardBounces).toBe(1);
    expect(stats.stats[0]?.startDate).toBe('2026-11-01');

    mockedAxios.request.mockResolvedValueOnce({
      status: 200,
      data: {
        enabled: true,
        complete: false,
        tracks: { t1: { total: 120, isp: { Gmail: 80, Outlook: 40 } } },
      },
    });
    const depth = await client.getQueueDepth();
    expect(depth.tracks.t1).toEqual({
      total: 120,
      isp: { Gmail: 80, Outlook: 40 },
    });

    mockedAxios.request.mockResolvedValueOnce({
      status: 200,
      data: {
        domains: [
          {
            domain: 'example.com',
            workspace_id: null,
            health: 'critical',
            daily_bands: ['healthy', 'critical'],
            reasons: [],
            first_in_band_at: '2026-11-02',
          },
        ],
        next_cursor: 'n',
      },
    });
    const fleet = await client.listDomainFleetRadar();
    expect(fleet.domains[0]?.workspaceId).toBeNull();
    expect(fleet.nextCursor).toBe('n');
  });

  it('defaults to the organization API host', () => {
    expect(DEFAULT_ORG_BASE_URL).toBe('https://api.laneful.net');
    expect(mockedAxios.create).toHaveBeenLastCalledWith(
      expect.objectContaining({ baseURL: 'https://api.laneful.net/v1' })
    );
  });

  it('keeps organization methods off the sending client', () => {
    const sender = new LanefulClient('https://x.send.laneful.net', 'token');
    expect('listDomains' in sender).toBe(false);
    expect('sendEmail' in client).toBe(false);
  });

  it('sends skip_suppressions', async () => {
    mockedAxios.request.mockResolvedValue({
      status: 200,
      data: { status: 'accepted' },
    });
    const sender = new LanefulClient('https://x.send.laneful.net', 'token');
    await sender.sendEmail(
      {
        from: { email: 'a@example.com' },
        to: [{ email: 'b@example.com' }],
        subject: 's',
        textContent: 't',
      },
      { skipSuppressions: true, idempotencyKey: 'k' }
    );
    const req = mockedAxios.request.mock.calls[0]?.[0];
    expect((req?.data as Record<string, unknown>).mail_settings).toEqual({
      idempotency_key: 'k',
      skip_suppressions: true,
    });
  });

  it('types queue_time_sec and drop reasons on webhook events', () => {
    const delivery = createWebhookEvent({
      event: 'delivery',
      queue_time_sec: 3,
    });
    expect(delivery).toMatchObject({ queue_time_sec: 3 });
    const drop = createWebhookEvent({ event: 'drop', reason: 'suppressed' });
    expect(drop).toMatchObject({ reason: DropReason.SUPPRESSED });
  });
});
