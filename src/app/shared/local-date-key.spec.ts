import { localDateKey } from './local-date-key';

describe('localDateKey', () => {
  it('keeps the local calendar day at both ends of the day', () => {
    expect(localDateKey(new Date(2026, 0, 1, 0, 1))).toBe('2026-01-01');
    expect(localDateKey(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
  });
});
