import { $, component$, useSignal } from '@qwik.dev/core';
import { routeAction$ } from '@qwik.dev/router';

export const useFirstAction = routeAction$((payload) => {
  return {
    action: 'first',
    payload,
  };
});

export const useSecondAction = routeAction$((payload) => {
  return {
    action: 'second',
    payload,
  };
});

export default component$(() => {
  const first = useFirstAction();
  const second = useSecondAction();
  const joinedResult = useSignal('');

  const runBoth = $(async () => {
    joinedResult.value = 'running';
    const [firstResult, secondResult] = await Promise.all([
      first.submit({ value: 'first' }),
      second.submit({ value: 'second' }),
    ]);

    joinedResult.value = JSON.stringify({
      first: firstResult.value,
      second: secondResult.value,
    });
  });

  return (
    <>
      <h1>Multiple Actions</h1>
      <button id="multiple-actions-button" onClick$={runBoth}>
        Run actions
      </button>
      <div id="multiple-actions-joined">{joinedResult.value}</div>
      <div id="multiple-actions-first">{JSON.stringify(first.value)}</div>
      <div id="multiple-actions-second">{JSON.stringify(second.value)}</div>
    </>
  );
});
