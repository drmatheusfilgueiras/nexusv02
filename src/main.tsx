import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {bootstrapSiteSync} from './siteSync';
import './index.css';

void bootstrapSiteSync().finally(()=>createRoot(document.getElementById('root')!).render(<App />));
