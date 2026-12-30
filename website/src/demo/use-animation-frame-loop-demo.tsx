import { useRef, useState } from 'react';

import { Button } from '@jbpark/ui-kit';

import { useAnimationFrameLoop } from '../../../src/hooks';
import Section from './section';

const PERIOD = 2000;

const AnimationFrameLoopDemo = () => {
  const [isRunning, setIsRunning] = useState(false);

  const dotRef = useRef<HTMLDivElement>(null);
  const elapsedRef = useRef<HTMLSpanElement>(null);

  // Writes to the DOM directly, so the component doesn't render on every frame.
  const { restart } = useAnimationFrameLoop(
    elapsed => {
      const progress = (1 - Math.cos((elapsed / PERIOD) * 2 * Math.PI)) / 2;

      if (dotRef.current) {
        dotRef.current.style.left = `${progress * 100}%`;
      }

      if (elapsedRef.current) {
        elapsedRef.current.textContent = String(Math.round(elapsed));
      }
    },
    { isRunning },
  );

  return (
    <Section description="Runs a callback on every animation frame with the milliseconds since the loop started. Stop cancels the loop, and Start begins again from 0. Restart goes back to 0 while it runs.">
      <div className="demo-output">
        <div>
          Elapsed: <span ref={elapsedRef}>0</span> ms
        </div>
        <div
          aria-hidden="true"
          style={{ position: 'relative', height: 24, marginRight: 24 }}
        >
          <div
            ref={dotRef}
            style={{
              position: 'absolute',
              left: 0,
              width: 24,
              height: 24,
              borderRadius: '50%',
              background: 'var(--ifm-color-primary)',
            }}
          />
        </div>
      </div>
      <div className="demo-actions">
        <Button onClick={() => setIsRunning(running => !running)}>
          {isRunning ? 'Stop' : 'Start'}
        </Button>
        <Button disabled={!isRunning} onClick={restart}>
          Restart
        </Button>
      </div>
    </Section>
  );
};

export default AnimationFrameLoopDemo;
