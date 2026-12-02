import { useEffect, useRef } from 'react';
import 'maplibre-gl/dist/maplibre-gl.css';
import './map.css';
import type { SiteMapProps } from '../contracts/map';
import { SiteMapController } from './controller';

/**
 * Controlled map: the app owns all state and passes it in; user edits come back through callbacks.
 * All MapLibre / terra-draw / three.js work lives in SiteMapController, which diffs props itself and
 * always calls the callbacks from the latest props (so parents may pass inline closures).
 */
export default function SiteMap(props: SiteMapProps) {
  const ref = useRef<HTMLDivElement>(null);
  const ctl = useRef<SiteMapController | null>(null);
  const latest = useRef(props);
  latest.current = props;

  useEffect(() => {
    if (!ref.current) return;
    const c = new SiteMapController(ref.current, latest.current);
    ctl.current = c;
    return () => {
      c.destroy();
      ctl.current = null;
    };
  }, []);

  useEffect(() => {
    ctl.current?.update(props);
  });

  return <div ref={ref} className="gm-map" tabIndex={-1} aria-label="Site map" role="region" />;
}
