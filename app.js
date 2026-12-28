const $ = id => document.getElementById(id);
const state = { text:"", chapters:[], current:0, font:19, fileName:"" };

const headingPatterns = [
  /^\s*(第[零〇一二三四五六七八九十百千\d]+章[^\r\n]*)/m,
  /^\s*(অধ্যায়\s*[\d০-৯]+[^\r\n]*)/mi,
  /^\s*(অধ্যায়\s*[\d০-৯]+[^\r\n]*)/mi,
  /^\s*(Chapter\s+[\dIVXLCDM]+[^\r\n]*)/mi,
  /^\s*((?:প্রথম|দ্বিতীয়|দ্বিতীয়|তৃতীয়|তৃতীয়|চতুর্থ|পঞ্চম)\s+অধ্যায়[^\r\n]*)/mi
];

function detectChapters(text){
  const lines = text.split(/\n/), hits=[];
  let offset=0;
  for(const line of lines){
    const trimmed=line.trim();
    if(trimmed){
      let matched=null;
      for(const re of headingPatterns){ const m=trimmed.match(re); if(m){matched=m[1].trim();break;} }
      if(matched) hits.push({title:matched,start:offset});
    }
    offset += line.length+1;
  }
  // Remove duplicate positions and require at least two headings to avoid splitting ordinary prose.
  const unique=hits.filter((h,i)=>i===0||h.start!==hits[i-1].start);
  if(unique.length>=2){
    return unique.map((h,i)=>({title:h.title,start:h.start,end:i+1<unique.length?unique[i+1].start:text.length}));
  }
  return [{title:"সম্পূর্ণ বই",start:0,end:text.length}];
}

function showToast(message){
  const el=$("toast");el.textContent=message;el.classList.add("show");
  clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>el.classList.remove("show"),2400);
}
function renderList(){
  const query=$("chapterSearch").value.trim().toLowerCase();
  const list=$("chapterList");list.innerHTML="";
  state.chapters.forEach((chapter,i)=>{
    if(query && !chapter.title.toLowerCase().includes(query)) return;
    const btn=document.createElement("button");btn.className="chapter-item"+(i===state.current?" active":"");
    const num=document.createElement("span");num.className="chapter-num";num.textContent=String(i+1).padStart(2,"0");
    const title=document.createElement("span");title.textContent=chapter.title;
    btn.append(num,title);btn.addEventListener("click",()=>openChapter(i));list.append(btn);
  });
}
function openChapter(index){
  if(index<0||index>=state.chapters.length)return;
  state.current=index;const ch=state.chapters[index];
  $("welcome").hidden=true;$("content").hidden=false;
  $("chapterKicker").textContent=`অধ্যায় ${index+1} / ${state.chapters.length}`;
  $("chapterTitle").textContent=ch.title;
  const body=state.text.slice(ch.start,ch.end).trim();
  $("chapterBody").textContent=body;
  $("chapterCount").textContent=`${index+1} / ${state.chapters.length}`;
  $("prevBtn").disabled=$("prevBottom").disabled=index===0;
  $("nextBtn").disabled=$("nextBottom").disabled=index===state.chapters.length-1;
  renderList();
  localStorage.setItem("txt-reader-progress",JSON.stringify({file:state.fileName,index}));
  if(innerWidth<=760)$("sidebar").classList.remove("open");
}
function move(delta){openChapter(state.current+delta)}
function loadText(text,name){
  state.text=text;state.fileName=name;state.chapters=detectChapters(text);
  $("bookTitle").textContent=name;$("bookMeta").textContent=`${state.chapters.length}টি অধ্যায়/অংশ · ${(new Blob([text]).size/1024).toFixed(1)} KB`;
  $("chapterSearch").value="";
  let start=0;try{const p=JSON.parse(localStorage.getItem("txt-reader-progress"));if(p.file===name&&p.index<state.chapters.length)start=p.index;}catch{}
  renderList();openChapter(start);
  showToast(`${state.chapters.length}টি অংশ প্রস্তুত`);
}
$("fileInput").addEventListener("change",async e=>{
  const file=e.target.files[0];if(!file)return;
  try{const text=await file.text();if(!text.trim())throw new Error("ফাইলটি খালি");
    loadText(text,file.name);
  }catch(err){showToast("ফাইল পড়া যায়নি: "+err.message);}
  e.target.value="";
});
$("chapterSearch").addEventListener("input",renderList);
$("prevBtn").addEventListener("click",()=>move(-1));$("prevBottom").addEventListener("click",()=>move(-1));
$("nextBtn").addEventListener("click",()=>move(1));$("nextBottom").addEventListener("click",()=>move(1));
$("fontUp").addEventListener("click",()=>{state.font=Math.min(30,state.font+1);document.documentElement.style.setProperty("--reader-size",state.font+"px");});
$("fontDown").addEventListener("click",()=>{state.font=Math.max(14,state.font-1);document.documentElement.style.setProperty("--reader-size",state.font+"px");});
$("themeBtn").addEventListener("click",()=>{document.body.classList.toggle("dark");localStorage.setItem("txt-reader-dark",document.body.classList.contains("dark")?"1":"0");});
if(localStorage.getItem("txt-reader-dark")==="1")document.body.classList.add("dark");
$("menuBtn").addEventListener("click",()=>$("sidebar").classList.add("open"));
$("closeSidebar").addEventListener("click",()=>$("sidebar").classList.remove("open"));
document.addEventListener("keydown",e=>{if(e.key==="ArrowLeft"&&!$("content").hidden)move(-1);if(e.key==="ArrowRight"&&!$("content").hidden)move(1);});
