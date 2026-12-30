import { Button } from '@jbpark/ui-kit';

import { useFullscreen, useOrientationLock } from '../../../src/hooks';
import Section from './section';

const OrientationLockDemo = () => {
  const {
    ref,
    isFullscreen,
    isSupported: isFullscreenSupported,
    enter,
    exit,
    error: fullscreenError,
  } = useFullscreen<HTMLDivElement>();
  const { isSupported, lock, unlock, error } = useOrientationLock();

  const handleEnter = async () => {
    await enter();
    await lock('landscape');
  };

  return (
    <Section description="Goes full screen and then locks the screen to landscape. Try it on an Android phone held upright; a desktop browser goes full screen but usually rejects the lock.">
      <div ref={ref} className="demo-box demo-fullscreen">
        <div>{isFullscreen ? 'Full screen' : 'In the page'}</div>
        <div className="demo-actions">
          {isFullscreen ? (
            <>
              <Button disabled={!isSupported} onClick={() => lock('landscape')}>
                Lock landscape
              </Button>
              <Button disabled={!isSupported} onClick={() => lock('portrait')}>
                Lock portrait
              </Button>
              <Button disabled={!isSupported} onClick={unlock}>
                Unlock
              </Button>
              <Button type="primary" onClick={exit}>
                Exit full screen
              </Button>
            </>
          ) : (
            <Button
              type="primary"
              disabled={!isFullscreenSupported}
              onClick={handleEnter}
            >
              Full screen in landscape
            </Button>
          )}
        </div>
        <div role="status">
          <div>Lock supported: {String(isSupported)}</div>
          <div>Lock error: {error ? error.message : '(none)'}</div>
          <div>
            Full screen error:{' '}
            {fullscreenError ? fullscreenError.message : '(none)'}
          </div>
        </div>
      </div>
    </Section>
  );
};

export default OrientationLockDemo;
