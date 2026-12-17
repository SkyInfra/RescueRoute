import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Braces, Play } from 'lucide-react';
import { Button } from './components/ui/button';
import { demonstrations } from './missionCatalog';
import { CodeInspector } from './ui';

export function tourIndex() {
  const raw = new URLSearchParams(location.hash.split('?')[1]).get('tour');
  if (raw === null || !/^\d{1,2}$/.test(raw)) return null;
  const value = Number(raw);
  return value < demonstrations.length ? value : null;
}

function tourLink(index: number) {
  const demo = demonstrations[index];
  const query = new URLSearchParams({ tour: String(index) });
  if (demo.setup) {
    query.set('demo', demo.setup);
    if (demo.page === 'live') query.set('scenario', demo.setup);
  }
  return `#${demo.page}?${query}`;
}

export function Guide({ index }: { index: number }) {
  const item = demonstrations[index];
  const source = useRef<HTMLDialogElement>(null);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 3300);
    return () => window.clearTimeout(timer);
  }, [notice]);
  return (
    <section className="guided-bar" aria-label="Guided demonstration">
      <div className="guided-context">
        <small>
          <BookOpen size={14} /> GUIDED DEMONSTRATION · {index + 1} / {demonstrations.length}
        </small>
        <h2>{item.title}</h2>
        <p>
          {item.problem} {item.reason}
        </p>
      </div>
      <div className="guided-actions">
        {index > 0 && (
          <Button asChild>
            <a href={tourLink(index - 1)} aria-label="Previous demonstration">
              <ArrowLeft size={15} />
              Back
            </a>
          </Button>
        )}
        {index > 0 && (
          <Button
            onClick={() => {
              const target = document.getElementById('run-demonstration');
              if (!(target instanceof HTMLButtonElement) || target.disabled) {
                setNotice('Wait for the scenario or reset the mission before running again.');
                return;
              }
              target.scrollIntoView({ block: 'nearest' });
              target.click();
            }}
          >
            <Play size={15} />
            Run
          </Button>
        )}
        {(item.code || item.page === 'knowledge') && (
          <Button onClick={() => source.current?.showModal()}>
            <Braces size={15} />
            View Python Code
          </Button>
        )}
        <Button variant="primary" asChild>
          <a href={index + 1 < demonstrations.length ? tourLink(index + 1) : '#command'}>
            {index + 1 < demonstrations.length ? 'Next Demonstration' : 'Finish'}
            <ArrowRight size={15} />
          </a>
        </Button>
      </div>
      {notice && (
        <span role="status" className="guided-notice">
          {notice}
        </span>
      )}
      <dialog className="guide-source" ref={source}>
        <div className="guide-source-head">
          <strong>{item.title}</strong>
          <Button onClick={() => source.current?.close()}>Close</Button>
        </div>
        <CodeInspector algorithm={item.code ?? 'prolog_bridge'} />
      </dialog>
    </section>
  );
}
