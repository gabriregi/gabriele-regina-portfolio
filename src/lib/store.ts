import { useSyncExternalStore } from "react";

type Listener = () => void;

export interface Store<T extends object> {
  get: () => T;
  set: (partial: Partial<T>) => void;
  subscribe: (listener: Listener) => () => void;
  /** Resolves once `predicate` holds (immediately if it already does). */
  when: (predicate: (state: T) => boolean) => Promise<void>;
}

export function createStore<T extends object>(initial: T): Store<T> {
  let state = initial;
  const listeners = new Set<Listener>();

  const store: Store<T> = {
    get: () => state,
    set: (partial) => {
      let changed = false;
      for (const key in partial) {
        if (!Object.is(partial[key], state[key])) {
          changed = true;
          break;
        }
      }
      if (!changed) return;
      state = { ...state, ...partial };
      listeners.forEach((l) => l());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    when: (predicate) =>
      new Promise<void>((resolve) => {
        if (predicate(state)) {
          resolve();
          return;
        }
        const off = store.subscribe(() => {
          if (predicate(state)) {
            off();
            resolve();
          }
        });
      }),
  };

  return store;
}

/* ──────────────────────────────────────────────────────────────────────────
 *  Reactive app state (drives React renders — keep it tiny)
 * ────────────────────────────────────────────────────────────────────────── */
export interface AppState {
  /** Preloader shutter has started opening → hero intro may play. */
  loaded: boolean;
  /** Hero 3D (or its fallback) has painted at least one frame. */
  heroReady: boolean;
  /** Section currently crossing the viewport centre. */
  activeSection: string;
}

const initialAppState: AppState = {
  loaded: false,
  heroReady: false,
  activeSection: "hero",
};

export const appStore = createStore<AppState>(initialAppState);

export function useAppStore<S>(selector: (state: AppState) => S): S {
  return useSyncExternalStore(
    appStore.subscribe,
    () => selector(appStore.get()),
    () => selector(initialAppState),
  );
}

/* ──────────────────────────────────────────────────────────────────────────
 *  Per-frame runtime (mutable, never triggers React renders)
 * ────────────────────────────────────────────────────────────────────────── */
export const heroRuntime = {
  /** 0 → 1 scroll progress through the hero choreography. */
  scroll: 0,
  /** 0 → 1 intro progress (wireframe → assembled metal). */
  intro: 0,
  /** Live simulation telemetry written by the WebGL loop, read by the HUD. */
  displacementMm: 0,
  velocityMmS: 0,
  sunRpm: 0,
  carrierRpm: 0,
  /** One-shot impulse queued by UI interactions (consumed by the sim). */
  impulse: 0,
};

/* ──────────────────────────────────────────────────────────────────────────
 *  Environment queries (hydration-safe via useSyncExternalStore)
 * ────────────────────────────────────────────────────────────────────────── */
export function useMediaQuery(query: string, serverValue = false): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => serverValue,
  );
}

const noopSubscribe = () => () => {};

/** `false` during SSR + hydration, `true` afterwards — without an effect. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}
