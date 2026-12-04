import { LanefulOrgClient } from 'laneful';

const baseUrl = process.env.LANEFUL_ORG_BASE_URL || 'https://api.laneful.net';
const authToken = process.env.LANEFUL_ORG_AUTH_TOKEN;
const workspaceId = Number(process.env.LANEFUL_WORKSPACE_ID || '1');

if (!authToken) {
  console.error('Missing LANEFUL_ORG_AUTH_TOKEN');
  process.exit(1);
}

const org = new LanefulOrgClient(authToken, { baseUrl });
const created = await org.createUnsubscribeGroup(workspaceId, 'Newsletters');
console.log(`Created group ${created.unsubscribeGroupId}: ${created.name}`);

const updated = await org.updateUnsubscribeGroup(
  workspaceId,
  created.unsubscribeGroupId,
  'Weekly Newsletters'
);
console.log(`Updated name: ${updated.name}`);

const listing = await org.listUnsubscribeGroups(workspaceId, { limit: 50 });
for (const group of listing.unsubscribeGroups) {
  console.log(`- ${group.unsubscribeGroupId} ${group.name}`);
}
