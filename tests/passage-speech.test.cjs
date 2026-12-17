const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function fixture() {
  const spoken = [];
  const speechSynthesis = { cancel() {}, speak: u => spoken.push(u) };
  const context = vm.createContext({
    window: { speechSynthesis },
    document: { addEventListener() {} },
    SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } },
  });
  vm.runInContext(fs.readFileSync(require.resolve('../app.js'), 'utf8'), context);
  return { spoken, speechSynthesis, context };
}

test('passage speech preserves contractions and possessives inside quoted text', () => {
  const { context, spoken } = fixture();
  vm.runInContext(`
    App.speakSentence('“You two go in. I’ll meet you inside,” Uncle Basil says.');
    App.speakSentence("Don't take my uncle's truck.");
  `, context);
  assert.deepEqual(spoken.map(u => u.text), [
    "You two go in. I'll meet you inside, Uncle Basil says.",
    "Don't take my uncle's truck.",
  ]);
});

test('passage speech uses US Samantha as soon as voices become available', () => {
  const { context, spoken, speechSynthesis } = fixture();
  const voices = [];
  speechSynthesis.getVoices = () => voices;
  const speak = () => vm.runInContext('App.speakSentence("How are you?")', context);
  speak();
  voices.push({ name: 'Samantha', lang: 'en-GB' }, { name: 'Alex', lang: 'en-US' });
  speak();
  const sam = { name: 'Samantha', lang: 'en-US' };
  voices.push(sam);
  speak();
  assert.deepEqual(spoken.map(u => u.voice ?? null), [null, null, sam]);
  assert.equal(spoken[2].rate, 1);
});

test('localized Samantha and browser default both use normal US English speed', () => {
  const { context, spoken, speechSynthesis } = fixture();
  const sam = { name: 'Samantha (영어(미국))', lang: 'en_US' };
  vm.runInContext('App.speakSentence("Hello.")', context);
  speechSynthesis.getVoices = () => [sam];
  vm.runInContext('App.speakSentence("Hello.")', context);
  assert.deepEqual(spoken.map(u => [u.lang, u.rate]), [['en-US', 1], ['en-US', 1]]);
  assert.equal(spoken[1].voice, sam);
});
