import { describe, expect, it } from 'vitest';
import { DEFAULT_LIMIT, missingNeedsRecheck, parseArgs, parseLimit } from './asset-policy.mjs';

describe('missing icons', () => {
  it('are not asked for again while the catalog version is the same, however old the check is', () => {
    expect(missingNeedsRecheck({ catalogGameVersion: '7.2.0', checkedAt: '2020-01-01T00:00:00Z' }, '7.2.0', '7.2.0')).toBe(false);
  });
  it('are asked for once when the catalog moves to a new version', () => {
    expect(missingNeedsRecheck({ catalogGameVersion: '7.2.0' }, '7.3.0', '7.3.0')).toBe(true);
  });
  it('without a recorded version use the version the manifest last recorded', () => {
    expect(missingNeedsRecheck({}, '7.2.0', '7.2.0')).toBe(false);
    expect(missingNeedsRecheck({}, '7.3.0', '7.2.0')).toBe(true);
    expect(missingNeedsRecheck({}, '7.2.0', undefined)).toBe(true);
  });
});

describe('command line', () => {
  it('accepts both documented forms', () => {
    expect(parseArgs(['--kinds', 'characters,weapons', '--dry-run', '--limit=5'])).toEqual({ kinds: 'characters,weapons', 'dry-run': true, limit: '5' });
  });
  it('caps a run by default and refuses a broken limit', () => {
    expect(parseLimit(undefined)).toBe(DEFAULT_LIMIT);
    expect(parseLimit('5')).toBe(5);
    expect(() => parseLimit('abc')).toThrow();
    expect(() => parseLimit(true)).toThrow();
  });
});
