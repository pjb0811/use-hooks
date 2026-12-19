import { useState } from 'react';

import { Button, Skeleton, Spin, Tag } from '@jbpark/ui-kit';

import { useImage } from '../../../src/hooks';
import Section from './section';

const GOOD_SRC = 'https://picsum.photos/seed/use-hooks/320/200';
const BAD_SRC = 'https://this-domain-does-not-exist-123456.invalid/broken.png';

type Status = 'loading' | 'error' | 'loaded' | 'idle';

const STATUS_COLORS = {
  loading: 'primary',
  error: 'danger',
  loaded: 'success',
  idle: 'default',
} as const;

const ImageDemo = () => {
  const [src, setSrc] = useState(GOOD_SRC);
  const { loading, error, loaded, naturalSize, retry, attemptCount } = useImage(
    src,
    {
      retryCount: 1,
    },
  );

  const getStatus = (): Status => {
    if (loading) {
      return 'loading';
    }

    if (error) {
      return 'error';
    }

    if (loaded) {
      return 'loaded';
    }

    return 'idle';
  };

  const status = getStatus();
  const statusColor = STATUS_COLORS[status];

  return (
    <Section description="Tracks image loading state (loading/loaded/error) and provides a retry. error is a real Error (with the original event as its cause), naturalSize reports the loaded image's intrinsic width and height, and attemptCount is exposed for building retry UI.">
      <div className="demo-output">
        <div>
          Status: <Tag color={statusColor}>{status}</Tag>
        </div>
        {error && <div>Error: {error.message}</div>}
        <div>
          Natural size:{' '}
          {naturalSize
            ? `${naturalSize.width} × ${naturalSize.height}`
            : 'null'}
        </div>
        <div>Attempt count: {attemptCount}</div>
      </div>
      <Spin spinning={loading}>
        <Skeleton loading={!loaded} width={320} height={200}>
          {loaded && <img src={src} alt="demo" className="demo-image" />}
        </Skeleton>
      </Spin>
      <div className="demo-actions">
        <Button type="primary" onClick={retry}>
          Retry
        </Button>
        <Button danger onClick={() => setSrc(BAD_SRC)}>
          Test broken image
        </Button>
        <Button onClick={() => setSrc(GOOD_SRC)}>Restore good image</Button>
      </div>
    </Section>
  );
};

export default ImageDemo;
