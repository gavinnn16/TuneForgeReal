import fs from 'node:fs/promises';
import path from 'node:path';
import { parseColorIni, parseIni, getIniValue, setIniValue, stringifyIni } from '../config/ini.js';
import { safeName } from '../filesystem/safe-path.js';
import type { ThemeRecord } from '../../shared/types.js';

export class ThemeService {
  constructor(private readonly themesRoot: string, private readonly configPath: string) {}

  async init(): Promise<void> {
    await fs.mkdir(this.themesRoot, { recursive: true });
    try { await fs.access(this.configPath); }
    catch {
      await fs.mkdir(path.dirname(this.configPath), { recursive: true });
      const template = `[Setting]\nspotify_path =\nprefs_path =\nspotify_launch_flags =\ncheck_spicetify_upgrade = 1\n\n[Preprocesses]\ndisable_sentry = 0\ndisable_ui_logging = 0\nremove_rtl_rule = 0\nexpose_apis = 0\n\n[AdditionalOptions]\ncurrent_theme =\ncolor_scheme =\nextensions =\ncustom_apps =\ninject_css = 1\ninject_theme_js = 1\nreplace_colors = 1\noverwrite_assets = 0\nsidebar_config =\nhome_config =\n\n[Patch]\n`;
      await fs.writeFile(this.configPath, template, 'utf8');
    }
  }

  async list(): Promise<ThemeRecord[]> {
    await this.init();
    const config = parseIni(await fs.readFile(this.configPath, 'utf8'));
    const active = getIniValue(config, 'AdditionalOptions', 'current_theme') || null;
    const entries = await fs.readdir(this.themesRoot, { withFileTypes: true });
    const themes: ThemeRecord[] = [];
    for (const entry of entries.filter(item => item.isDirectory())) {
      const themePath = path.join(this.themesRoot, entry.name);
      const colorIniPath = path.join(themePath, 'color.ini');
      const cssPath = path.join(themePath, 'user.css');
      const jsPath = path.join(themePath, 'theme.js');
      const [colorIni, userCss, themeJs] = await Promise.all([
        fs.readFile(colorIniPath, 'utf8').catch(() => null),
        fs.access(cssPath).then(() => true).catch(() => false),
        fs.access(jsPath).then(() => true).catch(() => false),
      ]);
      const schemes = colorIni ? Object.keys(parseColorIni(colorIni)) : [];
      themes.push({ name: entry.name, path: themePath, hasColorIni: Boolean(colorIni), hasUserCss: userCss, hasThemeJs: themeJs, schemes, active: entry.name === active });
    }
    return themes.sort((a, b) => a.name.localeCompare(b.name));
  }

  async createStarter(): Promise<ThemeRecord> {
    await this.init();
    const name = 'Carbon';
    const target = path.join(this.themesRoot, name);
    try { await fs.access(target); throw new Error('The Carbon starter theme already exists. Import or edit that copy instead of overwriting it.'); } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
    await fs.mkdir(target, { recursive: true });
    const colorIni = `[Carbon]\ntext = F2F2F2\nsubtext = A7A7A7\nmain = 101114\nsidebar = 0B0C0F\nplayer = 08090B\ncard = 17191E\nshadow = 000000\nselected-row = 282B32\nbutton = E8E8EA\nbutton-active = 1DB954\nbutton-disabled = 53565D\n`;
    const css = `/* TuneForge Carbon starter theme. Edit and preview locally. */\n:root {\n  --tf-carbon-bg: #101114;\n  --tf-carbon-panel: #17191e;\n  --tf-carbon-text: #f2f2f2;\n  --tf-carbon-muted: #a7a7a7;\n  --tf-carbon-accent: #1db954;\n}\n`;
    await fs.writeFile(path.join(target, 'color.ini'), colorIni, 'utf8');
    await fs.writeFile(path.join(target, 'user.css'), css, 'utf8');
    return (await this.list()).find(theme => theme.name === name)!;
  }

  async importFolder(source: string): Promise<ThemeRecord> {
    await this.init();
    const stats = await fs.stat(source);
    if (!stats.isDirectory()) throw new Error('Select a theme folder, not a single file.');
    const name = safeName(path.basename(source));
    const sourceFiles = await fs.readdir(source);
    if (!sourceFiles.includes('color.ini') && !sourceFiles.includes('user.css')) throw new Error('Theme folder needs at least color.ini or user.css.');
    const destination = path.join(this.themesRoot, name);
    if (path.resolve(source) === path.resolve(destination)) throw new Error('That theme is already in the TuneForge library.');
    try { await fs.access(destination); throw new Error(`Theme "${name}" already exists.`); } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
    await fs.cp(source, destination, { recursive: true, dereference: false, filter: async sourcePath => {
      const info = await fs.lstat(sourcePath);
      if (info.isSymbolicLink()) return false;
      return true;
    } });
    const theme = (await this.list()).find(item => item.name === name);
    if (!theme) throw new Error('The selected folder could not be imported.');
    if (!theme.hasColorIni && !theme.hasUserCss) throw new Error('Theme folder needs at least color.ini or user.css.');
    return theme;
  }

  async activate(name: string, scheme?: string): Promise<void> {
    const theme = (await this.list()).find(item => item.name === name);
    if (!theme) throw new Error(`Theme "${name}" was not found.`);
    if (scheme && !theme.schemes.includes(scheme)) throw new Error(`Color scheme "${scheme}" does not exist in ${name}.`);
    const configText = await fs.readFile(this.configPath, 'utf8');
    const config = parseIni(configText);
    setIniValue(config, 'AdditionalOptions', 'current_theme', name);
    setIniValue(config, 'AdditionalOptions', 'color_scheme', scheme || theme.schemes[0] || '');
    await fs.writeFile(`${this.configPath}.tmp`, stringifyIni(config), 'utf8');
    await fs.rename(`${this.configPath}.tmp`, this.configPath);
  }
}
