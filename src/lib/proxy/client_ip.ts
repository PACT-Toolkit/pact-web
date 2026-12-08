export const inboundClientIp = (headers: Headers): string | undefined => {
  const xff = headers.get('x-forwarded-for');
  if (xff) {
    const hops = xff
      .split(',')
      .map((hop) => hop.trim())
      .filter(Boolean);
    const rightmost = hops.at(-1);
    if (rightmost) return rightmost;
  }

  return headers.get('x-real-ip') ?? undefined;
};

export const appendForwardedFor = (
  existing: string | null | undefined,
  clientIp: string | undefined
): string | undefined => {
  if (!clientIp) return existing ?? undefined;

  return existing ? `${existing}, ${clientIp}` : clientIp;
};
