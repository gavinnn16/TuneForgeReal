import { describe, expect, it } from 'vitest';
import { getIniValue, parseColorIni, parseIni, setIniValue, stringifyIni } from '../core/config/ini.js';

describe('INI configuration', () => {
  it('preserves unknown sections, keys and values', () => {
    const source = '; comment\n[Setting]\nspotify_path = C:\\Spotify\nunknown_key = keep-me\n\n[NewSection]\nraw = value';
    const parsed = parseIni(source);
    expect(getIniValue(parsed, 'Setting', 'unknown_key')).toBe('keep-me');
    expect(getIniValue(parsed, 'NewSection', 'raw')).toBe('value');
    expect(parseIni(stringifyIni(parsed))).toEqual(parsed);
  });
  it('adds values without destroying existing settings', () => {
    const parsed = parseIni('[Setting]\nkeep = yes');
    setIniValue(parsed, 'AdditionalOptions', 'current_theme', 'Carbon');
    expect(getIniValue(parsed, 'Setting', 'keep')).toBe('yes');
    expect(getIniValue(parsed, 'AdditionalOptions', 'current_theme')).toBe('Carbon');
  });
  it('parses named color schemes', () => {
    expect(parseColorIni('[Dark]\nmain = 101010\n\n[Light]\nmain = FFFFFF')).toEqual({ Dark: { main: '101010' }, Light: { main: 'FFFFFF' } });
  });
});
