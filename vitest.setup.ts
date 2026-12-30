import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(() => {
  // Test files that run in the node environment have no DOM or storage.
  if (typeof window === 'undefined') {
    return;
  }

  cleanup();
  localStorage.clear();
  sessionStorage.clear();
});
