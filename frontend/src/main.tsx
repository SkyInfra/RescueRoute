import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Activity,
  BarChart3,
  BookOpen,
  BrainCircuit,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  LayoutDashboard,
  Map,
  Network,
  PencilRuler,
  Radio,
  Route,
  Waypoints,
} from 'lucide-react';
import { MotionConfig, motion } from 'framer-motion';
import { api, useLive } from './api';
import { Dashboard } from './Dashboard';
import { Guide, tourIndex } from './Guide';
import { Editor } from './Editor';
import { AllocationLab, Analytics, ExpertLab, KnowledgeLab, OptimizationLab } from './Labs';
import { Live } from './Live';
import { SearchPages } from './SearchPages';
import type { Page, Preset } from './types';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/jetbrains-mono/400.css';
import './styles.css';

const groups = [
  {
    label: 'Operations',
    items: [
      { id: 'command', label: 'Command Center', icon: LayoutDashboard },
      { id: 'live', label: 'Live Simulation', icon: Radio },
      { id: 'editor', label: 'Scenario Editor', icon: PencilRuler },
    ],
  },
  {
    label: 'AI Laboratory',
    items: [
      { id: 'search', label: 'Search Laboratory', icon: FlaskConical },
      { id: 'compare', label: 'Comparison Arena', icon: BarChart3 },
      { id: 'optimize', label: 'Rescue Optimization', icon: Waypoints },
      { id: 'allocation', label: 'Resource Allocation', icon: Network },
      { id: 'knowledge', label: 'Knowledge Base', icon: BookOpen },
      { id: 'expert', label: 'Expert System', icon: BrainCircuit },
    ],
  },
  { label: 'Intelligence', items: [{ id: 'analytics', label: 'Mission Analytics', icon: Activity }] },
] as const;
function routePage(): Page {
  const id = location.hash.slice(1).split('?')[0];
  return groups.flatMap((group) => group.items.map((item) => item.id)).includes(id as Page)
    ? (id as Page)
    : 'command';
}
function App() {
  const [route, setRoute] = useState(location.hash);
  const page = routePage();
  const guide = tourIndex();
  const [collapsed, setCollapsed] = useState(false);
  const [presets, setPresets] = useState<Preset[]>([]);
  const [catalogError, setCatalogError] = useState('');
  const { state, setState, connected, event } = useLive();
  function loadCatalog() {
    api<Preset[]>('scenarios')
      .then((value) => {
        setPresets(value);
        setCatalogError('');
      })
      .catch((e) => setCatalogError(e.message));
  }
  useEffect(() => {
    const handle = () => {
      setRoute(location.hash);
      window.scrollTo(0, 0);
    };
    addEventListener('hashchange', handle);
    return () => removeEventListener('hashchange', handle);
  }, []);
  useEffect(() => {
    if (connected)
      api<Preset[]>('scenarios')
        .then((value) => {
          setPresets(value);
          setCatalogError('');
        })
        .catch((e) => setCatalogError(e.message));
  }, [connected]);
  function navigate(next: Page) {
    location.hash = next;
    setRoute(location.hash);
    window.scrollTo(0, 0);
  }
  const label = groups
    .flatMap((group) => group.items.map((item) => ({ id: item.id, label: item.label })))
    .find((item) => item.id === page)?.label;
  return (
    <MotionConfig reducedMotion="user">
      <div className={`shell ${collapsed ? 'collapsed' : ''}`}>
        <aside className="sidebar">
          <a className="brand" href="#command" aria-label="RescueRoute Command Center">
            <img src="/logo.svg" alt="" />
            <div>
              <strong>
                Rescue<span>Route</span>
              </strong>
              <small>AI DISASTER RESPONSE</small>
            </div>
          </a>
          <nav aria-label="Main navigation">
            {groups.map((group) => (
              <div className="nav-group" key={group.label}>
                <div className="nav-group-label">{group.label}</div>
                {group.items.map(({ id, label, icon: Icon }) => (
                  <a
                    className={page === id ? 'active' : ''}
                    key={id}
                    href={`#${id}`}
                    aria-current={page === id ? 'page' : undefined}
                    title={label}
                    aria-label={label}
                  >
                    <Icon size={18} />
                    <span>{label}</span>
                    {page === id && <i />}
                  </a>
                ))}
              </div>
            ))}
          </nav>
          <div className="sidebar-bottom">
            <div className="system-label">
              <span className="system-icon">
                <Route size={17} />
              </span>
              <div>
                <strong>RescueRoute Lab</strong>
                <small>Educational simulator</small>
              </div>
            </div>
            <button
              className="collapse-button"
              aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'}
              onClick={() => setCollapsed(!collapsed)}
            >
              {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            </button>
          </div>
        </aside>
        <div className="app-main">
          <header className="topbar">
            <div className="breadcrumbs">
              <Map size={16} />
              <span>Workspace</span>
              <ChevronRight size={13} />
              <strong>{label}</strong>
            </div>
            <div className="connection">
              <i className={connected ? 'online-dot' : 'offline-dot'} />
              {connected ? 'System online' : 'Backend disconnected'}
            </div>
          </header>
          <motion.main
            key={route}
            className="content"
            initial={{ opacity: 0.8, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16 }}
          >
            {catalogError && (
              <p className="inline-error" role="alert">
                {catalogError}
              </p>
            )}
            {guide !== null && <Guide index={guide} />}
            {page === 'command' && (
              <Dashboard
                state={state}
                connected={connected}
                navigate={navigate}
                launch={(id) => {
                  location.hash = `live?scenario=${encodeURIComponent(id)}`;
                }}
              />
            )}
            {page === 'live' && <Live state={state} setState={setState} presets={presets} />}
            {page === 'search' && <SearchPages presets={presets} progress={event} compare={false} />}
            {page === 'compare' && <SearchPages presets={presets} progress={event} compare />}
            {page === 'optimize' && <OptimizationLab presets={presets} />}
            {page === 'allocation' && <AllocationLab presets={presets} />}
            {page === 'knowledge' && <KnowledgeLab presets={presets} />}
            {page === 'expert' && <ExpertLab presets={presets} />}
            {page === 'analytics' && <Analytics state={state} />}
            {page === 'editor' && <Editor presets={presets} onSave={loadCatalog} />}
            <footer className="footer">
              <span>RescueRoute · COMSATS University Islamabad</span>
              <span>Intelligent Decisions. Faster Rescue.</span>
            </footer>
          </motion.main>
        </div>
      </div>
    </MotionConfig>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
