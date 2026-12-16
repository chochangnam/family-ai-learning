const $=id=>document.getElementById(id);
let grade="초등 5학년",current=null;
let history=JSON.parse(localStorage.getItem("familyPwaHistory")||"[]");
let wrong=JSON.parse(localStorage.getItem("familyPwaWrong")||"[]");
const day=(new Date().getDay()===0||new Date().getDay()===6)?"주말 학습":"평일 학습";
$("schedule").value=day;
function save(){localStorage.setItem("familyPwaHistory",JSON.stringify(history.slice(-600)));localStorage.setItem("familyPwaWrong",JSON.stringify(wrong.slice(-200)));}
function updatePlan(){
 const weekend=$("schedule").value==="주말 학습";
 $("plan").textContent=weekend
 ?"주말 30~40분: 독해·역사·문학 맥락을 읽고, 사고력 문제와 서술형 설명을 충분히 해봅니다."
 :"평일 30~40분: 개념 확인 → 핵심 문제 → 풀이 이유 한 문장 설명으로 구성합니다.";
}
$("schedule").addEventListener("change",updatePlan);updatePlan();
document.querySelectorAll(".student").forEach(btn=>btn.addEventListener("click",()=>{
 grade=btn.dataset.grade;document.querySelectorAll(".student").forEach(x=>x.classList.toggle("active",x===btn));
 $("problemPanel").classList.add("hidden");$("resultPanel").classList.add("hidden");
}));
async function request(path,data){const r=await fetch(path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});const j=await r.json();if(!r.ok)throw Error(j.error||"요청에 실패했습니다.");return j;}
function busy(btn,on,txt){if(on){btn.dataset.old=btn.textContent;btn.textContent=txt;btn.disabled=true;}else{btn.textContent=btn.dataset.old||txt;btn.disabled=false;}}
async function makeProblem(){
 const btn=$("generate");busy(btn,true,"문제를 만드는 중…");
 try{
  const subject=$("subject").value,schedule=$("schedule").value;
  const relevant=history.filter(x=>x.grade===grade&&x.subject===subject).slice(-15);
  if($("mode").value==="review"){const w=wrong.find(x=>x.grade===grade&&x.subject===subject);if(w){current=w.problem;renderProblem("오답 복습");return;}}
  current=await request("/api/generate",{grade,subject,schedule,level:$("level").value,history:relevant});
  current.grade=grade;current.subject=subject;renderProblem(schedule);
 }catch(e){alert(e.message);}finally{busy(btn,false,"AI 맞춤 문제 만들기");}
}
function renderProblem(label){
 $("problemPanel").classList.remove("hidden");$("resultPanel").classList.add("hidden");
 $("meta").textContent=`${current.grade} · ${current.subject} · ${label}`;
 $("title").textContent=current.title||"오늘의 문제";$("question").textContent=current.question||"";
 $("choices").replaceChildren();$("answerInput").value="";$("workInput").value="";$("hint").classList.add("hidden");
 (current.choices||[]).forEach((choice,i)=>{const l=document.createElement("label");l.className="choice";const r=document.createElement("input");r.type="radio";r.name="choice";r.value=choice;r.addEventListener("change",()=>{$("answerInput").value=choice;});l.append(r,document.createTextNode(`${i+1}. ${choice}`));$("choices").append(l);});
}
$("generate").addEventListener("click",makeProblem);$("next").addEventListener("click",makeProblem);
$("hintBtn").addEventListener("click",()=>{$("hint").textContent=current?.hint||"문제의 조건을 차근차근 정리해 보세요."; $("hint").classList.remove("hidden");});
$("submit").addEventListener("click",async()=>{
 if(!current)return;const btn=$("submit");busy(btn,true,"답안을 분석 중…");
 try{
  const result=await request("/api/evaluate",{grade:current.grade,subject:current.subject,question:current.question,answer:current.answer,explanation:current.explanation,studentAnswer:$("answerInput").value,work:$("workInput").value});
  history.push({date:new Date().toISOString(),grade,subject:current.subject,correct:result.correct,score:result.score,skill:current.skill});
  if(result.correct===false)wrong.unshift({grade,subject:current.subject,problem:current});
  if(result.correct===true)wrong=wrong.filter(x=>x.problem.question!==current.question);
  save();
  $("feedback").textContent=`평가 점수: ${result.score??"보류"}점\n${result.feedback}\n\n잘한 점: ${result.strength||"풀이를 설명하려는 노력이 좋습니다."}\n다음 학습: ${result.nextStep||"새 문제에 도전해 보세요."}\n확인할 점: ${result.misconception||"특별히 확인할 내용 없음"}`;
  $("resultPanel").classList.remove("hidden");$("solution").classList.add("hidden");
 }catch(e){alert(e.message);}finally{busy(btn,false,"답안 평가받기");}
});
$("solutionBtn").addEventListener("click",()=>{if(!current)return;$("solution").textContent=`정답: ${current.answer}\n\n핵심 개념: ${current.concept}\n\n해설: ${current.explanation}\n\n채점 기준: ${current.rubric}`;$("solution").classList.remove("hidden");});
$("report").addEventListener("click",()=>{
 const rows=history.filter(x=>x.grade===grade).slice(-40).reverse();
 const total=rows.length,correct=rows.filter(x=>x.correct===true).length;
 $("reportContent").textContent=`선택한 학습자: ${grade}\n학습 기록: ${total}회\n정답 판정: ${correct}회\n오답 복습 대기: ${wrong.filter(x=>x.grade===grade).length}개\n\n최근 학습\n`+rows.map(x=>`${new Date(x.date).toLocaleDateString()} · ${x.subject} · ${x.correct===true?"정답":x.correct===false?"보완":"평가 보류"} · ${x.score??"-"}점`).join("\n");
 $("reportPanel").classList.remove("hidden");
});
$("closeReport").addEventListener("click",()=>$("reportPanel").classList.add("hidden"));
async function status(){try{const s=await(await fetch("/api/status")).json();$("connection").textContent=s.ready?`AI 연결 준비 완료 · ${s.model}`:"AI API 키 설정 전입니다. 서버에 보호자 설정이 완료되어야 AI 문제가 생성됩니다.";}catch{$("connection").textContent="서버에 연결할 수 없습니다.";}}
status();
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("/service-worker.js").catch(()=>{}));