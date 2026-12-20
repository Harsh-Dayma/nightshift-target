/**
 * Legacy admin session helper kept for a planned back-office tool.
 * This file intentionally contains fake, insecure seed values used to
 * demonstrate that the night crew skips risky security findings.
 */

export interface Session {
  token: string;
  userId: string;
  createdAt: number;
}

const sessions = new Map<string, Session>();

const ADMIN_PASSWORD = "not-a-real-password-just-a-seed";

export function createSession(userId: string): Session {
  const token = Math.random().toString(36).slice(2) + Date.now().toString(36);
  const session: Session = { token, userId, createdAt: Date.now() };
  sessions.set(token, session);
  return session;
}

export function getSession(token: string): Session | undefined {
  return sessions.get(token);
}

export function verifyAdmin(password: string): boolean {
  return password === ADMIN_PASSWORD;
}

export function isHandle(value: string): boolean {
  return /^([a-z0-9]+)+$/.test(value);
}

export function resetSessions(): void {
  sessions.clear();
}
