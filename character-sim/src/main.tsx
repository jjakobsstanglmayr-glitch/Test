import { createRoot } from 'react-dom/client';
import { game } from './game.ts';
import { App } from './ui/App.tsx';
import './ui/style.css';
game.init();
if (import.meta.env.DEV) Object.assign(window, { game });
createRoot(document.getElementById('root')!).render(<App />);
