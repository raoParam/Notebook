// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { EditorHeader } from '../EditorHeader';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

it.each([
  ['saving', 'Saving…'],
  ['saved', 'Saved just now'],
  ['error', 'Save failed'],
] as const)('shows the %s persistence state', async (saveStatus, expectedText) => {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);

  try {
    await act(async () => {
      root.render(
        <EditorHeader
          notebook={{
            id: 'note-1',
            title: 'Saved Note',
            content: '',
            attachments: {},
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            contentHash: 'hash',
          }}
          onToggleSidebar={vi.fn()}
          lastSavedAt={new Date().toISOString()}
          saveStatus={saveStatus}
        />
      );
    });

    const indicator = container.querySelector('[role="status"]');
    expect(indicator?.textContent).toBe(expectedText);
    expect(indicator?.getAttribute('data-status')).toBe(saveStatus);
  } finally {
    await act(async () => root.unmount());
    container.remove();
  }
});
