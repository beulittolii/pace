// Operator only. Runs read-only unless --apply is explicitly supplied.
const project = 'english-mastery-d4427';
const root = `projects/${project}/databases/(default)/documents`;
const students = `${root}/students`;
const skipLog = {body:true,resBody:true,queryParams:true};

function goalWrites(documents) {
  const writes = [];
  for (const {name,fields} of documents) {
    if (!name.startsWith(`${students}/`) || !/^[^/]+$/.test(name.slice(students.length + 1))) {
      throw Error('Unexpected student path');
    }
    if (!Object.hasOwn(fields || {}, 'target')) continue;
    // A masked field omitted from the update is deleted. All other fields stay intact.
    writes.push({update:{name,fields:{}},updateMask:{fieldPaths:['target']},currentDocument:{exists:true}});
  }
  return writes;
}

async function scan(api) {
  const writes = [];
  let pageToken;
  do {
    const queryParams = {'mask.fieldPaths':'target',pageSize:300};
    if (pageToken) queryParams.pageToken = pageToken;
    const {body} = await api.get(`/${students}`,{queryParams,skipLog});
    writes.push(...goalWrites(body.documents || []));
    pageToken = body.nextPageToken;
  } while (pageToken);
  return writes;
}

async function clean(api, apply = false) {
  const writes = await scan(api);
  const found = writes.length;
  if (!apply) return {found,applied:0,remaining:found};
  for (let i=0;i<found;i+=300) {
    await api.post(`/${root}:commit`,{writes:writes.slice(i,i+300)},{skipLog});
  }
  return {found,applied:found,remaining:(await scan(api)).length};
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length && args[0] !== '--apply') || process.env.FIRESTORE_EMULATOR_HOST) {
    throw Error('Expected production CLI context and optional --apply');
  }
  const cli = require('firebase-tools');
  const {Client} = require('firebase-tools/lib/apiv2');
  const projects = await cli.projects.list({nonInteractive:true});
  if (!projects.some(p => p.projectId === project)) throw Error('PACE project unavailable');
  const api = new Client({urlPrefix:'https://firestore.googleapis.com',apiVersion:'v1'});
  const result = await clean(api,args[0] === '--apply');
  console.log({project,...result});
  if (args.length && result.remaining) process.exitCode = 1;
}
if (require.main === module) main().catch(error=>{console.error(error.message);process.exitCode=1;});
module.exports = {goalWrites,clean};
