const { test } = require('node:test');
const assert = require('node:assert/strict');
const paper = require('../passage-paper.js');

const blank = (id, word) => ({ id, word, cleanWord: word.toLowerCase(), length: word.length });
const sentence = (sentIndex, words) => ({
  sentIndex, partTitle: '1과 1문단', ko: '시험 문장', en: words.join(' '),
  tokens: words.map((word, i) => ({ isBlank: true, blankObj: blank(`blank_${sentIndex}_${i}`, word) }))
});
const sentences = [sentence(0, ['Read', 'read']), sentence(1, ['Read', 'carefully'])];
const render = (result, full = false, items = sentences) => paper.render({
  test: {title:'영어 <시험>'}, studentName: '학생', result, full, sentences: items
});

test('two wrong blanks in one sentence count once on the board, even with repeated words', () => {
  const wrongList = sentences[0].tokens.map(t => ({blank:t.blankObj, correctWord:t.blankObj.word, userAns:'<bad>'}));
  const {rows, html} = render({score:50, total:4, correct:2, wrongList, passed:false});
  assert.deepEqual(rows.map(r=>r.wrong), [2,0]);
  assert.match(html, /&lt;bad&gt;/);
  assert.doesNotMatch(html, /<bad>|<시험>/);
  assert.match(html, /오답 문장\s*<span>1<\/span>/);
  assert.match(html, /전체 빈칸\s*<b>4<\/b>/);
});

test('writing review retains the submitted text, model answer, and missing response', () => {
  const writing = sentences.map(({tokens, ...prompt}) => prompt);
  const {rows, html} = render({wrongList:[{sentIndex:0},{sentIndex:1}],userAnswers:{sent_0:'Read slowly'}}, true, writing);
  assert.deepEqual(rows.map(r=>r.wrong), [1,1]);
  assert.match(html,/slowly/);
  assert.match(html,/미입력/);
  assert.match(html,/carefully/);
});

test('ungraded papers keep writing lines and empty cloze slots without grading controls', () => {
  const cloze = render(null).html;
  assert.match(cloze,/pp-blank/);
  assert.doesNotMatch(cloze,/carefully|오답만 보기|다음 오답/);
  assert.match(render(null,true).html,/pp-lines/);
});

test('perfect papers have no next-error control and keep the stored pass decision', () => {
  const {html} = render({score:100,passed:true,wrongList:[]});
  assert.doesNotMatch(html,/다음 오답/);
  assert.match(html,/통과/);
});

test('legacy wrong words are matched only once; saved counts remain authoritative', () => {
  const {rows,html} = render({score:90,total:10,correct:9,wrongList:[{correctWord:'read', userAns:'red'}]});
  assert.equal(rows.reduce((n,r)=>n+r.wrong,0),1);
  assert.match(html,/전체 빈칸\s*<b>10<\/b>/);
});
