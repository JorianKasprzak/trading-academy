import { createRoot } from 'react-dom/client';
import Game from '../components/game';
import '../app/globals.css';

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root');
createRoot(root).render(<Game />);
