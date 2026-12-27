import { DEMO_MATCH_ID } from '../constants/cricket.js';
import { controlSimulation } from '../services/simulationService.js';
import { getSimulatorStatus, startDemoSimulator } from '../simulators/demoSimulator.js';

export async function simulate(req, res, next) {
  try {
    // Restart the singleton timer when an admin explicitly re-enables the demo match.
    if (req.body?.action === 'start' && req.params.id === DEMO_MATCH_ID) {
      startDemoSimulator();
    }
    const result = await controlSimulation(req.params.id, req.body || {});
    res.status(200).json({ ...result, simulator: getSimulatorStatus() });
  } catch (error) {
    next(error);
  }
}

export function simulatorStatus(_req, res) {
  res.status(200).json(getSimulatorStatus());
}
