import path from 'node:path';

export function isPathInside(parent: string, candidate: string): boolean {
  const relative = path.relative(path.resolve(parent), path.resolve(candidate));
  return relative === '' || (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative));
}

export function assertPathInside(parent: string, candidate: string): void {
  if (!isPathInside(parent, candidate)) {
    throw new Error(`Refusing filesystem operation outside the managed directory: ${candidate}`);
  }
}

export function safeName(value: string): string {
  const cleaned = value.trim().replace(/[<>:"/\\|?*\x00-\x1F]/g, '-').replace(/[. ]+$/g, '');
  if (!cleaned || cleaned === '.' || cleaned === '..') throw new Error('A valid name is required.');
  return cleaned.slice(0, 80);
}
