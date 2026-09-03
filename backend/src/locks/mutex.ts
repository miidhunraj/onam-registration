// A tiny keyed async mutex.
//
// Google Sheets has no transactions or row-level locking, so any
// "read current state, decide, write new state" operation (payment
// approval, ticket check-in, capacity reservation) is a race condition
// unless we serialize it ourselves. Because this backend is deployed as a
// single Node process (documented in DEPLOYMENT.md — do not horizontally
// scale without moving this to a distributed lock such as Redis), an
// in-process keyed mutex is sufficient and correct.
//
// Usage:
//   await withLock(`checkin:${eventId}`, async () => { ... });
//   await withLock(`approve:${paymentId}`, async () => { ... });
//   await withLock(`capacity:${eventId}`, async () => { ... });

type QueueEntry = () => void;

const queues = new Map<string, QueueEntry[]>();
const locked = new Set<string>();

function acquire(key: string): Promise<void> {
  return new Promise((resolve) => {
    if (!locked.has(key)) {
      locked.add(key);
      resolve();
      return;
    }
    const queue = queues.get(key) ?? [];
    queue.push(resolve);
    queues.set(key, queue);
  });
}

function release(key: string): void {
  const queue = queues.get(key);
  if (queue && queue.length > 0) {
    const next = queue.shift()!;
    queues.set(key, queue);
    next(); // key stays locked, handed to next waiter
    return;
  }
  locked.delete(key);
  queues.delete(key);
}

export async function withLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
  await acquire(key);
  try {
    return await fn();
  } finally {
    release(key);
  }
}
