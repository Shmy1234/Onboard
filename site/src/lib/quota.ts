export const USER_DAILY_LIMIT = 20;
export const GUEST_DAILY_LIMIT = 50;
export const IP_DAILY_LIMIT = 60;

export function dayKey(now: Date): string {
  return now.toISOString().slice(0, 10);
}

export function guestLimit(raw: string | undefined): number {
  const parsed = Number.parseInt(raw ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : GUEST_DAILY_LIMIT;
}

export function usageKey(userId: string, isGuest: boolean): string {
  return isGuest ? "guest" : `user:${userId}`;
}

export function remaining(limit: number, used: number): number {
  return Math.max(0, limit - used);
}
