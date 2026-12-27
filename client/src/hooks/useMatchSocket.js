import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { connectMatchSocket, disconnectMatchSocket } from '../sockets/matchSocket';
import { hydrateBalls, resetBalls } from '../features/balls/ballsSlice';
import { matchesApi } from '../services/api';

/**
 * Loads persisted state for a match, then starts the live socket with the
 * latest stored seq so reconnection/replay remains accurate. Cleans up all
 * listeners when leaving the match page.
 */
export default function useMatchSocket(matchId) {
  const dispatch = useDispatch();

  useEffect(() => {
    if (!matchId) return undefined;
    let cancelled = false;

    dispatch(resetBalls());
    matchesApi
      .ballsSince(matchId, 0)
      .then(({ balls }) => {
        if (!cancelled) dispatch(hydrateBalls(balls));
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) connectMatchSocket(matchId);
      });

    return () => {
      cancelled = true;
      disconnectMatchSocket();
    };
  }, [dispatch, matchId]);
}
