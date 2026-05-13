import { isPromise } from './promises';
import type { ValueOrPromise } from './types';
import { isArray } from './types';

export function resolveStyleSignals(
  style: unknown,
  isSignal: (value: unknown) => boolean,
  resolveSignal: (signal: any) => ValueOrPromise<unknown>
): ValueOrPromise<unknown> {
  if (style == null || typeof style !== 'object' || isArray(style)) {
    return style;
  }

  let resolvedStyle = style as Record<string, unknown>;
  let promises: Promise<void>[] | undefined;

  for (const key in resolvedStyle) {
    if (!Object.prototype.hasOwnProperty.call(resolvedStyle, key)) {
      continue;
    }
    const value = resolvedStyle[key];
    if (!isSignal(value)) {
      continue;
    }

    if (resolvedStyle === style) {
      resolvedStyle = { ...resolvedStyle };
    }

    const resolvedValue = resolveSignal(value);
    if (isPromise(resolvedValue)) {
      (promises ||= []).push(
        resolvedValue.then((value) => {
          resolvedStyle[key] = value;
        })
      );
    } else {
      resolvedStyle[key] = resolvedValue;
    }
  }

  if (promises) {
    return Promise.all(promises).then(() => resolvedStyle);
  }
  return resolvedStyle;
}
