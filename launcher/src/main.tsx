import React from 'react';
import ReactDOM from 'react-dom/client';
import './css/index.css';
import App from './App';
import { AppProvider } from './context/AppContext';

const rootEl = document.getElementById('root');
if (!rootEl) {
    throw new Error('Root element #root was not found.');
}

ReactDOM.createRoot(rootEl).render(
    <React.StrictMode>
        <AppProvider>
            <App />
        </AppProvider>
    </React.StrictMode>
);
