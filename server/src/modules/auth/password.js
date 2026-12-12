import argon2 from 'argon2';
import { randomBytes } from 'node:crypto';

const options = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1
};

let dummyHashPromise;

export function hashPassword(password) {
  return argon2.hash(password, options);
}

export function verifyPassword(password, passwordHash) {
  return argon2.verify(passwordHash, password);
}

export async function verifyUnknownAccountPassword(password) {
  if (!dummyHashPromise) {
    dummyHashPromise = hashPassword(randomBytes(32).toString('hex'));
  }
  return verifyPassword(password, await dummyHashPromise);
}
