// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { useDelayedLoading } from '../useDelayedLoading';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

it('suppresses fast loading flashes and shows feedback for sustained work', async () => {
  vi.useFakeTimers();
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);

  function Harness({ isLoading }: { isLoading: boolean }) {
    return useDelayedLoading(isLoading) ? <div role="status">Loading</div> : null;
  }

  try {
    await act(async () => root.render(<Harness isLoading />));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(119);
    });
    expect(container.querySelector('[role="status"]')).toBeNull();

    await act(async () => root.render(<Harness isLoading={false} />));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(container.querySelector('[role="status"]')).toBeNull();

    await act(async () => root.render(<Harness isLoading />));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(120);
    });
    expect(container.querySelector('[role="status"]')?.textContent).toBe('Loading');
  } finally {
    await act(async () => root.unmount());
    container.remove();
    vi.useRealTimers();
  }
});
