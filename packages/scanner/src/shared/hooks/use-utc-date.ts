import { useEffect, useState } from 'react';

export function useUtcDate(): string {
    const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));

    useEffect(() => {
        let timeoutId: number;

        const refresh = () => {
            window.clearTimeout(timeoutId);
            const now = new Date();
            setDate(now.toISOString().slice(0, 10));
            const midnight = new Date(now);
            midnight.setUTCHours(24, 0, 0, 0);
            timeoutId = window.setTimeout(refresh, midnight.getTime() - now.getTime());
        };

        const onVisibilityChange = () => {
            if (document.visibilityState === 'visible') refresh();
        };

        // Reconcile the date in case midnight passed between render and effect.
        refresh();
        document.addEventListener('visibilitychange', onVisibilityChange);
        window.addEventListener('focus', refresh);
        window.addEventListener('pageshow', refresh);

        return () => {
            window.clearTimeout(timeoutId);
            document.removeEventListener('visibilitychange', onVisibilityChange);
            window.removeEventListener('focus', refresh);
            window.removeEventListener('pageshow', refresh);
        };
    }, []);

    return date;
}
