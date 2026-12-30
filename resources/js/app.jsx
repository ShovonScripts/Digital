import './bootstrap';
import '../css/app.css';

import { createInertiaApp } from '@inertiajs/react';
import { createRoot } from 'react-dom/client';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';

const appName = 'Nasir Digital Consultancy';

createInertiaApp({
    title: (title) => (title ? (title.includes('NDC') || title.includes('Nasir Digital') ? title : `${title} | ${appName}`) : appName),
    resolve: (name) => resolvePageComponent(`./Pages/${name}.jsx`, import.meta.glob('./Pages/**/*.jsx')),
    setup({ el, App, props }) {
        const root = createRoot(el);
        root.render(<App {...props} />);
    },
    progress: {
        color: '#C6923A',
        showSpinner: false,
    },
});
