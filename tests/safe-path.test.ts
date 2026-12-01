import { describe, expect, it } from 'vitest';
import path from 'node:path';
import { isPathInside, safeName } from '../core/filesystem/safe-path.js';

describe('filesystem guards', () => {
  it('allows descendants and rejects traversal', () => {
    const root = path.resolve('/tmp/tuneforge');
    expect(isPathInside(root, path.join(root, 'Themes', 'Carbon'))).toBe(true);
    expect(isPathInside(root, path.resolve(root, '..', 'outside'))).toBe(false);
  });
  it('sanitizes file names', () => {
    expect(safeName('My:Theme?')).toBe('My-Theme-');
    expect(() => safeName('..')).toThrow();
  });
});
