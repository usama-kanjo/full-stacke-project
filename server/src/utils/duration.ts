const UNIT_MS = {
  s: 1_000,
  m: 60_000,
  h: 3_600_000,
  d: 86_400_000,
} as const;

/**
 * Converts a short duration string such as "15m", "30d", "2h" or "45s"
 * into milliseconds.
 */
export const parseDurationMs = (value: string): number => {
  const match = /^(\d+)([smhd])$/.exec(value);

  if (!match) {
    throw new Error(
      `Invalid duration: "${value}". Expected format like "15m", "30d", "1h"`,
    );
  }

  const amount = Number(match[1]);
  const unit = match[2] as keyof typeof UNIT_MS;

  return amount * UNIT_MS[unit];
};
