/**
 * Joining a WPA2- or WPA3-Personal network, message by message, for the WPA handshake explainer.
 *
 * Modelled structurally: the message order, contents and outcomes follow IEEE 802.11 (RSN, the
 * 4-way handshake, SAE), but nonces and MICs are illustrative stand-ins, not real cryptography.
 *   - WPA2-Personal: open-system authentication and association, then the 4-way handshake. Both
 *     sides derive the PMK from the passphrase and SSID; a wrong passphrase shows up as a MIC
 *     mismatch in message 2. Anyone who captures messages 1 and 2 can test passphrase guesses
 *     offline.
 *   - WPA3-Personal: SAE (Commit and Confirm) replaces open authentication; a wrong passphrase fails
 *     at Confirm, and a capture gives nothing to guess against offline. PMF is mandatory.
 *   - Without Protected Management Frames, forged deauthentication frames disconnect clients.
 */

export type Security = 'wpa2' | 'wpa3';
export type Party = 'Client' | 'AP' | 'Attacker';

export interface WpaOptions {
  security: Security;
  wrongPassphrase: boolean;
  attacker: boolean;
  /** 802.11w Protected Management Frames (always on with WPA3). */
  pmf: boolean;
}

export interface WpaMessage {
  id: string;
  from: Party;
  to: Party | 'everyone';
  name: string;
  fields: string[];
  note: string;
  status: 'ok' | 'fail' | 'attack' | 'blocked';
}

export interface WpaRun {
  messages: WpaMessage[];
  connected: boolean;
  summary: string;
}

/** A short deterministic hex string standing in for a nonce or MIC. */
export function fakeHex(seed: string, bytes = 6): string {
  let h = 2166136261;
  let out = '';
  for (let i = 0; out.length < bytes * 2; i++) {
    for (const c of `${seed}#${i}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    out += h.toString(16).padStart(8, '0');
  }
  return out.slice(0, bytes * 2);
}

const SSID = 'CorpWiFi';

export function joinNetwork(o: WpaOptions): WpaRun {
  const pmf = o.security === 'wpa3' || o.pmf;
  const clientPass = o.wrongPassphrase ? 'wrong-guess' : 'right-passphrase';
  const msgs: WpaMessage[] = [];
  const add = (m: WpaMessage) => msgs.push(m);
  const aNonce = fakeHex('anonce');
  const sNonce = fakeHex('snonce');
  const micClient = fakeHex(`mic|${clientPass}|${aNonce}|${sNonce}`);
  const micExpected = fakeHex(`mic|right-passphrase|${aNonce}|${sNonce}`);

  if (o.attacker && !pmf)
    add({
      id: 'deauth',
      from: 'Attacker',
      to: 'Client',
      name: 'Deauthentication (forged)',
      fields: ['Source: the AP’s MAC (spoofed)', 'Reason: 7 (class 3 frame from non-associated station)'],
      note: 'Without Protected Management Frames, management frames carry no integrity check, so anyone can forge a deauthentication “from” the AP. The client drops off and reconnects — and the attacker gets to watch the handshake.',
      status: 'attack',
    });
  else if (o.attacker && pmf)
    add({
      id: 'deauth',
      from: 'Attacker',
      to: 'Client',
      name: 'Deauthentication (forged) — ignored',
      fields: ['Source: the AP’s MAC (spoofed)', 'No valid integrity check (MIC)'],
      note: 'With Protected Management Frames (802.11w), deauthentication frames to an associated client must be protected. A forged one fails the check and is ignored — the client stays connected.',
      status: 'blocked',
    });

  add({
    id: 'probe-req',
    from: 'Client',
    to: 'everyone',
    name: 'Probe Request',
    fields: [`SSID: ${SSID}`, 'Supported rates'],
    note: 'The client asks whether the network is here (APs also announce themselves in Beacons several times a second).',
    status: 'ok',
  });
  add({
    id: 'probe-resp',
    from: 'AP',
    to: 'Client',
    name: 'Probe Response',
    fields: [
      `SSID: ${SSID}`,
      `RSN: ${o.security === 'wpa3' ? 'AKM SAE' : 'AKM PSK'}, cipher CCMP (AES)`,
      `PMF: ${o.security === 'wpa3' ? 'required' : pmf ? 'capable' : 'off'}`,
    ],
    note: 'The RSN information element tells the client how this network authenticates (PSK or SAE) and encrypts (CCMP — AES in counter mode with CBC-MAC).',
    status: 'ok',
  });

  if (o.security === 'wpa2') {
    add({
      id: 'auth',
      from: 'Client',
      to: 'AP',
      name: 'Authentication (open system) — request and response',
      fields: ['Algorithm: open system', 'Status: success'],
      note: 'A leftover from the original 802.11 standard: it always succeeds. The real authentication happens later, in the 4-way handshake.',
      status: 'ok',
    });
  } else {
    const fail = o.wrongPassphrase;
    add({
      id: 'sae-commit',
      from: 'Client',
      to: 'AP',
      name: 'SAE Commit (both ways)',
      fields: ['Scalar and element derived from the passphrase and a random secret'],
      note: 'SAE (Simultaneous Authentication of Equals, the Dragonfly exchange) is a password-authenticated key exchange. Each side proves it knows the passphrase without revealing anything that could be tested offline.',
      status: 'ok',
    });
    add({
      id: 'sae-confirm',
      from: 'Client',
      to: 'AP',
      name: fail ? 'SAE Confirm — mismatch' : 'SAE Confirm (both ways)',
      fields: [fail ? 'Confirm values don’t match' : 'Confirm values match: both sides hold the same PMK'],
      note: fail
        ? 'The client used a different passphrase, so the Confirm values don’t match and the AP refuses. Every guess needs a fresh, live exchange with the AP — which can be rate-limited and noticed.'
        : 'Both sides now share a fresh PMK. Even someone who knew the passphrase and recorded this exchange couldn’t decrypt the session afterwards (forward secrecy).',
      status: fail ? 'fail' : 'ok',
    });
    if (fail) {
      if (o.attacker)
        add({
          id: 'capture',
          from: 'Attacker',
          to: 'everyone',
          name: 'Captured exchange — nothing to crack',
          fields: ['SAE Commit and Confirm messages'],
          note: 'There is no offline dictionary attack on SAE: a captured exchange can’t be used to test guesses at leisure.',
          status: 'blocked',
        });
      return {
        messages: msgs,
        connected: false,
        summary: 'The wrong passphrase fails at SAE Confirm, before the client even associates.',
      };
    }
  }

  add({
    id: 'assoc',
    from: 'Client',
    to: 'AP',
    name: 'Association Request and Response',
    fields: ['Capabilities, chosen RSN settings', 'Association ID: 1'],
    note: 'The client joins the BSS; the AP assigns it an association ID. It still can’t send data until keys are installed.',
    status: 'ok',
  });
  add({
    id: 'm1',
    from: 'AP',
    to: 'Client',
    name: 'EAPOL Key — message 1 of 4',
    fields: [`ANonce: ${aNonce}`],
    note:
      o.security === 'wpa2'
        ? `Both sides already know the PMK: PBKDF2 of the passphrase and the SSID “${SSID}”. Now the AP sends a random ANonce; the client picks an SNonce and derives the PTK — the session keys — from the PMK, both nonces and both MAC addresses.`
        : 'The PMK came from SAE. The rest is the same 4-way handshake as WPA2: the AP’s random ANonce, then the client derives the session keys (PTK).',
    status: 'ok',
  });
  const micFail = o.security === 'wpa2' && o.wrongPassphrase;
  add({
    id: 'm2',
    from: 'Client',
    to: 'AP',
    name: micFail ? 'EAPOL Key — message 2 of 4 (MIC fails)' : 'EAPOL Key — message 2 of 4',
    fields: [`SNonce: ${sNonce}`, `MIC: ${micClient}${micFail ? ` (AP expected ${micExpected})` : ''}`],
    note: micFail
      ? 'The client derived its keys from the wrong passphrase, so its MIC doesn’t match what the AP computes. The AP discards the message; the client tries again and eventually reports a wrong password.'
      : 'The client’s SNonce, protected by a MIC computed with its new keys. The AP derives the same PTK and checks the MIC — proof that the client knows the passphrase, without the passphrase ever being sent.',
    status: micFail ? 'fail' : 'ok',
  });
  if (o.attacker && o.security === 'wpa2')
    add({
      id: 'capture',
      from: 'Attacker',
      to: 'everyone',
      name: 'Captured messages 1 and 2',
      fields: ['SSID, both MAC addresses, ANonce, SNonce, MIC'],
      note: 'That is everything needed for an offline dictionary attack: for each guess, compute PMK → PTK → MIC and compare. A weak or common passphrase falls in minutes on a GPU; a long random one practically never. This is why WPA2-Personal needs a strong passphrase — and why WPA3 replaced it.',
      status: 'attack',
    });
  if (micFail)
    return {
      messages: msgs,
      connected: false,
      summary: 'The wrong passphrase fails at message 2: the MIC doesn’t match.',
    };
  add({
    id: 'm3',
    from: 'AP',
    to: 'Client',
    name: 'EAPOL Key — message 3 of 4',
    fields: [
      `ANonce: ${aNonce}`,
      'GTK (group key), encrypted',
      'Install: yes',
      `MIC: ${fakeHex(`m3|${aNonce}`)}`,
    ],
    note: 'The AP proves it has the same keys and sends the group key (GTK), used for broadcast and multicast frames, encrypted.',
    status: 'ok',
  });
  add({
    id: 'm4',
    from: 'Client',
    to: 'AP',
    name: 'EAPOL Key — message 4 of 4',
    fields: [`MIC: ${fakeHex(`m4|${sNonce}`)}`],
    note: 'The client confirms; both install the keys. From now on every data frame is encrypted with CCMP (AES), and the DHCP Discover that follows is the first protected frame.',
    status: 'ok',
  });
  return {
    messages: msgs,
    connected: true,
    summary:
      o.security === 'wpa2'
        ? o.attacker
          ? 'Connected — but the attacker now holds what they need to try passphrases offline.'
          : 'Connected: keys derived without the passphrase ever crossing the air.'
        : 'Connected, with SAE: no offline guessing, forward secrecy and protected management frames.',
  };
}
