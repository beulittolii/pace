// Local, in-memory fixture. Only the grade dialog, app styles and AcademicManager run.
const fs = require('node:fs');
const http = require('node:http');
const {spawn} = require('node:child_process');
const source = fs.readFileSync('index.html','utf8');
const modal = source.slice(source.indexOf('<div id="academicSchoolGradeModal"'), source.indexOf('<!-- 4. 모의고사 성적 등록'));
const start = source.indexOf('const AcademicManager =');
const manager = source.slice(start, source.indexOf('\n};', start)+3);
const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>*{box-sizing:border-box}body,h3,h4{margin:0}.hidden{display:none!important}</style>
${source.match(/<link rel="stylesheet" href="[\w.-]+\.css[^>]*>/g).join('\n')}
<body><div id="stuContentSchoolGrade" class="school-report"></div><div id="adminGradeStudentPills"></div><div id="adminGradeReport" class="school-report"></div>${modal}<script>
const App={state:{selectedStudentId:1,adminSelectedStudentId:'2',isAdminLoggedIn:true}};
const AppData={getStudents:()=>[{id:1,name:'학생 가'},{id:2,name:'학생 나'}],getStudentById(id){return this.getStudents().find(s=>s.id===id)}};
${manager}
let records=[1,2].map(id=>({studentId:id,id:'g'+id,term:'1-2',subjects:[
 {name:'국어'+id,evalType:'relative',grade:1,unit:4,midScore:80},
 {name:'음악',evalType:'absolute',obtainedScore:88,unit:2},
 {name:'철학',evalType:'general',isPass:false,unit:2}]}));
Object.assign(AcademicManager,{getSchoolGrades:()=>structuredClone(records),saveSchoolGrades:list=>records=list,
 getAssessments:()=>[],notify(){},enhanceStudentDashboard(){}});
AcademicManager.openSchoolGradeModal('g2',true);
</script>`;

function exercise(){
  const a=AcademicManager, modal=document.querySelector('#academicSchoolGradeModal');
  const q=s=>modal.querySelector(s), rows=()=>[...modal.querySelectorAll('.subject-row')];
  const errors=[];
  window.addEventListener('error',e=>errors.push(e.message));
  const check=(ok,what)=>{if(!ok)throw Error(innerWidth+'px: '+what+' '+errors+' invalid: '+q('input:invalid,select:invalid')?.outerHTML)};
  const set=(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))};
  const visible=()=>rows().filter(r=>r.getClientRects().length);
  check(visible().length===1,'expected one visible subject, got '+visible().length);
  const save=q('[type=submit]'), before=JSON.stringify(records[0]);
  function layout(){
    for(const el of [modal,q('form'),q('.grade-body'),visible()[0]]) check(el.scrollWidth===el.clientWidth,'overflow '+el.className);
    const b=save.getBoundingClientRect();
    check(b.bottom<=innerHeight && b.top>0 && b.width>0 && b.right<=innerWidth,'save clipped');
    for(const el of visible()[0].querySelectorAll('input,select,button')){
      const box=el.getBoundingClientRect();
      check(box.left>=0 && box.right<=innerWidth && box.width>0,'field clipped '+el.className);
    }
  }
  function choose(i){
    if(innerWidth>760) q('.grade-list').children[i].click();
    else set(q('#gradePicker'),i);
    check(visible()[0]===rows()[i],'selection '+i);layout();
  }
  check(parseFloat(getComputedStyle(q('.sub-raw')).fontSize)>=32,'score shrank');
  layout();set(q('.sub-name'),'심화 독서와 작문 '.repeat(8));layout();
  set(q('.sub-mid-score'),0);choose(2);check(q('.sub-is-pass').value==='F','F');
  choose(1);set(q('.sub-obtained-score'),68);check(q('.absolute-subject-row .sub-achieve').value==='B','absolute grade');
  choose(0);check(q('.sub-mid-score').value==='0','zero');set(q('.sub-mid-score'),101);choose(2);save.click();
  check(document.activeElement===q('.sub-mid-score'),'focus invalid field');
  for(const key of ['mid','final','assess1','assess2']) set(q('.sub-'+key+'-score'),100);
  check(q('.sub-raw').value==='100','weighted score');
  set(q('.sub-mid-ratio'),0);set(q('.sub-final-ratio'),60);save.click();
  check(JSON.stringify(records[0])===before && records[1].subjects[0].midRatio===0,'admin target and zero weight');
  a.openSchoolGradeModal('g2',true,2);check(visible()[0]===rows()[2] && q('.sub-raw').value==='100' && q('.sub-is-pass').value==='F','reopen at clicked subject');
  set(q('#formSchoolGradeStudentSelect'),1);check(q('.sub-name').value.startsWith('국어1'),'admin switch');
  set(q('#formSchoolGradeTerm'),'2-1');check(!rows().length,'empty term');
  set(q('#formSchoolGradeTerm'),'1-2');check(visible().length===1,'restore term');
  a.closeSchoolGradeModal();App.state.isAdminLoggedIn=false;
  const snapshot=JSON.stringify(records);a.openSchoolGradeModal('g1');
  for(let i=0;i<3;i++)visible()[0].querySelector('.grade-remove').click();
  check(!rows().length,'delete last');
  for(const type of ['relative','absolute','general']){set(q('#gradeAdd'),type);check(visible()[0].dataset.evalType===type,'add '+type)}
  q('.grade-cancel').click();check(JSON.stringify(records)===snapshot && modal.classList.contains('hidden'),'student cancel');
  records[0].subjects[0].rawScore=0;
  records[0].subjects[0].name='국어1 '+'심화 독서와 작문 '.repeat(8);
  records[0].subjects[0].schoolRank='5/180';
  records.push({studentId:1,id:'other',term:'2-2',subjects:[{name:'영어',grade:3,unit:4,rawScore:70}]});
  a.renderStudentSchoolGrades();
  const report=document.querySelector('#stuContentSchoolGrade'),find=s=>report.querySelector(s);
  check(report.querySelectorAll('.sr-metric').length===4,'four summary metrics');
  check(report.querySelectorAll('.sr-trend circle').length===2 && !find('.sr-trend line[data-segment]'),'skip missing terms');
  check(find('.sr-trend').open===(innerWidth>760),'responsive trend');
  check(find('.sr-columns').textContent.includes('전교 석차') && find('.sr-score').textContent==='0','option 1 and zero score');
  find('.sr-subject summary').click();
  check(report.scrollWidth<=report.clientWidth && find('.sr-subject').innerText.includes('5/180'),'responsive details');
  find('[data-filter=general]').click();
  check(report.querySelectorAll('.sr-subject:not([hidden])').length===1 && report.innerText.includes('F'),'filter and F');
  find('.sr-subject:not([hidden]) summary').click();find('.sr-subject:not([hidden]) .sr-edit').click();
  check(visible()[0].dataset.evalType==='general','filtered edit');
  set(q('.sub-is-pass'),'P');save.click();check(find('[data-kind=general] summary').textContent.includes('P'),'refresh saved result');
  set(find('.sr-term'),'2-1');check(!find('.sr-subject') && find('.sr-empty'),'empty term');
  set(find('.sr-term'),'2-2');check(find('.sr-metric').textContent.includes('3.00'),'second term GPA');
  a.currentAdminTab='schoolgrade';a.renderAdminSchoolGradeTab();
  const admin=document.querySelector('#adminGradeReport');
  check(admin.innerText.includes('학생 나') && admin.querySelectorAll('circle').length===1,'admin single term');
  document.querySelector('#adminGradeStudentPills button').click();
  check(admin.innerText.includes('학생 가') && !admin.innerText.includes('학생 나') && admin.querySelectorAll('circle').length===2,'admin student switch');
  check(!errors.length,'unexpected browser error');
  return innerWidth+'px OK';
}
const server=http.createServer((req,res)=>{
  const file=req.url.slice(1).split('?')[0];
  if(!file){res.setHeader('Content-Type','text/html;charset=utf-8');res.end(html);return}
  if(!/^[\w.-]+\.(css|woff2)$/.test(file)||!fs.existsSync(file)){res.writeHead(404).end();return}
  res.setHeader('Content-Type',file.endsWith('css')?'text/css':'font/woff2');res.end(fs.readFileSync(file));
});
server.listen(0,'127.0.0.1',()=>{
  const runner=`const t=await createTaskSpace('PACE grade QA ${process.pid}'),p=t.page('p1');
    try {for(const width of [1280,390,320]){
      await p.cdp('Emulation.setDeviceMetricsOverride',{width,height:width===320?568:820,deviceScaleFactor:1,mobile:false});
      await p.goto('http://127.0.0.1:${server.address().port}/');
      await p.evaluate(()=>document.fonts.ready.then(()=>true));
      if(${!!process.env.GRADE_SHOTS})console.log(await p.screenshot());
      console.log(await p.evaluate(${exercise}));
    }}finally{await t.finish({keep:[]})}`;
  spawn('ego-browser',['nodejs','-e',runner],{stdio:'inherit'}).on('exit',code=>{server.close();process.exitCode=code??1});
});
