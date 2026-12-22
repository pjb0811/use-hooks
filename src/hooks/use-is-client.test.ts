import { createElement } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';

import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useIsClient } from './use-is-client';

const Probe = () => (useIsClient() ? 'client' : 'server');

describe('useIsClient', () => {
  it('returns true when rendered only on the client', () => {
    const { result } = renderHook(() => useIsClient());

    expect(result.current).toBe(true);
  });

  it('renders the server branch on the server', () => {
    expect(renderToString(createElement(Probe))).toBe('server');
  });

  it('hydrates the server HTML without a mismatch and then returns true', async () => {
    const container = document.createElement('div');
    const onRecoverableError = vi.fn();
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    container.innerHTML = renderToString(createElement(Probe));
    document.body.append(container);

    const root = await act(async () =>
      hydrateRoot(container, createElement(Probe), { onRecoverableError }),
    );

    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    expect(container.textContent).toBe('client');

    act(() => root.unmount());
    container.remove();
    error.mockRestore();
  });
});
