import { useEffect, useRef, useState } from 'react';
import { ask, game, useUI } from '../game.ts';
import { HumanData } from '../three/HumanData.ts';
import { Stage, type View } from '../three/Stage.ts';
import { Chat } from './Chat.tsx';
import { Editor } from './Editor.tsx';
import { Hud } from './Hud.tsx';

const VIEWS: [View, string][] = [['full', 'Ganz'], ['upper', 'Oben'], ['face', 'Gesicht'], ['side', 'Seite'], ['back', 'Rücken']];

function Viewport({ onReady }: { onReady: () => void }) {
  const ref = useRef<HTMLDivElement>(null), [p, setP] = useState(0), [err, setErr] = useState('');
  useEffect(() => {
    let stage: Stage | null = null, dead = false;
    HumanData.load(`${import.meta.env.BASE_URL}assets`, setP).then((d) => {
      if (dead) return; const low = localStorage.getItem('charsim.quality') === 'low';
      stage = new Stage(ref.current!, d, low ? 'low' : 'high'); game.attach(stage); stage.start(); if (import.meta.env.DEV) Object.assign(window, { stage }); setP(2); onReady();
    }).catch((e) => setErr(/WebGL/i.test(String(e)) ? 'Dein Browser stellt kein WebGL 2 bereit. Bitte Hardware-Beschleunigung aktivieren.' : `3D-Daten konnten nicht geladen werden: ${e.message}`));
    return () => { dead = true; stage?.dispose(); };
  }, []);
  return <div className="view" ref={ref}>{err ? <div className="loading"><p role="alert">{err}</p></div> : p < 2 && <div className="loading"><div className="bar"><i style={{ width: `${Math.min(1, p) * 100}%` }} /></div><p>Figur wird geladen</p></div>}</div>;
}

export function App() {
  const { screen, fade, toasts, chatOpen, saveOk, loaded, ask: q } = useUI(), [ready, setReady] = useState(false);
  return (
    <main className={`app ${screen} ${chatOpen && screen === 'play' ? 'with-chat' : ''}`}>
      <section className="stage">
        <Viewport onReady={() => setReady(true)} />
        {ready && screen !== 'title' && <div className="cams" role="group" aria-label="Ansicht">
          <button onClick={() => game.stage?.rotateCharacter(-Math.PI / 4)} aria-label="Figur nach links drehen">↺</button>
          {VIEWS.map(([v, l]) => <button key={v} onClick={() => game.stage?.setView(v)}>{l}</button>)}
          <button onClick={() => game.stage?.rotateCharacter(Math.PI / 4)} aria-label="Figur nach rechts drehen">↻</button>
        </div>}
        {screen === 'play' && <Hud />}
        {fade && <div className="fade"><p>{fade}</p></div>}
        <div className="toasts" aria-live="polite">{toasts.map((t) => <div key={t.id} className={t.bad ? 'bad' : ''}>{t.text}</div>)}{!saveOk && <div className="bad">Speichern fehlgeschlagen – bitte Spielstand in den Einstellungen exportieren.</div>}</div>
      </section>
      {q && <div className="modal" role="alertdialog" aria-modal="true" aria-label="Rückfrage"><div><p>{q.text}</p><div className="btns"><button autoFocus onClick={() => useUI.setState({ ask: null })}>Abbrechen</button><button className="primary" onClick={() => { useUI.setState({ ask: null }); q.run(); }}>{q.yes}</button></div></div></div>}
      {screen === 'title' && ready && !loaded && <div className="title"><h1>Character Simulator</h1><p>Spielstand wird geladen …</p></div>}
      {screen === 'title' && ready && loaded && <div className="title"><h1>Character Simulator</h1><p>Erschaffe eine Figur, die redet, lebt und sich durch alles verändert, was ihr zusammen erlebt.</p>
        <div>{game.hasSave && <button className="primary" onClick={() => game.resume()}>Weiter mit {game.c.name}</button>}<button className={game.hasSave ? '' : 'primary'} onClick={() => (game.hasSave ? ask(`${game.c.name} wird beim Start des neuen Charakters überschrieben. Trotzdem neu beginnen?`, 'Neu beginnen', () => game.create()) : game.create())}>Neuer Charakter</button></div></div>}
      {(screen === 'create' || screen === 'edit') && <Editor />}
      {screen === 'play' && chatOpen && <Chat />}
    </main>
  );
}
