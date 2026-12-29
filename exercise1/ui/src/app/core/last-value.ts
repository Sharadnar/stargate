import { Resource, Signal, linkedSignal } from '@angular/core';

/**
 * The newest value a resource loaded. A resource drops its value when a reload fails, so this keeps
 * it on screen. It starts again when the resource loads something else, such as another person.
 */
export function lastValue<T>(resource: Resource<T | undefined>): Signal<T | undefined> {
  return linkedSignal<{ startingOver: boolean; value: T | undefined }, T | undefined>({
    source: () => ({
      startingOver: resource.status() === 'loading',
      value: resource.hasValue() ? resource.value() : undefined,
    }),
    computation: ({ startingOver, value }, previous) =>
      startingOver ? undefined : (value ?? previous?.value),
  }).asReadonly();
}
