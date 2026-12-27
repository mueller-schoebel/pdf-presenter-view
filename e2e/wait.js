// Bounded steps and bounded waits. No fixed sleeps: a check is polled until it holds or time is up.

// Playwright gives key presses, mouse actions and evaluations no time limit of their own.
async function within(step, promise, timeout = 15_000) {
  let timer;
  const late = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Step "${step}" did not finish in ${timeout} ms`)), timeout);
  });
  try {
    return await Promise.race([promise, late]);
  } finally {
    clearTimeout(timer);
  }
}

// One check may hang (a frame that is just closing), so each has a limit of its own.
async function waitUntil(check, label, timeout = 20_000, checkTimeout = 5_000) {
  const end = Date.now() + timeout;
  let last;
  for (;;) {
    try {
      const value = await within(`check for ${label}`, check(), Math.max(1, Math.min(checkTimeout, end - Date.now())));
      if (value) return value;
    } catch (error) {
      last = error;
    }
    if (Date.now() >= end) throw new Error(`Timed out waiting for ${label}${last ? `: ${last.message}` : ''}`);
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}

module.exports = { within, waitUntil };
