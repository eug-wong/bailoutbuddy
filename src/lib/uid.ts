/** Compact unique-ish id (11 chars), matching the shape used by the original `uid` package. */
export function uid(length = 11): string {
  const chars = "0123456789abcdefghijklmnopqrstuvwxyz";
  let out = "";
  for (let i = 0; i < length; i++) {
    out += chars[(Math.random() * chars.length) | 0];
  }
  return out;
}
