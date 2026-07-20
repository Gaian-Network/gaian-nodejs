import { describe, expect, it } from 'vitest';
import { buildQuery } from '../request';

describe('buildQuery', () => {
  it('returns "" for undefined params', () => {
    expect(buildQuery(undefined)).toBe('');
  });

  it('returns "" when every value is undefined/null/empty', () => {
    expect(buildQuery({ a: undefined, b: null, c: '' })).toBe('');
  });

  it('sorts keys alphabetically, matching Go url.Values.Encode()', () => {
    expect(buildQuery({ status: 'completed', page: 1, page_size: 20 })).toBe('page=1&page_size=20&status=completed');
  });

  it('omits only the empty entries, keeping the rest', () => {
    expect(buildQuery({ status: undefined, page: 1 })).toBe('page=1');
  });
});
