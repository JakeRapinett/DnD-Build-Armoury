import { useEffect, useRef } from 'react';
import { isTypingTarget, keyAction } from '../detail/logic';
import type { KeyAction } from '../detail/logic';

interface Layers {
  helpOpen: boolean;
  drawerOpen: boolean;
  detailOpen: boolean;
}

/** Window-level keyboard map. `run` receives the decided action. */
export function useGlobalKeys(layers: Layers, run: (a: KeyAction) => void): void {
  const ref = useRef({ layers, run });
  ref.current = { layers, run };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const action = keyAction({ key: e.key, ctrlKey: e.ctrlKey, metaKey: e.metaKey, altKey: e.altKey, typing: isTypingTarget(e.target), ...ref.current.layers });
      if (!action) return;
      e.preventDefault();
      ref.current.run(action);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
