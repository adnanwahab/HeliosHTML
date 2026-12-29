const STEPS = {
  pensieve:{label:'01 / EVIDENCE',title:'Begin with a record.',description:'Digital Pensieve explores recording and reconstructing experiences so a claim can be revisited in context.',handoff:'A source-linked account, its date, context, and the limits of what it can establish.',name:'Digital Pensieve',url:'https://digital-pensieve.fly.dev/'},
  helios:{label:'02 / PUBLIC PROPOSAL',title:'Turn a concern into a question.',description:'Helios gives ideas a public form: clear proposals, creative demonstrations, and room to examine alternatives.',handoff:'A specific proposal, the problem it addresses, its sources, assumptions, and open questions.',name:'Helios',url:'https://helioshtml.com/'},
  civic:{label:'03 / DELIBERATION & REVIEW',title:'Make the disagreement useful.',description:'Civic Synthesis explores explicit participation, proposal revisions, objections, and human review. Advisory responses remain distinct from official decisions.',handoff:'The exact reviewed proposal version, unresolved objections, costs, authority, and assumptions to examine.',name:'Civic Synthesis',url:'https://civic-synthesis.fly.dev/'},
  happy:{label:'04 / INSPECTABLE SCENARIOS',title:'Explore what could be different.',description:'HappyBearLandia explores modeled cities, households, and possible futures. Supported interventions can be compared with a matched baseline.',handoff:'The model, version, seed, assumptions, observed scenario differences, and missing evidence—then revise the proposal.',name:'HappyBearLandia',url:'https://happybearlandia.fly.dev/'}
};
const EXHIBITS = {
  observatory:{title:'Planetary Consensus Observatory',status:'Illustrative electorate · local model',note:'Hypothetical approval and objection counts, proposal revisions, and speculative verification options. No live electorate or blockchain deployment.',file:'helios-planetary-consensus-observatory.html'},
  disagreement:{title:'Disagreement Observatory',status:'Fictional scenarios · conversation practice',note:'Authored debate scenarios and argument lenses. Typed interaction remains available; the original page also offers optional voice controls.',file:'disagreement-observatory.html'},
  latency:{title:'Global voting latency study',status:'Synthetic data · network design study',note:'Illustrative submission and confirmation charts. These values are not measured worldwide voting telemetry.',file:'global_voting_latency_d3.html'}
};
const $ = id => document.getElementById(id);
for (const button of document.querySelectorAll('[data-step]')) button.addEventListener('click',()=>{
  const step = STEPS[button.dataset.step];
  if(!step)return;
  for(const item of document.querySelectorAll('[data-step]'))item.setAttribute('aria-pressed',String(item===button));
  $('step-label').textContent=step.label; $('step-title').textContent=step.title; $('step-description').textContent=step.description; $('step-handoff').textContent=step.handoff; $('step-project-link').textContent='Explore '+step.name+' ↗'; $('step-project-link').href=step.url;
});
const dialog=$('exhibit-dialog'),frame=$('exhibit-frame');
for (const button of document.querySelectorAll('[data-exhibit]')) button.addEventListener('click',()=>{
  const exhibit=EXHIBITS[button.dataset.exhibit]; if(!exhibit)return;
  const url='https://digital-pensieve.fly.dev/visualizations/'+exhibit.file;
  $('exhibit-title').textContent=exhibit.title; $('exhibit-status').textContent=exhibit.status; $('exhibit-note').textContent=exhibit.note; $('exhibit-external').href=url; frame.title=exhibit.title+' · independent Digital Pensieve exhibit';
  frame.src=url; dialog.showModal();
});
$('close-exhibit').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
dialog.addEventListener('close',()=>frame.removeAttribute('src'));


// Fictional routing choices illustrate the proposed intermediary. No messages,
// identities, permissions, representatives, or messaging APIs are connected.
{
  const routes={
    now:{title:'Keep the conversation direct.',description:'Your example rule would bring this topic to you for review now. You decide whether and how to respond.'},
    digest:{title:'Make room for a later digest.',description:'Your example rule would group this nonurgent question into a later digest. You could change the timing, inspect the original, or return to direct review.'},
    representative:{title:'Work through someone you choose.',description:'Your example rule would route this topic through a chosen representative within a limited, revocable mandate. That route alone would not authorize a vote or consent on your behalf.'}
  };
  document.querySelectorAll('[data-communication-route]').forEach(button=>button.addEventListener('click',()=>{
    const selected=button.dataset.communicationRoute,route=routes[selected];if(!route)return;
    document.querySelectorAll('[data-communication-route]').forEach(choice=>choice.setAttribute('aria-pressed',String(choice.dataset.communicationRoute===selected)));
    document.querySelectorAll('[data-communication-path]').forEach(path=>path.dataset.active=String(path.dataset.communicationPath===selected));
    document.getElementById('communication-route-title').textContent=route.title;
    document.getElementById('communication-route-description').textContent=route.description;
    document.getElementById('communication-example-status').textContent='Example routing; nothing sent.';
    document.getElementById('communication-intermediary').dataset.exampleRoute=selected;
  }));
}
