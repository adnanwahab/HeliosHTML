export const BRAINDANCE_SCENE='https://digital-pensieve.fly.dev/braindance/webgpu-lab.html?scene=cp2077-yorinobu-suite';
export function legalLatencyModel(records=18){
  if(!Number.isInteger(records)||records<0||records>90)throw Error('Choose an illustrative records delay from 0 to 90 days.');
  const stages=[
    ['report','Report',2,'What starts this process, and which questions need attention?'],
    ['records','Records',records,'Which source records exist? What is missing, and how can access and provenance be checked?'],
    ['checking','Source checking',12,'How can authenticity, conflicting accounts, and reconstruction assumptions be examined?'],
    ['hearing','Hearing',28,'What opportunities would people have to respond, correct the record, and challenge interpretations?'],
    ['decision','Decision',6,'How would responsible people explain their findings, reasons, and remaining uncertainty?']
  ];let total=0;
  const phases=stages.map(([id,label,days,question])=>{const start=total;total+=days;return{id,label,days,start,end:total,question};});
  return {total,phases,synthetic:true,basis:'Illustrative sequential assumptions, not court statistics'};
}
function initLegalPages(){
  const $=id=>document.getElementById(id),mode=document.body.dataset.legalMode;
  if(mode==='braindance'){
    const frame=$('braindance-frame'),load=$('load-braindance'),unload=$('unload-braindance');
    load.addEventListener('click',()=>{frame.src=BRAINDANCE_SCENE;frame.hidden=false;$('scene-placeholder').hidden=true;load.hidden=true;unload.hidden=false;$('braindance-status').textContent='Scene requested from Digital Pensieve. If it cannot display here, open the same scene full screen.';});
    unload.addEventListener('click',()=>{frame.removeAttribute('src');frame.hidden=true;$('scene-placeholder').hidden=false;load.hidden=false;unload.hidden=true;$('braindance-status').textContent='Scene unloaded. The full-screen link remains available.';load.focus();});
  }else if(mode==='latency'){
    const input=$('records-delay'),rows=$('legal-process-rows');
    function render(){
      const model=legalLatencyModel(Number(input.value));rows.replaceChildren();
      $('legal-total').replaceChildren(document.createTextNode(model.total+' '));const unit=document.createElement('small');unit.textContent='days';$('legal-total').append(unit);
      $('records-days').textContent=input.value+' days';input.setAttribute('aria-valuetext',input.value+' assumed days');
      $('legal-model-status').textContent='Model total: '+model.total+' days. Records-search assumption: '+input.value+' days. All values are synthetic.';
      for(const phase of model.phases){
        const button=document.createElement('button');button.type='button';button.className='legal-phase';button.dataset.legalStage=phase.id;
        button.setAttribute('aria-label',phase.label+', '+phase.days+' assumed days. Select to explore the questions.');
        const label=document.createElement('span');label.className='legal-phase-label';const name=document.createElement('strong'),days=document.createElement('small');name.textContent=phase.label;days.textContent=phase.days+' assumed days';label.append(name,days);
        const track=document.createElement('span'),bar=document.createElement('span');track.className='legal-phase-track';bar.className='legal-phase-bar';bar.style.left=(100*phase.start/140)+'%';bar.style.width=(100*phase.days/140)+'%';bar.setAttribute('aria-hidden','true');track.append(bar);button.append(label,track);
        button.addEventListener('click',()=>{for(const other of rows.children)other.setAttribute('aria-pressed',String(other===button));$('legal-stage-note').textContent=phase.label+': '+phase.question;});button.setAttribute('aria-pressed','false');rows.append(button);
      }
    }
    input.addEventListener('input',render);render();
  }
  document.body.dataset.legalReady='true';
}
if(typeof document!=='undefined')initLegalPages();
