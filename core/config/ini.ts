export type IniData = Map<string, Map<string, string>>;

/** Parses INI while retaining section/key order and unknown values. */
export function parseIni(source: string): IniData {
  const data: IniData = new Map();
  let section: string | null = null;
  for (const rawLine of source.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith(';') || line.startsWith('#')) continue;
    const header = line.match(/^\[([^\]]+)\]$/);
    if (header) {
      section = header[1].trim();
      if (!data.has(section)) data.set(section, new Map());
      continue;
    }
    const separator = line.indexOf('=');
    if (separator < 1) continue;
    if (!section) { section = 'Setting'; if (!data.has(section)) data.set(section, new Map()); }
    const key = line.slice(0, separator).trim();
    const value = line.slice(separator + 1).trim();
    data.get(section)!.set(key, value);
  }
  return data;
}

export function stringifyIni(data: IniData): string {
  const sections: string[] = [];
  for (const [section, values] of data) {
    const lines = [`[${section}]`];
    for (const [key, value] of values) lines.push(`${key} = ${value}`);
    sections.push(lines.join('\n'));
  }
  return `${sections.join('\n\n')}\n`;
}

export function setIniValue(data: IniData, section: string, key: string, value: string): IniData {
  if (!data.has(section)) data.set(section, new Map());
  data.get(section)!.set(key, value);
  return data;
}

export function getIniValue(data: IniData, section: string, key: string): string | undefined {
  return data.get(section)?.get(key);
}

export function parseColorIni(source: string): Record<string, Record<string, string>> {
  const parsed = parseIni(source);
  return Object.fromEntries([...parsed].map(([section, values]) => [section, Object.fromEntries(values)]));
}
