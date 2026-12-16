import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const API_KEY = process.env.OPENAI_API_KEY;
const MODEL = process.env.OPENAI_MODEL || "gpt-6.3-astra";
const MIME = {".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".json":"application/manifest+json; charset=utf-8",".webmanifest":"application/manifest+json; charset=utf-8",".svg":"image/svg+xml"};

function send(res,status,data){res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});res.end(JSON.stringify(data));}
async function body(req){let raw="";for await(const c of req){raw+=c;if(raw.length>40000)throw new Error("요청이 너무 큽니다.");}return JSON.parse(raw||"{}");}
function textOut(r){if(r.output_text)return r.output_text;for(const x of r.output||[])for(const c of x.content||[])if(c.text)return c.text;return "";}
function parseJSON(s){return JSON.parse(s.trim().replace(/^```(?:json)?\s*/i,"").replace(/\s*```$/,""));}
async function askAI(instructions,input){
  if(!API_KEY)throw new Error("AI API 키가 설정되지 않았습니다. 보호자용 설정 안내를 확인하세요.");
  const r=await fetch("https://api.openai.com/v1/responses",{method:"POST",headers:{"Authorization":`Bearer ${API_KEY}`,"Content-Type":"application/json"},body:JSON.stringify({model:MODEL,instructions,input})});
  const d=await r.json();if(!r.ok)throw new Error(d.error?.message||`AI API 오류 (${r.status})`);
  const t=textOut(d);if(!t)throw new Error("AI 응답을 읽지 못했습니다.");return t;
}
const server=http.createServer(async(req,res)=>{
 try{
  const u=new URL(req.url,`http://${req.headers.host}`);
  if(req.method==="GET"&&u.pathname==="/api/status")return send(res,200,{ready:Boolean(API_KEY),model:MODEL});
  if(req.method==="POST"&&u.pathname==="/api/generate"){
   const b=await body(req);
   const grade=["초등 5학년","중학교 1학년"].includes(b.grade)?b.grade:"초등 5학년";
   const subject=["수학·사고력","국어·독해","영어","논리·추론"].includes(b.subject)?b.subject:"수학·사고력";
   const level=["기본","응용","도전"].includes(b.level)?b.level:"기본";
   const schedule=b.schedule==="주말 학습"?"주말 학습":"평일 학습";
   const history=Array.isArray(b.history)?b.history.slice(-15):[];
   const scheduleGuide=schedule==="주말 학습"
    ?"30~40분 안에서 독해 지문, 역사·문학적 맥락, 사고력·서술형 활동을 더 깊게 다룬다. 한 문제에 충분히 생각할 시간을 준다."
    :"30~40분 안에서 개념 확인, 핵심 문제, 짧은 설명 활동으로 구성한다. 한 번에 너무 많은 문제를 주지 않는다.";
   const prompt=`학생의 새 학습 문제 1개를 생성하라.
학년: ${grade}\n과목: ${subject}\n난이도: ${level}\n학습 구분: ${schedule}\n학습 설계: ${scheduleGuide}
최근 기록(학습 성취·오답 유형): ${JSON.stringify(history)}
문제는 기존 문제의 숫자만 바꾸지 말고 새로운 상황과 사고 과정을 사용한다. 학년 수준에 적합하고 정확해야 한다. 정답은 문제 본문에 노출하지 않는다. 풀이를 설명할 수 있도록 설계한다. 한국어로 작성하되 영어 과목은 영어 문항과 한국어 안내를 함께 쓴다.
JSON만 출력: {"title":"제목","question":"문제","choices":["선택1","선택2","선택3","선택4"] 또는 [],"answer":"정답","explanation":"단계별 해설","concept":"핵심 개념","hint":"힌트","rubric":"채점 기준","skill":"평가 능력","difficulty":"기본/응용/도전"}`;
   return send(res,200,parseJSON(await askAI("당신은 초등·중등 학생을 돕는 정확하고 친절한 교사다. 개인정보를 요구하지 않는다. 출력은 유효한 JSON만 한다.",prompt)));
  }
  if(req.method==="POST"&&u.pathname==="/api/evaluate"){
   const b=await body(req);
   const prompt=`학생 답안을 교육적으로 평가하라. 학년:${String(b.grade||"").slice(0,30)} 과목:${String(b.subject||"").slice(0,30)}
문제:${String(b.question||"").slice(0,3000)}\n모범답안:${String(b.answer||"").slice(0,1500)}\n해설:${String(b.explanation||"").slice(0,3000)}\n학생 답:${String(b.studentAnswer||"").slice(0,2000)}\n풀이:${String(b.work||"").slice(0,3000)}
동치 표현과 타당한 다른 풀이를 인정한다. 풀이의 근거와 설명도 평가한다. JSON만: {"correct":true 또는 false 또는 null,"score":0~100,"feedback":"학생 피드백","strength":"잘한 점","nextStep":"다음 학습","misconception":"확인할 점"}`;
   return send(res,200,parseJSON(await askAI("당신은 학생을 격려하는 정확한 평가 교사다. 불확실하면 평가 보류라고 말한다. 유효한 JSON만 출력한다.",prompt)));
  }
  if(req.method==="GET"){
   let name=u.pathname==="/"?"/index.html":u.pathname;
   const file=path.join(ROOT,"public",name.replace(/^\/+/,""));
   if(!file.startsWith(path.join(ROOT,"public")))return send(res,403,{error:"접근할 수 없습니다."});
   try{const data=await readFile(file);res.writeHead(200,{"Content-Type":MIME[path.extname(file)]||"application/octet-stream","Cache-Control":name==="/service-worker.js"?"no-cache":"public, max-age=300"});return res.end(data);}
   catch{return send(res,404,{error:"파일을 찾을 수 없습니다."});}
  }
  return send(res,404,{error:"요청을 찾을 수 없습니다."});
 }catch(e){return send(res,400,{error:e.message||"요청 처리 실패"});}
});
const HOST = process.env.HOST || "0.0.0.0";
server.listen(PORT, HOST, ()=>console.log(`Family AI Learning listening on ${HOST}:${PORT} | API ${API_KEY?"ready":"not configured"}`));
