import { useEffect, useRef, useState } from 'react';
import { clock } from '../../shared/state.ts';
import { game, useUI } from '../game.ts';

export function Chat() {
  const { draft, busy, notice, ai, tick } = useUI(), [text, setText] = useState(''), [n, setN] = useState(80), end = useRef<HTMLDivElement>(null), list = useRef<HTMLDivElement>(null), stick = useRef(true);
  const c = game.c, msgs = c.chat.slice(-n); void tick;
  useEffect(() => { if (stick.current) end.current?.scrollIntoView({ block: 'end' }); }, [c.chat.length, draft]);
  const send = () => { if (!text.trim()) return; stick.current = true; game.send(text); setText(''); };
  return (
    <aside className="chat" aria-label="Chat">
      <header><div><strong>{c.name}</strong><span>{c.condition === 'awake' ? (busy ? 'schreibt …' : 'ist da') : c.condition === 'asleep' ? 'schläft' : 'ist bewusstlos'}</span></div>{!ai && <span className="badge" title="Es ist kein Zugang zur Claude-API eingerichtet. Befehle funktionieren, Antworten sind einfach gehalten. Einrichtung: siehe README.">Offline-Modus</span>}</header>
      <div className="msgs" ref={list} onScroll={() => { const l = list.current!; stick.current = l.scrollHeight - l.scrollTop - l.clientHeight < 60; }}>
        {c.chat.length > n && <button className="more" onClick={() => setN(n + 200)}>Ältere Nachrichten</button>}
        {msgs.map((m) => <div key={m.id} className={`m ${m.role}`}><p>{m.text}</p>{m.role !== 'event' && <time>Tag {clock(m.t).day}, {clock(m.t).text}</time>}</div>)}
        {busy && <div className="m char">{draft ? <p>{draft}</p> : <p className="dots" aria-label="schreibt"><i /><i /><i /></p>}</div>}
        {notice && <div className="notice">{notice}</div>}<div ref={end} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(); }}>
        <textarea value={text} rows={2} maxLength={4000} placeholder={`Schreib ${c.name} …`} aria-label="Nachricht" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }} />
        <button className="primary" disabled={!text.trim()}>Senden</button>
      </form>
    </aside>
  );
}
