import type { ScenarioDef } from '@/engine';
import { aclFiltering } from './acl-filtering';
import { arpLocal } from './arp-local';
import { arpSpoofing } from './arp-spoofing';
import { attackAndDefend } from './attack-and-defend';
import { broadcastStorm } from './broadcast-storm';
import { configDrift } from './config-drift';
import { dhcpDora } from './dhcp-dora';
import { dnsResolution } from './dns-resolution';
import { enterpriseReferenceScenario } from './enterprise-reference';
import { hsrpFailover } from './hsrp-failover';
import { interVlan } from './inter-vlan';
import { ipsecTunnel } from './ipsec-tunnel';
import { multiSubnetJourney } from './multi-subnet-journey';
import { ospfSpf } from './ospf-spf';
import { natPat } from './nat-pat';
import { natTypes } from './nat-types';
import { portSecurity } from './port-security';
import { protocolStackElevator } from './protocol-stack-elevator';
import { remoteDelivery } from './remote-delivery';
import { rogueDhcp } from './rogue-dhcp';
import { rootElection } from './root-election';
import { routerDecision } from './router-decision';
import { slaacNdp } from './slaac-ndp';
import { statefulVsStateless } from './stateful-vs-stateless';
import { syslogSnmp } from './syslog-snmp';
import { tcpWeb } from './tcp-web';
import { tcpWindow } from './tcp-window';
import { traceroute } from './traceroute';
import { troubleshootingTickets } from './troubleshooting-tickets';
import { troubleshootingTickets2 } from './troubleshooting-tickets-2';
import { trunkTagging } from './trunk-tagging';
import { webRequestJourney } from './web-journey';

/** Registry of every simulation scenario, keyed by id. Lessons embed scenarios by id. */
export const scenarios: Record<string, ScenarioDef> = {
  [arpLocal.id]: arpLocal,
  [remoteDelivery.id]: remoteDelivery,
  [tcpWeb.id]: tcpWeb,
  [dnsResolution.id]: dnsResolution,
  [natPat.id]: natPat,
  [webRequestJourney.id]: webRequestJourney,
  [protocolStackElevator.id]: protocolStackElevator,
  [slaacNdp.id]: slaacNdp,
  [trunkTagging.id]: trunkTagging,
  [portSecurity.id]: portSecurity,
  [broadcastStorm.id]: broadcastStorm,
  [rootElection.id]: rootElection,
  [routerDecision.id]: routerDecision,
  [multiSubnetJourney.id]: multiSubnetJourney,
  [interVlan.id]: interVlan,
  [ospfSpf.id]: ospfSpf,
  [hsrpFailover.id]: hsrpFailover,
  [tcpWindow.id]: tcpWindow,
  [dhcpDora.id]: dhcpDora,
  [rogueDhcp.id]: rogueDhcp,
  [traceroute.id]: traceroute,
  [syslogSnmp.id]: syslogSnmp,
  [natTypes.id]: natTypes,
  [aclFiltering.id]: aclFiltering,
  [statefulVsStateless.id]: statefulVsStateless,
  [arpSpoofing.id]: arpSpoofing,
  [ipsecTunnel.id]: ipsecTunnel,
  [attackAndDefend.id]: attackAndDefend,
  [configDrift.id]: configDrift,
  [troubleshootingTickets.id]: troubleshootingTickets,
  [troubleshootingTickets2.id]: troubleshootingTickets2,
  [enterpriseReferenceScenario.id]: enterpriseReferenceScenario,
};

export function getScenario(id: string): ScenarioDef {
  const s = scenarios[id];
  if (!s) throw new Error(`Unknown scenario "${id}"`);
  return s;
}
