export const normalizeLocalhost = (host: string): string =>
  host === 'localhost' ? '127.0.0.1' : host;
