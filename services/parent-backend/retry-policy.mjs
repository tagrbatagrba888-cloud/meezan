// Retry only what is worth retrying: Firestore refusing for quota or being briefly
// unavailable. Anything else is a real error and must surface at once.
export const RETRY_ATTEMPTS = 3;
export const RETRY_BASE_MS = 2000;
export const RETRY_BUDGET_MS = 60000;

export function isRetryable(err) {
  const text = String((err && (err.code || err.message)) || err || '');
  return /resource[-_]exhausted|unavailable|deadline[-_]exceeded|429|503/i.test(text);
}

export function nextDelay(attempt) {
  return RETRY_BASE_MS * attempt;
}

export function withinBudget(spent, attempt) {
  return spent + nextDelay(attempt) <= RETRY_BUDGET_MS;
}

export function reason(err) {
  const text = String((err && (err.code || err.message)) || err || 'unknown').replace(/\s+/g, ' ').trim();
  return text.slice(0, 120);
}

// One shared budget per store, so many refused reads cannot add up past the cap.
export function newBudget() {
  return { spent: 0 };
}

export async function withRetry(fn, options = {}) {
  const label = options.label || 'read';
  const budget = options.budget || newBudget();
  const sleep = options.sleep || (ms => new Promise(resolve => setTimeout(resolve, ms)));
  const log = options.log || (message => console.warn(message));
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (!isRetryable(err) || attempt >= RETRY_ATTEMPTS) throw err;
      if (!withinBudget(budget.spent, attempt)) {
        log(`retry ${label}: not retried, ${budget.spent}ms of ${RETRY_BUDGET_MS}ms budget already spent (${reason(err)})`);
        throw err;
      }
      const wait = nextDelay(attempt);
      budget.spent += wait;
      log(`retry ${label}: attempt ${attempt} of ${RETRY_ATTEMPTS} failed (${reason(err)}), waiting ${wait}ms, budget ${budget.spent}/${RETRY_BUDGET_MS}ms`);
      await sleep(wait);
    }
  }
}
