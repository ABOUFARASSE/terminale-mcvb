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
const savedWorkKey='d8missionPdf';
const missionExports=[
  ['le devis','Devis'],
  ['le contrat','Contrat_de_vente'],
  ['la facture','Facture'],
  ['la fiche de garantie','Fiche_de_garantie'],
  ['la simulation de paiement','Simulation_de_paiement'],
  ['la fiche de livraison','Fiche_de_livraison']
];
const missionExport=missionExports[id-1];
const downloadableMission=Boolean(missionExport);
let pdfTools;
function savedMissionWork(){
  try{return JSON.parse(sessionStorage.getItem(savedWorkKey)) || {};}catch{return {};}
}
function loadPdfScript(path){
  return new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src=base+'/'+path;
    script.onload=resolve;
    script.onerror=()=>{script.remove();reject(Error('Le téléchargement du PDF est momentanément indisponible. Réessayez.'));};
    document.head.append(script);
  });
}
async function downloadMissionWork(snapshot,lesson){
  if(!pdfTools)pdfTools=Promise.all([
    window.PDFLib?null:loadPdfScript('vendor/pdf-lib-1.17.1.min.js'),
    typeof buildMissionPdf==='function'?null:loadPdfScript('mission-pdf.js?v=2')
  ]).catch(error=>{pdfTools=null;throw error;});
  await pdfTools;
  const bytes=await buildMissionPdf(window.PDFLib,id,snapshot,lesson);
  const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
  const link=document.createElement('a');
  link.href=url;
  link.download='Mission_'+id+'_'+missionExport[1]+'.pdf';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function workspaceForm(blocks) {
  return '<form id="activity">'+blocks.map((block,i)=>'<fieldset><legend>'+ (i+1)+'. '+esc(block.title)+'</legend>'+
    (block.text?'<p>'+esc(block.text)+'</p>':'')+'<div class="work-grid">'+block.fields.map((label,j)=>
      '<div class="'+(block.long?.includes(j)?'wide':'')+'">'+field(label,'b'+i+'f'+j,{long:block.long?.includes(j),money:block.money||j<block.numeric})+'</div>').join('')+
    '</div></fieldset>').join('')+'<div class="work-actions"><button type="submit">Enregistrer mon travail</button>'+
    (downloadableMission?'<button type="button" class="secondary" id="download-work" disabled>'+('Télécharger '+missionExport[0]+' en PDF')+'</button>':'')+
    '</div>'+status+'</form>';
}
const notesKey = 'd8learning';
function missionNotes() {
  try {return JSON.parse(sessionStorage.getItem(notesKey)) || {};} catch {return {};}
}
function guidedForm(rows, saved) {
  const body=rows.map(([topic,source,question],i)=>'<tr><th scope="row">'+esc(topic)+'</th>'+
    '<td><p class="notes">'+esc(source)+'</p><label>'+esc(question)+
    '<textarea name="a'+i+'" required maxlength="700" rows="3">'+esc(saved?.[i])+'</textarea></label></td></tr>').join('');
  return '<form id="guide"><div class="table"><table class="guide"><thead><tr><th scope="col">Ce que vous devez vous approprier</th><th scope="col">Votre synthèse</th></tr></thead><tbody>'+body+'</tbody></table></div>'+
    '<button type="submit">Enregistrer ma synthèse</button>'+status+'</form>';
}
function dossierForm() {
  const notes=missionNotes();
  return '<section><h2>Construire ma synthèse du dossier</h2><p>Rédigez une méthode réutilisable pour traiter la commande d’un autre client professionnel, du devis à la livraison. Pour chaque étape, indiquez ce que vous faites, ce que vous vérifiez et ce que vous transmettez à l’étape suivante.</p><p>Vos synthèses de mission enregistrées dans cet onglet sont proposées ci-dessous. Si une note manque, appuyez-vous sur la fiche de la mission ou sur votre travail précédent.</p><form id="dossier-guide">'+
    missions.map((m,i)=>{
      const saved=notes[i+1];
      return '<fieldset><legend>'+ (i+1)+'. '+esc(m.title)+'</legend>'+
        (saved?'<details><summary>Relire ma synthèse de mission</summary>'+list(saved,'ol')+'</details>':
          '<p><a href="'+base+'/mission/'+(i+1)+(base?'/':'')+'">Revoir la synthèse de la mission '+(i+1)+'</a></p>')+
        field(m.transfer,'m'+(i+1),{long:true})+'</fieldset>';
    }).join('')+'<button type="submit">Enregistrer la synthèse du dossier</button>'+status+'</form></section>';
}
function renderDocuments(documents) {
  return documents.map(doc=>'<article class="mission-document"><h3>'+esc(doc.title)+'</h3>'+
    (doc.text?'<p>'+esc(doc.text)+'</p>':'')+(doc.table?table(doc.table):'')+
    (doc.links?'<ul class="notes">'+doc.links.map(([label,url])=>'<li><a href="'+esc(url)+'">'+esc(label)+'</a></li>').join('')+'</ul>':'')+'</article>').join('');
}
function contractAnnex(contract) {
  return '<section class="contract-annex" aria-labelledby="contract-annex-title">'+
    '<h2 id="contract-annex-title">Annexe 1 – '+esc(contract.title)+'</h2>'+
    '<div class="contract-text"><p><strong>'+esc(contract.heading)+'</strong></p>'+
    contract.paragraphs.map(paragraph=>'<p>'+esc(paragraph)+'</p>').join('')+'</div>'+
    '<p class="notes">Source : Nathan, dossier 8, p. 134.</p>'+
    '<a class="button secondary" href="'+base+'/media/Annexe_1_Contrat_de_vente_AER.pdf" download>Télécharger l’annexe en PDF</a></section>';
}
function renderFiches(fiches) {
  return fiches.map(fiche=>'<article class="mission-document"><h3>'+esc(fiche.title)+'</h3><dl class="learning-points">'+
    fiche.points.map(([label,text])=>'<dt>'+esc(label)+'</dt><dd>'+esc(text)+'</dd>').join('')+
    '</dl><details><summary>Application au cas IKEA</summary><p>'+esc(fiche.example)+'</p></details></article>').join('');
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
let depositsPaused=false;
function render() {
  nav.innerHTML=[['/','Accueil'],...missions.map((m,i)=>['/mission/'+(i+1),'Mission '+(i+1)+' · '+m.title]),['/corriges','Corrigés types'],['/synthese','Synthèse du dossier'],['/qcm-final','QCM final']].map(([url,label])=>'<a '+(url===pagePath?'aria-current="page" ':'')+'href="'+base+url+(base&&url!=='/'?'/':'')+'">'+esc(label)+'</a>').join('');
  if(pagePath==='/corriges'){correctionsPage();return;}
  if (teacher) { renderTeacher(); return; }
  let content = '';
  if (validMission) {
    const m=missions[id-1];
    content=hero('Mission '+id,m.title,m.context || m.scenario)+
      '<section><h2>Consigne de la mission</h2><p>'+esc(m.instruction)+'</p><h3>Objectifs et résultat attendu</h3>'+list(m.goals)+'<p class="expected">'+esc(m.workspace.expected)+'</p></section>'+
      '<section><h2>Documents de travail</h2><article class="mission-document"><h3>Données du cas</h3><p>'+esc(m.resources)+'</p>'+(m.table?table(m.table):'')+'<h3>'+esc(m.workspace.document)+'</h3><p>'+esc(m.workspace.reference)+'</p></article>'+
      renderDocuments(m.documents || [])+'</section>';
    if (id===2 && m.contract) content+=contractAnnex(m.contract);
    if (student) {
      content+='<section><h2>Espace de travail</h2><p>Complétez les trois parties et enregistrez votre travail en bas du formulaire.</p>'+workspaceForm(m.workspace.blocks)+'</section>'+
        '<section><h2>Synthèse individuelle guidée</h2><p>Reformulez les notions et les gestes professionnels que vous pourriez réutiliser dans une autre vente. Vos réponses alimenteront la synthèse du dossier.</p>'+guidedForm(m.learning,missionNotes()[id])+'</section>'+synthesisForm(id)+quizSection(5);
    }
  } else if (final) {
    content=hero('Dossier 8','QCM final','20 questions couvrent les six missions. Une seule réponse est attendue par question. Le corrigé commenté s’affiche après validation.')+(student?quizSection(20):'');
  } else if (overview) {
    content=hero('Dossier 8','Synthèse du dossier','Revoyez les documents, calculs et décisions du parcours avant de passer au QCM final.')+(student?dossierForm()+synthesisForm(0):'');
  } else {
    content=homeContent()+'<section><h2>Les six missions</h2><div class="grid">'+missions.map((m,i)=>'<a class="card" href="'+base+'/mission/'+(i+1)+(base?'/':'')+'"><strong>Mission '+(i+1)+'</strong><br>'+esc(m.title)+'</a>').join('')+'</div></section>';
  }
  main.innerHTML=(!validMission&&!final&&!overview ? content+studentHeader() : content.replace('</div>','</div>'+studentHeader()));
  if(depositsPaused){
    main.insertAdjacentHTML('afterbegin','<p class="pause-notice" role="status"><strong>Dépôts en pause.</strong> Le dossier et ses ressources restent consultables. Les rendus et les QCM seront de nouveau accessibles à la réouverture.</p>');
    main.querySelectorAll('#activity button[type=submit],#guide button[type=submit],#dossier-guide button[type=submit],#start-quiz').forEach(button=>{button.disabled=true;});
  }
  const login=document.querySelector('#login');
  if (login) formHandler(login,async data=>{
    student=await api('session', Object.fromEntries(data));
    sessionStorage.removeItem(notesKey);sessionStorage.removeItem(savedWorkKey);
    sessionStorage.setItem('d8identity',JSON.stringify(student));render();
  });
  const logout=document.querySelector('#logout');
  if (logout) logout.onclick=()=>{sessionStorage.removeItem('d8identity');sessionStorage.removeItem(notesKey);sessionStorage.removeItem(savedWorkKey);student=null;render();};
  const download=document.querySelector('#download-work');
  let savedWork=download?savedMissionWork()[id]:null;
  if(download){
    const activity=document.querySelector('#activity');
    download.disabled=!savedWork;
    if(savedWork)Object.entries(savedWork.values).forEach(([name,value])=>{
      const control=activity.elements.namedItem(name);
      if(control)control.value=value;
    });
    download.onclick=async()=>{
      download.disabled=true;
      const out=activity.querySelector('[role=status]');
      try{
        await downloadMissionWork(savedWork,missions[id-1]);
        out.className='ok';out.textContent='Téléchargement de la dernière remise enregistrée lancé.';
      }catch(error){out.className='error';out.textContent=error.message;}
      finally{download.disabled=false;}
    };
  }
  ['activity','guide'].forEach(kind=>{
    const form=document.getElementById(kind);
    if (form) formHandler(form,async(data,out)=>{
      const answers=kind==='activity' ? missions[id-1].workspace.blocks.map((block,i)=>
        block.fields.map((label,j)=>label+' : '+data.get('b'+i+'f'+j)).join('\n')) : [...data.values()];
      await api('answers',{...student,mission:id,kind,answers});
      if(kind==='guide'&&form.isConnected){
        sessionStorage.setItem(notesKey,JSON.stringify({...missionNotes(),[id]:answers}));
      }
      if(kind==='activity'&&download?.isConnected){
        savedWork={values:Object.fromEntries(data),student:{...student},savedAt:new Date().toISOString()};
        try{sessionStorage.setItem(savedWorkKey,JSON.stringify({...savedMissionWork(),[id]:savedWork}));}catch{}
        download.disabled=false;
      }
      out.className='ok';out.textContent=kind==='guide'?'Synthèse enregistrée et disponible dans la synthèse du dossier.':'Réponses enregistrées.';
    });
  });
  const dossierGuide=document.querySelector('#dossier-guide');
  if (dossierGuide) formHandler(dossierGuide,async(data,out)=>{
    await api('answers',{...student,mission:0,kind:'overview',answers:[...data.values()]});
    out.className='ok';out.textContent='Synthèse du dossier enregistrée.';
  });
  const synth=document.querySelector('#synthesis');
  if (synth) formHandler(synth,async(data,out)=>{
    const target=document.querySelector('#synthesis-result');
    target.replaceChildren();
    const {summary,fiches}=await api('summary',{mission:overview?0:id,code:data.get('code')});
    out.textContent='Synthèse déverrouillée.';
    target.innerHTML=(fiches?renderFiches(fiches):list(summary,'ol'))+'<button type="button" class="secondary" id="download-fiche">Télécharger la synthèse en PDF</button>';
    const button=document.querySelector('#download-fiche');
    button.onclick=async()=>{
      button.disabled=true;
      try{
        const mission=overview?0:id;
        const response=await fetch(apiOrigin+'/api/summary',{
          method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({mission,code:data.get('code'),format:'pdf'})
        });
        if(!response.ok||!response.headers.get('Content-Type')?.startsWith('application/pdf')) throw Error('PDF temporairement indisponible.');
        const url=URL.createObjectURL(await response.blob());
        const link=document.createElement('a');
        link.href=url;link.download=mission?'Synthese_Mission_'+mission+'_AER.pdf':'Synthese_Dossier_8_AER.pdf';
        link.click();
        setTimeout(()=>URL.revokeObjectURL(url),2000);
      }catch(error){out.textContent=error.message;}finally{button.disabled=false;}
    };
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
const teacherHeadings=['Date','Nom','Prénom','Mission','Type','Résultat','Réponses'];
function teacherRow(record) {
  const {submitted_at,surname,given_name,mission,kind,total,score,answers}=record;
  const types={activity:'Activités',guide:'Synthèse individuelle',overview:'Synthèse du dossier',quiz:'QCM'};
  return [new Date(submitted_at).toLocaleString('fr-FR'),surname,given_name,
    mission||(kind==='overview'?'Dossier':'Final'),types[kind]||kind,
    total?score+'/'+total:'',JSON.parse(answers).map(x=>typeof x==='string'?x:x.question+' — '+x.selected).join('\n')];
}
function exportTeacherCsv(rows,archived) {
  const quote=value=>{
    let text=String(value ?? '');
    if(/^[\s]*[=+@-]|^[\t\r\n]/.test(text))text="'"+text;
    return '"'+text.replaceAll('"','""')+'"';
  };
  const csv='\ufeff'+[teacherHeadings,...rows].map(row=>row.map(quote).join(';')).join('\r\n');
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');
  link.href=url;
  link.download=archived?'Dossier8_reponses_archivees.csv':'Dossier8_reponses.csv';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function teacherTable(records) {
  return '<div class="table"><table class="teacher-table"><thead><tr><th scope="col" class="teacher-check"><input id="select-all" type="checkbox" aria-label="Sélectionner toutes les remises affichées"></th>'+
    teacherHeadings.map(label=>'<th scope="col">'+label+'</th>').join('')+'</tr></thead><tbody>'+
    records.map((record,i)=>'<tr><td class="teacher-check"><input type="checkbox" name="remise" value="'+esc(record.id)+'" aria-label="Sélectionner la remise '+(i+1)+'"></td>'+
      teacherRow(record).map(value=>'<td>'+esc(value)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function submissionFilter(value) {
  const groups=[['Tous les rendus',[['','Toutes les activités'],['activity','Tous les travaux de mission'],['guide','Toutes les synthèses individuelles'],['quiz','Tous les QCM']]],...missions.map((m,i)=>{
    const number=i+1;
    return ['Mission '+number+' · '+m.title,[[':'+number,'Tous les rendus de la mission '+number],['activity:'+number,'Espace de travail · Mission '+number],['guide:'+number,'Synthèse individuelle · Mission '+number],['quiz:'+number,'QCM · Mission '+number]]];
  }),['Dossier',[['overview:0','Synthèse du dossier'],['quiz:0','QCM final']]]];
  return '<label for="submission-filter">Activité à récupérer</label><select id="submission-filter">'+groups.map(([group,options])=>
    '<optgroup label="'+esc(group)+'">'+options.map(([key,label])=>'<option value="'+key+'"'+(key===value?' selected':'')+'>'+esc(label)+'</option>').join('')+'</optgroup>').join('')+'</select>';
}
function matchesSubmission(row,filter) {
  const [kind,mission]=filter.split(':');
  return (!kind||row.kind===kind)&&(mission===undefined||Number(row.mission)===Number(mission));
}
function renderTeacher() {
  main.innerHTML=hero('Terminale MCV B · Dossier 8','Espace enseignant','Consultez et gérez les remises des élèves.')+
    '<section><form id="teacher"><label>Code enseignant<input type="password" name="code" required autocomplete="off" maxlength="80"></label><button type="submit">Afficher les réponses</button>'+status+'</form><div id="pause-controls"></div><div id="records"></div></section>';
  const form=document.querySelector('#teacher');
  const target=document.querySelector('#records');
  let records=[], archived=false, busy=false, filter='';
  const pauseControls=document.querySelector('#pause-controls');
  function showPauseControls(code,paused) {
    pauseControls.innerHTML='<div class="teacher-toolbar"><strong>Dépôts élèves '+(paused?'en pause':'ouverts')+'</strong> '+
      '<button type="button" class="secondary" id="toggle-deposits">'+(paused?'Réactiver les dépôts':'Mettre les dépôts en pause')+'</button></div><p role="status"></p>';
    const button=pauseControls.querySelector('button');
    button.onclick=async()=>{
      button.disabled=true;
      form.querySelector('button[type=submit]').disabled=true;
      try{
        const result=await api('teacher/submission-status',{code,paused:!paused});
        showPauseControls(code,result.paused);
        pauseControls.querySelector('button').focus();
      }catch(error){pauseControls.querySelector('[role=status]').textContent=error.message;}
      finally{button.disabled=false;form.querySelector('button[type=submit]').disabled=false;}
    };
  }

  async function load(code) {
    records=await api('teacher',{code,includeArchived:true});
  }
  function showRecords(code, message='') {
    const visible=records.filter(row=>Boolean(row.archived_at)===archived&&matchesSubmission(row,filter));
    const archiveCount=records.filter(row=>row.archived_at).length;
    const action=archived?'restore':'archive';
    target.innerHTML='<div class="teacher-filter">'+submissionFilter(filter)+'</div><div class="teacher-toolbar" aria-label="Vue des remises">'+
      '<button type="button" class="secondary" id="active-view" aria-pressed="'+!archived+'">Actives ('+(records.length-archiveCount)+')</button> '+
      '<button type="button" class="secondary" id="archive-view" aria-pressed="'+archived+'">Archivées ('+archiveCount+')</button></div>'+
      '<p class="teacher-actions"><button type="button" class="secondary" id="refresh-records">Actualiser les réponses</button> '+
      '<button type="button" id="csv"'+(visible.length?'':' disabled')+'>Télécharger le CSV</button> '+
      '<button type="button" id="pdf" class="secondary"'+(visible.length?'':' disabled')+'>Imprimer ou enregistrer en PDF</button></p>'+
      '<h2 class="results-heading">Réponses des élèves</h2><p class="results-count">'+visible.length+' remise(s) affichée(s)</p>'+
      '<div class="teacher-toolbar"><button type="button" id="change-state" disabled>'+(archived?'Restaurer la sélection':'Archiver la sélection')+'</button> '+
      '<button type="button" id="delete-records" class="danger" disabled>Supprimer la sélection</button> <span id="selected-count">0 sélectionnée</span></div>'+
      '<p role="status" id="management-status">'+esc(message)+'</p>'+
      (visible.length?teacherTable(visible):'<p>Aucune remise dans cette vue.</p>');
    if(filter) target.querySelector('.results-heading').textContent=target.querySelector('#submission-filter').selectedOptions[0].textContent;
    target.querySelector('#submission-filter').onchange=event=>{
      filter=event.target.value;showRecords(code);target.querySelector('#submission-filter').focus();
    };
    target.querySelector('#refresh-records').onclick=async event=>{
      const control=event.currentTarget;
      const feedback=target.querySelector('#management-status');
      const controls=[...target.querySelectorAll('button,input,select'),...form.querySelectorAll('button,input')];
      const states=controls.map(element=>element.disabled);
      controls.forEach(element=>{element.disabled=true;});
      try{await load(code);showRecords(code,'Réponses actualisées.');}
      catch(error){feedback.textContent=error.message;}
      finally{if(control.isConnected)controls.forEach((element,i)=>{element.disabled=states[i];});}
    };
    target.querySelector('#active-view').onclick=()=>{archived=false;showRecords(code);};
    target.querySelector('#archive-view').onclick=()=>{archived=true;showRecords(code);};
    target.querySelector('#csv').onclick=()=>exportTeacherCsv(visible.map(teacherRow),archived);
    target.querySelector('#pdf').onclick=()=>window.print();
    const checks=Array.from(target.querySelectorAll('input[name=remise]'));
    const selectAll=target.querySelector('#select-all');
    const change=target.querySelector('#change-state');
    const remove=target.querySelector('#delete-records');
    const selected=()=>checks.filter(box=>box.checked).map(box=>box.value);
    function refreshSelection(){
      const count=selected().length;
      change.disabled=remove.disabled=busy||!count;
      if(selectAll){
        selectAll.checked=count===checks.length;
        selectAll.indeterminate=count>0&&count<checks.length;
      }
      target.querySelector('#selected-count').textContent=count+(count===1?' sélectionnée':' sélectionnées');
    }
    if(selectAll) selectAll.onchange=()=>{
      checks.forEach(box=>{box.checked=selectAll.checked;});
      refreshSelection();
    };
    checks.forEach(box=>{box.onchange=refreshSelection;});
    change.onclick=()=>manage(action);
    remove.onclick=()=>manage('delete');
    async function manage(operation){
      const ids=selected();
      if(busy||!ids.length)return;
      if(operation==='delete'&&!window.confirm('Supprimer définitivement la sélection ('+ids.length+' remise(s)) ?'))return;
      busy=true;
      const feedback=target.querySelector('#management-status');
      const controls=[...target.querySelectorAll('button,input,select'),...form.querySelectorAll('button,input')];
      controls.forEach(control=>{control.disabled=true;});
      try{
        const {changed}=await api('teacher/manage',{code,action:operation,ids,
          ...(operation==='delete'?{confirmation:'delete'}:{})});
        await load(code);
        busy=false;
        showRecords(code,changed+' remise(s) '+({archive:'archivée(s)',restore:'restaurée(s)',delete:'supprimée(s)'})[operation]+'.');
      }catch(error){
        feedback.className='error';
        feedback.textContent=error.message;
      }finally{
        busy=false;
        controls.forEach(control=>{control.disabled=false;});
        if(change.isConnected)refreshSelection();
      }
    }
  }
  formHandler(form,async(data,out)=>{
    target.replaceChildren();
    pauseControls.replaceChildren();
    const code=data.get('code');
    await load(code);
    archived=false;
    filter='';
    out.textContent=records.length+' remise(s) chargée(s).';
    showRecords(code);
    try{const state=await api('submission-status');showPauseControls(code,state.paused);}
    catch(error){pauseControls.textContent=error.message;}
  });
}
function guideClient(m, number) {
  const payment = number === 5;
  m.context = payment
    ? 'Vous êtes en stage au service Ventes Business d’IKEA Mulhouse. M. Lémy doit régler une facture de 2 278,01 €. Il vous demande « Si je paie en plusieurs fois, combien vais-je verser à chaque fois ? Est-ce que cela me coûtera plus cher ? » Juliette vous confie la préparation de la réponse avant de valider le dossier.'
    : 'Au service Ventes Business d’IKEA Mulhouse, vous terminez l’entretien avec M. Lémy. Il peut recevoir sa commande jeudi 26 mars après-midi ou vendredi 27 mars au matin. Son associé pourrait le remplacer. Avant de promettre une heure de passage, vérifiez que le camion peut transporter sa commande et que le livreur peut ajouter un client à sa tournée.';
  m.instruction = payment
    ? 'Préparez une fiche de financement pour Juliette. Utilisez la fiche client pour vérifier la demande, puis le tableau « Deux solutions à comparer » pour remplir les cinq cases de calcul. Terminez par un conseil rédigé directement à M. Lémy et la liste des pièces à prévoir.'
    : 'Préparez une fiche de livraison. À partir du tableau « État du planning utile à la décision », justifiez votre choix pour Juliette. Expliquez ensuite comment réagir si un colis manque. Enfin, écrivez à M. Lémy pour confirmer la livraison.';
  m.resources = payment
    ? 'Fiche client de l’exercice • Facture au comptant 2 278,01 €. Encours affiché 0 € (somme restant à rembourser). La fiche ne précise pas si une facilité est encore active. Consultez la règle dans « Contrôler la demande » avant de répondre.'
    : 'Achat le 13 mars. Livraison au plus tard le 27 mars inclus. Les meubles occupent 25 mètres linéaires, c’est-à-dire 25 m de place dans le camion. Deux limites sont à respecter en même temps, 40 m par créneau et 3 clients par journée. Les deux lignes du jeudi concernent la même journée.';
  m.workspace.expected = 'À rendre dans « Espace de travail » après identification — '+(payment
    ? 'deux réponses courtes, cinq montants en euros, un conseil et une liste de justificatifs.'
    : 'deux calculs en mètres, un choix justifié, des consignes de réception et un message au client.')+' Cliquez sur « Enregistrer mon travail ». Vous pourrez ensuite télécharger votre fiche en PDF.';
  const hints = payment ? [
    'Lisez « Contrôler la demande ». Donnez un exemple de moyen de règlement, puis expliquez ce que change un paiement en plusieurs fois. Dans la deuxième case, écrivez la question à poser à M. Lémy avant de lui promettre un accord.',
    'Pour le paiement en 2 fois, divisez le total de la première ligne par 2. Gardez deux décimales sans arrondir vers le haut. Soustrayez ce premier versement du total pour obtenir le dernier. Pour le paiement en 10 fois, utilisez le total de la seconde ligne. Dernier versement = total − (9 × versement habituel). Frais = total en 10 fois − prix au comptant.',
    'Commencez par « Monsieur Lémy, si vous souhaitez…, je vous conseille… ». Comparez les deux totaux et le montant à verser chaque mois. Précisez la condition à vérifier. Retrouvez les cinq pièces dans la fiche de financement. Écrivez uniquement leurs noms, sans fournir de données personnelles.'
  ] : [
    'Pour chaque ligne du jeudi, écrivez 40 m − … m = … m avant de charger la commande. Reste-t-il au moins 25 m ? Pour chaque journée, ajoutez M. Lémy une seule fois au nombre de clients déjà prévus. Dans la troisième case, indiquez le jour et les heures retenus, puis expliquez pourquoi les deux autres possibilités ne conviennent pas.',
    'Indiquez qui peut remplacer M. Lémy et à quelle condition. Imaginez que seuls les colis 1, 3 et 4 sont arrivés. Que vérifiez-vous avant de signer ? Une réserve est une remarque écrite qui décrit précisément le problème. Complétez « Sur … colis attendus, … reçus. Il manque… ». Précisez où l’écrire et quel service prévenir.',
    'Commencez par « Bonjour Monsieur Lémy, nous vous confirmons… ». Annoncez le jour et les heures. Demandez confirmation de l’adresse et du nom de la personne présente, sans les inventer. Rappelez les contrôles avant signature, proposez de rester disponible, remerciez le client et signez au nom du service.'
  ];
  m.workspace.blocks.forEach((block,i)=>{block.text=hints[i];});
  if(payment) m.documents.splice(1,0,{
    title:'Exemple pour comprendre le dernier centime',
    text:'Pour une autre facture de 51,01 € en deux fois, la division donne 25,505 €. Le premier versement est de 25,50 €. Il reste 51,01 € − 25,50 € = 25,51 €. Vérifiez vos propres calculs en additionnant les versements. Vous devez retrouver exactement le total de chaque ligne.'
  });
}
function decodeBytes(str) {
  return Uint8Array.from(atob(str),ch=>ch.charCodeAt(0));
}
async function openPacket(key,packet) {
  const b=decodeBytes(packet);
  return crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},key,b.slice(12));
}
async function unlockPdfs(code,pack) {
  const raw=await crypto.subtle.importKey('raw',new TextEncoder().encode(code),'PBKDF2',false,['deriveKey']);
  const access=await crypto.subtle.deriveKey({name:'PBKDF2',salt:decodeBytes(pack.salt),iterations:1200000,hash:'SHA-256'},raw,{name:'AES-GCM',length:256},false,['decrypt']);
  let keys;
  for (const token of pack.tokens) {
    try { keys=JSON.parse(new TextDecoder().decode(await openPacket(access,token)));break; }
    catch(e){if(e.name!=='OperationError') throw e;}
  }
  if(!keys)return [];
  return Promise.all(Object.entries(keys).map(async ([num,value])=>{
    const key=await crypto.subtle.importKey('raw',decodeBytes(value),'AES-GCM',false,['decrypt']);
    return [num,await openPacket(key,pack.pdfs[num])];
  }));
}
function correctionsPage() {
  main.innerHTML=hero('Dossier 8 · Terminale MCV B','Corrigés types','Saisissez le code remis par votre enseignant pour afficher les PDF autorisés.')+
    '<section><h2>Accès aux corrigés</h2><form id="unlock" autocomplete="off"><label>Code à quatre caractères (lettres et chiffres)<input name="access" type="password" minlength="4" maxlength="4" autocomplete="off" required></label><button>Déverrouiller</button></form><p id="feedback" role="status"></p><div id="files"></div><button id="lock" class="secondary" hidden>Verrouiller</button></section>';
  const form=document.querySelector('#unlock'),field=form.elements.access,button=form.querySelector('button'),lock=document.querySelector('#lock'),feedback=document.querySelector('#feedback'),files=document.querySelector('#files');
  let urls=[],timer,version=0;
  function reset(){
    version++;clearTimeout(timer);urls.forEach(u=>URL.revokeObjectURL(u));urls=[];
    files.replaceChildren();feedback.textContent='';form.hidden=false;form.style.display='';field.value='';button.disabled=false;lock.hidden=true;
  }
  lock.onclick=()=>{reset();field.focus();};
  window.addEventListener('pagehide',reset);
  form.onsubmit=async event=>{
    event.preventDefault();
    if(button.disabled)return;
    const run=++version,code=field.value.trim().toUpperCase();field.value='';
    if(!/^[A-Z0-9]{4}$/.test(code)){feedback.textContent='Utilisez quatre lettres et chiffres sans espace.';return;}
    feedback.textContent='Vérification en cours…';button.disabled=true;
    try {
      const response=await fetch(base+'/corriges/documents.json');
      if(!response.ok)throw Error();
      const documents=await unlockPdfs(code,await response.json());
      if(run!==version)return;
      if(!documents.length){feedback.textContent='Code incorrect. Vérifiez le code de votre mission.';field.focus();return;}
      form.hidden=true;form.style.display='none';lock.hidden=false;
      feedback.textContent='Comparez votre réponse au corrigé, puis reprenez une étape qui vous a posé problème. Cet espace se verrouille après 10 minutes.';
      for(const [num,bytes] of documents){
        const article=document.createElement('article'),title=document.createElement('h3'),link=document.createElement('a');
        title.textContent='Mission '+num+' · '+missions[num-1].title;
        link.href=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));urls.push(link.href);
        link.download='Corrige_Mission_'+num+'.pdf';link.textContent='Télécharger le corrigé '+num+' (PDF, 2 pages)';
        article.className='mission-document';article.append(title,link);files.append(article);
      }
      timer=setTimeout(reset,600000);
    } catch(e){if(run===version)feedback.textContent='Chargement impossible. Actualisez la page et réessayez avec un navigateur récent.';}
    finally{if(run===version)button.disabled=false;}
  };
}

if(pagePath==='/corriges'){missions=[{"title":"Réaliser un devis"},{"title":"Établir le contrat de vente"},{"title":"Préparer la facturation"},{"title":"Informer sur les modalités de garantie"},{"title":"Proposer des facilités de paiement"},{"title":"Informer sur les modalités de livraison et prendre congé"}];render();}
else Promise.all([api('lessons'),teacher?null:api('submission-status').catch(()=>null)])
  .then(([lessons,state])=>{missions=lessons;if(id===5||id===6) guideClient(missions[id-1],id);depositsPaused=Boolean(state?.paused);render();})
  .catch(error=>{main.textContent=error.message;});
