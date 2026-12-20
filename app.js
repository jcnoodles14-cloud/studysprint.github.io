(() => {
  "use strict";
  const TASK_KEY = "studysprint.tasks.v2";
  const GOAL_KEY = "studysprint.goal.v2";
  const THEME_KEY = "studysprint.theme.v1";
  const SESSION_KEY = "studysprint.sessions.v1";
  const ACTIVITY_KEY = "studysprint.activity.v1";
  const $ = id => document.getElementById(id);
  const todayISO = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  };
  const makeId = () => (crypto && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);
  let tasks = loadTasks();
  let filter = "all";
  let selectedDate = todayISO();
  let toastTimer;

  function loadTasks() {
    try {
      const raw = localStorage.getItem(TASK_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.filter(t => t && typeof t.title === "string").map(t => ({
          id: String(t.id || makeId()), title: t.title.slice(0,100),
          subject: String(t.subject || "General"), due: /^\d{4}-\d{2}-\d{2}$/.test(t.due || "") ? t.due : "",
          priority: ["low","normal","high"].includes(t.priority) ? t.priority : "normal",
          done: Boolean(t.done), createdAt: Number(t.createdAt) || Date.now()
        }));
      }
    } catch (_) {}
    return [
      {id:makeId(),title:"Finish maths homework",subject:"Maths",due:"",priority:"normal",done:false,createdAt:Date.now()},
      {id:makeId(),title:"Revise biology notes",subject:"Science",due:"",priority:"high",done:false,createdAt:Date.now()},
      {id:makeId(),title:"Read English chapter",subject:"English",due:"",priority:"low",done:true,createdAt:Date.now()}
    ];
  }
  function save() {
    try { localStorage.setItem(TASK_KEY, JSON.stringify(tasks)); }
    catch (_) { showToast("Could not save. Your browser storage may be full."); }
  }
  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }
  function prettyDate(iso) {
    if (!iso) return "";
    const d = new Date(`${iso}T12:00:00`);
    return d.toLocaleDateString(undefined,{day:"numeric",month:"short"});
  }
  function showToast(message) {
    const el = $("toast"); el.textContent = message; el.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(()=>el.classList.remove("show"),2300);
  }
  function render() {
    const completed = tasks.filter(t=>t.done).length;
    const total = tasks.length;
    const pct = total ? Math.round(completed/total*100) : 0;
    $("heroPercent").textContent = `${pct}%`;
    $("heroProgressFill").style.width = `${pct}%`;
    $("heroProgressText").textContent = `${completed} of ${total} tasks completed`;
    $("statTotal").textContent = total;
    $("statDone").textContent = completed;
    $("statSoon").textContent = tasks.filter(t=>!t.done && t.due && t.due <= addDays(todayISO(),3)).length;
    $("statRate").textContent = `${pct}%`;
    $("taskCount").textContent = `${total} ${total===1?"task":"tasks"}`;
    renderTasks(); renderWeek(); renderGoal();
  }
  function addDays(iso,n) {
    const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate()+n);
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  }
  function renderTasks() {
    const query = $("taskSearch").value.trim().toLowerCase();
    const shown = tasks.filter(t => (filter==="all" || (filter==="done" ? t.done : !t.done)) &&
      (`${t.title} ${t.subject}`.toLowerCase().includes(query)));
    const list = $("taskList"); list.replaceChildren();
    if (!shown.length) {
      const empty = document.createElement("div"); empty.className="empty-state";
      const strong = document.createElement("strong"); strong.textContent = tasks.length ? "No matching tasks" : "Your study list is clear";
      empty.append("✧",strong,document.createTextNode(tasks.length ? "Try another filter or search." : "Add your first task above to get started."));
      list.append(empty); return;
    }
    shown.sort((a,b)=>Number(a.done)-Number(b.done) || (a.due||"9999").localeCompare(b.due||"9999") || ({high:0,normal:1,low:2}[a.priority]-({high:0,normal:1,low:2}[b.priority])));
    shown.forEach(task=>{
      const row=document.createElement("article"); row.className=`task-item${task.done?" completed":""}`;
      const check=document.createElement("input"); check.type="checkbox"; check.className="task-check"; check.checked=task.done; check.setAttribute("aria-label",`Complete ${task.title}`);
      check.addEventListener("change",()=>{task.done=check.checked;if(task.done){task.completedAt=Date.now();markStudyDay();}else{delete task.completedAt;}save();render();});
      const details=document.createElement("div"); details.className="task-details";
      const title=document.createElement("div"); title.className="task-name"; title.textContent=task.title;
      const meta=document.createElement("div"); meta.className="task-meta";
      const subject=document.createElement("span"); subject.textContent=task.subject; meta.append(subject);
      const priority=document.createElement("span"); priority.className=`priority ${task.priority}`; priority.textContent=`${task.priority} priority`; meta.append(priority);
      if(task.due){const due=document.createElement("span");due.className=`due${!task.done&&task.due<todayISO()?" overdue":""}`;due.textContent=`Due ${prettyDate(task.due)}${!task.done&&task.due<todayISO()?" · overdue":""}`;meta.append(due);}
      details.append(title,meta);
      const del=document.createElement("button");del.type="button";del.className="delete-task";del.textContent="✕";del.setAttribute("aria-label",`Delete ${task.title}`);
      del.addEventListener("click",()=>{tasks=tasks.filter(t=>t.id!==task.id);save();render();showToast("Task deleted.");});
      row.append(check,details,del);list.append(row);
    });
  }
  function renderWeek() {
    const strip=$("weekStrip"); strip.replaceChildren();
    const base=new Date(`${todayISO()}T12:00:00`); const mondayOffset=(base.getDay()+6)%7;
    const monday=new Date(base);monday.setDate(base.getDate()-mondayOffset);
    for(let i=0;i<7;i++){
      const d=new Date(monday);d.setDate(monday.getDate()+i);
      const iso=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
      const btn=document.createElement("button");btn.type="button";btn.className=`day-button${iso===selectedDate?" selected":""}${iso===todayISO()?" today":""}`;
      const day=document.createElement("span");day.textContent=d.toLocaleDateString(undefined,{weekday:"short"});
      const num=document.createElement("strong");num.textContent=d.getDate();btn.append(day,num);
      btn.addEventListener("click",()=>{selectedDate=iso;renderWeek();});strip.append(btn);
    }
    const selected=new Date(`${selectedDate}T12:00:00`);
    $("selectedDayLabel").textContent=selectedDate===todayISO()?"Today's plan":selected.toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"short"});
    const due=tasks.filter(t=>t.due===selectedDate);
    $("dayTaskCount").textContent=`${due.length} ${due.length===1?"task":"tasks"}`;
    const box=$("dayTasks");box.replaceChildren();
    if(!due.length){const e=document.createElement("div");e.className="day-empty";e.textContent="No tasks due. A little breathing room.";box.append(e);}
    due.forEach(t=>{const item=document.createElement("div");item.className="day-task";const dot=document.createElement("span");dot.className="dot";const label=document.createElement("span");label.textContent=`${t.done?"✓ ":""}${t.title}`;item.append(dot,label);box.append(item);});
  }
  function renderGoal() {
    let goal=3;try{goal=Number(localStorage.getItem(GOAL_KEY))||3;}catch(_){}
    $("dailyGoal").value=String(goal);
    const doneToday=tasks.filter(t=>t.done && (!t.due || t.due===todayISO())).length;
    const pct=Math.min(100,Math.round(doneToday/goal*100));
    $("goalFill").style.width=`${pct}%`;
    $("goalCaption").textContent=`${doneToday} of ${goal} tasks completed today`;
  }
  $("taskForm").addEventListener("submit",e=>{
    e.preventDefault();const title=$("taskTitle").value.trim();if(!title)return;
    tasks.unshift({id:makeId(),title,subject:$("taskSubject").value,due:$("taskDue").value,priority:$("taskPriority").value,done:false,createdAt:Date.now()});
    save();$("taskForm").reset();render();$("taskTitle").focus();showToast("Task added to your list.");
  });
  document.querySelectorAll(".filter-tab").forEach(btn=>btn.addEventListener("click",()=>{
    filter=btn.dataset.filter;document.querySelectorAll(".filter-tab").forEach(b=>b.classList.toggle("active",b===btn));renderTasks();
  }));
  $("taskSearch").addEventListener("input",renderTasks);
  $("dailyGoal").addEventListener("change",e=>{localStorage.setItem(GOAL_KEY,e.target.value);renderGoal();});
  $("exportButton").addEventListener("click",()=>{
    const backup={app:"StudySprint",version:2,exportedAt:new Date().toISOString(),tasks};
    const blob=new Blob([JSON.stringify(backup,null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=`studysprint-backup-${todayISO()}.json`;a.click();URL.revokeObjectURL(url);showToast("Backup downloaded.");
  });
  $("importInput").addEventListener("change",async e=>{
    const file=e.target.files?.[0];if(!file)return;
    try{
      const data=JSON.parse(await file.text());const incoming=Array.isArray(data)?data:data.tasks;
      if(!Array.isArray(incoming)||incoming.length>2000)throw new Error("Invalid backup");
      const clean=incoming.map(t=>{
        if(!t||typeof t.title!=="string"||!t.title.trim())throw new Error("Invalid task");
        return {id:makeId(),title:t.title.trim().slice(0,100),subject:String(t.subject||"General").slice(0,40),due:/^\d{4}-\d{2}-\d{2}$/.test(t.due||"")?t.due:"",priority:["low","normal","high"].includes(t.priority)?t.priority:"normal",done:Boolean(t.done),createdAt:Number(t.createdAt)||Date.now()};
      });
      if(!confirm(`Import ${clean.length} tasks? This replaces the tasks currently in this browser.`))return;
      tasks=clean;save();render();showToast("Backup imported.");
    }catch(_){alert("That file doesn't look like a valid StudySprint backup.");}
    finally{e.target.value="";}
  });
  $("clearButton").addEventListener("click",()=>{
    if(!tasks.length){showToast("There are no tasks to clear.");return;}
    if(!confirm("Delete all tasks saved in this browser? Export a backup first if you want to keep them."))return;
    tasks=[];save();render();showToast("All tasks cleared.");
  });
  function setTheme(theme){document.body.classList.toggle("dark",theme==="dark");$("themeButton").textContent=theme==="dark"?"☀":"☾";$("themeButton").setAttribute("aria-label",theme==="dark"?"Switch to light theme":"Switch to dark theme");}
  let theme="light";try{theme=localStorage.getItem(THEME_KEY)||"light";}catch(_){}
  setTheme(theme);
  $("themeButton").addEventListener("click",()=>{theme=document.body.classList.contains("dark")?"light":"dark";setTheme(theme);try{localStorage.setItem(THEME_KEY,theme);}catch(_){}});

  // Additional StudySprint features: timetable, focus timer, streak and weekly report.
  const dayNames=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
  const isoDay=d=>{const x=new Date(d);return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,"0")}-${String(x.getDate()).padStart(2,"0")}`;};
  const weekStart=()=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7);return d;};
  function readJSON(key,fallback){try{const v=JSON.parse(localStorage.getItem(key));return v??fallback;}catch(_){return fallback;}}
  let sessions=readJSON(SESSION_KEY,[]);
  if(!Array.isArray(sessions))sessions=[];
  let activity=readJSON(ACTIVITY_KEY,[]);
  if(!Array.isArray(activity))activity=[];
  function markStudyDay(){
    const today=todayISO();
    if(!activity.includes(today)){activity.push(today);activity=activity.slice(-400);localStorage.setItem(ACTIVITY_KEY,JSON.stringify(activity));}
  }
  function renderSessions(){
    const box=$("sessionList");if(!box)return;box.replaceChildren();
    sessions.sort((a,b)=>dayNames.indexOf(a.day)-dayNames.indexOf(b.day)||a.time.localeCompare(b.time));
    if(!sessions.length){const p=document.createElement("p");p.className="session-empty";p.textContent="No revision sessions yet. Add one above to build your week.";box.append(p);return;}
    sessions.forEach(s=>{
      const row=document.createElement("div");row.className="session-row";
      const marker=document.createElement("span");marker.className="session-marker";
      const info=document.createElement("div");info.className="session-info";
      const name=document.createElement("strong");name.textContent=s.subject;
      const meta=document.createElement("span");meta.textContent=`${s.day} · ${s.time} · ${s.length} min`;
      info.append(name,meta);
      const del=document.createElement("button");del.type="button";del.className="delete-task";del.textContent="✕";del.setAttribute("aria-label",`Remove ${s.subject} session`);
      del.addEventListener("click",()=>{sessions=sessions.filter(x=>x.id!==s.id);localStorage.setItem(SESSION_KEY,JSON.stringify(sessions));renderSessions();showToast("Revision session removed.");});
      row.append(marker,info,del);box.append(row);
    });
  }
  $("sessionForm").addEventListener("submit",e=>{
    e.preventDefault();
    sessions.push({id:makeId(),subject:$("sessionSubject").value,day:$("sessionDay").value,time:$("sessionTime").value,length:Number($("sessionLength").value)});
    localStorage.setItem(SESSION_KEY,JSON.stringify(sessions));renderSessions();showToast("Revision session added.");
  });
  let timerSeconds=25*60,timerRemaining=timerSeconds,timerHandle=null,timerRunning=false;
  function paintTimer(){
    const mm=String(Math.floor(timerRemaining/60)).padStart(2,"0"),ss=String(timerRemaining%60).padStart(2,"0");
    $("timerDisplay").textContent=`${mm}:${ss}`;
    $("timerStart").textContent=timerRunning?"Pause":"Start focus";
    $("timerStatus").textContent=timerRunning?"Focus time — you've got this.":timerRemaining===0?"Session complete — take a break.":"Ready when you are";
  }
  function stopTimer(){if(timerHandle){clearInterval(timerHandle);timerHandle=null;}timerRunning=false;}
  function chooseTimer(mins){stopTimer();timerSeconds=mins*60;timerRemaining=timerSeconds;document.querySelectorAll(".timer-preset").forEach(b=>b.classList.toggle("active",Number(b.dataset.minutes)===mins));paintTimer();}
  document.querySelectorAll(".timer-preset").forEach(b=>b.addEventListener("click",()=>chooseTimer(Number(b.dataset.minutes))));
  $("timerStart").addEventListener("click",()=>{
    if(timerRunning){stopTimer();paintTimer();return;}
    if(timerRemaining<=0)timerRemaining=timerSeconds;
    timerRunning=true;paintTimer();
    timerHandle=setInterval(()=>{
      timerRemaining=Math.max(0,timerRemaining-1);paintTimer();
      if(timerRemaining===0){stopTimer();markStudyDay();showToast("Focus session complete. Well done!");}
    },1000);
  });
  $("timerReset").addEventListener("click",()=>{stopTimer();timerRemaining=timerSeconds;paintTimer();});
  function renderStreak(){
    const days=new Set(activity),today=todayISO();
    let cursor=new Date(`${today}T12:00:00`);
    if(!days.has(today))cursor.setDate(cursor.getDate()-1);
    let count=0;
    while(days.has(isoDay(cursor))&&count<400){count++;cursor.setDate(cursor.getDate()-1);}
    $("streakCount").textContent=count;
    $("streakMessage").textContent=count?`${count} day${count===1?"":"s"} of showing up. Keep it steady!`:"Complete a task or focus session today to start your streak.";
    const start=weekStart(),box=$("streakWeek");box.replaceChildren();
    for(let i=0;i<7;i++){const d=new Date(start);d.setDate(start.getDate()+i);const iso=isoDay(d);const cell=document.createElement("div");cell.className=`streak-day${days.has(iso)?" active":""}`;const label=document.createElement("span");label.textContent=d.toLocaleDateString(undefined,{weekday:"narrow"});const dot=document.createElement("i");cell.append(label,dot);box.append(cell);}
  }
  function renderReport(){
    const start=weekStart(),end=new Date(start);end.setDate(start.getDate()+7);
    const completed=tasks.filter(t=>t.done&&t.completedAt&&t.completedAt>=start.getTime()&&t.completedAt<end.getTime()).length;
    const added=tasks.filter(t=>t.createdAt>=start.getTime()&&t.createdAt<end.getTime()).length;
    $("weekCompleted").textContent=completed;$("weekAdded").textContent=added;
    const box=$("weeklyBars");box.replaceChildren();
    for(let i=0;i<7;i++){
      const d=new Date(start);d.setDate(start.getDate()+i);const iso=isoDay(d);
      const n=tasks.filter(t=>t.done&&t.completedAt&&isoDay(t.completedAt)===iso).length;
      const col=document.createElement("div");col.className="bar-column";
      const value=document.createElement("span");value.textContent=n;
      const track=document.createElement("div");track.className="bar-track";
      const bar=document.createElement("i");bar.style.height=`${Math.max(5,Math.min(100,n*22))}%`;track.append(bar);
      const label=document.createElement("small");label.textContent=d.toLocaleDateString(undefined,{weekday:"short"});
      col.append(value,track,label);box.append(col);
    }
  }
  const originalSave=save;
  save=function(){originalSave();renderReport();renderStreak();};
  // Record completion timestamps for weekly reporting and maintain compatibility with older task data.
  tasks.forEach(t=>{if(t.done&&!t.completedAt)t.completedAt=Number(t.createdAt)||Date.now();});
  const originalRender=render;
  render=function(){originalRender();renderSessions();renderStreak();renderReport();};
  renderSessions();renderStreak();renderReport();paintTimer();

  render();
  if("serviceWorker" in navigator && location.protocol!=="file:"){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));}
})();