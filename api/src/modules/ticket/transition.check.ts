import assert from 'node:assert/strict'
import { canTransition } from '../../shared/rules.js'

assert.equal(canTransition('reporter', 'open', 'rejected'), true)
assert.equal(canTransition('reporter', 'open', 'doing'), false)
assert.equal(canTransition('handler', 'open', 'doing'), true)
assert.equal(canTransition('handler', 'open', 'done'), false)
assert.equal(canTransition('handler', 'doing', 'done'), true)
assert.equal(canTransition('handler', 'done', 'rejected'), false)

console.log('状态规则通过')
