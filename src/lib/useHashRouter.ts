import { useCallback, useEffect, useMemo, useState } from 'react';

interface HashParams {
  workspace: string;
  diagram: string | null;
}

function parseHash(hash: string): HashParams {
  const search = hash.startsWith('#') ? hash.slice(1) : hash;
  const p = new URLSearchParams(search);
  return {
    workspace: p.get('workspace') ?? 'demo',
    diagram: p.get('diagram'),
  };
}

export function useHashRouter() {
  const [hash, setHash] = useState(() => window.location.hash);

  useEffect(() => {
    const handler = () => setHash(window.location.hash);
    window.addEventListener('hashchange', handler);
    return () => window.removeEventListener('hashchange', handler);
  }, []);

  const params = useMemo(() => parseHash(hash), [hash]);

  const navigate = useCallback((workspace: string, diagram?: string) => {
    const p = new URLSearchParams();
    p.set('workspace', workspace);
    if (diagram) p.set('diagram', diagram);
    window.location.hash = p.toString();
  }, []);

  return { params, navigate };
}
