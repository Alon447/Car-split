import { useEffect, useState } from "react";

/**
 * The current time. The component re-renders every `intervalMs` so statuses
 * flip on their own, and every render (e.g. after new data) reads a fresh clock.
 */
export function useNow(intervalMs = 30_000): Date {
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return new Date();
}
