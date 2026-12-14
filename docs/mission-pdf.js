/* Génération locale du PDF à partir de la dernière remise enregistrée. */
async function buildMissionPdf(PDFLib, mission, snapshot, lesson) {
  const {PDFDocument,StandardFonts,rgb}=PDFLib;
  const pdf=await PDFDocument.create();
  // Source : https://www.ikea.com/global/assets/logos/brand/ikea.svg
  const logo=await pdf.embedPng('data:image/png;base64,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');
  const regular=await pdf.embedFont(StandardFonts.Helvetica);
  const bold=await pdf.embedFont(StandardFonts.HelveticaBold);
  const titles=['Devis de vente','Projet de contrat de vente','Facture de vente',
    'Fiche de suivi de garantie','Simulation de paiement','Fiche de livraison'];
  const title=titles[mission-1];
  pdf.setTitle(title+' – Dossier 8');
  const width=595.28,height=841.89,margin=48,usable=width-2*margin;
  const ink=rgb(.13,.13,.13),grey=rgb(.87,.87,.87);
  const blue=rgb(0,.27,.51), pale=rgb(.93,.96,.98);
  let page,y;
  const fontContext=()=>document.createElement('canvas').getContext('2d');
  function textWidth(value,font,size){
    try{return font.widthOfTextAtSize(value,size);}
    catch{
      const ctx=fontContext();
      ctx.font=(font===bold?'bold ':'')+size+'px Georgia, serif';
      return ctx.measureText(value).width;
    }
  }
  async function draw(value,x,baseline,font=regular,size=11){
    try{page.drawText(value,{x,y:baseline,size,font,color:ink});}
    catch(error){
      if(!/cannot encode/i.test(error.message))throw error;
      const ctx=fontContext();
      const w=Math.ceil(textWidth(value,font,size)+3),h=Math.ceil(size*2);
      ctx.canvas.width=w*3;
      ctx.canvas.height=h*3;
      ctx.scale(3,3);
      ctx.fillStyle='#212121';
      ctx.font=(font===bold?'bold ':'')+size+'px Georgia, serif';
      ctx.fillText(value,0,size*1.35);
      const image=await pdf.embedPng(ctx.canvas.toDataURL('image/png'));
      page.drawImage(image,{x,y:baseline-(h-size*1.35),width:w,height:h});
    }
  }
  async function addPage(){
    page=pdf.addPage([width,height]);
    page.drawImage(logo,{x:margin,y:height-50,width:59,height:24});
    await draw('IKEA MULHOUSE  |  VENTES BUSINESS',margin+69,height-41,bold,10);
    const right='DOSSIER 8  /  MISSION '+mission;
    await draw(right,width-margin-textWidth(right,regular,10),height-41,regular,10);
    page.drawLine({start:{x:margin,y:height-58},end:{x:width-margin,y:height-58},thickness:2,color:blue});
    await draw('SIMULATION PÉDAGOGIQUE · TERMINALE MCV B',margin,29,bold,8);
    await draw(String(pdf.getPageCount()),width-margin-7,29,regular,10);
    y=height-82;
  }
  function wrap(value,font,size,available){
    const lines=[];
    for(const paragraph of String(value).replace(/[\r\u0000-\u0009\u000b-\u001f]/g,' ').split('\n')){
      let line='';
      for(const word of paragraph.trim().split(/\s+/u)){
        const candidate=line?line+' '+word:word;
        if(textWidth(candidate,font,size)<=available){line=candidate;continue;}
        if(line) lines.push(line);
        line='';
        for(const letter of word){
          if(line&&textWidth(line+letter,font,size)>available){lines.push(line);line='';}
          line+=letter;
        }
      }
      lines.push(line);
    }
    return lines;
  }
  async function paragraph(value,{font=regular,size=11,gap=7}={}){
    for(const line of wrap(value,font,size,usable)){
      if(y<55)await addPage();
      if(line) await draw(line,margin,y,font,size);
      y-=size*1.35;
    }
    y-=gap;
  }
  async function field(label,value){
    if(y<86)await addPage();
    await paragraph(label,{font:bold,gap:0});
    await paragraph(value);
  }
  async function section(label){
    if(y<95)await addPage();
    page.drawRectangle({x:margin,y:y-6,width:usable,height:21,color:pale});
    await draw(label,margin+8,y,bold,11);
    y-=24;
  }
  async function fields(block,indices){
    const labels=lesson.workspace.blocks[block].fields;
    for(const i of indices)await field(labels[i],get(block,i));
  }
  async function amounts(rows){
    for(const [label,value] of rows){
      const size=10, left=wrap(label,regular,size,usable-152);
      const right=wrap(amount(value),bold,size,130);
      const rowHeight=Math.max(left.length,right.length)*14+8;
      if(y-rowHeight<45)await addPage();
      for(const [index,line] of left.entries())await draw(line,margin+8,y-index*14,regular,size);
      for(const [index,line] of right.entries()){
        await draw(line,width-margin-8-textWidth(line,bold,size),y-index*14,bold,size);
      }
      y-=rowHeight;
      page.drawLine({start:{x:margin,y:y+8},end:{x:width-margin,y:y+8},thickness:.4,color:grey});
    }
    y-=9;
  }
  const get=(i,j)=>snapshot.values['b'+i+'f'+j] || '';
  const amount=value=>{
    const normalized=String(value).trim().replace(',','.');
    if(!/^\d{1,12}(?:\.\d{1,2})?$/.test(normalized))return String(value);
    return new Intl.NumberFormat('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2})
      .format(Number(normalized)).replace(/[\u202f\u00a0]/g,' ')+' €';
  };
  await addPage();
  await paragraph(title,{font:bold,size:23,gap:6});
  await paragraph(snapshot.student.given_name+' '+snapshot.student.surname,{font:bold,size:12,gap:2});
  const submitted=new Date(snapshot.savedAt);
  await paragraph('Travail enregistré le '+submitted.toLocaleDateString('fr-FR')+' à '+submitted.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}),{size:10,gap:14});
  if(mission>=3)await paragraph('Destinataire du cas : Maxime Lémy · Compte Business 256034807',{size:10,gap:12});
  if(mission===1){
    await section('Émetteur, destinataire et validité');
    for(let i=0;i<3;i++)await field(lesson.workspace.blocks[0].fields[i],get(0,i));
    if(y<240)await addPage();
    await section('Détail du mobilier et calculs hors taxes');
    const right=width-margin;
    page.drawRectangle({x:margin,y:y-6,width:usable,height:20,color:grey});
    await draw('Référence et variante',margin+5,y,bold,10);
    await draw('Quantité × prix unitaire HT',margin+249,y,bold,10);
    const heading='Montant saisi';
    await draw(heading,right-5-textWidth(heading,bold,10),y,bold,10);
    y-=24;
    for(const [index,[name,quantity,unitPrice]] of lesson.table.slice(1).entries()){
      const formula=quantity+' × '+unitPrice.split(' (')[0];
      const lines=wrap(name,regular,10.5,235);
      const resultLines=wrap(amount(get(1,index)),regular,10.5,100);
      const rowHeight=Math.max(lines.length,resultLines.length)*14+7;
      if(y-rowHeight<45)await addPage();
      for(const [i,line] of lines.entries())await draw(line,margin+5,y-i*14,regular,10.5);
      await draw(formula,margin+249,y,regular,10.5);
      for(const [i,line] of resultLines.entries())await draw(line,right-5-textWidth(line,regular,10.5),y-i*14,regular,10.5);
      y-=rowHeight;
      page.drawLine({start:{x:margin,y:y+8},end:{x:right,y:y+8},thickness:.35,color:grey});
    }
    y-=7;
    await section('Récapitulatif hors taxes');
    await amounts([
      ['Total brut HT · somme des six lignes',get(2,0)],
      ['Remise · total brut HT × 15 %, arrondie au centime',get(2,1)],
      ['Total net HT · total brut HT moins la remise',get(2,2)]
    ]);
    await field('Message au client',get(2,3));
  } else if(mission===2){
    await section('Identification des parties');
    await field('Vendeur',get(0,0));
    await field('Acheteur',get(0,1));
    await field('Preuve de l’accord et date',get(0,2));
    await section('Clauses du contrat');
    await field('Marchandises et quantités',get(1,0));
    await field('Prix net HT du mobilier',get(1,1));
    await field('Engagement de livraison du vendeur',get(1,2));
    await field('Clause de règlement',get(2,0));
    await section('Notes de validation du projet');
    await field('Conditions de validité',get(0,3));
    await field('Conservation d’un exemplaire par partie',get(2,1));
  } else if(mission===3){
    await section('Récapitulatif de facturation');
    await amounts([
      ['Net commercial HT',get(1,0)],['Port HT',get(1,1)],
      ['Base imposable HT · net commercial + port',get(1,2)],
      ['TVA · base imposable × taux de TVA',get(1,3)],
      ['Total TTC · base imposable + TVA',get(1,4)]
    ]);
    await section('Conditions de règlement');
    await fields(2,[0,1,2]);
    await section('Contrôles préalables à l’émission');
    await fields(0,[0,1]);
  } else if(mission===4){
    await section('Produits et couverture');
    await fields(0,[0,1,2]);
    await section('Pièces et constat du défaut');
    await fields(1,[0,1]);
    await section('Information au client');
    await fields(2,[1,0]);
  } else if(mission===5){
    await section('Simulation en deux échéances');
    await amounts([['Première échéance',get(1,0)],['Dernière échéance',get(1,1)]]);
    await section('Simulation en dix échéances');
    await amounts([
      ['Chacune des neuf premières échéances',get(1,2)],
      ['Dernière échéance',get(1,3)],['Coût des frais',get(1,4)]
    ]);
    await section('Conseil et pièces du dossier');
    await fields(2,[0,1]);
    await fields(0,[0,1]);
  } else if(mission===6){
    await section('Planning et créneau retenu');
    await fields(0,[0,1,2]);
    await section('Consignes de réception');
    await fields(1,[0,1]);
    await section('Confirmation à adresser au client');
    await field('Message de confirmation',get(2,0));
  }
  return pdf.save();
}
if(typeof module!=='undefined')module.exports={buildMissionPdf};
