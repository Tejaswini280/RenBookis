export async function withFallback<T>(action: () => Promise<T>, fallback: () => T | Promise<T>): Promise<T> {
  try {
    return await action();
  } catch {
    return await fallback();
  }
}


