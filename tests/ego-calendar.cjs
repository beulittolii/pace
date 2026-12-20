// Run with TAILWIND_SCRIPT_PATH pointing to the local Tailwind browser bundle.
// Open the printed loopback URL in Ego Lite. No production data or login required.
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const tailwind = fs.readFileSync(process.env.TAILWIND_SCRIPT_PATH);
const fixture = `<script>
  PaceAuth.boot = () => App.finishInitialLoading();
  window.addEventListener('DOMContentLoaded', () => {
    document.getElementById('initialLoadingSkeleton')?.remove();
    FirebaseStore.students = [{id:501,name:'테스트 학생',accessMode:'FULL'}];
    FirebaseStore.studentsLoaded = FirebaseStore.testsLoaded = true;
    FirebaseStore.tests = [];
    AppData.queueWeeklyReviews = () => {};
    let items = [];
    AcademicManager.getAssessments = () => items;
    AcademicManager.saveAssessments = data => {items = data};
    App.state.isStudentLoggedIn = true;
    App.selectStudent(501);
  });
</script>`;
const server = http.createServer((req,res)=>{
  const file = new URL(req.url,'http://localhost').pathname.slice(1);
  res.setHeader('Cache-Control','no-store');
  if (!file) {
    res.setHeader('Content-Type','text/html;charset=utf-8');
    res.setHeader('Content-Security-Policy',"default-src 'self' data: 'unsafe-inline' 'unsafe-eval'; connect-src 'none'");
    return res.end(fs.readFileSync(path.join(root,'index.html'),'utf8')
      .replace(/<script type="module">[\s\S]*?<\/script>/g,'')
      .replace('https://cdn.tailwindcss.com','/tailwind.js').replace('</body>',fixture+'</body>'));
  }
  const types={js:'text/javascript',css:'text/css',woff2:'font/woff2',svg:'image/svg+xml',png:'image/png'};
  const ext=file.split('.').pop();
  if (!/^[\w-]+\.\w+$/.test(file) || !Object.hasOwn(types,ext) || (file!=='tailwind.js'&&!fs.existsSync(path.join(root,file)))) {
    res.statusCode=404;return res.end();
  }
  res.setHeader('Content-Type',types[ext]);
  res.end(file==='tailwind.js'?tailwind:fs.readFileSync(path.join(root,file)));
});
server.listen(49162,'127.0.0.1',()=>console.log('http://127.0.0.1:49162/'));
