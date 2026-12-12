const assert = require('node:assert/strict');
const {transmission, characters} = require('./cache-model.js');
for (const message of ['HELLO', 'Hello, world!', ' ', '~!0123456789']) {
  const clean = transmission(message, 0);
  assert.equal(clean.length, message.length * 10);
  assert.equal(clean.filter(sample => sample.error).length, 0);
  assert.equal(characters(message, clean).map(char => char.value).join(''), message);
  assert.deepEqual(transmission(message, 85), transmission(message, 85));
  assert.equal(characters(message, clean.slice(0, 9)).length, 0);
  const damagedFrame = clean.map(sample => ({...sample}));
  damagedFrame[0].decoded = 0;
  assert.equal(characters(message, damagedFrame)[0].correct, false);
}
assert(transmission('HELLO', 100).some(sample => sample.error));
assert(transmission('HELLO', 100).some(sample => sample.disturbed));
for (const message of ['', 'é', '12345678901234567', '\n']) assert.throws(() => transmission(message, 0));
for (const noise of [-1, 101, NaN]) assert.throws(() => transmission('HELLO', noise));
console.log('Cache model checks passed.');
