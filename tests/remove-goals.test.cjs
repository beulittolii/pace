const test = require('node:test');
const assert = require('node:assert/strict');
const root = 'projects/english-mastery-d4427/databases/(default)/documents';
const name = `${root}/students/1`;
test('only students.target is masked; missing goals are skipped', () => {
  const { goalWrites } = require('../scripts/remove-goals.cjs');
  for (const target of [{stringValue:'goal'}, {stringValue:''}, {nullValue:null}]) {
    assert.deepEqual(goalWrites([{name, fields:{target, grades:{}, university:{}}}]), [
      {update:{name,fields:{}},updateMask:{fieldPaths:['target']},currentDocument:{exists:true}}
    ]);
  }
  assert.deepEqual(goalWrites([{name}, {name,fields:{nested:{target:1}}}]), []);
});
test('rejects other projects, collections and nested documents', () => {
  const { goalWrites } = require('../scripts/remove-goals.cjs');
  for (const path of [name.replace('students','tests'),name.replace('english-mastery-d4427','other'),name+'/sub/2']) {
    assert.throws(()=>goalWrites([{name:path,fields:{target:{}}}]),/student path/);
  }
});
test('dry run reads every page without committing and apply rechecks', async()=>{
  const { clean } = require('../scripts/remove-goals.cjs');
  let commits=0;
  const api={
    async get(path,{queryParams}) {
      assert.equal(path,`/${root}/students`);
      assert.equal(queryParams['mask.fieldPaths'],'target');
      return {body:queryParams.pageToken ? {documents:[{name,fields:commits?{}:{target:{stringValue:'x'}}}]} : {nextPageToken:'next'}};
    },
    async post(path,{writes}) {assert.equal(path,`/${root}:commit`);assert.equal(writes.length,1);commits++}
  };
  assert.deepEqual(await clean(api),{found:1,applied:0,remaining:1});
  assert.equal(commits,0);
  assert.deepEqual(await clean(api,true),{found:1,applied:1,remaining:0});
});
