import { describe, expect, it } from 'vitest';
import { artifactLevel } from './shared';

describe('artifactLevel', () => {
  it('shows the level the game shows (server level minus one)', () => {
    expect(artifactLevel('Lv21 #75544')).toBe(' (+20)');
    expect(artifactLevel('Lv1 #75544')).toBe(' (+0)');
  });
  it('shows nothing when the value has no level', () => {
    expect(artifactLevel(5)).toBe('');
    expect(artifactLevel('#75544')).toBe('');
  });
});
