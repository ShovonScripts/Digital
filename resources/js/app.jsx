import './bootstrap';
import '../css/app.css';

import { createInertiaApp } from '@inertiajs/react';
import { createRoot } from 'react-dom/client';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import AppErrorBoundary from './Components/AppErrorBoundary';
import ToastProvider from './Components/ToastProvider';
import { ConfirmDialogProvider } from './Components/ConfirmDialog';
import { installGlobalErrorHandlers } from './lib/errorReporter';

installGlobalErrorHandlers();

const appName = 'Nasir Digital Consultancy';

createInertiaApp({
    title: (title) => (title ? (title.includes('NDC') || title.includes('Nasir Digital') ? title : `${title} | ${appName}`) : appName),
    resolve: (name) => resolvePageComponent(`./Pages/${name}.jsx`, import.meta.glob('./Pages/**/*.jsx')),
    setup({ el, App, props }) {
        const root = createRoot(el);
        root.render(
            <AppErrorBoundary>
                <ToastProvider>
                    <ConfirmDialogProvider>
                        <App {...props} />
                    </ConfirmDialogProvider>
                </ToastProvider>
            </AppErrorBoundary>
        );
    },
    progress: {
        color: '#C6923A',
        showSpinner: false,
    },
});
