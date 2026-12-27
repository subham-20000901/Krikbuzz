import { randomUUID } from 'node:crypto';
import { env } from '../config/env.js';
import { DEMO_MATCH_ID } from '../constants/cricket.js';
import { tickDemoMatch } from '../services/simulationService.js';

/**
 * Singleton backend simulator for the `demo` match.
 *
 * A globalThis guard ensures Node watch/reload or repeated imports never create
 * duplicate timers. The MongoDB lease in tickDemoMatch additionally prevents
 * duplicate generation if several server instances run against one database.
 */
export function startDemoSimulator() {
  if (globalThis.__krikbuzzDemoSimulator) {
    return globalThis.__krikbuzzDemoSimulator;
  }

  const instanceId = `sim-${randomUUID()}`;
  const state = {
    instanceId,
    startedAt: new Date().toISOString(),
    intervalMs: env.simulatorIntervalMs,
    timer: null,
  };

  const tick = async () => {
    try {
      await tickDemoMatch(instanceId);
    } catch (error) {
      console.error('[simulator] tick failed:', error.message);
    }
  };

  // Generate one delivery immediately, then keep generating forever.
  tick();
  state.timer = setInterval(tick, env.simulatorIntervalMs);
  globalThis.__krikbuzzDemoSimulator = state;
  return state;
}

export function stopDemoSimulator() {
  const state = globalThis.__krikbuzzDemoSimulator;
  if (!state) return false;
  clearInterval(state.timer);
  globalThis.__krikbuzzDemoSimulator = null;
  return true;
}

export function getSimulatorStatus() {
  const state = globalThis.__krikbuzzDemoSimulator;
  return {
    running: Boolean(state),
    matchId: DEMO_MATCH_ID,
    intervalMs: env.simulatorIntervalMs,
    instanceId: state?.instanceId || null,
    startedAt: state?.startedAt || null,
  };
}
