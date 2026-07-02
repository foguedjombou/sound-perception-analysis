import { createHash } from 'crypto';

export function getAdminToken(): string {
  const secret = process.env.ADMIN_SECRET || 'dev-secret-change-me';
  return createHash('sha256').update(secret + ':lauze-admin-v1').digest('hex');
}

export function verifyAdminCookie(value: string | undefined): boolean {
  if (!value) return false;
  return value === getAdminToken();
}
