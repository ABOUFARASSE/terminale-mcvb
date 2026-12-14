/* Génération locale du PDF à partir de la dernière remise enregistrée. */
async function buildMissionPdf(PDFLib, mission, snapshot, lesson) {
  const {PDFDocument,StandardFonts,rgb}=PDFLib;
  const pdf=await PDFDocument.create();
  const regular=await pdf.embedFont(StandardFonts.TimesRoman);
  const bold=await pdf.embedFont(StandardFonts.TimesRomanBold);
  const title=mission===1?'Devis de vente':'Contrat de vente';
  pdf.setTitle(title+' – Dossier 8');
  const width=595.28,height=841.89,margin=48,usable=width-2*margin;
  const ink=rgb(.13,.13,.13),grey=rgb(.87,.87,.87);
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
    await draw('Dossier 8 · IKEA Mulhouse',margin,height-34,regular,10);
    const right='Terminale MCV B';
    await draw(right,width-margin-textWidth(right,regular,10),height-34,regular,10);
    page.drawLine({start:{x:margin,y:height-41},end:{x:width-margin,y:height-41},thickness:.6,color:ink});
    await draw(String(pdf.getPageCount()),width-margin-7,29,regular,10);
    y=height-67;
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
  if(mission===1){
    for(let i=0;i<3;i++)await field(lesson.workspace.blocks[0].fields[i],get(0,i));
    if(y<240)await addPage();
    await paragraph('Lignes du devis et calculs HT',{font:bold,size:13,gap:8});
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
    await field('Total brut HT · somme des six montants saisis',amount(get(2,0)));
    await field('Remise · total brut HT × 15 %, arrondi au centime',amount(get(2,1)));
    await field('Total net HT · total brut HT moins la remise',amount(get(2,2)));
    await field('Message au client',get(2,3));
  } else {
    await paragraph('Identification des parties',{font:bold,size:14});
    await field('Vendeur',get(0,0));
    await field('Acheteur',get(0,1));
    await field('Preuve de l’accord et date',get(0,2));
    await paragraph('Clauses du contrat',{font:bold,size:14});
    await field('Marchandises et quantités',get(1,0));
    await field('Prix net HT du mobilier',get(1,1));
    await field('Engagement de livraison du vendeur',get(1,2));
    await field('Clause de règlement',get(2,0));
    await paragraph('Justifications',{font:bold,size:14});
    await field('Conditions de validité',get(0,3));
    await field('Conservation d’un exemplaire par partie',get(2,1));
  }
  return pdf.save();
}
if(typeof module!=='undefined')module.exports={buildMissionPdf};
