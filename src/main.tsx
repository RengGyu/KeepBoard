import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';
import './ui-polish.css';
import './app-shell.css';
import './design-system.css';

createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
