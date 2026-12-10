const main = document.querySelector('#main');
const nav = document.querySelector('#nav');
const base = document.body.dataset.base || '';
const apiOrigin = document.body.dataset.apiOrigin || '';
const pagePath = (location.pathname.slice(base.length).replace(/\/$/,'') || '/');
const id = Number(pagePath.match(/^\/mission\/(\d)$/)?.[1]);
const teacher = pagePath === '/enseignant';
const final = pagePath === '/qcm-final';
const overview = pagePath === '/synthese';
const validMission = id >= 1 && id <= 6;
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function readSession() {
  try {return JSON.parse(sessionStorage.getItem('d8identity'));} catch {return null;}
}
let student = readSession(), missions = [];
async function api(path, body) {
  const response = await fetch(apiOrigin + '/api/' + path, body === undefined ? {} : {
    method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error || 'Action indisponible.');
  return result;
}
function table(rows) {
  return '<div class="table"><table><thead><tr>'+rows[0].map(x=>'<th scope="col">'+esc(x)+'</th>').join('')+
    '</tr></thead><tbody>'+rows.slice(1).map(row=>'<tr>'+row.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
const list = (items, tag='ul') => '<'+tag+'>'+items.map(x=>'<li>'+esc(x)+'</li>').join('')+'</'+tag+'>';
const hero = (label,title,description) => '<div class="hero"><p class="eyebrow">'+esc(label)+'</p><h1>'+esc(title)+'</h1><p>'+esc(description)+'</p></div>';
function formHandler(form, handler) {
  form.onsubmit = async event => {
    event.preventDefault();
    const out = form.querySelector('[role=status]'), button = form.querySelector('button[type=submit]');
    button.disabled = true;
    out.className=''; out.textContent='En cours…';
    try { await handler(new FormData(form), out); }
    catch (error) { out.className='error'; out.textContent=error.message; }
    finally {button.disabled=false;}
  };
}
const status = '<p role="status" aria-live="polite"></p>';
function answerForm(prompts, kind) {
  return '<form id="'+kind+'">'+prompts.map((prompt,i)=>'<label>'+prompt+'<textarea name="a'+i+'" required maxlength="2500"></textarea></label>').join('')+
    '<button type="submit">Enregistrer '+(kind==='guide'?'ma synthèse':'mes activités')+'</button>'+status+'</form>';
}
function studentHeader() {
  if (student) return '<div class="session"><span>Session élève · <strong>'+esc(student.given_name)+' '+esc(student.surname)+'</strong></span><button class="secondary" id="logout">Fermer la session</button></div>';
  return '<section><h2>Ouvrir une session élève</h2><p>Le nom et le prénom accompagnent uniquement les réponses envoyées à votre enseignant. Saisissez des données fictives dans les activités.</p><form id="login"><div class="grid"><label>Nom<input name="surname" autocomplete="family-name" required maxlength="70"></label><label>Prénom<input name="given_name" autocomplete="given-name" required maxlength="70"></label></div><button type="submit">Ouvrir ma session</button>'+status+'</form></section>';
}
function synthesisForm(mission) {
  return '<section><h2>'+(mission===0?'Synthèse du dossier':'Consulter la synthèse de la mission')+'</h2><form id="synthesis"><label>Code de synthèse<input name="code" required maxlength="4" minlength="4" autocomplete="off"></label><button type="submit">Afficher la synthèse</button>'+status+'</form><div id="synthesis-result"></div></section>';
}
function render() {
  nav.innerHTML=[['/','Accueil'],...missions.map((m,i)=>['/mission/'+(i+1),'Mission '+(i+1)+' · '+m.title]),['/synthese','Synthèse du dossier'],['/qcm-final','QCM final']].map(([url,label])=>'<a '+(url===pagePath?'aria-current="page" ':'')+'href="'+base+url+(base&&url!=='/'?'/':'')+'">'+esc(label)+'</a>').join('');
  if (teacher) { renderTeacher(); return; }
  let content = hero('Dossier 8 · Conseiller et vendre','Mettre en place les modalités de règlement et de livraison','Suivez une commande IKEA Business, du devis à la réception des colis.');
  if (validMission) {
    const m=missions[id-1];
    content=hero('Mission '+id+' · Manuel Nathan, p. '+m.pages,m.title,m.scenario)+
      '<section><h2>Objectifs</h2>'+list(m.goals)+'</section><section><h2>Documents de travail</h2><p>'+esc(m.resources)+'</p>'+(m.table?table(m.table):'')+
      (id===4?'<p><a href="https://www.service-public.gouv.fr/particuliers/vosdroits/F18954">Service Public · Les garanties du consommateur</a></p>':'')+'</section>';
    if (student) {
      content+='<section><h2>Activités</h2>'+answerForm(m.tasks.map((x,i)=>(i+1)+'. '+esc(x)),'activity')+'</section>'+
        '<section><h2>Synthèse individuelle guidée</h2><p>Utilisez les indices du tableau. Répondez en une ou deux phrases par ligne, puis enregistrez votre synthèse.</p>'+table([['Indice à utiliser','Question à traiter'],...m.guide])+answerForm(m.guide.map(([_,q],i)=>(i+1)+'. '+esc(q)),'guide')+'</section>'+synthesisForm(id)+quizSection(5);
    }
  } else if (final) {
    content=hero('Dossier 8','QCM final','20 questions couvrent les six missions. Une seule réponse est attendue par question. Le corrigé commenté s’affiche après validation.')+(student?quizSection(20):'');
  } else if (overview) {
    content=hero('Dossier 8','Synthèse du dossier','Revoyez les documents, calculs et décisions du parcours avant de passer au QCM final.')+(student?synthesisForm(0):'');
  } else {
    content+='<section><h2>Les six missions</h2><div class="grid">'+missions.map((m,i)=>'<a class="card" href="'+base+'/mission/'+(i+1)+(base?'/':'')+'"><strong>Mission '+(i+1)+'</strong><br>'+esc(m.title)+'</a>').join('')+'</div><p>Support pédagogique adapté du dossier 8 du manuel Nathan, p. 131–144. Les prix et conditions servent au scénario de classe.</p></section>';
  }
  main.innerHTML=studentHeader()+content;
  const login=document.querySelector('#login');
  if (login) formHandler(login,async data=>{
    student=await api('session', Object.fromEntries(data));
    sessionStorage.setItem('d8identity',JSON.stringify(student));render();
  });
  const logout=document.querySelector('#logout');
  if (logout) logout.onclick=()=>{sessionStorage.removeItem('d8identity');student=null;render();};
  ['activity','guide'].forEach(kind=>{
    const form=document.getElementById(kind);
    if (form) formHandler(form,async(data,out)=>{
      await api('answers',{...student,mission:id,kind,answers:[...data.values()]});
      out.className='ok';out.textContent='Réponses enregistrées.';
    });
  });
  const synth=document.querySelector('#synthesis');
  if (synth) formHandler(synth,async(data,out)=>{
    const target=document.querySelector('#synthesis-result');
    target.replaceChildren();
    const {summary}=await api('summary',{mission:overview?0:id,code:data.get('code')});
    out.textContent='Synthèse déverrouillée.';
    target.innerHTML=list(summary,'ol')+'<button type="button" class="secondary" id="print">Imprimer ou enregistrer en PDF</button>';
    document.querySelector('#print').onclick=()=>window.print();
  });
  const start=document.querySelector('#start-quiz');
  if (start) start.onclick=()=>startQuiz(final?0:id);
}
function quizSection(count) {
  return '<section><h2>QCM '+(count===20?'final':'de la mission')+'</h2><p>'+count+' questions, une seule réponse par question. Corrigé expliqué après validation.</p><button id="start-quiz">Commencer le QCM</button><div id="quiz"></div></section>';
}
async function startQuiz(mission) {
  const out=document.querySelector('#quiz');
  const start=document.querySelector('#start-quiz');
  start.disabled=true;
  try {
    const {questions,ticket}=await api('quiz/'+mission);
    if (!out.isConnected) return;
    out.innerHTML='<form>'+questions.map((q,i)=>'<fieldset><legend>'+ (i+1)+'. '+esc(q.question)+'</legend>'+
      q.choices.map((choice,j)=>'<label><input type="radio" name="q'+i+'" value="'+j+'" required>'+esc(choice)+'</label>').join('')+'</fieldset>').join('')+
      '<button type="submit">Valider et voir le corrigé</button>'+status+'</form><div id="correction"></div>';
    formHandler(out.querySelector('form'),async(data,statusNode)=>{
      const result=await api('grade',{...student,mission,ticket,choices:[...data.values()].map(Number)});
      statusNode.textContent='Tentative enregistrée. Résultat '+result.score+' / '+questions.length+'.';
      out.querySelectorAll('input').forEach(input=>input.disabled=true);
      out.querySelector('button').remove();
      document.querySelector('#correction').innerHTML='<div class="result"><h3>Corrigé</h3>'+list(result.feedback.map((f,i)=>questions[i].question+' — Votre réponse : '+f.selected+' · Réponse attendue : '+f.correct+' · '+f.explanation),'ol')+'</div>';
      start.textContent='Nouvelle tentative';start.disabled=false;
      statusNode.scrollIntoView({block:'center'});
    });
  } catch(error) {out.textContent=error.message;start.disabled=false;}
}
function renderTeacher() {
  main.innerHTML=hero('Terminale MCV B · Dossier 8','Espace enseignant','Consultez les activités, les synthèses individuelles et les résultats des QCM.')+
    '<section><form id="teacher"><label>Code enseignant<input type="password" name="code" required autocomplete="off" maxlength="80"></label><button type="submit">Afficher les réponses</button>'+status+'</form><div id="records"></div></section>';
  formHandler(document.querySelector('#teacher'),async(data,out)=>{
    const target=document.querySelector('#records');
    target.replaceChildren();
    const rows=(await api('teacher',{code:data.get('code')})).map(r=>[new Date(r.submitted_at).toLocaleString('fr-FR'),r.surname,r.given_name,r.mission||'Final',({activity:'Activités',guide:'Synthèse individuelle',quiz:'QCM'})[r.kind],r.total? r.score+'/'+r.total:'',JSON.parse(r.answers).map(x=>typeof x==='string'?x:x.question+' — '+x.selected).join('\n')]);
    out.textContent=rows.length+' remise(s).';
    const headings=['Date','Nom','Prénom','Mission','Type','Résultat','Réponses'];
    target.innerHTML='<p><button id="csv">Exporter en CSV</button> <button id="pdf" class="secondary">Imprimer ou enregistrer en PDF</button></p>'+table([headings,...rows]);
    target.querySelector('#pdf').onclick=()=>window.print();
    target.querySelector('#csv').onclick=()=>{
      const quote=x=>{let s=String(x);if(/^[\s]*[=+@-]|^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
      const url=URL.createObjectURL(new Blob(['\ufeff'+[headings,...rows].map(row=>row.map(quote).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
      const a=document.createElement('a');a.href=url;a.download='Dossier8_reponses.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
    };
  });
}
api('lessons').then(result=>{missions=result;render();}).catch(error=>{main.textContent=error.message;});
