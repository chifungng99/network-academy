import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/**
 * Automated accessibility audit (WCAG 2.1 A and AA rules in axe-core) on every main page.
 * Automated checks catch roughly a third of issues; keyboard and screen-reader checks are manual
 * (docs/HANDOVER.md).
 */

const PAGES = [
  '/',
  '/learn',
  '/learn/02-models',
  '/learn/01-fundamentals/cast-types',
  '/learn/01-fundamentals/performance',
  '/learn/02-models/encapsulation',
  '/learn/04-physical/speed-duplex',
  '/learn/04-physical/interface-errors',
  '/learn/05-ethernet-arp/ethernet-frame',
  '/learn/06-ipv6/address-types',
  '/learn/06-ipv6/notation',
  '/simulations/slaac-ndp',
  '/learn/07-switching/dot1q',
  '/learn/07-switching/port-security',
  '/simulations/trunk-tagging',
  '/simulations/port-security',
  '/learn/08-stp-lag/stp',
  '/learn/08-stp-lag/etherchannel',
  '/simulations/root-election',
  '/simulations/broadcast-storm',
  '/learn/09-routing/routing-table',
  '/learn/09-routing/static-routes',
  '/simulations/router-decision',
  '/simulations/multi-subnet-journey',
  '/learn/10-dynamic-routing/ospf-dr',
  '/simulations/ospf-spf',
  '/learn/10-dynamic-routing/fhrp',
  '/simulations/hsrp-failover',
  '/learn/11-transport/windowing',
  '/learn/11-transport/ports-sockets',
  '/simulations/tcp-window',
  '/learn/12-dns-dhcp/dhcp-relay',
  '/learn/12-dns-dhcp/dns-records',
  '/simulations/dhcp-dora',
  '/learn/13-app-protocols/icmp',
  '/learn/13-app-protocols/snmp-syslog',
  '/simulations/traceroute',
  '/simulations/syslog-snmp',
  '/learn/14-nat/nat-types',
  '/learn/14-nat/nat-terms',
  '/simulations/nat-types',
  '/learn/15-firewalls/packet-filtering',
  '/learn/15-firewalls/acl-config',
  '/simulations/acl-filtering',
  '/learn/15-firewalls/stateful',
  '/learn/15-firewalls/segmentation',
  '/simulations/stateful-vs-stateless',
  '/learn/16-secure-access/l2-security',
  '/learn/16-secure-access/aaa',
  '/simulations/arp-spoofing',
  '/learn/16-secure-access/ipsec',
  '/learn/16-secure-access/ztna-sase',
  '/simulations/ipsec-tunnel',
  '/learn/17-threats-monitoring/attacks-by-layer',
  '/learn/17-threats-monitoring/netflow',
  '/simulations/attack-and-defend',
  '/learn/20-operations/ansible',
  '/learn/20-operations/ai-netops',
  '/simulations/config-drift',
  '/learn/18-wireless/bands-channels',
  '/learn/18-wireless/wpa',
  '/learn/18-wireless/standards',
  '/learn/19-enterprise/spine-leaf',
  '/learn/19-enterprise/qos',
  '/learn/19-enterprise/high-availability',
  '/learn/21-cloud/cloud-routing',
  '/learn/21-cloud/vpc-vnet',
  '/learn/22-troubleshooting/method',
  '/learn/22-troubleshooting/fault-catalogue',
  '/simulations/troubleshooting-tickets',
  '/simulations/troubleshooting-tickets-2',
  '/learn/23-capstone/enterprise-build',
  '/learn/23-capstone/consulting-case',
  '/simulations/enterprise-reference',
  '/simulations',
  '/simulations/web-request-journey',
  '/practice',
  '/practice/assessment/02-models',
  '/practice/subnetting',
  '/labs',
  '/labs/L02-capture-arp-icmp',
  '/labs/L05-vlans-trunks',
  '/labs/L09-tcp-tls-capture',
  '/labs/L12-nftables-tiers',
  '/labs/L16-cloud-vpc',
  '/learn/07-switching/mac-table',
  '/casebook',
  '/certification',
  '/practice/mock/ccna2',
  '/casebook/firewall-review',
  '/sandbox',
  '/glossary',
  '/progress',
];

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  return results.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.slice(0, 3).map((n) => n.target.join(' ')),
  }));
}

for (const path of PAGES) {
  test(`no WCAG A/AA violations: ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    await expect(page.locator('main')).toBeVisible();
    expect(await audit(page)).toEqual([]);
  });
}

test('no violations in the Layers view mid-simulation, or in an open assessment', async ({ page }) => {
  await page.goto('/simulations/protocol-stack-elevator');
  const sim = page.getByTestId('simulation');
  await sim.getByRole('tab', { name: 'Layers' }).click();
  await sim.focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight');
  expect(await audit(page)).toEqual([]);

  await page.goto('/practice/assessment/01-fundamentals');
  await page.getByRole('button', { name: 'Start the assessment' }).click();
  expect(await audit(page)).toEqual([]);
});
