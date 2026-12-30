import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createSessionToken, readSessionToken, SESSION_SECONDS } from '../lib/session-token.ts'

process.env.AUTH_SECRET = 'test-secret'

test('accepts only a token signed here that has not expired', () => {
  const token = createSessionToken('user1', 0)
  const [, expires, signature] = token.split('.')

  assert.equal(readSessionToken(token, 1), 'user1')
  assert.equal(readSessionToken(token, SESSION_SECONDS * 1000), undefined)
  assert.equal(readSessionToken(undefined), undefined)
  assert.equal(readSessionToken('user1'), undefined, 'the old cookie, a bare user id')
  assert.equal(readSessionToken(`user2.${expires}.${signature}`, 1), undefined)
  assert.equal(readSessionToken(`user1.${Number(expires) + 1}.${signature}`, 1), undefined)
  assert.equal(readSessionToken(`user1.${expires}.`, 1), undefined)
  assert.equal(readSessionToken(`${token}.x`, 1), undefined)

  process.env.AUTH_SECRET = 'other-secret'
  assert.equal(readSessionToken(token, 1), undefined)
  delete process.env.AUTH_SECRET
  assert.throws(() => createSessionToken('user1'), /AUTH_SECRET/)
})
