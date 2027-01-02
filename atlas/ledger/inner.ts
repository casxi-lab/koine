// Whether an address is of a network that only those in it reach (koine/0.4/A02/T03, design row 7): the private and the shared ranges of IPv4 (RFC 1918, RFC 6598), the
// unique local one of IPv6 (RFC 4193), and those of a single link (RFC 3927, RFC 4291). It is apart from shared/ask.ts, for a page has no such list.

import { BlockList, isIP } from 'node:net';

const INNER = new BlockList();
for (const [net, prefix] of [['10.0.0.0', 8], ['172.16.0.0', 12], ['192.168.0.0', 16], ['100.64.0.0', 10], ['169.254.0.0', 16]] as const) INNER.addSubnet(net, prefix, 'ipv4');
for (const [net, prefix] of [['fc00::', 7], ['fe80::', 10]] as const) INNER.addSubnet(net, prefix, 'ipv6');

export const isInner = (address: string): boolean => {
  const version = isIP(address);
  return version !== 0 && INNER.check(address, version === 6 ? 'ipv6' : 'ipv4');
};
