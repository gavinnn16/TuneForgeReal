import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
  Activity, AlertCircle, ArrowDownToLine, ArrowRight, AudioLines, BadgeCheck, Bell,
  Blocks, BookOpen, Check, ChevronDown, ChevronRight, CircleHelp, Clock3, Code2,
  Command, Compass, Database, Download, ExternalLink, FileCode2, FileText, FolderOpen,
  HardDrive, Home, Layers3, ListMusic, LoaderCircle, LockKeyhole, Palette, Play,
  Plus, RefreshCw, RotateCcw, Search, Settings, ShieldCheck, SlidersHorizontal,
  Sparkles, Terminal, Trash2, Upload, WandSparkles, X,
} from 'lucide-react';
import type { AppSnapshot, BackupRecord, LogRecord, MarketplaceItem, SpotifyInstallation, ThemeRecord } from '../../../shared/types';

type Page = 'overview' | 'marketplace' | 'themes' | 'extensions' | 'custom-apps' | 'snippets' | 'profiles' | 'configuration' | 'backups' | 'spotify' | 'developer' | 'logs' | 'settings';
type ItemKind = 'extensions' | 'custom-apps' | 'snippets';

const navGroups: Array<{ label: string; items: Array<{ id: Page; label: string; icon: typeof Home }> }> = [
  { label: 'Workspace', items: [{ id: 'overview', label: 'Overview', icon: Home }, { id: 'marketplace', label: 'Marketplace', icon: Compass }] },
  { label: 'Customization', items: [{ id: 'themes', label: 'Themes', icon: Palette }, { id: 'extensions', label: 'Extensions', icon: Blocks }, { id: 'custom-apps', label: 'Custom apps', icon: Layers3 }, { id: 'snippets', label: 'CSS snippets', icon: FileCode2 }] },
  { label: 'Management', items: [{ id: 'profiles', label: 'Profiles', icon: SlidersHorizontal }, { id: 'configuration', label: 'Configuration', icon: FileText }, { id: 'backups', label: 'Backups & restore', icon: Database }, { id: 'spotify', label: 'Spotify installation', icon: AudioLines }] },
  { label: 'Development', items: [{ id: 'developer', label: 'Developer tools', icon: Terminal }, { id: 'logs', label: 'Activity logs', icon: Activity }, { id: 'settings', label: 'Settings', icon: Settings }] },
];

const pageTitles: Record<Page, { title: string; subtitle: string }> = {
  overview: { title: 'Overview', subtitle: 'Your Spotify customization workspace, at a glance.' },
  marketplace: { title: 'Marketplace', subtitle: 'Browse verified upstream customization projects.' },
  themes: { title: 'Themes', subtitle: 'Import, inspect and organize your theme library.' },
  extensions: { title: 'Extensions', subtitle: 'Manage local JavaScript extensions.' },
  'custom-apps': { title: 'Custom apps', subtitle: 'Manage custom Spotify sidebar app packages.' },
  snippets: { title: 'CSS snippets', subtitle: 'Keep reusable CSS modifications organized.' },
  profiles: { title: 'Profiles', subtitle: 'Create separate customization setups.' },
  configuration: { title: 'Configuration', subtitle: 'Edit the TuneForge INI configuration.' },
  backups: { title: 'Backups & restore', subtitle: 'Create verified snapshots and recover Spotify files.' },
  spotify: { title: 'Spotify installation', subtitle: 'Detect installations and inspect compatibility.' },
  developer: { title: 'Developer tools', subtitle: 'Inspect the current engine capabilities and roadmap.' },
  logs: { title: 'Activity logs', subtitle: 'See what TuneForge has actually done.' },
  settings: { title: 'Settings', subtitle: 'Application paths and security preferences.' },
};

function App() {
  const [page, setPage] = useState<Page>('overview');
  const [snapshot, setSnapshot] = useState<AppSnapshot | null>(null);
  const [themes, setThemes] = useState<ThemeRecord[]>([]);
  const [marketplace, setMarketplace] = useState<MarketplaceItem[]>([]);
  const [config, setConfig] = useState('');
  const [logs, setLogs] = useState<LogRecord[]>([]);
  const [items, setItems] = useState<Record<ItemKind, string[]>>({ extensions: [], 'custom-apps': [], snippets: [] });
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);
  const [search, setSearch] = useState('');
  const [profileName, setProfileName] = useState('');

  const notify = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 4300);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const next = await window.tuneforge.getSnapshot();
      setSnapshot(next);
      setThemes(next.themes);
      setLogs(next.logs);
    } catch (error) { notify(error instanceof Error ? error.message : String(error), 'error'); }
  }, [notify]);

  useEffect(() => { void refresh(); }, [refresh]);

  const doBusy = async (key: string, action: () => Promise<unknown>) => {
    setBusy(key);
    try { await action(); } catch (error) { notify(error instanceof Error ? error.message : String(error), 'error'); }
    finally { setBusy(null); }
  };

  const refreshItems = async (kind: ItemKind) => {
    const loaded = await window.tuneforge.getInstalledItems(kind);
    setItems(current => ({ ...current, [kind]: loaded }));
  };
  useEffect(() => { if (page === 'extensions') void refreshItems('extensions'); }, [page]);
  useEffect(() => { if (page === 'custom-apps') void refreshItems('custom-apps'); }, [page]);
  useEffect(() => { if (page === 'snippets') void refreshItems('snippets'); }, [page]);
  useEffect(() => { if (page === 'configuration') void window.tuneforge.getConfig().then(setConfig); }, [page]);
  useEffect(() => { if (page === 'logs') void window.tuneforge.getLogs().then(setLogs); }, [page]);
  useEffect(() => {
    if (page === 'marketplace') void window.tuneforge.listMarketplace().then(result => {
      if (result.ok && result.data) setMarketplace(result.data); else notify(result.message, 'error');
    });
  }, [page, notify]);

  const selectedInstallation = snapshot?.spotify.find(item => item.id === snapshot.activeSpotifyId) ?? null;

  async function runResult(key: string, operation: () => Promise<{ ok: boolean; message: string }>, after?: () => Promise<void> | void) {
    setBusy(key);
    try {
      const result = await operation();
      notify(result.message, result.ok ? 'success' : 'error');
      if (result.ok) await after?.();
      await refresh();
    } catch (error) { notify(error instanceof Error ? error.message : String(error), 'error'); }
    finally { setBusy(null); }
  }

  const heading = pageTitles[page];
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-row">
          <div className="brand-mark"><AudioLines size={19} strokeWidth={2.4} /></div>
          <div className="brand-copy"><strong>TUNEFORGE</strong><span>SPOTIFY CUSTOMIZATION</span></div>
          <button className="icon-button subtle" title="Toggle navigation"><ChevronDown size={15} /></button>
        </div>
        <div className="sidebar-context"><span className="context-dot" /><span>{selectedInstallation ? 'Spotify detected' : 'Waiting for Spotify'}</span><span className="context-spacer" /><span className="version-pill">v{snapshot?.appVersion ?? '0.1.0'}</span></div>
        <nav className="nav-scroll">
          {navGroups.map(group => <div className="nav-group" key={group.label}>
            <div className="nav-label">{group.label}</div>
            {group.items.map(item => {
              const Icon = item.icon;
              return <button key={item.id} className={`nav-item ${page === item.id ? 'active' : ''}`} onClick={() => { setPage(item.id); setSearch(''); }}>
                <Icon size={17} strokeWidth={1.8} /><span>{item.label}</span>
                {item.id === 'backups' && snapshot?.backups.length ? <span className="nav-count">{snapshot.backups.length}</span> : null}
              </button>;
            })}
          </div>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-tip"><div className="tip-icon"><ShieldCheck size={16} /></div><div><strong>Local by default</strong><span>Your files stay on this device.</span></div></div>
          <button className="profile-button" onClick={() => setPage('settings')}><div className="avatar">TF</div><div className="profile-user"><strong>TuneForge</strong><span>Desktop workspace</span></div><Settings size={16} /></button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumbs"><span>Workspace</span><ChevronRight size={14} /><strong>{heading.title}</strong></div>
          <div className="topbar-actions">
            <div className="engine-state"><span className="live-dot" />Core engine ready</div>
            <button className="icon-button" title="Refresh workspace" onClick={() => void refresh()}><RefreshCw size={16} /></button>
            <button className="topbar-avatar" onClick={() => setPage('settings')}>G</button>
          </div>
        </header>

        <div className="page-scroll">
          <div className="page-heading">
            <div><div className="eyebrow">TUNEFORGE / {page.toUpperCase().replace('-', ' ')}</div><h1>{heading.title}</h1><p>{heading.subtitle}</p></div>
            <div className="page-heading-actions">
              {page === 'themes' && <><button className="button secondary" onClick={() => void runResult('import-theme', () => window.tuneforge.importTheme().then(r => ({ ok: r.ok, message: r.message })), async () => setThemes(await window.tuneforge.listThemes()))}><Upload size={15} />Import theme</button><button className="button primary" onClick={() => void runResult('create-theme', () => window.tuneforge.createStarterTheme(), async () => setThemes(await window.tuneforge.listThemes()))}><Plus size={15} />New starter theme</button></>}
              {page === 'backups' && <button className="button primary" disabled={!selectedInstallation || busy === 'new-backup'} onClick={() => void runResult('new-backup', () => window.tuneforge.createBackup().then(r => ({ ok: r.ok, message: r.message })))}><Database size={15} />Create backup</button>}
              {page === 'marketplace' && <button className="button secondary" onClick={() => void doBusy('market-refresh', async () => { const result = await window.tuneforge.refreshMarketplace(); if (result.data) setMarketplace(result.data); notify(result.message, result.ok ? 'info' : 'error'); })}><RefreshCw size={15} />Refresh sources</button>}
            </div>
          </div>

          {page === 'overview' && <Overview snapshot={snapshot} selected={selectedInstallation} busy={busy} onNavigate={setPage} onRefresh={refresh} onBackup={() => void runResult('overview-backup', () => window.tuneforge.createBackup().then(r => ({ ok: r.ok, message: r.message })))} onOpenSpotify={() => void runResult('open-spotify', () => window.tuneforge.openSpotify())} />}
          {page === 'marketplace' && <Marketplace items={marketplace} onOpen={(url) => void window.tuneforgeExternal.open(url)} />}
          {page === 'themes' && <Themes themes={themes} busy={busy} onActivate={(name, scheme) => void runResult(`activate-${name}`, () => window.tuneforge.activateTheme(name, scheme), async () => setThemes(await window.tuneforge.listThemes()))} />}
          {page === 'extensions' && <ManagedItems kind="extensions" items={items.extensions} onImport={() => void runResult('import-item', async () => { const r = await window.tuneforge.importItem('extensions'); return r; }, () => refreshItems('extensions'))} onRemove={(name) => void runResult(`remove-${name}`, () => window.tuneforge.removeItem('extensions', name), () => refreshItems('extensions'))} />}
          {page === 'custom-apps' && <ManagedItems kind="custom-apps" items={items['custom-apps']} onImport={() => void runResult('import-item', async () => window.tuneforge.importItem('custom-apps'), () => refreshItems('custom-apps'))} onRemove={(name) => void runResult(`remove-${name}`, () => window.tuneforge.removeItem('custom-apps', name), () => refreshItems('custom-apps'))} />}
          {page === 'snippets' && <ManagedItems kind="snippets" items={items.snippets} onImport={() => void runResult('import-item', async () => window.tuneforge.importItem('snippets'), () => refreshItems('snippets'))} onRemove={(name) => void runResult(`remove-${name}`, () => window.tuneforge.removeItem('snippets', name), () => refreshItems('snippets'))} />}
          {page === 'profiles' && <Profiles profileName={profileName} setProfileName={setProfileName} onCreate={() => void runResult('profile-create', () => window.tuneforge.createProfile(profileName), () => { setProfileName(''); })} />}
          {page === 'configuration' && <Configuration value={config} onChange={setConfig} onSave={() => void runResult('save-config', () => window.tuneforge.saveConfig(config))} />}
          {page === 'backups' && <Backups backups={snapshot?.backups ?? []} busy={busy} selected={selectedInstallation} onVerify={(backup) => void runResult(`verify-${backup.id}`, () => window.tuneforge.verifyBackup(backup.id).then(r => ({ ok: r.ok, message: r.message })))} onRestore={(backup) => { if (window.confirm(`Restore ${backup.id}? This replaces the current Spotify Apps directory. Close Spotify first.`)) void runResult(`restore-${backup.id}`, () => window.tuneforge.restoreBackup(backup.id)); }} />}
          {page === 'spotify' && <Spotify installations={snapshot?.spotify ?? []} activeId={snapshot?.activeSpotifyId ?? null} busy={busy} onDetect={() => void doBusy('detect', async () => { const detected = await window.tuneforge.detectSpotify(); await refresh(); notify(`Detection complete: ${detected.length} installation(s).`, 'info'); })} onSelect={(id) => void runResult('select-spotify', () => window.tuneforge.setActiveSpotify(id))} onOpen={() => void runResult('open-spotify', () => window.tuneforge.openSpotify())} />}
          {page === 'developer' && <Developer />}
          {page === 'logs' && <Logs logs={logs} search={search} setSearch={setSearch} />}
          {page === 'settings' && <SettingsPage dataDirectory={snapshot?.dataDirectory ?? ''} onOpenData={() => void window.tuneforge.openDataDirectory()} />}
        </div>
      </main>
      {toast && <div className={`toast ${toast.type}`}><span className="toast-icon">{toast.type === 'success' ? <Check size={16} /> : toast.type === 'error' ? <AlertCircle size={16} /> : <Bell size={16} />}</span><span>{toast.message}</span><button onClick={() => setToast(null)}><X size={14} /></button></div>}
    </div>
  );
}

function Overview({ snapshot, selected, busy, onNavigate, onBackup, onOpenSpotify }: { snapshot: AppSnapshot | null; selected: SpotifyInstallation | null; busy: string | null; onNavigate: (page: Page) => void; onRefresh: () => Promise<void>; onBackup: () => void; onOpenSpotify: () => void }) {
  const stats = [
    { label: 'Themes installed', value: snapshot?.themes.length ?? 0, icon: Palette, color: 'violet' },
    { label: 'Extensions', value: snapshot?.extensionCount ?? 0, icon: Blocks, color: 'blue' },
    { label: 'Custom apps', value: snapshot?.customAppCount ?? 0, icon: Layers3, color: 'amber' },
    { label: 'Backups stored', value: snapshot?.backups.length ?? 0, icon: Database, color: 'green' },
  ];
  return <>
    <div className="hero-panel">
      <div className="hero-content"><div className="hero-badge"><span className="live-dot" /> TUNEFORGE CORE ONLINE</div><h2>Your Spotify.<br /><span>Your setup.</span></h2><p>One workspace for themes, extensions, customization files and recovery tools.</p><div className="hero-actions"><button className="button primary" onClick={() => onNavigate('themes')}><WandSparkles size={15} />Explore themes <ArrowRight size={15} /></button><button className="button glass" onClick={onOpenSpotify}><Play size={15} />Open Spotify</button></div></div>
      <div className="hero-orbit"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit-core"><AudioLines size={52} strokeWidth={1.2} /></div><span className="orbit-node node-a" /><span className="orbit-node node-b" /><span className="orbit-node node-c" /></div>
      <div className="hero-foot"><span><ShieldCheck size={14} /> Local-first architecture</span><span><LockKeyhole size={14} /> Secure IPC</span><span><Activity size={14} /> Shared core engine</span></div>
    </div>
    <div className="section-head"><div><h2>Workspace overview</h2><p>Installed customization resources and recovery status.</p></div><button className="text-button" onClick={() => onNavigate('spotify')}>Manage Spotify <ArrowRight size={14} /></button></div>
    <div className="stats-grid">{stats.map(stat => { const Icon = stat.icon; return <div className="stat-card" key={stat.label}><div className={`stat-icon ${stat.color}`}><Icon size={17} /></div><div className="stat-value">{stat.value}</div><div className="stat-label">{stat.label}</div><div className="stat-line" /></div>; })}</div>
    <div className="overview-columns">
      <div className="panel installation-panel"><div className="panel-heading"><div><span className="panel-kicker">SYSTEM STATUS</span><h3>Spotify installation</h3></div><span className={`status-chip ${selected ? 'good' : 'neutral'}`}><span />{selected ? 'Detected' : 'Not detected'}</span></div>
        {selected ? <><div className="install-name"><div className="spotify-symbol"><AudioLines size={19} /></div><div><strong>Spotify Desktop</strong><span>{selected.type.toUpperCase()} INSTALLATION</span></div></div><div className="detail-grid"><div><span>Version</span><strong>{selected.version ?? 'Not available'}</strong></div><div><span>Process</span><strong>{selected.running ? 'Running' : 'Not running'}</strong></div><div className="wide"><span>Install location</span><strong className="path-text">{selected.path}</strong></div></div></> : <div className="empty-inline"><div className="empty-icon"><AudioLines size={18} /></div><div><strong>No Spotify install found</strong><span>Check the installation path or run detection again.</span></div></div>}
        <button className="button secondary full" onClick={() => onNavigate('spotify')}>View installation details <ArrowRight size={14} /></button>
      </div>
      <div className="panel quick-panel"><div className="panel-heading"><div><span className="panel-kicker">SHORTCUTS</span><h3>Quick actions</h3></div><Command size={18} className="dim-icon" /></div>
        <button className="quick-action" onClick={onBackup} disabled={!selected || busy !== null}><div className="quick-icon green"><Database size={17} /></div><div><strong>Create backup</strong><span>Snapshot Spotify's Apps folder</span></div><ArrowRight size={15} /></button>
        <button className="quick-action" onClick={() => onNavigate('marketplace')}><div className="quick-icon violet"><Compass size={17} /></div><div><strong>Browse Marketplace</strong><span>Explore upstream catalogs</span></div><ArrowRight size={15} /></button>
        <button className="quick-action" onClick={() => onNavigate('configuration')}><div className="quick-icon blue"><SlidersHorizontal size={17} /></div><div><strong>Configuration</strong><span>View your TuneForge config</span></div><ArrowRight size={15} /></button>
      </div>
    </div>
    <div className="notice-card"><div className="notice-icon"><CircleHelp size={18} /></div><div><strong>What's connected right now?</strong><p>Spotify detection, local theme storage, configuration editing and verified backups are functional. Spotify file injection and in-client extension execution are not enabled yet.</p></div><button className="text-button" onClick={() => onNavigate('developer')}>View roadmap <ArrowRight size={14} /></button></div>
  </>;
}

function Marketplace({ items, onOpen }: { items: MarketplaceItem[]; onOpen: (url: string) => void }) {
  const [filter, setFilter] = useState('all');
  const visible = items.filter(item => filter === 'all' || item.category === filter);
  return <>
    <div className="market-banner"><div className="market-graphic"><Blocks size={29} /></div><div><span className="panel-kicker">UPSTREAM SOURCE INDEX</span><h2>Start with the real ecosystem.</h2><p>These links go to actual Spicetify repositories. TuneForge does not invent package listings or claim one-click installs that are not implemented.</p></div><div className="source-count"><strong>{items.length}</strong><span>verified sources</span></div></div>
    <div className="catalog-toolbar"><div className="filter-tabs">{['all', 'source', 'theme', 'extension', 'custom-app', 'snippet'].map(value => <button className={filter === value ? 'selected' : ''} onClick={() => setFilter(value)} key={value}>{value === 'all' ? 'All sources' : value === 'source' ? 'Upstream projects' : value.replace('-', ' ')}</button>)}</div><div className="catalog-count">{visible.length} source{visible.length === 1 ? '' : 's'}</div></div>
    <div className="source-grid">{visible.map(item => <div className="source-card" key={item.id}><div className="source-card-top"><div className="source-icon"><Blocks size={20} /></div><span className="verified-label"><BadgeCheck size={13} /> Upstream</span></div><div className="source-type">{item.category === 'source' ? 'upstream project' : item.category.replace('-', ' ')}</div><h3>{item.name}</h3><p>{item.description}</p><div className="source-meta"><span><Code2 size={13} />{item.repository}</span><span className="license-pill">GitHub</span></div><button className="button secondary full" onClick={() => onOpen(item.url)}>Open repository <ExternalLink size={14} /></button></div>)}</div>
    <div className="notice-card"><div className="notice-icon"><AlertCircle size={18} /></div><div><strong>Direct package installation is not wired yet</strong><p>Marketplace package ingestion needs the live upstream index and package manifest formats mapped first. This page currently exposes verified project sources only.</p></div></div>
  </>;
}

function Themes({ themes, busy, onActivate }: { themes: ThemeRecord[]; busy: string | null; onActivate: (name: string, scheme?: string) => void }) {
  return <>
    <div className="subsection-intro"><div><h2>Your theme library</h2><p>Themes are stored locally and checked for supported files.</p></div><span className="count-pill">{themes.length} installed</span></div>
    {themes.length ? <div className="theme-grid">{themes.map((theme, index) => <div className={`theme-card ${theme.active ? 'theme-active' : ''}`} key={theme.name}><div className={`theme-preview preview-${index % 4}`}><div className="preview-top"><span /><span /><span /></div><div className="preview-layout"><div className="preview-side"><i /><i /><i /><i /></div><div className="preview-body"><div className="preview-heading" /><div className="preview-row"><b /><b /><b /></div><div className="preview-wide" /></div></div><div className="preview-player"><i /><b /><i /></div>{theme.active && <span className="active-ribbon"><Check size={12} /> Selected</span>}</div><div className="theme-card-info"><div><h3>{theme.name}</h3><span>{theme.schemes.length ? `${theme.schemes.length} color scheme${theme.schemes.length > 1 ? 's' : ''}` : 'No color.ini schemes'}</span></div><span className="theme-status">{theme.hasColorIni ? 'COLOR.INI' : 'CSS ONLY'}</span></div><div className="file-chips">{theme.hasColorIni && <span>color.ini</span>}{theme.hasUserCss && <span>user.css</span>}{theme.hasThemeJs && <span>theme.js</span>}</div><div className="theme-card-footer"><span className="muted-meta">{theme.path.split(/[\\/]/).slice(-2).join('/')}</span><button className={`button ${theme.active ? 'secondary' : 'primary'} small`} disabled={theme.active || busy !== null} onClick={() => onActivate(theme.name, theme.schemes[0])}>{theme.active ? 'Selected' : 'Select theme'}</button></div></div>)}</div> : <EmptyState icon={<Palette size={22} />} title="Your theme library is empty" text="Import an existing Spicetify theme folder or create a starter theme." />}
    <div className="notice-card"><div className="notice-icon"><AlertCircle size={18} /></div><div><strong>Selecting a theme does not patch Spotify yet</strong><p>TuneForge stores the selection in its local configuration. The compatible Spotify injection adapter is a later milestone.</p></div></div>
  </>;
}

function ManagedItems({ kind, items, onImport, onRemove }: { kind: ItemKind; items: string[]; onImport: () => void; onRemove: (name: string) => void }) {
  const labels = { extensions: { singular: 'extension', icon: <Blocks size={21} />, file: 'JavaScript files (.js)' }, 'custom-apps': { singular: 'custom app', icon: <Layers3 size={21} />, file: 'App folders with manifest.json' }, snippets: { singular: 'CSS snippet', icon: <FileCode2 size={21} />, file: 'CSS files (.css)' } };
  const details = labels[kind];
  return <>
    <div className="management-intro panel"><div className="management-icon">{details.icon}</div><div className="management-copy"><h2>{items.length} {details.singular}{items.length === 1 ? '' : 's'} in your library</h2><p>Accepted format: {details.file}. Files are kept in your TuneForge data directory.</p></div><button className="button primary" onClick={onImport}><Upload size={15} />Import {details.singular}</button></div>
    {items.length ? <div className="panel item-list">{items.map(name => <div className="item-row" key={name}><div className="file-icon"><FileCode2 size={17} /></div><div className="item-name"><strong>{name}</strong><span>Local file · stored by TuneForge</span></div><span className="local-tag">Imported</span><button className="icon-button danger" title={`Remove ${name}`} onClick={() => { if (window.confirm(`Remove ${name} from TuneForge?`)) onRemove(name); }}><Trash2 size={16} /></button></div>)}</div> : <EmptyState icon={details.icon} title={`No ${details.singular}s imported`} text={`Import ${details.file} to start building your library.`} />}
    <div className="notice-card"><div className="notice-icon"><ShieldCheck size={18} /></div><div><strong>Stored safely, not executed</strong><p>These files are managed locally only. Enabling and loading them inside Spotify requires a tested compatibility adapter, which is not part of this checkpoint.</p></div></div>
  </>;
}

function Profiles({ profileName, setProfileName, onCreate }: { profileName: string; setProfileName: (name: string) => void; onCreate: () => void }) {
  return <><div className="panel profile-create"><div className="profile-illustration"><SlidersHorizontal size={25} /></div><div className="profile-create-copy"><span className="panel-kicker">PROFILE MANAGER</span><h2>Keep different setups separate.</h2><p>Create named profile files for different themes and customization sets. Profile switching and export/import are next in the build plan.</p><div className="profile-form"><input value={profileName} onChange={event => setProfileName(event.target.value)} placeholder="e.g. Midnight, Minimal, Focus" maxLength={50} /><button className="button primary" disabled={!profileName.trim()} onClick={onCreate}><Plus size={15} />Create profile</button></div></div></div><div className="notice-card"><div className="notice-icon"><AlertCircle size={18} /></div><div><strong>Profile creation is available</strong><p>Each profile currently starts as a clean metadata record. Binding profiles to themes, extensions and snippets is a planned next step.</p></div></div></>;
}

function Configuration({ value, onChange, onSave }: { value: string; onChange: (value: string) => void; onSave: () => void }) {
  return <><div className="config-toolbar"><div><span className="panel-kicker">TUNEFORGE CONFIGURATION</span><strong>config-xpui.ini</strong><span className="config-location">Local TuneForge data directory</span></div><button className="button primary" onClick={onSave}><Check size={15} />Save configuration</button></div><div className="editor-shell"><div className="editor-gutter">{value.split('\n').map((_, index) => <span key={index}>{index + 1}</span>)}</div><textarea className="config-editor" spellCheck={false} value={value} onChange={event => onChange(event.target.value)} /></div><div className="notice-card"><div className="notice-icon"><BookOpen size={18} /></div><div><strong>INI editor preserves unknown settings</strong><p>This is TuneForge's own INI file in a Spicetify-compatible shape. It is not yet wired to Spicetify's installed configuration directory.</p></div></div></>;
}

function Backups({ backups, busy, selected, onVerify, onRestore }: { backups: BackupRecord[]; busy: string | null; selected: SpotifyInstallation | null; onVerify: (backup: BackupRecord) => void; onRestore: (backup: BackupRecord) => void }) {
  return <><div className="backup-summary"><div className="backup-symbol"><Database size={22} /></div><div><span className="panel-kicker">RECOVERY CENTER</span><h2>{backups.length} saved snapshot{backups.length === 1 ? '' : 's'}</h2><p>Snapshots include the Spotify Apps folder and a SHA-256 integrity manifest.</p></div><div className="backup-note"><ShieldCheck size={15} /> Integrity checked</div></div>
    {backups.length ? <div className="panel backup-table"><div className="table-heading"><span>BACKUP</span><span>SPOTIFY VERSION</span><span>SIZE</span><span>STATUS</span><span>ACTIONS</span></div>{backups.map(backup => <div className="backup-row" key={backup.id}><div className="backup-id"><div className="backup-file"><HardDrive size={17} /></div><div><strong>{backup.id}</strong><span>{new Date(backup.createdAt).toLocaleString()}</span></div></div><span className="table-data">{backup.spotifyVersion ?? 'Unknown'}</span><span className="table-data">{formatBytes(backup.bytes)}</span><span><span className="status-chip good"><span />Stored</span></span><div className="table-actions"><button className="button tiny secondary" disabled={busy !== null} onClick={() => onVerify(backup)}><BadgeCheck size={13} />Verify</button><button className="button tiny primary" disabled={!selected || selected.running || busy !== null} onClick={() => onRestore(backup)}><RotateCcw size={13} />Restore</button></div></div>)}</div> : <EmptyState icon={<Database size={22} />} title="No backups yet" text="Create a snapshot before any future Spotify file modification. A backup requires a detected Spotify installation with an Apps folder." />}
    <div className="notice-card"><div className="notice-icon"><AlertCircle size={18} /></div><div><strong>Restore replaces only the Spotify Apps folder</strong><p>It requires Spotify to be closed and a matching installation path. TuneForge does not delete other Spotify data or settings.</p></div></div>
  </>;
}

function Spotify({ installations, activeId, busy, onDetect, onSelect, onOpen }: { installations: SpotifyInstallation[]; activeId: string | null; busy: string | null; onDetect: () => void; onSelect: (id: string) => void; onOpen: () => void }) {
  return <><div className="spotify-toolbar"><div><span className="panel-kicker">INSTALLATION SCAN</span><h2>{installations.length} installation{installations.length === 1 ? '' : 's'} detected</h2><p>Windows standard and Microsoft Store paths are checked separately.</p></div><button className="button secondary" onClick={onDetect} disabled={busy !== null}><RefreshCw size={15} />Scan again</button></div>
    {installations.length ? <div className="spotify-install-list">{installations.map(item => <div className={`panel spotify-install-card ${item.id === activeId ? 'chosen' : ''}`} key={item.id}><div className="install-card-head"><div className="spotify-symbol"><AudioLines size={20} /></div><div className="install-card-name"><h3>Spotify Desktop</h3><span>{item.type.toUpperCase()} INSTALLATION</span></div>{item.id === activeId && <span className="status-chip good"><span />Active target</span>}</div><div className="detail-grid expanded"><div><span>Detected version</span><strong>{item.version ?? 'Unavailable'}</strong></div><div><span>Running process</span><strong>{item.running ? 'Running' : 'Stopped'}</strong></div><div className="wide"><span>Installation path</span><strong className="path-text">{item.path}</strong></div><div className="wide"><span>Executable</span><strong className="path-text">{item.executable}</strong></div></div><div className="install-actions"><button className={`button ${item.id === activeId ? 'secondary' : 'primary'}`} disabled={item.id === activeId} onClick={() => onSelect(item.id)}>{item.id === activeId ? <Check size={14} /> : <ArrowRight size={14} />}{item.id === activeId ? 'Selected' : 'Use this installation'}</button><button className="text-button" onClick={onOpen}>Launch Spotify <ExternalLink size={14} /></button></div></div>)}</div> : <EmptyState icon={<AudioLines size={22} />} title="Spotify wasn't found" text="Install Spotify Desktop or browse to the installation folder in a future manual-path setup." />}
    <div className="compat-card"><div className="compat-icon"><CircleHelp size={19} /></div><div><strong>Compatibility is currently unknown</strong><p>Detection finds the installation and version metadata. TuneForge has not yet validated Spotify 1.3.x client assets or patch signatures.</p></div><span className="status-chip neutral">Not validated</span></div>
  </>;
}

function Developer() {
  const sections = [
    { title: 'Spotify detection', status: 'Working', description: 'Detect common installation locations, installation type, executable and version metadata.' },
    { title: 'Verified backup & restore', status: 'Working', description: 'Snapshot Apps directory, create SHA-256 manifest, verify and restore matching installation.' },
    { title: 'Theme library & INI config', status: 'Working', description: 'Import folders, validate theme structure, parse color schemes and persist selection locally.' },
    { title: 'Electron security boundary', status: 'Working', description: 'Context isolation, sandboxed renderer, Node disabled in renderer, narrow IPC bridge.' },
    { title: 'Marketplace package index', status: 'In progress', description: 'Verified upstream project sources are linked; individual catalog ingestion is not enabled.' },
    { title: 'Spotify patch adapter', status: 'Not started', description: 'Requires per-version asset research, exact source matching, rollback tests and compatibility fixtures.' },
    { title: 'Spicetify API runtime', status: 'Not started', description: 'Player, Platform, CosmosAsync, React integration and UI hooks need a Spotify-side runtime adapter.' },
    { title: 'Extension/custom app execution', status: 'Not started', description: 'Package files are stored and validated locally but are not injected or executed in Spotify.' },
    { title: 'CLI parity & Windows installer', status: 'Foundation', description: 'Shared engine interfaces exist; CLI commands and packaging need end-to-end validation on Windows.' },
  ];
  return <><div className="developer-hero"><div className="dev-terminal"><div className="terminal-title"><span /><span /><span /> tuneforge-core</div><code><i>$</i> tuneforge status</code><code className="terminal-ok">✓ core engine initialized</code><code className="terminal-ok">✓ secure IPC boundary</code><code className="terminal-ok">✓ backup integrity service</code><code className="terminal-warn">! Spotify injection adapter: pending</code><code className="terminal-dim">_</code></div><div className="developer-copy"><span className="panel-kicker">BUILD CHECKPOINT 01</span><h2>Engine first.<br /><span>Pretty UI second.</span></h2><p>The app tracks verified work separately from planned capabilities. Nothing is marked complete just because a page or button exists.</p></div></div><div className="section-head"><div><h2>Implementation status</h2><p>Current capability inventory.</p></div><span className="count-pill">{sections.filter(s => s.status === 'Working').length} working / {sections.length} areas</span></div><div className="roadmap-list">{sections.map((section, index) => <div className="roadmap-item" key={section.title}><div className="roadmap-number">{String(index + 1).padStart(2, '0')}</div><div className="roadmap-copy"><strong>{section.title}</strong><span>{section.description}</span></div><span className={`roadmap-status ${section.status.toLowerCase().replace(' ', '-')}`}>{section.status}</span></div>)}</div></>;
}

function Logs({ logs, search, setSearch }: { logs: LogRecord[]; search: string; setSearch: (value: string) => void }) {
  const filtered = useMemo(() => logs.filter(log => `${log.component} ${log.message} ${log.details ?? ''}`.toLowerCase().includes(search.toLowerCase())), [logs, search]);
  return <><div className="logs-toolbar"><div className="search-field"><Search size={15} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search activity logs..." /></div><span className="count-pill">{filtered.length} events</span></div><div className="panel logs-panel">{filtered.length ? filtered.map(log => <div className="log-row" key={log.id}><div className={`log-dot ${log.level}`} /><div className="log-time">{new Date(log.time).toLocaleTimeString()}</div><span className="log-component">{log.component}</span><div className="log-message"><strong>{log.message}</strong>{log.details && <span>{log.details}</span>}</div><span className={`log-level ${log.level}`}>{log.level}</span></div>) : <div className="empty-inline centered"><span>No matching activity.</span></div>}</div></>;
}

function SettingsPage({ dataDirectory, onOpenData }: { dataDirectory: string; onOpenData: () => void }) {
  return <><div className="settings-grid"><div className="panel setting-card"><div className="setting-icon"><FolderOpen size={18} /></div><div><span className="panel-kicker">STORAGE</span><h3>Application data</h3><p>TuneForge stores themes, backups, profiles, snippets and config locally.</p><code className="data-path">{dataDirectory || 'Loading...'}</code><button className="button secondary" onClick={onOpenData}><FolderOpen size={14} />Open data folder</button></div></div><div className="panel setting-card"><div className="setting-icon"><LockKeyhole size={18} /></div><div><span className="panel-kicker">SECURITY</span><h3>Renderer isolation</h3><p>Context isolation and sandboxing are enabled. Renderer code has no direct Node.js filesystem access.</p><span className="status-chip good"><span />Enabled</span></div></div><div className="panel setting-card"><div className="setting-icon"><Database size={18} /></div><div><span className="panel-kicker">DATA POLICY</span><h3>Local-first storage</h3><p>Local theme files, profile metadata, backup snapshots and logs are stored on this device.</p><span className="status-chip good"><span />Local by default</span></div></div><div className="panel setting-card"><div className="setting-icon"><Sparkles size={18} /></div><div><span className="panel-kicker">APPLICATION</span><h3>TuneForge 0.1.0</h3><p>Independent open-source project. Not affiliated with Spotify or Spicetify.</p><span className="status-chip neutral">Early development</span></div></div></div></>;
}

function EmptyState({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return <div className="empty-state"><div className="empty-state-icon">{icon}</div><h3>{title}</h3><p>{text}</p></div>;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** index).toFixed(index ? 1 : 0)} ${units[index]}`;
}

export default App;
