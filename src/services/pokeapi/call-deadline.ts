/**
 * @fileoverview One deadline for all PokéAPI reads in a tool or resource call.
 * @module services/pokeapi/call-deadline
 */
import type { Context } from '@cyanheads/mcp-ts-core';
import { timeout } from '@cyanheads/mcp-ts-core/errors';

const CALL_BUDGET_MS = 50_000;
const expired = () =>
  timeout(`PokéAPI reads exceeded the ${CALL_BUDGET_MS / 1000}-second call deadline.`);

/** The signal stops active reads. The absolute deadline also rules out retries that cannot fit. */
export async function withCallDeadline<C extends Context, Output>(
  context: C,
  handler: (ctx: C & { readonly deadlineAtMs: number }) => Promise<Output>,
): Promise<Output> {
  const controller = new AbortController();
  const signal = AbortSignal.any([context.signal, controller.signal]);
  const deadlineAtMs = Date.now() + CALL_BUDGET_MS;
  const timer = setTimeout(() => controller.abort(expired()), CALL_BUDGET_MS);
  try {
    const result = await handler({ ...context, signal, deadlineAtMs });
    signal.throwIfAborted();
    return result;
  } catch (error) {
    // A fetch may wrap our timeout as a cancellation. Preserve the caller's own failure.
    if (!context.signal.aborted) controller.signal.throwIfAborted();
    throw error;
  } finally {
    clearTimeout(timer);
    // A failed parallel read can settle the handler before its siblings finish.
    controller.abort();
  }
}

/** Direct service calls without an enclosing handler still bound each retry ladder. */
export function remainingCallMs(ctx: Context & { readonly deadlineAtMs?: number }): number {
  ctx.signal.throwIfAborted();
  if (ctx.deadlineAtMs === undefined) return CALL_BUDGET_MS;
  const remainingMs = ctx.deadlineAtMs - Date.now();
  if (remainingMs <= 0) throw expired();
  return remainingMs;
}
