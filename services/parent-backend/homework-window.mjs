// A published homework can produce at most two parent events: one when it is first seen,
// and one reminder at reminderDelayDays (2). Past that window the per-student loop in the
// worker can only re-read parent_homework_events and find duplicates, so it is skipped.
export const HOMEWORK_EVENT_WINDOW_MS = (2 + 1) * 86400000;

export function homeworkWindowOpen(state, now = Date.now()) {
  return Boolean(state) && Number.isFinite(state.observedAt) && now - state.observedAt <= HOMEWORK_EVENT_WINDOW_MS;
}
