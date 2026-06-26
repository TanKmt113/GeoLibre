import type { SurveyEventMap } from "./types.js";

export type Unsubscribe = () => void;

/**
 * Typed publish/subscribe event bus.
 * Handlers run synchronously; keep them lightweight.
 */
export class EventBus<TMap extends object = SurveyEventMap> {
  private handlers = new Map<keyof TMap, Set<(event: unknown) => void>>();

  subscribe<K extends keyof TMap>(
    type: K,
    handler: (event: TMap[K]) => void,
  ): Unsubscribe {
    let set = this.handlers.get(type);
    if (!set) {
      set = new Set();
      this.handlers.set(type, set);
    }
    set.add(handler as (event: unknown) => void);
    return () => {
      set?.delete(handler as (event: unknown) => void);
    };
  }

  once<K extends keyof TMap>(
    type: K,
    handler: (event: TMap[K]) => void,
  ): Unsubscribe {
    const unsub = this.subscribe(type, (event) => {
      unsub();
      handler(event);
    });
    return unsub;
  }

  publish<K extends keyof TMap>(type: K, event: TMap[K]): void {
    const set = this.handlers.get(type);
    if (!set) return;
    for (const handler of set) {
      handler(event);
    }
  }

  clear(): void {
    this.handlers.clear();
  }
}

export function createEventBus(): EventBus<SurveyEventMap> {
  return new EventBus<SurveyEventMap>();
}
