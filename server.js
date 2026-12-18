"노드: http"에서 HTTP 가져오기;
"node:fs/promise"에서 {readFile } 가져오기;
"node:path"에서 가져오기 경로;
"node:url"에서 {fileURLToPath }를 가져옵니다;

ROOT = path.dirname(fileURLToToPath(import.meta.url))을 구성합니다;
const PORT = Number(process.env).좌현 || 3000);
const API_KEY = process.env.OPENAI_API_KEY;
const MODEL = process.env.OPENAI_Model || "gpt-6.3-astra";
MIME = {.html}: "텍스트/html; charset=utf-8", .js": "텍스트/jav 스크립트; charset=utf-8", .json": "애플리케이션/manifest+json; charset=utf-8", .webmanifest": "애플리케이션/manifest+json; charset=utf-8", .svg": "이미지/svg+xml"};

함수 send(res, status, data){res.writeHead(상태, {"콘텐츠 유형"): "애플리케이션/json; charset=utf-8", 캐시-컨트롤": "스토어 없음", X-콘텐츠 유형 옵션": "nosniff"};res.end(JSON.stringify(data));}
비동기 함수 body(req){let raw=}"; for wait(req의 const c){raw+=c;if(raw.length>40000)throw new Error("요청이 너무 큽니다");}return JSON.parse(raw||"{}");}
함수 textOut(r){if(r.output_text)}가 r.output_text를 반환합니다;f(r.output||[]의 상수 x에 대해;f(c.text)가 c.text를 반환합니다;";}
함수 parseJSON(s){JSON.parse(s.trim(.replace(/^'''(?:json))을 반환하시겠습니까?\\s*/i","replace(/\\s*''$/")";}
비동기 함수 요청AI(지시, 입력){
 if(!API_KEY)새 오류(")를 던집니다AI API 키가 설정되지 않았습니다. 보호자용 설정 안내를 확인하세요.");
 const r=await fetch("https://api.openai.com/v1/responses ", {method:"POST", 헤더:{"Authorization": '베어러 ${API_KEY}', "콘텐츠 타입": "애플리케이션/json", 본문:JSON.stringify({모델:모델, 지침, 입력})});
 const d=await r.json ();if(!r.ok)throw new Error(d.error?메시지 ||AI API 오류 (${r.status}');
 const t = textOut(d);if(!t)throw new Error("AI 응답을 읽지 못했습니다.");return t;
}
const server=http.createServer(async(req,res))=>{
 try{
 const u=new URL(req.url,`http://${req.headers.host}`);
 if(req.method==="GET"&u.pathname==="/api/status") 리턴 전송(res,200,{ready:Boolean(API_KEY),model:모델};
 if(req.method==="POST"&u.pathname==="/api/generate"){
 const b=await 본문(req);
 const grade=["초등 5 학년", "중학교 1 학년"]. includes(b.grade)?b.grade: "초등 5 학년";
 const subject=["수학·사고력", "국어·독해", "영어", "논리", "추론·사고력"]. includes(나. 과목)?나. 과목: "수학·사고력";
 const level=["기본", "응용", "도전"]. includes(b.level)?b.level: "기본";
 일정=b.schedule==="주말 학습"?"주말 학습":"평일 학습";
 const history=Array.isArray(b.history)?b.history.slice(-15):[];
 일정 가이드=schedule==="주말 학습"
 ?"30~40분 안에서 독해 지문, 역사·문학적 맥락, 사고력·서술형 활동을 더 깊게 다룬다. 한 문제에 충분히 생각할 시간을 준다."
 :"30~40분 안에서 개념 확인, 핵심 문제, 짧은 설명 활동으로 구성한다. 한 번에 너무 많은 문제를 주지 않는다.";
 const prompt=`학생의 새 학습 문제 1개를 생성하라.
학년: ${등급}\n과목: ${주제}\n난이도: ${레벨}\n학습 구분: ${스케줄}\n학습 설계: ${스케줄가이드}
최근 기록(학습 성취, 오답 유형): ${JSON.stringify(역사)}
문제는 기존 문제의 숫자만 바꾸지 말고 새로운 상황과 사고 과정을 사용한다. 학년 수준에 적합하고 정확해야 한다. 정답은 문제 본문에 노출하지 않는다. 풀이를 설명할 수 있도록 설계한다. 한국어로 작성하되 영어 과목은 영어 문항과 한국어 안내를 함께 쓴다.
JSON 만 출력: {"제목": "제목", "질문": "문제", "선택":["선택1","선택2","선택3","선택4"] 또는 [],"answer":"정답","explanation":"단계별 해설","concept":"핵심 개념","hint":"힌트","rubric":"채점 기준","skill":"평가 능력","difficulty":"기본/응용/도전"}`;
 반송송신(res,200,parseJ)SON(대기 요청)AI("당신은 초등·중등 학생을 돕는 정확하고 친절한 교사다. 개인정보를 요구하지 않는다. 출력은 유효한 JSON만 한다.",prompt)));
  }
 if(req.method==="POST"&u.pathname==="/api/evaluate"){
 const b=await 본문(req);
 const prompt=`학생 답안을 교육적으로 평가하라. 학년:${String(b.grade||"".slice(0,30))} 과목:${String(b.subject||".slice(0,30))}
문제:${String(b.question||"".slice(0,3000)}\n모범답안:${String(b.Answer||")\n슬라이스(0,1500)}\n해설:${String(b.explation||"".slice(0,3000)}\n학생 답:${String(b.studentAnswer||".slice(0,2000)}\n풀이:${String(b.work|".slice(0,3000))}\n풀이
동치 표현과 타당한 다른 풀이를 인정한다. 풀이의 근거와 설명도 평가한다. JSON 만: {"올바른": 진정한 또는 거짓 또는 널, 점수:0~100", 피드백: "학생 피드백", 강도: "잘한 점", "다음 단계": "다음 학습", "오해": "확인할 점";
 반송송신(res,200,parseJ)SON(대기 요청)AI("당신은 학생을 격려하는 정확한 평가 교사다. 불확실하면 평가 보류라고 말한다. 유효한 JSON만 출력한다.",prompt)));
 }
 if(req.method==="GET"){
 name=u.pathname==="/"?"/index.html":u.pathname;
 const file=path.join(ROOT,name.replace(/^\\/+/"));
if(!file.startsWith(ROOT + path.sep)) 리턴 send(res,403,{error:"접근할 수 없습니다"});
 try{const data=await readFile(파일);res.writeHead(200,{"콘텐츠 유형"):MIME[path.extname(파일)||"애플리케이션/옥텟 스트림","Cache-Control":name==="/service-worker.js"?no-Cache":"public, max-age=300"};res.end(데이터) 반환
 catch{전송 반환(res,404,{error:"파일을 찾을 수 없습니다"})};}
 }
 반환 전송(res,404,{error:"요청을 찾을 수 없습니다"});
 }catch(e){전송 반환(res,400,{오류:e:message||"요청 처리 실패"})};}
});
HOST = process.env를 구성합니다.HOST || "0.0.0.0";
server.listen(PORT, HOST, ()=>console.log('가족 AI 학습 리스닝 온 ${HOST}:${PORT} | API ${API_KEY?"ready":"구성되지 않음"});
