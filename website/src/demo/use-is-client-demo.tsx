import { useIsClient } from '../../../src/hooks';
import Section from './section';

const IsClientDemo = () => {
  const isClient = useIsClient();

  return (
    <Section description="This page is rendered to static HTML at build time, where there is no window. The hook returns false there and during hydration, then true, so the window width below appears only after hydration, without a mismatch. Reload with JavaScript turned off to see the server value.">
      <div className="demo-output" role="status">
        <div>Rendered on: {isClient ? 'client' : 'server'}</div>
        <div>
          Window width:{' '}
          {isClient ? `${window.innerWidth}px` : 'unknown on the server'}
        </div>
      </div>
    </Section>
  );
};

export default IsClientDemo;
