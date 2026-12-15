export function resolveDisposableMongoUri(environmentVariable, databaseName) {
  const uri = process.env[environmentVariable];
  if (!uri) {
    if (process.env.CI === 'true') {
      throw new Error(`${environmentVariable} is required in CI`);
    }
    return null;
  }

  let parsed;
  try {
    parsed = new URL(uri);
  } catch {
    throw new Error(`${environmentVariable} must be a valid MongoDB URI`);
  }

  const host = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (!['localhost', '127.0.0.1', '::1'].includes(host)) {
    throw new Error(`${environmentVariable} must point to a local disposable MongoDB instance`);
  }
  if (decodeURIComponent(parsed.pathname.slice(1)) !== databaseName) {
    throw new Error(`${environmentVariable} must use the ${databaseName} database`);
  }
  return uri;
}
