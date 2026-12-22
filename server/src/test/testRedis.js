export function resolveDisposableRedisUrl(environmentVariable = 'REDIS_TEST_URL', databaseIndex = '15') {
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
    throw new Error(`${environmentVariable} must be a valid Redis URI`);
  }

  const host = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (!['redis:', 'rediss:'].includes(parsed.protocol)
    || !['localhost', '127.0.0.1', '::1'].includes(host)) {
    throw new Error(`${environmentVariable} must point to a local disposable Redis instance`);
  }
  if (parsed.pathname.replace(/^\//, '') !== databaseIndex) {
    throw new Error(`${environmentVariable} must use Redis database ${databaseIndex}`);
  }
  return uri;
}
