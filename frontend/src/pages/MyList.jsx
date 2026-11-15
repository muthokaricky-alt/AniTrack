// My List: your anime and manga lists with filters, edits, stats, import and export.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useList } from '../context/ListContext.jsx';
import { useMangaList } from '../context/MangaListContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { KINDS, SCORE_OPTIONS } from '../constants.js';
import Insights from '../components/Insights.jsx';
import Roulette from '../components/Roulette.jsx';
import ImportDialog from '../components/ImportDialog.jsx';
import ImportSource from '../components/ImportSource.jsx';
import AiringWeek from '../components/AiringWeek.jsx';
import CountUp from '../components/CountUp.jsx';
import RowPanel from '../components/RowPanel.jsx';
import Momentum from '../components/Momentum.jsx';
import ExportMenu from '../components/ExportMenu.jsx';
import SwipeRow from '../components/SwipeRow.jsx';
import AirBadge from '../components/AirBadge.jsx';
import { useAiringMap } from '../lib/airing.js';
import Welcome from '../components/Welcome.jsx';
import ListSkeleton from '../components/ListSkeleton.jsx';
import ErrorState from '../components/ErrorState.jsx';
import { parseFile } from '../lib/importParse.js';

function download(filename, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const PREFS_KEY = 'anitrack:listprefs';
function loadPrefs() {
  try { return { view: 'list', sort: 'recent', ...JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') }; } catch { return { view: 'list', sort: 'recent' }; }
}
const SORTS = [
  { key: 'recent', label: 'Recently updated' },
  { key: 'title', label: 'Title A–Z' },
  { key: 'score', label: 'Highest score' },
  { key: 'progress', label: 'Most progress' },
  { key: 'added', label: 'Oldest first' }
];
const VIEWS = [{ key: 'list', label: 'List' }, { key: 'grid', label: 'Grid' }, { key: 'compact', label: 'Compact' }];

const csvCell = (v) => `"${String(v ?? '').replaceAll('"', '""')}"`;

export default function MyList() {
  const [kind, setKind] = useState('anime');
  const cfg = KINDS[kind];
  const animeList = useList();
  const mangaList = useMangaList();
  const { entries, stats, loading, error, savedAt, reload, updateEntry, removeEntry, restoreEntries } = kind === 'manga' ? mangaList : animeList;
  const toast = useToast();
  const fileInput = useRef(null);
  const saved = useMemo(() => { try { return JSON.parse(sessionStorage.getItem('anitrack:listfilters') || '{}'); } catch { return {}; } }, []);
  const [tab, setTab] = useState(saved.tab || 'all');
  const [rowError, setRowError] = useState('');
  const touch = useMemo(() => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(pointer: coarse)').matches, []);
  const airing = useAiringMap(kind === 'anime' && entries.length > 0);
  const [importSections, setImportSections] = useState(null);
  const [importNote, setImportNote] = useState('');
  const [showImportSource, setShowImportSource] = useState(false);
  const [flashId, setFlashId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [prefs, setPrefs] = useState(loadPrefs);
  const [q, setQ] = useState(saved.q || '');
  const [genre, setGenre] = useState(saved.genre || '');
  const [tag, setTag] = useState(saved.tag || '');
  const [openRows, setOpenRows] = useState(() => new Set());
  const [selecting, setSelecting] = useState(false);
  const [picked, setPicked] = useState(() => new Set());

  useEffect(() => {
    try { sessionStorage.setItem('anitrack:listfilters', JSON.stringify({ tab, q, genre, tag })); } catch { /* private mode */ }
  }, [tab, q, genre, tag]);
  useEffect(() => {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch { /* private mode */ }
  }, [prefs]);
  const setPref = (k, v) => setPrefs((p) => ({ ...p, [k]: v }));

  const tabs = useMemo(() => [{ key: 'all', label: 'All' }, ...cfg.statuses], [cfg]);
  const allTags = useMemo(() => [...new Set(entries.flatMap((e) => e.tags || []))].sort((a, b) => a.localeCompare(b)), [entries]);
  const genres = useMemo(() => [...new Set(entries.flatMap((e) => e.genres || []))].sort(), [entries]);
  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    const pct = (e) => (e[cfg.total] ? (e[cfg.progress] ?? 0) / e[cfg.total] : 0);
    const out = entries.filter((e) =>
      (tab === 'all' || e.status === tab) &&
      (!term || e.title.toLowerCase().includes(term)) &&
      (!genre || (e.genres || []).includes(genre)) &&
      (!tag || (e.tags || []).includes(tag))
    );
    const by = {
      title: (a, b) => a.title.localeCompare(b.title),
      score: (a, b) => (b.score ?? -1) - (a.score ?? -1),
      progress: (a, b) => pct(b) - pct(a),
      added: (a, b) => a.id - b.id
    }[prefs.sort];
    return by ? [...out].sort(by) : out;
  }, [entries, tab, q, genre, tag, prefs.sort, cfg]);
  const pool = useMemo(() => entries.filter((e) => e.status === cfg.defaultStatus), [entries, cfg]);

  function switchKind(next) {
    setKind(next);
    setTab('all');
    setRowError('');
    setQ('');
    setGenre('');
    setTag('');
    setOpenRows(new Set());
    exitSelect();
  }

  function exitSelect() { setSelecting(false); setPicked(new Set()); }
  function toggle(id) {
    setPicked((prev) => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  }
  async function bulkStatus(status) {
    if (!status || picked.size === 0) return;
    setBusy(true);
    const targets = entries.filter((e) => picked.has(e.id));
    const before = targets.map((e) => ({ id: e.id, status: e.status, [cfg.progress]: e[cfg.progress] }));
    const res = await Promise.allSettled(targets.map((e) => {
      const patch = { status };
      if (status === 'completed' && e[cfg.total]) patch[cfg.progress] = e[cfg.total];
      return updateEntry(e.id, patch);
    }));
    const failed = res.filter((r) => r.status === 'rejected').length;
    toast(failed ? `Updated ${targets.length - failed}, ${failed} failed` : `Moved ${targets.length} title${targets.length === 1 ? '' : 's'}`, failed ? 'error' : 'info', {
      action: failed ? undefined : { label: 'Undo', onClick: () => Promise.allSettled(before.map(({ id, ...patch }) => updateEntry(id, patch))) }
    });
    setBusy(false);
    exitSelect();
  }
  async function bulkRemove() {
    if (picked.size === 0) return;
    setBusy(true);
    const targets = entries.filter((e) => picked.has(e.id));
    const res = await Promise.allSettled(targets.map((e) => removeEntry(e.id)));
    const gone = targets.filter((_, i) => res[i].status === 'fulfilled');
    const failed = targets.length - gone.length;
    toast(failed ? `Removed ${gone.length}, ${failed} failed` : `Removed ${gone.length} title${gone.length === 1 ? '' : 's'}`, failed ? 'error' : 'info', {
      action: gone.length ? { label: 'Undo', onClick: () => restoreEntries(gone).catch((e) => toast(e.message, 'error')) } : undefined
    });
    setBusy(false);
    exitSelect();
  }

  async function save(id, patch) {
    setRowError('');
    const before = entries.find((e) => e.id === id);
    const finishes = before && before.status !== 'completed' && (patch.status === 'completed' || (before[cfg.total] && patch[cfg.progress] >= before[cfg.total]));
    try {
      await updateEntry(id, patch);
      if (finishes) {
        setFlashId(id);
        setTimeout(() => setFlashId((cur) => (cur === id ? null : cur)), 1200);
      }
    } catch (e) {
      setRowError(e.message);
    }
  }

  function changeStatus(entry, status) {
    const patch = { status };
    if (status === 'completed' && entry[cfg.total]) patch[cfg.progress] = entry[cfg.total];
    save(entry.id, patch);
  }

  async function remove(entry) {
    try {
      await removeEntry(entry.id);
      toast(`Removed “${entry.title}”`, 'info', { action: { label: 'Undo', onClick: () => restoreEntries([entry]).catch((e) => toast(e.message, 'error')) } });
    } catch (e) {
      setRowError(e.message);
    }
  }

  function exportJson() {
    const body = { app: 'AniTrack', version: 1, kind, exported_at: new Date().toISOString(), entries };
    download(`anitrack-${kind}-list.json`, JSON.stringify(body, null, 2), 'application/json');
  }

  function exportCsv() {
    const head = ['title', 'mal_id', 'status', 'score', cfg.progress, cfg.total, 'genres', 'tags', 'detailed_ratings', 'notes', 'started', 'finished', 'rewatches'];
    const rows = entries.map((e) =>
      [e.title, e.mal_id, e.status, e.score, e[cfg.progress], e[cfg.total], (e.genres || []).join('; '), (e.tags || []).join('; '), Object.entries(e.ratings || {}).map(([k, v]) => `${k}=${v}`).join('; '), e.review, e.started_on || '', e.finished_on || '', e.rewatches || 0].map(csvCell).join(',')
    );
    download(`anitrack-${kind}-list.csv`, [head.join(','), ...rows].join('\n'), 'text/csv');
  }

  async function exportExcel() {
    setBusy(true);
    try {
      const { exportXlsxBuffer } = await import('../lib/exportXlsx.js');
      const buffer = await exportXlsxBuffer({ anime: animeList.entries, manga: mangaList.entries });
      download('anitrack-lists.xlsx', buffer, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    } catch (err) {
      toast('Could not build the Excel file. Try again.', 'error');
      console.error(err);
    } finally {
      setBusy(false);
    }
  }

  async function importFile(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      setImportSections(await parseFile(file));
    } catch (err) {
      toast(err instanceof SyntaxError ? 'That file is not valid JSON' : err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  const body = () => {
    if (loading && entries.length === 0) return <ListSkeleton />;
    if (error && entries.length === 0) return <ErrorState message={error} onRetry={reload} />;
    return (
      <>
        {savedAt && (
          <div className="offline-bar" role="status">
            <span>The server did not answer, so this is the copy saved on {new Date(savedAt).toLocaleString()}. Changes will not save until it is back.</span>
            <button type="button" className="btn btn-line btn-sm" onClick={reload}>Try again</button>
          </div>
        )}
        <Welcome />
        <div className="stats-strip">
          <div className="stat"><strong><CountUp value={stats.total} /></strong><span>Titles</span></div>
          <div className="stat"><strong><CountUp value={stats.progress} /></strong><span>{cfg.unit}</span></div>
          <div className="stat"><strong><CountUp value={stats.mean} /></strong><span>Mean score</span></div>
        </div>

        <Momentum kind={kind} total={stats.progress} />
        {kind === 'anime' && <AiringWeek />}

        <div className="list-tools">
          <Roulette pool={pool} kind={kind} onStart={(entry) => save(entry.id, { status: cfg.activeStatus })} />
          <Link className="btn btn-line btn-sm" to="/wrapped">Wrapped</Link>
          <Link className="btn btn-line btn-sm" to="/lists">My lists</Link>
          <span className="tools-gap" />
          <ExportMenu
            options={[
              { label: 'JSON', onClick: exportJson, disabled: entries.length === 0 },
              { label: 'CSV', onClick: exportCsv, disabled: entries.length === 0 },
              { label: 'Excel (both lists)', onClick: exportExcel, disabled: busy || (animeList.entries.length === 0 && mangaList.entries.length === 0) }
            ]}
          />
          <button className="btn btn-sm btn-import" onClick={() => setShowImportSource(true)} disabled={busy} title="From MyAnimeList, AniList, Excel, Word, CSV or JSON">Import</button>
          <input ref={fileInput} type="file" accept=".xlsx,.docx,.csv,.json,.txt,.xml,.gz" onChange={importFile} hidden />
        </div>

        <div className="status-tabs" role="tablist">
          {tabs.map((t) => (
            <button key={t.key} role="tab" aria-selected={tab === t.key} className={tab === t.key ? 'active' : ''} onClick={() => setTab(t.key)}>
              {t.label}
              <span className="count">{t.key === 'all' ? stats.total : stats.counts[t.key] || 0}</span>
            </button>
          ))}
        </div>

        <div className="list-filter">
          <input className="lf-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter this list" aria-label="Filter this list by title" />
          <select value={genre} onChange={(e) => setGenre(e.target.value)} aria-label="Filter by genre">
            <option value="">All genres</option>
            {genres.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
          {allTags.length > 0 && (
            <select value={tag} onChange={(e) => setTag(e.target.value)} aria-label="Filter by tag">
              <option value="">All tags</option>
              {allTags.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          )}
          <select value={prefs.sort} onChange={(e) => setPref('sort', e.target.value)} aria-label="Sort by">
            {SORTS.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
          </select>
          <div className="view-switch" role="group" aria-label="View">
            {VIEWS.map((v) => (
              <button key={v.key} type="button" aria-pressed={prefs.view === v.key} className={prefs.view === v.key ? 'on' : ''} onClick={() => setPref('view', v.key)}>{v.label}</button>
            ))}
          </div>
          <button type="button" className={`btn btn-line btn-sm ${selecting ? 'is-on' : ''}`} onClick={() => (selecting ? exitSelect() : setSelecting(true))}>
            {selecting ? 'Done' : 'Select'}
          </button>
        </div>
        <p className="muted lf-count" aria-live="polite">
          Showing {visible.length} of {entries.length}{(q || genre || tag) && <> · <button type="button" className="lf-clear" onClick={() => { setQ(''); setGenre(''); setTag(''); }}>Clear filters</button></>}
        </p>

        {selecting && (
          <div className="bulk-bar" role="region" aria-label="Bulk actions">
            <strong>{picked.size} selected</strong>
            <button type="button" className="btn btn-quiet btn-sm" onClick={() => setPicked(new Set(visible.map((e) => e.id)))}>Select all {visible.length}</button>
            <button type="button" className="btn btn-quiet btn-sm" onClick={() => setPicked(new Set())} disabled={picked.size === 0}>Clear</button>
            <select value="" onChange={(e) => bulkStatus(e.target.value)} disabled={busy || picked.size === 0} aria-label="Move selected to status">
              <option value="">Move to…</option>
              {cfg.statuses.map((st) => <option key={st.key} value={st.key}>{st.label}</option>)}
            </select>
            <button type="button" className="btn btn-sm btn-danger" onClick={bulkRemove} disabled={busy || picked.size === 0}>Remove</button>
          </div>
        )}

        {rowError && <p className="error-text">{rowError}</p>}

        {visible.length === 0 && (
          <div className="empty-state">
            {entries.length > 0 && (q || genre || tag || tab !== 'all') ? <><p className="es-title">Nothing matches</p><p>Try fewer filters, or clear them.</p></> : <><p className="es-title">Your {kind} list is empty</p><p>Add your first title and it will show up here.</p><Link className="btn btn-signal" to={kind === 'manga' ? '/manga' : '/search'}>Find something to add</Link></>}
          </div>
        )}

        <div className={`list-rows view-${prefs.view}`}>
          {visible.map((entry) => {
            const total = entry[cfg.total];
            const done = entry[cfg.progress] ?? 0;
            const pct = total ? Math.min(100, Math.round((done / total) * 100)) : 0;
            return (
              <SwipeRow
                className={`list-row ${picked.has(entry.id) ? 'is-picked' : ''} ${flashId === entry.id ? 'just-done' : ''}`}
                key={entry.id}
                onClick={selecting ? () => toggle(entry.id) : undefined}
                enabled={touch && prefs.view === 'list' && !selecting && !openRows.has(entry.id)}
                canRight={() => !(total && done >= total)}
                onRight={() => save(entry.id, { [cfg.progress]: done + 1 })}
                onLeft={() => remove(entry)}
              >
                {selecting && <input type="checkbox" className="lr-check" checked={picked.has(entry.id)} onChange={() => toggle(entry.id)} onClick={(e) => e.stopPropagation()} aria-label={`Select ${entry.title}`} />}
                <Link to={`${cfg.path}/${entry.mal_id}`} className="list-cover">
                  {entry.image_url ? <img src={entry.image_url} alt="" loading="lazy" /> : <div className="img-fallback" />}
                </Link>
                <div className="list-main">
                  <Link to={`${cfg.path}/${entry.mal_id}`}><h3>{entry.title}</h3></Link>
                  <div className="progress" aria-hidden="true"><span style={{ width: `${pct}%` }} /></div>
                  <div className="meta">
                    {done} {total ? `of ${total}` : ''} {cfg.unit.toLowerCase()}{total ? ` · ${pct}%` : ''}
                    {kind === 'anime' && airing.has(entry.mal_id) && <AirBadge item={airing.get(entry.mal_id)} />}
                  </div>
                  {(entry.tags || []).length > 0 && <div className="row-tags">{entry.tags.map((t) => <button key={t} type="button" className="tag" onClick={(e) => { e.stopPropagation(); setTag(t); }}>{t}</button>)}</div>}
                </div>
                <div className="list-controls">
                  <button
                    className="step-btn"
                    title={`One more ${cfg.unit.toLowerCase().slice(0, -1)}`}
                    aria-label={`Add one ${cfg.unit.toLowerCase().slice(0, -1)}`}
                    disabled={total ? done >= total : false}
                    onClick={() => save(entry.id, { [cfg.progress]: done + 1 })}
                  >+1</button>
                  <select value={entry.status} onChange={(e) => changeStatus(entry, e.target.value)} aria-label="Status">
                    {cfg.statuses.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
                  </select>
                  <select
                    value={entry.score ?? ''}
                    onChange={(e) => save(entry.id, { score: e.target.value === '' ? null : Number(e.target.value) })}
                    aria-label="Your score"
                  >
                    <option value="">Score</option>
                    {SCORE_OPTIONS.map((n) => <option key={n} value={n}>{n} ★</option>)}
                  </select>
                  <button type="button" className="btn btn-quiet btn-sm" aria-expanded={openRows.has(entry.id)} onClick={(e) => { e.stopPropagation(); setOpenRows((prev) => { const n = new Set(prev); if (n.has(entry.id)) n.delete(entry.id); else n.add(entry.id); return n; }); }}>
                    {openRows.has(entry.id) ? 'Close' : 'Details'}
                  </button>
                  <button className="btn btn-quiet btn-sm" onClick={(e) => { e.stopPropagation(); remove(entry); }}>Remove</button>
                </div>
                {openRows.has(entry.id) && <RowPanel entry={entry} kind={kind} allTags={allTags} onSave={(patch) => save(entry.id, patch)} />}
              </SwipeRow>
            );
          })}
        </div>

        <Insights entries={entries} kind={kind} />
      </>
    );
  };

  return (
    <div className="wrap page-pad">
      <div className="page-title">
        <p className="kicker">Your list</p>
        <h1 className="h1">My list</h1>
        <div className="kind-switch" role="tablist" aria-label="List type">
          {Object.values(KINDS).map((k) => (
            <button key={k.key} role="tab" aria-selected={kind === k.key} className={kind === k.key ? 'on' : ''} onClick={() => switchKind(k.key)}>
              {k.name}
            </button>
          ))}
        </div>
      </div>
      {body()}
      {showImportSource && (
        <ImportSource
          onFile={() => fileInput.current?.click()}
          onSections={(sections, note) => { setImportNote(note || ''); setImportSections(sections); setShowImportSource(false); }}
          onClose={() => setShowImportSource(false)}
        />
      )}
      {importSections && <ImportDialog sections={importSections} defaultKind={kind} note={importNote} onClose={() => setImportSections(null)} />}
    </div>
  );
}
