export const getAuthToken = (): string | null => {
  try {
    // Session token is handled via httpOnly cookie, return null for legacy compatibility
  } catch {
    return null;
  }
};
