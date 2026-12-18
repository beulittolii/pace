const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = name => fs.readFileSync(require.resolve('../' + name), 'utf8');

test('only the classic exam views ship, with no profile choice or first-use prompt', () => {
  assert.doesNotMatch(read('index.html'), /examModeDialog|examModeSettings|motionExamView|exam_(motion|mode)\./);
  assert.doesNotMatch(read('auth.js'), /persistExamMode|saveExamMode|examModeSettings/);
});

function fixture(examMode) {
  const student = {id:1, examMode};
  const records = [{id:'g',type:'GRAMMAR',studentId:1,grammarStage:'concept',grammarParts:['concept'],grammarResults:{}},
    {id:'w',type:'VOCAB_REVIEW',studentId:1,questions:[{id:'q'}]}];
  const App = {state:{isStudentLoggedIn:true,selectedStudentId:1},getTestTimeStatus:()=>({canStart:true}),updateHeaderActions(){},toast(message){throw Error(message);}};
  const ctx = vm.createContext({App,window:{addEventListener(){},scrollTo(){}},document:{addEventListener(){}},
    AppData:{getTests:()=>records,getStudentById:()=>student,getWeeklyReviewResult:()=>null,
      async updateGrammarTest(id,update){update(records[0]);return records[0];}},
    WeeklyReviewLogic:{available:()=>true,shuffle:items=>items}});
  for (const file of ['grammar.js','weekly_review.js']) vm.runInContext(read(file),ctx);
  for (const method of ['showGrammarView','renderGrammarExam','lockGrammarNavigation','unlockGrammarNavigation','showWeeklyReviewView','renderWeeklyReviewPaper']) App[method]=()=>{};
  return {App,student};
}

for (const pref of [undefined,'motion','classic']) {
  test(`grammar and review start directly without rewriting the stored preference (${pref})`,async()=>{
    const {App,student}=fixture(pref);
    await App.startWeeklyReview('w');
    assert.equal(App.state.weeklyReview.questions[0].id,'q');
    App.state.weeklyReview=null;
    await App.startGrammarTest('g');
    assert.ok(App.state.grammarTest.test.grammarStartedAt);
    assert.equal(student.examMode,pref);
  });
}

test('switching students while the grammar start is saving does not open the previous exam',async()=>{
  const {App}=fixture('motion');
  const opening=App.startGrammarTest('g');
  App.state.selectedStudentId=2;
  await opening;
  assert.ok(!App.state.grammarTest);
});
