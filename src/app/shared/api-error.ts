import { TranslateService } from '@ngx-translate/core';

export const errorKeys = new Map<string, string>(Object.entries({
  INVALID_EMAIL: 'REGISTER.EMAIL_REQUIRED', SHORT_PASSWORD: 'API_ERRORS.SHORT_PASSWORD',
  EMPTY_SELECTION: 'PLATES.PLEASE_SELECT',
  NETWORK: 'API_ERRORS.NETWORK', SERVER: 'API_ERRORS.SERVER', INVALID: 'API_ERRORS.INVALID',
  FORBIDDEN: 'API_ERRORS.FORBIDDEN', NOT_FOUND: 'API_ERRORS.NOT_FOUND',
  CONFLICT: 'API_ERRORS.CONFLICT', UNAVAILABLE: 'API_ERRORS.UNAVAILABLE',
  GOOGLE_LOGIN: 'API_ERRORS.GOOGLE_LOGIN', ALREADY_SHARED: 'API_ERRORS.ALREADY_SHARED',
  NOT_MEMBER: 'API_ERRORS.NOT_MEMBER', NO_SUBSCRIPTION: 'API_ERRORS.NO_SUBSCRIPTION',
  NO_DISHES: 'API_ERRORS.NO_DISHES', SESSION: 'PLATE_DETAILS.AUTH_REQUIRED',
  CREDENTIALS: 'LOGIN.FAILED', GOOGLE_PASSWORD: 'ACCOUNT.GOOGLE_PASSWORD',
  WRONG_PASSWORD: 'ACCOUNT.WRONG_PASSWORD', MISMATCH: 'REGISTER.PASSWORD_MISMATCH',
  EMAIL_USED: 'PROFILE.EMAIL_USED', EMAIL_UNKNOWN: 'FAMILY.NOT_FOUND',
  ALREADY_MEMBER: 'FAMILY.ALREADY_MEMBER', ONE_FAMILY: 'FAMILY.ONE_FAMILY',
  CHEF_LIMIT: 'FAMILY.CHEF_LIMIT', MEMBER_LIMIT: 'FAMILY.MEMBER_LIMIT_REACHED',
  FAMILY_PERMISSION: 'FAMILY.NO_PERMISSION'
}));

export function apiErrorKey(error: unknown, fallback = 'API_ERRORS.SERVER'): string {
  const { status, error: body } = (error || {}) as { status?: number; error?: { code?: string } };
  if (status === 0) return 'API_ERRORS.NETWORK';
  const key = errorKeys.get(body?.code || '');
  if (key) return key;
  if (status === 401 && fallback !== 'LOGIN.FAILED') return 'PLATE_DETAILS.AUTH_REQUIRED';
  if (status === 403) return 'API_ERRORS.FORBIDDEN';
  if (status === 503 || status === 429) return 'API_ERRORS.UNAVAILABLE';
  return fallback;
}

export function apiMessage(tr: TranslateService, error: unknown, fallback?: string): string {
  return tr.instant(apiErrorKey(error, fallback), { max: 10 });
}

export function batchMessage(tr: TranslateService, errors: { error: string }[]): string {
  const reasons = new Set(errors.map(e => errorKeys.get(e.error) || 'API_ERRORS.SERVER'));
  return [tr.instant('SHARED_PLATES.FAILED_COUNT', { count: errors.length }),
    ...Array.from(reasons, key => tr.instant(key, { max: 10 }))].join(' · ');
}
