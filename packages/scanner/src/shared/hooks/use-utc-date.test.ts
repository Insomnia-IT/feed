import { act, createElement, StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useUtcDate } from './use-utc-date';

describe('useUtcDate', () => {
    let container: HTMLDivElement;
    let root: Root;

    function Probe() {
        return useUtcDate();
    }

    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2026-12-31T23:59:59.000Z'));
        vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
        container = document.createElement('div');
        root = createRoot(container);
        act(() => root.render(createElement(StrictMode, null, createElement(Probe))));
    });

    afterEach(() => {
        act(() => root.unmount());
        vi.useRealTimers();
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it('updates at UTC midnight and schedules the following midnight', () => {
        expect(container.textContent).toBe('2026-12-31');
        expect(vi.getTimerCount()).toBe(1);
        act(() => vi.advanceTimersByTime(999));
        expect(container.textContent).toBe('2026-12-31');
        act(() => vi.advanceTimersByTime(1));
        expect(container.textContent).toBe('2027-01-01');
        expect(vi.getTimerCount()).toBe(1);
        act(() => vi.advanceTimersByTime(86_400_000));
        expect(container.textContent).toBe('2027-01-02');
    });

    it.each(['focus', 'pageshow'])('catches up after sleep on %s without duplicating timers', (event) => {
        vi.setSystemTime(new Date('2027-01-03T10:00:00.000Z'));
        act(() => window.dispatchEvent(new Event(event)));
        expect(container.textContent).toBe('2027-01-03');
        expect(vi.getTimerCount()).toBe(1);
        act(() => vi.advanceTimersByTime(14 * 60 * 60 * 1000));
        expect(container.textContent).toBe('2027-01-04');
    });

    it('refreshes when the tab becomes visible', () => {
        vi.setSystemTime(new Date('2027-01-05T12:00:00.000Z'));
        vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
        act(() => document.dispatchEvent(new Event('visibilitychange')));
        expect(container.textContent).toBe('2026-12-31');
        vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
        act(() => document.dispatchEvent(new Event('visibilitychange')));
        expect(container.textContent).toBe('2027-01-05');
        expect(vi.getTimerCount()).toBe(1);
    });

    it('removes timers and event listeners on unmount', () => {
        act(() => root.render(null));
        expect(vi.getTimerCount()).toBe(0);
        act(() => {
            window.dispatchEvent(new Event('focus'));
            window.dispatchEvent(new Event('pageshow'));
            document.dispatchEvent(new Event('visibilitychange'));
        });
        expect(vi.getTimerCount()).toBe(0);
    });
});
