export const SAMPLE_SESSION_DURATION_MS = 10_000;

export function createSampleSession(
  durationMs = SAMPLE_SESSION_DURATION_MS,
  now = Date.now(),
) {
  return {
    active: true,
    startedAt: now,
    expiresAt: now + durationMs,
  };
}

export function getRemainingMs(session, now = Date.now()) {
  if (!session) return 0;
  return Math.max(0, session.expiresAt - now);
}

export function isSessionExpired(session, now = Date.now()) {
  if (!session) return true;
  return now >= session.expiresAt;
}

export function formatCountdown(remainingMs) {
  const seconds = Math.max(0, Math.ceil(remainingMs / 1000));
  return `${seconds}s`;
}
