const listeners = new Set();
let seq = 1;

function emit(payload) {
    listeners.forEach((fn) => fn(payload));
}

export function subscribeToasts(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

function push(type, message, options = {}) {
    if (!message || typeof message !== 'string') return null;
    const id = seq++;
    emit({
        type: 'ADD',
        toast: {
            id,
            variant: type,
            message,
            duration: options.duration ?? (type === 'error' ? 6000 : 3800),
            action: options.action || null,
        },
    });
    return id;
}

export const toast = {
    success: (message, options) => push('success', message, options),
    error: (message, options) => push('error', message, options),
    info: (message, options) => push('info', message, options),
    warning: (message, options) => push('warning', message, options),
    dismiss: (id) => emit({ type: 'DISMISS', id }),
};
