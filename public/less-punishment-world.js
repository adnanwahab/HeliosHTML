// An authored science-fiction exhibit. No data collection, prediction model,
// probability estimate, or real-person assessment is performed here.
const STAGES = {
  early:{kicker:'FIVE YEARS EARLIER',title:'An invitation, not a summons.',description:'Alex is stretched between work, rent, and caring for family. In this imagined future, the community asks what would help—without labeling Alex dangerous.',question:'“What would make this week easier?”',result:'Help is an invitation.',supported:'Alex can explore the selected offers before deciding what, if anything, to accept. In this authored scene, the conversation begins with what Alex wants.'},
  middle:{kicker:'TWO YEARS EARLIER',title:'Stay alongside. Leave room to choose.',description:'Time passes. In this version of the story, Alex can return to a trusted person, change the support plan, or decline an offer. A forecast never becomes a permanent label.',question:'“Does this still feel useful to you?”',result:'Support can change with a person.',supported:'The selected offers remain optional. Alex can revise the plan, ask a different person for help, or choose something else. This is a fictional possibility, not a measured outcome.'},
  today:{kicker:'TODAY / AN OPEN ENDING',title:'A conversation can have another ending.',description:'The imagined argument arrives. In this authored version, Alex pauses and asks for space. Everyone’s choices, rights, and responsibility still matter; no support option guarantees an outcome.',question:'“What do you need from this conversation?”',result:'The next moment stays open.',supported:'One possible ending: Alex asks someone trusted to help with the conversation. That scene is written for this exhibit; it is not a prediction or evidence that a treatment prevents misconduct.'}
};
const OFFER_NAMES={therapy:'Free therapy',housing:'Housing & food support',community:'Community connection',research:'Optional supervised research review'};
let stage='early';
const $=id=>document.getElementById(id);
function render(){
  const scene=STAGES[stage];
  document.body.dataset.stage=stage;
  document.querySelectorAll('button[data-stage]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.stage===stage)));
  document.querySelectorAll('[data-marker]').forEach(marker=>marker.classList.toggle('active',marker.dataset.marker===stage));
  for(const [id,key]of [['stage-kicker','kicker'],['stage-title','title'],['stage-description','description'],['stage-question','question'],['result-title','result']])$(id).textContent=scene[key];
  const selected=[...document.querySelectorAll('input[name="support"]:checked')].map(input=>input.value);
  $('scenario-status').textContent=selected.length?scene.supported:'No offers are selected in this version. The fictional situation remains unresolved. A useful next step would be to ask Alex what help they would want; no conclusion about guilt follows.';
  const offers=$('selected-offers');offers.replaceChildren();
  for(const key of selected){const label=document.createElement('span');label.textContent=OFFER_NAMES[key];offers.append(label);}
  $('care-path').dataset.empty=String(selected.length===0);
  $('research-note').hidden=!selected.includes('research');
}
document.querySelectorAll('button[data-stage]').forEach(button=>button.addEventListener('click',()=>{stage=button.dataset.stage;render();}));
document.querySelectorAll('input[name="support"]').forEach(input=>input.addEventListener('change',render));
render();
document.body.dataset.scenarioReady='ready';
