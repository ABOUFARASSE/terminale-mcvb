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
function field(label,name,{long=false,money=false}={}) {
  const hint=money?' <span class="unit">Montant en euros</span>':'';
  return '<label>'+esc(label)+hint+(long
    ? '<textarea name="'+name+'" required maxlength="700" rows="3"></textarea>'
    : '<input name="'+name+'" required maxlength="200"'+(money?' inputmode="decimal" pattern="[0-9]+([,.][0-9]{1,2})?" placeholder="0,00"':'')+'>')+'</label>';
}
function workspaceForm(blocks) {
  return '<form id="activity">'+blocks.map((block,i)=>'<fieldset><legend>'+ (i+1)+'. '+esc(block.title)+'</legend>'+
    (block.text?'<p>'+esc(block.text)+'</p>':'')+'<div class="work-grid">'+block.fields.map((label,j)=>
      '<div class="'+(block.long?.includes(j)?'wide':'')+'">'+field(label,'b'+i+'f'+j,{long:block.long?.includes(j),money:block.money||j<block.numeric})+'</div>').join('')+
    '</div></fieldset>').join('')+'<button type="submit">Enregistrer mon travail</button>'+status+'</form>';
}
function guidedForm(rows) {
  const body=rows.map(([cue,question],i)=>'<tr><th scope="row">'+esc(cue)+'</th><td>'+field(question,'a'+i,{long:true})+'</td></tr>').join('');
  return '<form id="guide"><div class="table"><table class="guide"><thead><tr><th scope="col">Indice à utiliser</th><th scope="col">Votre réponse</th></tr></thead><tbody>'+body+'</tbody></table></div>'+
    '<button type="submit">Enregistrer ma synthèse</button>'+status+'</form>';
}
function homeContent() {
  const lead=hero('Dossier 8 · Conseiller et vendre','Mettre en place les modalités de règlement et de livraison',
    'Votre période de formation en milieu professionnel au magasin IKEA de Mulhouse (Haut-Rhin).');
  const picture='<figure class="store"><img src="https://www.eiffage.com/files/live/sites/eiffagev2/files/Actualites/ikea-mulhouse-inauguration_1.jpg" alt="Façade bleue et jaune du magasin IKEA près de Mulhouse" width="1000" height="560"><figcaption>Magasin IKEA de l’agglomération de Mulhouse · <a href="https://www.eiffage.com/medias/actualites/un-nouvel-ikea-a-mulhouse-signe-eiffage-construction">Source de la photographie : Eiffage</a></figcaption></figure>';
  const context='<section><h2>Contexte professionnel</h2><p>Vous êtes en stage au magasin IKEA de Mulhouse (68). L’enseigne commercialise du mobilier et des articles de décoration pour la maison. Le magasin propose aussi des services à ses clients. Dans ce scénario, il vient de lancer la livraison à domicile pour sa clientèle professionnelle.</p><p>Juliette Marose vous confie le suivi d’une commande. Vous en découvrez les étapes, de la préparation du devis jusqu’à la remise des articles au client.</p><p>Toutes les données utiles sont intégrées aux missions. Ouvrez votre session avec votre nom et votre prénom, complétez le document de travail de chaque mission, puis enregistrez votre synthèse individuelle et faites le QCM.</p></section>';
  const skills='<section><h2>Compétences travaillées</h2><p>Bac professionnel Métiers du commerce et de la vente · Bloc 1 « Conseiller et vendre ».</p>'+
    table([['Compétence','Résultat attendu dans le dossier'],['Formaliser l’accord du client','Le devis et le contrat précisent les engagements de chaque partie.'],['Mettre en place le règlement et la livraison','Le règlement est sécurisé. Le mode, le délai et les responsabilités de livraison sont précisés.'],['Rassurer le client sur son choix','Les conditions de garantie sont expliquées au client.'],['Prendre congé','Le client reçoit une confirmation des modalités convenues et sait à qui s’adresser.']])+
    '<p class="notes"><a href="https://eduscol.education.fr/referentiels-professionnels/BacPro_MetCoVe/Annexes_BacPro_MetCoVe.pdf#page=22">Consulter le référentiel national (Éduscol)</a></p></section>';
  return lead+picture+context+skills;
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
  let content = '';
  if (validMission) {
    const m=missions[id-1];
    content=hero('Mission '+id,m.title,m.scenario)+
      '<section><h2>Objectifs et résultat attendu</h2>'+list(m.goals)+'<p class="expected">'+esc(m.workspace.expected)+'</p></section><section><h2>Documents de travail</h2><p>'+esc(m.resources)+'</p>'+(m.table?table(m.table):'')+'<h3>'+esc(m.workspace.document)+'</h3><p>'+esc(m.workspace.reference)+'</p>'+
      (id===4?'<p><a href="https://www.service-public.gouv.fr/particuliers/vosdroits/F18954">Service Public · Les garanties du consommateur</a></p>':'')+'</section>';
    if (student) {
      content+='<section><h2>Espace de travail</h2><p>Complétez les trois parties et enregistrez votre travail en bas du formulaire.</p>'+workspaceForm(m.workspace.blocks)+'</section>'+
        '<section><h2>Synthèse individuelle guidée</h2><p>Utilisez les indices du tableau et répondez en une ou deux phrases par ligne.</p>'+guidedForm(m.guide)+'</section>'+synthesisForm(id)+quizSection(5);
    }
  } else if (final) {
    content=hero('Dossier 8','QCM final','20 questions couvrent les six missions. Une seule réponse est attendue par question. Le corrigé commenté s’affiche après validation.')+(student?quizSection(20):'');
  } else if (overview) {
    content=hero('Dossier 8','Synthèse du dossier','Revoyez les documents, calculs et décisions du parcours avant de passer au QCM final.')+(student?synthesisForm(0):'');
  } else {
    content=homeContent()+'<section><h2>Les six missions</h2><div class="grid">'+missions.map((m,i)=>'<a class="card" href="'+base+'/mission/'+(i+1)+(base?'/':'')+'"><strong>Mission '+(i+1)+'</strong><br>'+esc(m.title)+'</a>').join('')+'</div></section>';
  }
  main.innerHTML=(!validMission&&!final&&!overview ? content+studentHeader() : content.replace('</div>','</div>'+studentHeader()));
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
      const answers=kind==='activity' ? missions[id-1].workspace.blocks.map((block,i)=>
        block.fields.map((label,j)=>label+' : '+data.get('b'+i+'f'+j)).join('\n')) : [...data.values()];
      await api('answers',{...student,mission:id,kind,answers});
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
    out.innerHTML='<form>'+questions.map((q,i)=>'<fieldset class="question"><legend>Question '+(i+1)+' sur '+questions.length+'</legend><p class="question-context">'+esc(q.context)+'</p><p class="question-stem">'+esc(q.question)+'</p>'+
      q.choices.map((choice,j)=>'<label class="choice"><input type="radio" name="q'+i+'" value="'+j+'" required><span>'+esc(choice)+'</span></label>').join('')+'</fieldset>').join('')+
      '<button type="submit">Valider et voir le corrigé</button>'+status+'</form><div id="correction"></div>';
    formHandler(out.querySelector('form'),async(data,statusNode)=>{
      const result=await api('grade',{...student,mission,ticket,choices:[...data.values()].map(Number)});
      statusNode.textContent='Tentative enregistrée. Résultat '+result.score+' / '+questions.length+'.';
      out.querySelectorAll('input').forEach(input=>input.disabled=true);
      out.querySelector('button').remove();
      document.querySelector('#correction').innerHTML='<div class="result"><h3>Corrigé · '+result.score+' / '+questions.length+'</h3><ol>'+result.feedback.map((f,i)=>
        '<li><strong>'+esc(questions[i].question)+'</strong><p>Votre réponse : '+esc(f.selected)+'<br>Réponse attendue : '+esc(f.correct)+'<br>'+esc(f.explanation)+'</p></li>').join('')+'</ol></div>';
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
