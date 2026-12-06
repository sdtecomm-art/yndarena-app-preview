import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import Showcase from './showcase.jsx';
import './styles.css';
import { registerServiceWorker } from './push.js';

registerServiceWorker();

const showcase = new URLSearchParams(location.search).has('showcase');
if (showcase) document.body.classList.add('is-showcase');
createRoot(document.getElementById('root')).render(showcase ? <Showcase /> : <App />);
