"use strict";
const $ = s => document.querySelector(s);
const main = $("main"), dialog = $("dialog");
const icons = {Painel:"M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",Pacientes:"M15 20v-2a5 5 0 0 0-10 0v2 M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M17 5a4 4 0 0 1 0 7 M19 15q3 1 3 5",Agenda:"M4 5h16v16H4z M8 3v5 M16 3v5 M4 10h16",Evoluções:"M3 12h4l3-7 4 14 3-7h4",Relatórios:"M5 3h10l4 4v14H5z M14 3v5h5 M8 12h8 M8 16h6"};
const icon = key => `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[key]}"/></svg>`;
const esc = s => String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const dateKey = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const parse = s => new Date(s+"T12:00:00");
function shift(s,n){const d=parse(s);d.setDate(d.getDate()+n);return dateKey(d)}
const fmt=(s,opts)=>parse(s).toLocaleDateString("pt-BR",opts);
let today=dateKey(new Date());
const specs=["Linguagem","Voz","Motricidade orofacial","Audiologia"], pros=["Helena Luz","Caio Prado"], types=["Terapia","Avaliação","Retorno"], statuses=["Confirmada","Agendada","Realizada","Cancelada"];
// Uma ficha da amostra permite experimentar o aviso de aniversário em qualquer dia.
const sampleBirthday = parse(shift(today, 2));
sampleBirthday.setFullYear(sampleBirthday.getFullYear() - 8);
const sampleBirthDates = [dateKey(sampleBirthday),"2018-06-07","2020-11-02","2017-08-19","2021-04-10","2016-12-04","2020-09-22","2018-01-15"];
function validBirthDate(value) {
  return typeof value === "string" && /^[1-9]\d{3}-\d{2}-\d{2}$/.test(value) &&
    dateKey(parse(value)) === value && value <= dateKey(new Date());
}

function ageLabel(birthDate, onDate = dateKey(new Date())) {
  if (!birthDate) return "Nascimento não informado";
  const birth = parse(birthDate), current = parse(onDate);
  const anniversary = new Date(current.getFullYear(), birth.getMonth(), birth.getDate(), 12);
  let years = current.getFullYear() - birth.getFullYear();
  if (current < anniversary) years--;
  let age;
  if (years > 0) {
    age = years + (years === 1 ? " ano" : " anos");
  } else {
    const lastDay = new Date(current.getFullYear(), current.getMonth() + 1, 0).getDate();
    const months = (current.getFullYear() - birth.getFullYear()) * 12 +
      current.getMonth() - birth.getMonth() - Number(current.getDate() < Math.min(birth.getDate(), lastDay));
    age = months + (months === 1 ? " mês" : " meses");
  }
  if (birthDate === onDate) return age + " · Nasceu hoje";
  if (dateKey(anniversary) === onDate) return age + " · Aniversário hoje";
  const next = current < anniversary ? anniversary : new Date(current.getFullYear()+1, birth.getMonth(), birth.getDate(), 12);
  const days = Math.round((next - current) / 86400000);
  if (days <= 7) age += days === 1 ? " · Aniversário amanhã" : " · Aniversário em " + days + " dias";
  return age;
}

function ageMarkup(birthDate) {
  const [age, reminder] = ageLabel(birthDate).split(" · ");
  return reminder ? `${age} · <span class="birthday">${reminder}</span>` : age;
}

function ageTag(p) {
  return `<span data-patient-age="${p.id}">${ageMarkup(p.birthDate)}</span>`;
}

function birthField(value = "") {
  return `<label>Data de nascimento<input type="date" name="birthDate" min="1000-01-01" max="${dateKey(new Date())}" value="${value}" required></label>
    <output class="muted" id="agePreview" aria-live="polite">${value ? ageLabel(value) : ""}</output>`;
}

function updateDay() {
  const localDate = dateKey(new Date());
  if (today === localDate) return;
  today = localDate;
  if (screen === "Painel" && (account || exploringDemo)) render();
  document.querySelectorAll("[data-patient-age]").forEach(tag => {
    const p = patient(Number(tag.dataset.patientAge));
    if (p) tag.innerHTML = ageMarkup(p.birthDate);
  });
  const input = dialog.querySelector('[name="birthDate"]');
  if (input) {
    input.max = today;
    $("#agePreview").textContent = validBirthDate(input.value) ? ageLabel(input.value) : "";
  }
}

function watchDay() {
  updateDay();
  const now = new Date();
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  setTimeout(watchDay, midnight - now);
}
let patients=["Lia Aurora","Bento Vale","Clara Luar","Theo Jardim","Nina Sol","Davi Monte","Malu Brisa","Ivo Serra"].map((name,i)=>({id:i+1,name,birthDate:sampleBirthDates[i]}));
let visits=patients.map((p,i)=>({id:i+1,pid:p.id,date:i<5?today:shift(today,i-7),time:["08:00","09:00","10:30","13:30","15:00","09:40","11:00","16:30"][i],pro:pros[i%2],spec:specs[i%4],type:types[i%3],status:i===5||i===6?"Realizada":statuses[i%2]}));
let notes=[{vid:7,body:"Participou das atividades de coordenação propostas.",opinion:"Manter acompanhamento simulado.",event:""},{vid:6,body:"Explorou variações de intensidade vocal durante a sessão.",opinion:"Retomar as atividades no próximo encontro fictício.",event:"Pausa durante a atividade."}];
const demo = { patients, visits, notes };
let account = null;
let exploringDemo = false;
let expiryTimer;

function switchWorkspace(data, session) {
  clearTimeout(expiryTimer);
  noteDrafts.clear();
  account = session;
  exploringDemo = false;
  ({ patients, visits, notes } = data);
  screen = "Painel"; view = "Dia"; query = ""; cursor = today;
  if (dialog.open) dialog.close();
  $("#modal").replaceChildren();
  $("#notice").textContent = "";
  render();
}

function validateWorkspace(data) {
  const positive = n => Number.isSafeInteger(n) && n > 0;
  const string = (s, max) => typeof s === "string" && s.length <= max;
  const distinct = ids => new Set(ids).size === ids.length;
  if (!data || ![data.patients, data.visits, data.notes].every(Array.isArray)) return false;
  const pids = new Set(data.patients.map(p => p.id));
  const vids = new Set(data.visits.map(v => v.id));
  return pids.size === data.patients.length && vids.size === data.visits.length &&
    distinct(data.notes.map(n => n.vid)) &&
    data.patients.every(p => positive(p.id) && string(p.name, 100) && p.name.trim() && (p.birthDate == null || validBirthDate(p.birthDate))) &&
    data.visits.every(v => positive(v.id) && pids.has(v.pid) && pros.includes(v.pro) &&
      specs.includes(v.spec) && types.includes(v.type) && statuses.includes(v.status) &&
      typeof v.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v.date) && dateKey(parse(v.date)) === v.date &&
      typeof v.time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v.time)) &&
    data.notes.every(n => validNote(n) && vids.has(n.vid));
}

async function connect(values) {
  const session = new DemoWorkspace(window.fonoConfig);
  try {
    const data = await session.login(values.email, values.password);
    if (!validateWorkspace(data)) throw new Error("Formato de dados incompatível.");
    switchWorkspace(data, session);
    expiryTimer = setTimeout(() => {
      session.token = "";
      switchWorkspace(demo, null);
      notify("Sessão expirada. Entre novamente para acessar sua área de teste.");
    }, Math.max(0, session.expiry - Date.now()));
  } catch (error) {
    if (session.token) await session.logout().catch(() => {});
    throw error;
  }
}

const patient=id=>patients.find(p=>p.id===id), visit=id=>visits.find(v=>v.id===id);
const sorted=rows=>[...rows].sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
const orderedNotes=()=>[...notes].sort((a,b)=>(visit(b.vid).date+visit(b.vid).time).localeCompare(visit(a.vid).date+visit(a.vid).time));
let screen="Painel", view="Dia", cursor=today, query="", timer;
function notify(msg){$("#notice").textContent=msg;clearTimeout(timer);timer=setTimeout(()=>$("#notice").textContent="",3000)}
function button(label,action,cls="btn"){return `<button type="button" class="${cls}" data-act="${action}">${label}</button>`}
const options=values=>values.map(v=>`<option>${esc(v)}</option>`).join("");
const select=(label,name,opts)=>`<label>${label}<select aria-label="${label}" name="${name}" required>${opts}</select></label>`;
const patientOptions=()=>patients.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join("");
const initials=name=>esc(name.split(/\s+/).map(x=>x[0]).filter(Boolean).slice(0,2).join(""));
const pill=s=>`<span class="pill ${["Confirmada","Realizada"].includes(s)?"ok":s==="Cancelada"?"off":""}">${esc(s)}</span>`;
function row(v){return `<div class="row"><span class="time">${v.time}</span><span class="stripe"></span><div class="grow"><strong>${esc(patient(v.pid).name)}</strong><small>${v.type} · ${ageTag(patient(v.pid))}</small></div>${button(pill(v.status),"visit-"+v.id,"link")}</div>`}
function entry(n){const v=visit(n.vid),p=patient(v.pid);return `<div class="entry"><span class="avatar">${initials(p.name)}</span><strong>${esc(p.name)}</strong>${noteNarrative(n)}<small>${fmt(v.date)} · ${v.pro}</small></div>`}
function heading(title,sub="",action=""){return `<div class="bar"><div><h1>${title}</h1>${sub?`<p>${sub}</p>`:""}</div>${action}</div>`}
function panel(title,action,content){return `<article class="panel"><div class="bar"><h2>${title}</h2>${action}</div>${content}</article>`}
const empty=text=>`<p class="empty">${text}</p>`;
function dashboard(){
 const day=sorted(visits.filter(v=>v.date===today));
 const cards=[["Agenda","Consultas de hoje",day.length,"Na agenda de hoje",""],["Pacientes","Pacientes cadastrados",patients.length,"No cadastro da clínica","sage"],["Evoluções","Evoluções clínicas",notes.length,"Registros de atendimento","peach"]];
 const lines=Array.from({length:27},(_,i)=>{let points=Array.from({length:121},(_,j)=>`${j*4},${80+Math.sin(j/12+i*.075)*(12+Math.sin(j/19)**2*47)+i*1.1}`).join(" ");return `<polyline points="${points}"/>`}).join("");
 return `<section class="hero"><svg aria-hidden="true" class="wave" viewBox="0 0 480 180" preserveAspectRatio="none" fill="none" stroke="#9b83be" stroke-width="1.15">${lines}</svg><div class="eyebrow">${icon("Agenda")} ${fmt(today,{weekday:"long",day:"numeric",month:"long"})}</div><h1>${account ? "Minha clínica" : "Olá, Helena"}</h1><p>Confira a agenda e as evoluções da sua clínica.</p></section><div class="metrics">${cards.map(([k,label,n,sub,color])=>`<div class="card"><span class="tile ${color}">${icon(k)}</span>${label}<strong>${String(n).padStart(2,"0")}</strong><small>${sub}</small></div>`).join("")}</div><div class="columns">${panel("Agenda de hoje",button("Ver agenda →","Agenda","link"),day.map(row).join("")||empty("Sem consultas hoje."))}${panel("Evoluções recentes",button("Ver todas →","Evoluções","link"),orderedNotes().slice(0,3).map(entry).join("")||empty("Sem evoluções."))}</div>`;
}
const normalize=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
function listPatients(){const found=patients.filter(p=>normalize(p.name).includes(normalize(query.trim())));return found.map(p=>`<div class="row"><span class="avatar">${initials(p.name)}</span><div class="grow"><strong>${esc(p.name)}</strong><small>${ageTag(p)}</small></div>${button("Ver ficha","patient-"+p.id,"link")}</div>`).join("")||empty("Nenhum paciente encontrado.")}
function directory(){return heading("Pacientes","Cadastro e acompanhamento clínico.",button("+ Novo paciente","newPatient","btn primary"))+`<article class="panel"><label class="search">Buscar paciente<input id="search" type="search" value="${esc(query)}" placeholder="Buscar por nome"></label><div id="results">${listPatients()}</div></article>`}
function calendar(){
 const d=parse(cursor),weekStart=shift(cursor,-((d.getDay()+6)%7));
 let first=view==="Dia"?cursor:weekStart,n=view==="Dia"?1:view==="Dias úteis"?5:7,offset=0;
 if(view==="Mês"){d.setDate(1);first=dateKey(d);offset=(d.getDay()+6)%7;d.setMonth(d.getMonth()+1,0);n=d.getDate()}
 const monthly=view==="Mês";
 const days=Array.from({length:n},(_,i)=>{const date=shift(first,i),items=sorted(visits.filter(v=>v.date===date));return `<div class="day"><strong>${monthly?i+1:fmt(date,{weekday:"long",day:"2-digit",month:"2-digit"})}</strong>${monthly?items.map(v=>`<div>${button(v.time+" "+esc(patient(v.pid).name),"visit-"+v.id,"link")}</div>`).join(""):items.map(row).join("")||empty("Sem consultas.")}</div>`}).join("");
 return heading("Agenda","Consultas e horários da clínica.",button("+ Nova consulta","newVisit","btn primary"))+`<article class="panel"><div class="bar"><h2>${fmt(cursor,{month:"long",year:"numeric"})}</h2><div class="actions">${button("←","prev")}${button("Hoje","today")}${button("→","next")}<input type="date" id="jump" aria-label="Ir para data" value="${cursor}"></div></div><div class="seg">${["Dia","Dias úteis","Semana","Mês"].map(k=>button(k,"view-"+k,k===view?"active":"")).join("")}</div><div class="days ${monthly?"month":""}">${monthly?["Seg","Ter","Qua","Qui","Sex","Sáb","Dom"].map(k=>`<b>${k}</b>`).join("")+"<div></div>".repeat(offset):""}${days}</div></article>`;
}
function evolution(){return heading("Evoluções clínicas","Histórico das sessões registradas.",button("+ Nova evolução","newNote","btn primary"))+panel("Registros clínicos","",orderedNotes().map(entry).join("")||empty("Sem registros."))}
const reportSections=["Resumo","Assinaturas","Parecer técnico","Foto","Ocorrências"];
function reportForm(){
 const filter=(label,name,opts)=>`<label>${label}<select aria-label="${label}" name="${name}"><option value="">Todos</option>${opts}</select></label>`;
 return heading("Relatórios","Selecione os atendimentos e o conteúdo do relatório.")+`<article class="panel"><form id="filters"><h2>Filtros do relatório</h2><div class="filters"><label>De<input type="date" name="start"></label><label>Até<input type="date" name="end"></label>${filter("Paciente","pid",patientOptions())}${filter("Profissional","pro",options(pros))}${filter("Especialidade","spec",options(specs))}${filter("Tipo de agenda","type",options(types))}${filter("Situação","status",options(statuses))}</div><h3>Incluir no relatório</h3><div class="checks">${reportSections.map((s,i)=>`<label><input type="checkbox" name="include" value="${s}" ${i===0?"checked":""}>${s}</label>`).join("")}</div><p class="err" role="alert"></p><button class="btn primary">Visualizar relatório</button></form></article>`;
}
function preview(form){
 const f=new FormData(form),start=f.get("start"),end=f.get("end");
 if(start&&end&&start>end){form.querySelector(".err").textContent="O início deve ser anterior ou igual ao fim do período.";return}
 const includes=s=>f.getAll("include").includes(s);
 const rows=sorted(visits.filter(v=>(!start||v.date>=start)&&(!end||v.date<=end)&&["pid","pro","spec","type","status"].every(k=>!f.get(k)||String(v[k])===f.get(k))));
 const content=rows.map(v=>{const n=notes.find(x=>x.vid===v.id);return `<section><h3>${esc(patient(v.pid).name)}</h3><small>${fmt(v.date)} às ${v.time} · ${v.pro} · ${v.spec} · ${v.type} · ${v.status}</small>
 ${includes("Foto")?'<p><img src="retrato.svg" alt="Retrato ilustrativo fictício"></p>':""}
 ${n ? noteNarrative(n) : "<p>Sem evolução registrada.</p>"}
 ${includes("Parecer técnico")?`<p><b>Parecer técnico</b> · ${esc(n?.opinion||"Sem parecer registrado.")}</p>`:""}
 ${includes("Ocorrências")?`<p><b>Ocorrências</b> · ${esc(n?.event||"Sem ocorrências registradas.")}</p>`:""}
 ${includes("Assinaturas")?`<p class="signature">Assinatura demonstrativa · ${v.pro}</p>`:""}</section>`}).join("");
 form.querySelector(".err").textContent="";
 $(".report")?.remove();
 main.insertAdjacentHTML("beforeend",`<article class="report panel"><div class="bar"><div class="eyebrow">Evolução Fono · Demonstração</div><div class="actions">${button("Imprimir","print")}</div></div><h2>Relatório de atendimentos</h2><p>Dados fictícios · ${start?fmt(start):"Desde o início"} — ${end?fmt(end):"Todas as datas"}</p>${includes("Resumo")?`<p><b>Resumo</b> · ${rows.length} consulta(s), ${new Set(rows.map(v=>v.pid)).size} paciente(s).</p>`:""}${content||empty("Nenhum atendimento corresponde aos filtros.")}</article>`);
 $(".report").scrollIntoView({block:"start"});
}
function render(){
 const locked = !account && !exploringDemo;
 document.body.classList.toggle("login-page", locked);
 if (locked) {
   $("nav").replaceChildren();
   $("#connection").replaceChildren();
   $("#crumb").textContent = "Acesso";
   main.innerHTML = `<article class="login-card panel"><div class="eyebrow">Evolução Fono</div>
     <h1>Área do profissional</h1>
     ${window.fonoConfig ? `<p>Entre para acessar os pacientes e a agenda da sua conta de demonstração.</p>
       <form id="loginForm"><label>E-mail de teste<input type="email" required name="email" autocomplete="username"></label>
       <label>Senha de teste<input type="password" required name="password" autocomplete="current-password"></label>
       <p class="err" role="alert"></p><button class="btn primary" type="submit" value="login">Entrar</button><button class="btn" type="submit" value="signup">Criar conta de teste</button><p class="auth-message" role="status"></p></form>`
     : `<p>Esta prévia funciona com dados fictícios na memória da aba. O acesso por conta depende da configuração do Supabase.</p>
       ${button("Explorar demonstração","explore","btn primary")}`}</article>`;
   $(".identity strong").textContent = "";
   return;
 }
 $(".identity strong").textContent = account ? account.email : "Helena Luz";
 $(".identity small").textContent = account ? "Conta de demonstração" : "Fonoaudióloga fictícia";
 $(".identity .avatar").textContent = account ? account.email.charAt(0).toUpperCase() : "HL";
 $("#connection").innerHTML = account ? button("Sair da conta de teste","logout","link") : button("Voltar ao acesso","access","link");
 const pages={Painel:dashboard,Pacientes:directory,Agenda:calendar,Evoluções:evolution,Relatórios:reportForm};
 $("nav").innerHTML=Object.keys(pages).map(k=>`<button data-act="${k}" ${screen===k?'class="active" aria-current="page"':""}>${icon(k)}${k}</button>`).join("");
 $("#crumb").textContent=screen;
 main.innerHTML=pages[screen]();
}
function modal(title,body){$("#modal").innerHTML=`<div class="bar"><h2 id="dialogTitle">${title}</h2>${button("Fechar","close","link")}</div>${body}`;if(!dialog.open)dialog.showModal()}
function edit(title,id,fields){modal(title,`<form id="${id}"><div class="formgrid">${fields}</div><p class="err" role="alert"></p><button class="btn primary">Salvar</button></form>`)}
function newVisit(pid){if(!patients.length){modal("Nova consulta",empty("Cadastre primeiro um paciente fictício."));return}edit("Nova consulta","visitForm",select("Paciente","pid",patientOptions())+select("Profissional","pro",options(pros))+`<label>Data<input type="date" name="date" value="${cursor}" required></label><label>Horário<input type="time" name="time" required></label>`+select("Especialidade","spec",options(specs))+select("Tipo de agenda","type",options(types))+select("Situação","status",options(statuses)));const f=$("#visitForm");if(pid)f.elements.pid.value=pid}
function visitDetail(id){
 const v=visit(id),n=notes.find(x=>x.vid===id);
 modal("Detalhes da consulta",`<h3>${esc(patient(v.pid).name)}</h3><p>${fmt(v.date)} às ${v.time} · ${v.pro}</p><p>${v.spec} · ${v.type} ${pill(v.status)}</p>${n?entry(n):""}${!n&&v.status!=="Cancelada"?button("Registrar evolução","note-"+id,"btn primary"):""}`);
}
document.addEventListener("click",e=>{
 const a=e.target.closest("[data-act]")?.dataset.act;if(!a)return;
 if(a==="explore" && !window.fonoConfig){exploringDemo=true;render();return}
 if(a==="access"){switchWorkspace(demo,null);return}
 if(!account && !exploringDemo)return;
 if(a==="logout"){
  const session=account;
  switchWorkspace(demo,null);
  session.logout().catch(()=>{if(!account)notify("Acesso local encerrado. O serviço não confirmou a revogação da sessão.");});
  return;
 }
 if(Object.hasOwn(icons,a)){screen=a;render();window.scrollTo(0,0);return}
 if(a==="close"){dialog.close();return}
 if(a==="newPatient"){edit("Novo paciente","patientForm",`<label class="full">Nome fictício<input name="name" required maxlength="100"></label>`+birthField());return}
 if(a.startsWith("birth-")){
  const p=patient(Number(a.slice(6)));
  edit("Nascimento de "+esc(p.name),"birthForm",birthField(p.birthDate));
  $("#birthForm").dataset.pid=p.id;
  return;
 }
 if(a==="newVisit"||a.startsWith("book-")){newVisit(Number(a.split("-")[1]));return}
 if(a==="newNote"||a.startsWith("note-")){noteForm(Number(a.split("-")[1]));return}
 if(a.startsWith("visit-")){visitDetail(Number(a.slice(6)));return}
 if(a.startsWith("patient-")){const p=patient(Number(a.slice(8)));modal("Ficha do paciente",`<h3>${esc(p.name)}</h3><p>${p.birthDate ? "Nascimento em " + fmt(p.birthDate) + " · " : ""}${ageTag(p)}</p>${button(p.birthDate ? "Editar nascimento" : "Informar nascimento","birth-"+p.id)} ${button("Agendar consulta","book-"+p.id)}<h3>Consultas</h3>${sorted(visits.filter(v=>v.pid===p.id)).map(v=>`<small>${fmt(v.date)}</small>${row(v)}`).join("")||empty("Sem consultas.")}<h3>Evoluções</h3>${orderedNotes().filter(n=>visit(n.vid).pid===p.id).map(entry).join("")||empty("Sem evoluções.")}`);return}
 if(a==="print"){window.print();return}
 if(a.startsWith("view-"))view=a.slice(5);
 if(a==="today")cursor=today;
 if(a==="prev"||a==="next"){const sign=a==="prev"?-1:1;if(view==="Mês"){const d=parse(cursor);d.setDate(1);d.setMonth(d.getMonth()+sign);cursor=dateKey(d)}else cursor=shift(cursor,sign*(view==="Dia"?1:7))}
 render();
});
document.addEventListener("input",e=>{if(e.target.id==="search"){query=e.target.value;$("#results").innerHTML=listPatients()}if(e.target.closest("#filters")){$(".report")?.remove();$("#filters .err").textContent=""}});
document.addEventListener("change",e=>{if(e.target.id==="jump"&&e.target.value){cursor=e.target.value;render()}});
document.addEventListener("submit", async e => {
 e.preventDefault();
 const f = e.target;
 if (f.id === "filters") { preview(f); return; }
 if (f.dataset.busy) return;
 const values = Object.fromEntries(new FormData(f));
 const session = account;
 const errorBox = f.querySelector(".err");
 const submit = e.submitter || f.querySelector("button[type=submit], button:not([type])");
 f.dataset.busy = "1";
 submit.disabled = true;
 dialog.inert = true;
 const preventClose = e => e.preventDefault();
 dialog.addEventListener("cancel", preventClose);
 try {
  if (f.id === "loginForm") { errorBox.textContent = ""; f.querySelector(".auth-message").textContent = ""; if (e.submitter?.value === "signup") { if (values.password.length < 8) throw new Error("Use pelo menos 8 caracteres na senha."); try { await new DemoWorkspace(window.fonoConfig).request("/auth/v1/signup", "POST", { email: values.email.trim(), password: values.password }); } catch (_) { throw new Error("Não foi possível solicitar o cadastro. Tente novamente mais tarde."); } f.querySelector(".auth-message").textContent = "Se o cadastro foi aceito, confirme o e-mail e entre."; return; } await connect(values); return; }
  const next = structuredClone({ patients, visits, notes });
  let message;
  if (["patientForm","birthForm"].includes(f.id) && !validBirthDate(values.birthDate)) {
    throw new Error("Informe uma data de nascimento válida até hoje.");
  }
  if (f.id === "birthForm") {
    next.patients.find(p => p.id === Number(f.dataset.pid)).birthDate = values.birthDate;
    message = "Data de nascimento atualizada.";
  } else if (f.id === "patientForm") {
    const name = values.name.trim();
    if (!name) throw new Error("Informe um nome fictício.");
    next.patients.push({ id: Math.max(0, ...patients.map(p => p.id)) + 1, name, birthDate: values.birthDate });
    message = "Paciente cadastrado.";
  } else if (f.id === "visitForm") {
    const pid = Number(values.pid);
    if (values.status !== "Cancelada" && visits.some(v => v.status !== "Cancelada" &&
        v.date === values.date && v.time === values.time && (v.pro === values.pro || v.pid === pid))) {
      throw new Error("O paciente ou profissional já possui consulta neste horário.");
    }
    next.visits.push({ ...values, id: Math.max(0, ...visits.map(v => v.id)) + 1, pid });
    message = "Consulta agendada.";
  } else if (f.id === "noteForm") {
    const vid = Number(values.vid);
    const note = { vid, template: values.template };
    for (const key of Object.keys(noteFields)) note[key] = values[key].trim();
    if (!validNote(note)) throw new Error("Confira o modelo e o tamanho dos campos da evolução.");
    if (!hasNoteContent(note.body)) throw new Error("Descreva a evolução clínica.");
    const appointment = next.visits.find(v => v.id === vid);
    if (!appointment || appointment.status === "Cancelada" || next.notes.some(n => n.vid === vid)) {
      throw new Error("Esta consulta não está disponível para registro.");
    }
    next.notes.push(note);
    appointment.status = "Realizada";
    message = "Evolução registrada.";
  } else return;
  if (session) await session.save(next);
  if (account !== session) return;
  ({ patients, visits, notes } = next);
  if (!session) Object.assign(demo, next);
  if (f.id === "noteForm") noteDrafts.delete(values.vid);
  if (f.id === "patientForm") query = "";
  if (f.id === "visitForm") { cursor = values.date; screen = "Agenda"; view = "Dia"; }
  dialog.close(); render(); notify(message);
 } catch (error) {
  errorBox.textContent = error instanceof TypeError || error.name === "TimeoutError"
    ? "Resposta indisponível. Entre novamente para conferir o estado salvo." : error.message;
 } finally {
  dialog.inert = false;
  dialog.removeEventListener("cancel", preventClose);
  delete f.dataset.busy;
  submit.disabled = false;
  if (f.id === "loginForm") f.elements.password.value = "";
 }
});
render();

document.addEventListener("input", e => {
  if (e.target.name === "birthDate") {
    $("#agePreview").textContent = validBirthDate(e.target.value) ? ageLabel(e.target.value) : "";
  }
});
window.addEventListener("focus", updateDay);
document.addEventListener("visibilitychange", updateDay);
watchDay();
;(() => {
  const key = "evolucao-fono-theme";
  const root = document.documentElement;
  let theme = "light";
  try { if (localStorage.getItem(key) === "dark") theme = "dark"; } catch (_) {}
  const button = document.createElement("button");
  button.type = "button"; button.className = "theme-toggle";
  button.setAttribute("role", "switch"); button.setAttribute("aria-label", "Tema escuro");
  const update = () => { root.dataset.theme = theme; button.textContent = theme === "dark" ? "Tema claro" : "Tema escuro"; button.setAttribute("aria-checked", String(theme === "dark")); };
  button.addEventListener("pointerdown", e => { if (e.isPrimary && e.button === 0 && button.setPointerCapture) button.setPointerCapture(e.pointerId); });
  button.addEventListener("click", e => { if (e.detail === 0) { theme = theme === "dark" ? "light" : "dark"; } else { const rect = button.getBoundingClientRect(); theme = e.clientX < rect.left + rect.width / 2 ? "light" : "dark"; } update(); try { localStorage.setItem(key, theme); } catch (_) {} });
  update(); document.querySelector("header").append(button);
})();
;(() => { const p = new URLSearchParams(location.hash.slice(1)); if (!p.has("access_token") && !p.has("refresh_token") && !p.has("error_code")) return; history.replaceState(null, "", location.pathname + location.search); const message = document.querySelector("#loginForm .auth-message"); if (message) message.textContent = p.has("error_code") ? "Não foi possível confirmar o e-mail. Solicite o cadastro novamente." : p.get("type") === "signup" ? "E-mail confirmado. Entre para continuar." : ""; })();
