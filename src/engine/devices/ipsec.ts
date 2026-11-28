/**
 * Site-to-site IPsec between two routers (IKEv2, RFC 7296; ESP tunnel mode, RFC 4303), modelled
 * structurally — the messages, states and headers are real; the cryptography is not:
 *   - "Interesting traffic" (from the local protected network to the remote one, leaving the
 *     tunnel interface) triggers IKE if no SA exists. The triggering packet is dropped while the
 *     tunnel comes up, as on IOS — the classic first lost ping.
 *   - IKE_SA_INIT agrees algorithms and does the Diffie-Hellman exchange; IKE_AUTH (encrypted)
 *     authenticates both peers with the pre-shared key and creates the IPsec (child) SA.
 *     NO_PROPOSAL_CHOSEN and AUTHENTICATION_FAILED stop it.
 *   - Once established, protected packets are wrapped in ESP: a new outer IP header between the
 *     peers (protocol 50), the original packet encrypted inside. The peer decrypts and forwards it.
 */
import { inSubnet, parseCidr, type Ipv4 } from '../addressing/ipv4';
import { ipOf, nextIpId } from '../behaviours/ip-node';
import type { SimContext } from '../core/simulator';
import type { DeviceSpec, InterfaceSpec, IpsecConfig, IpsecState, RouterState } from '../core/types';
import {
  IKE_PORT,
  IP_PROTO_ESP,
  IP_PROTO_UDP,
  type EspPacket,
  type EthernetFrame,
  type IkeMessage,
  type IpsecProposal,
  type Ipv4Packet,
} from '../pdu/types';

type Send = (p: Ipv4Packet) => boolean;

const st = (ctx: SimContext, d: DeviceSpec): IpsecState =>
  ctx.state<RouterState>(d.id).ipsec ?? { state: 'idle', seq: 0, encaps: 0, decaps: 0 };
const set = (ctx: SimContext, d: DeviceSpec, patch: Partial<IpsecState>) => {
  const s = ctx.state<RouterState>(d.id);
  ctx.setState(d.id, { ...s, ipsec: { ...st(ctx, d), ...patch } });
};

const inNet = (ip: Ipv4, cidr: string) => inSubnet(ip, parseCidr(cidr));
const hex = (ctx: SimContext, bytes: number) =>
  Array.from({ length: bytes }, () => ctx.rng.int(0, 255).toString(16).padStart(2, '0')).join('');
const propText = (p: IpsecProposal) =>
  `${p.encryption}${p.integrity ? `/${p.integrity}` : ''}/${p.prf}/DH group ${p.dh}`;
const same = (a: IpsecProposal, b: IpsecProposal) =>
  a.encryption === b.encryption && a.integrity === b.integrity && a.prf === b.prf && a.dh === b.dh;
/** The AUTH value each side computes from its pre-shared key (illustrative, not a real PRF). */
const authValue = (pskId: string, role: 'I' | 'R') => {
  let h = 2166136261;
  for (const c of `${pskId}|${role}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h.toString(16).padStart(8, '0');
};

function localAddress(d: DeviceSpec, cfg: IpsecConfig): Ipv4 {
  return ipOf(d.interfaces.find((i) => i.id === cfg.iface)!)!;
}

function udp(ctx: SimContext, d: DeviceSpec, cfg: IpsecConfig, msg: IkeMessage): Ipv4Packet {
  return {
    kind: 'ipv4',
    dscp: 0,
    ecn: 0,
    identification: nextIpId(ctx, d),
    dontFragment: false,
    moreFragments: false,
    fragmentOffset: 0,
    ttl: 255,
    protocol: IP_PROTO_UDP,
    src: localAddress(d, cfg),
    dst: cfg.peer,
    payload: { kind: 'udp', srcPort: IKE_PORT, dstPort: IKE_PORT, data: [], app: msg },
  };
}

/** Whether a packet leaving `exit` is "interesting" traffic for this router's VPN. */
const interesting = (cfg: IpsecConfig | undefined, exit: InterfaceSpec, p: Ipv4Packet): cfg is IpsecConfig =>
  !!cfg && exit.id === cfg.iface && inNet(p.src, cfg.local) && inNet(p.dst, cfg.remote);

/**
 * Outbound, after routing: encrypt interesting traffic, or start IKE and drop it. Returns true if the
 * packet was handled here (sent through the tunnel or dropped).
 */
export function ipsecOutbound(
  ctx: SimContext,
  d: DeviceSpec,
  exit: InterfaceSpec,
  p: Ipv4Packet,
  send: Send,
): boolean {
  const cfg = d.ipsec;
  if (!interesting(cfg, exit, p)) return false;
  const s = st(ctx, d);
  if (s.state === 'established') {
    const esp: EspPacket = { kind: 'esp', spi: s.spiOut!, seq: s.seq + 1, inner: p };
    set(ctx, d, { seq: s.seq + 1, encaps: s.encaps + 1 });
    const outer: Ipv4Packet = {
      kind: 'ipv4',
      dscp: p.dscp,
      ecn: 0,
      identification: nextIpId(ctx, d),
      dontFragment: false,
      moreFragments: false,
      fragmentOffset: 0,
      ttl: 255,
      protocol: IP_PROTO_ESP,
      src: localAddress(d, cfg),
      dst: cfg.peer,
      payload: esp,
    };
    ctx.step({
      device: d.id,
      kind: 'ipsec',
      layer: 3,
      summary: `${d.label} encrypts ${p.src} → ${p.dst} into ESP and sends it through the tunnel to ${cfg.peer}`,
      decision: {
        rule: 'esp-encrypt',
        detail: `The packet matches the protected traffic (${cfg.local} → ${cfg.remote}) and an IPsec SA is up, so ${d.label} encrypts the whole original packet with ${propText(s.proposal!)} and wraps it in ESP (SPI 0x${s.spiOut!.toString(16)}, sequence ${s.seq + 1}) inside a new IP header: ${localAddress(d, cfg)} → ${cfg.peer}, protocol 50. On the internet only the two gateways' addresses are visible — not the private addresses, ports or data inside.`,
      },
    });
    send(outer);
    return true;
  }
  if (s.state === 'idle' || s.state === 'failed') {
    const retry = s.state === 'failed';
    ctx.step({
      device: d.id,
      kind: 'ipsec',
      layer: 3,
      summary: `${d.label}: ${p.src} → ${p.dst} needs the VPN, but there is no IPsec SA — the packet is dropped and IKE starts`,
      decision: {
        rule: 'ipsec-trigger',
        detail: `This packet is “interesting traffic”: it is going from ${cfg.local} to ${cfg.remote} out of ${cfg.iface}, so it must be encrypted to ${cfg.peer}. No security association exists yet${retry ? ' (the last attempt failed)' : ''}, so ${d.label} drops the packet and starts IKEv2 to build one. That is why the first ping over a new tunnel usually times out — later packets go through once the tunnel is up.`,
      },
    });
    startIke(ctx, d, cfg, send);
    return true;
  }
  ctx.step({
    device: d.id,
    kind: 'ipsec',
    layer: 3,
    summary: `${d.label}: the tunnel to ${cfg.peer} is still being negotiated — ${p.src} → ${p.dst} is dropped`,
    decision: {
      rule: 'ipsec-negotiating',
      detail: 'IKE hasn’t finished, so there are no keys to encrypt with yet.',
    },
  });
  return true;
}

function startIke(ctx: SimContext, d: DeviceSpec, cfg: IpsecConfig, send: Send) {
  const spiI = hex(ctx, 8);
  set(ctx, d, {
    state: 'init-sent',
    role: 'initiator',
    initiatorSpi: spiI,
    responderSpi: undefined,
    failure: undefined,
  });
  const msg: IkeMessage = {
    kind: 'ikev2',
    exchange: 'IKE_SA_INIT',
    fromInitiator: true,
    response: false,
    initiatorSpi: spiI,
    responderSpi: '0000000000000000',
    messageId: 0,
    payloads: ['SA', 'KE', 'Ni'],
    proposals: cfg.proposals,
  };
  ctx.step({
    device: d.id,
    kind: 'ipsec',
    layer: 7,
    summary: `${d.label} sends IKE_SA_INIT to ${cfg.peer}: proposals, a Diffie-Hellman public value and a nonce`,
    decision: {
      rule: 'ike-init-request',
      detail: `The first IKEv2 message (UDP 500), in the clear: ${d.label} offers ${cfg.proposals.map(propText).join(' or ')}, sends its Diffie-Hellman public value (KE) and a random nonce (Ni). Nothing secret is in it — that's the point of Diffie-Hellman: both sides will compute the same shared secret without it ever crossing the network.`,
    },
  });
  send(udp(ctx, d, cfg, msg));
}

/** IKE and ESP addressed to this router. Returns true if handled. */
export function ipsecInput(
  ctx: SimContext,
  d: DeviceSpec,
  ifc: InterfaceSpec,
  frame: EthernetFrame,
  p: Ipv4Packet,
  send: Send,
  forward: (inner: Ipv4Packet) => void,
): boolean {
  const cfg = d.ipsec;
  if (!cfg || p.dst !== localAddress(d, cfg)) return false;
  const l4 = p.payload;
  if (l4.kind === 'esp') {
    const s = st(ctx, d);
    if (s.state !== 'established' || l4.spi !== s.spiIn) {
      ctx.step({
        device: d.id,
        kind: 'ipsec',
        layer: 3,
        ingress: ifc.id,
        frame,
        summary: `${d.label} drops an ESP packet with an unknown SPI`,
        decision: {
          rule: 'esp-unknown-spi',
          detail: 'No IPsec SA matches this SPI, so the packet can’t be decrypted.',
        },
      });
      return true;
    }
    set(ctx, d, { decaps: s.decaps + 1 });
    ctx.step({
      device: d.id,
      kind: 'ipsec',
      layer: 3,
      ingress: ifc.id,
      frame,
      summary: `${d.label} decrypts ESP from ${p.src}: inside is ${l4.inner.src} → ${l4.inner.dst}, which it routes on`,
      decision: {
        rule: 'esp-decrypt',
        detail: `SPI 0x${l4.spi.toString(16)} identifies the IPsec SA. ${d.label} checks the integrity tag (a changed bit would mean a drop) and the sequence number (a repeat would be a replay), decrypts, and removes the outer header. What's left is the original packet, private addresses and all — routed onwards as if it had arrived on the LAN.`,
      },
    });
    forward(l4.inner);
    return true;
  }
  if (l4.kind !== 'udp' || l4.app?.kind !== 'ikev2' || p.src !== cfg.peer) return false;
  ikeInput(ctx, d, cfg, ifc, frame, l4.app, send);
  return true;
}

function ikeInput(
  ctx: SimContext,
  d: DeviceSpec,
  cfg: IpsecConfig,
  ifc: InterfaceSpec,
  frame: EthernetFrame,
  m: IkeMessage,
  send: Send,
) {
  const base = { device: d.id, kind: 'ipsec' as const, layer: 7 as const, ingress: ifc.id, frame };
  const s = st(ctx, d);
  const reply = (msg: Omit<IkeMessage, 'kind' | 'initiatorSpi' | 'fromInitiator' | 'response'>) =>
    send(
      udp(ctx, d, cfg, {
        kind: 'ikev2',
        initiatorSpi: m.initiatorSpi,
        fromInitiator: false,
        response: true,
        ...msg,
      }),
    );

  // ── Responder: IKE_SA_INIT request ──
  if (m.exchange === 'IKE_SA_INIT' && !m.response) {
    const chosen = (m.proposals ?? []).find((o) => cfg.proposals.some((mine) => same(o, mine)));
    if (!chosen) {
      set(ctx, d, { state: 'failed', role: 'responder', failure: 'NO_PROPOSAL_CHOSEN' });
      ctx.step({
        ...base,
        summary: `${d.label} rejects ${m.proposals?.length === 1 ? 'the proposal' : 'every proposal'} from ${cfg.peer}: NO_PROPOSAL_CHOSEN`,
        decision: {
          rule: 'ike-no-proposal',
          detail: `${cfg.peer} offered ${(m.proposals ?? []).map(propText).join(' or ')}; ${d.label} only accepts ${cfg.proposals.map(propText).join(' or ')}. With nothing in common there is no safe way to continue, so it answers with the notification NO_PROPOSAL_CHOSEN. On IOS: “%IKEV2-5-…: Failed to find a matching policy” — compare both ends' proposals.`,
        },
      });
      reply({
        exchange: 'IKE_SA_INIT',
        responderSpi: '0000000000000000',
        messageId: 0,
        payloads: ['N(NO_PROPOSAL_CHOSEN)'],
        notify: 'NO_PROPOSAL_CHOSEN',
      });
      return;
    }
    const spiR = hex(ctx, 8);
    set(ctx, d, {
      state: 'init-received',
      role: 'responder',
      initiatorSpi: m.initiatorSpi,
      responderSpi: spiR,
      proposal: chosen,
      failure: undefined,
    });
    ctx.step({
      ...base,
      summary: `${d.label} accepts ${propText(chosen)} and answers IKE_SA_INIT`,
      decision: {
        rule: 'ike-init-response',
        detail: `${d.label} picks the first offered proposal it also allows (${propText(chosen)}) and replies with its own Diffie-Hellman public value (KE) and nonce (Nr). Both sides now compute the same shared secret, and from it the keys that encrypt everything from here on.`,
      },
    });
    reply({
      exchange: 'IKE_SA_INIT',
      responderSpi: spiR,
      messageId: 0,
      payloads: ['SA', 'KE', 'Nr'],
      proposals: [chosen],
    });
    return;
  }

  // ── Initiator: IKE_SA_INIT response ──
  if (m.exchange === 'IKE_SA_INIT' && m.response && s.state === 'init-sent') {
    if (m.notify) {
      set(ctx, d, { state: 'failed', failure: m.notify });
      ctx.step({
        ...base,
        kind: 'ipsec',
        summary: `${d.label}: ${cfg.peer} answered NO_PROPOSAL_CHOSEN — the tunnel can’t come up`,
        decision: {
          rule: 'ike-failed',
          detail: `The two gateways have no proposal in common. Until one of them is changed, every packet for ${cfg.remote} is dropped. This is one of the most common VPN faults: compare encryption, integrity, PRF and DH group on both ends.`,
        },
      });
      return;
    }
    const spiIn = ctx.rng.int(0x10000000, 0x7fffffff);
    set(ctx, d, { state: 'auth-sent', responderSpi: m.responderSpi, proposal: m.proposals?.[0], spiIn });
    ctx.step({
      ...base,
      summary: `${d.label} sends IKE_AUTH to ${cfg.peer} — now encrypted — proving its identity`,
      decision: {
        rule: 'ike-auth-request',
        detail: `Both sides have the keys, so IKE_AUTH travels inside an encrypted SK payload. It carries ${d.label}'s identity (IDi), an AUTH value computed from the pre-shared key and the earlier messages, the IPsec proposal for the data, and the traffic selectors: ${cfg.local} ↔ ${cfg.remote}. It also proposes the SPI ${cfg.peer} should use when sending to ${d.label}.`,
      },
    });
    send(
      udp(ctx, d, cfg, {
        kind: 'ikev2',
        exchange: 'IKE_AUTH',
        fromInitiator: true,
        response: false,
        initiatorSpi: s.initiatorSpi!,
        responderSpi: m.responderSpi,
        messageId: 1,
        payloads: ['SK {IDi, AUTH, SA, TSi, TSr}'],
        auth: authValue(cfg.pskId, 'I'),
        childSpi: spiIn,
        trafficSelectors: { local: cfg.local, remote: cfg.remote },
      }),
    );
    return;
  }

  // ── Responder: IKE_AUTH request ──
  if (m.exchange === 'IKE_AUTH' && !m.response && s.state === 'init-received') {
    if (m.auth !== authValue(cfg.pskId, 'I')) {
      set(ctx, d, { state: 'failed', failure: 'AUTHENTICATION_FAILED' });
      ctx.step({
        ...base,
        summary: `${d.label} can’t verify ${cfg.peer}’s AUTH value: AUTHENTICATION_FAILED`,
        decision: {
          rule: 'ike-auth-failed',
          detail: `${d.label} computes what the AUTH value should be from its own pre-shared key and gets something different: the two ends have different keys. It answers AUTHENTICATION_FAILED and deletes the half-built IKE SA. Note the algorithms matched — the failure is in the second exchange, not the first.`,
        },
      });
      reply({
        exchange: 'IKE_AUTH',
        responderSpi: s.responderSpi!,
        messageId: 1,
        payloads: ['SK {N(AUTHENTICATION_FAILED)}'],
        notify: 'AUTHENTICATION_FAILED',
      });
      return;
    }
    const spiIn = ctx.rng.int(0x10000000, 0x7fffffff);
    set(ctx, d, { state: 'established', spiIn, spiOut: m.childSpi });
    ctx.step({
      ...base,
      summary: `${d.label} authenticates ${cfg.peer} and brings the IPsec SA up`,
      decision: {
        rule: 'ipsec-established',
        detail: `The AUTH value checks out, so ${cfg.peer} has the same pre-shared key. ${d.label} agrees the traffic selectors (${cfg.local} ↔ ${cfg.remote}) and replies with its own identity and AUTH. The IPsec SA is up on this side: it sends ESP with SPI 0x${m.childSpi!.toString(16)} and expects SPI 0x${spiIn.toString(16)}.`,
      },
    });
    reply({
      exchange: 'IKE_AUTH',
      responderSpi: s.responderSpi!,
      messageId: 1,
      payloads: ['SK {IDr, AUTH, SA, TSi, TSr}'],
      auth: authValue(cfg.pskId, 'R'),
      childSpi: spiIn,
      trafficSelectors: { local: cfg.local, remote: cfg.remote },
    });
    return;
  }

  // ── Initiator: IKE_AUTH response ──
  if (m.exchange === 'IKE_AUTH' && m.response && s.state === 'auth-sent') {
    if (m.notify || m.auth !== authValue(cfg.pskId, 'R')) {
      set(ctx, d, { state: 'failed', failure: m.notify ?? 'AUTHENTICATION_FAILED' });
      ctx.step({
        ...base,
        summary: `${d.label}: authentication with ${cfg.peer} failed — the tunnel can’t come up`,
        decision: {
          rule: 'ike-failed',
          detail: `${cfg.peer} rejected ${d.label}'s AUTH: the pre-shared keys differ. Every packet for ${cfg.remote} will be dropped until they match.`,
        },
      });
      return;
    }
    set(ctx, d, { state: 'established', spiOut: m.childSpi });
    ctx.step({
      ...base,
      summary: `${d.label}: the IPsec tunnel to ${cfg.peer} is up`,
      decision: {
        rule: 'ipsec-established',
        detail: `${cfg.peer} proved it has the same key, and the IPsec SA is up in both directions: four messages, two round trips. From now on traffic between ${cfg.local} and ${cfg.remote} is encrypted with ESP.`,
      },
    });
  }
}
