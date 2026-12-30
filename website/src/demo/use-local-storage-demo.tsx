import { Button } from '@jbpark/ui-kit';

import { useLocalStorage } from '../../../src/hooks';
import Section from './section';

const LocalStorageDemo = () => {
  const [count, setCount, removeCount] = useLocalStorage(
    'use-hooks-demo-count',
    0,
  );

  return (
    <Section description="State synced with localStorage. The value survives reloads and updates across tabs.">
      <div className="demo-output">
        <div>
          Stored value: <b>{count}</b>
        </div>
      </div>
      <div className="demo-actions">
        <Button type="primary" onClick={() => setCount(c => c + 1)}>
          +1
        </Button>
        <Button onClick={() => setCount(0)}>Reset</Button>
        <Button onClick={removeCount}>Remove key</Button>
      </div>
      <p className="demo-hint">The value persists across page reloads.</p>
    </Section>
  );
};

export default LocalStorageDemo;
