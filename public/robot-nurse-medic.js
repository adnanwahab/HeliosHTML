// Placement concepts only: no patient inputs, telemetry, booking, or clinical API.
const PLACEMENTS={
 apartment:{kicker:'APARTMENT BUILDING / CONCEPT 01',title:'A welcome point on the way home.',description:'Imagine a staffed lobby with a clearly marked support station. Residents could ask for a supply delivery, choose a check-in, or request a conversation with the care team.',notes:['Step-free approach and room for mobility aids','Secure supply storage and a maintained dock','A human contact for every request'],diagramTitle:'Apartment lobby support-station concept',diagramDescription:'An original diagram of apartments above a shared lobby. A robot support station connects supply storage, a welcome area and a human care-team link.'},
 hub:{kicker:'HUB AREA / CONCEPT 02',title:'A shared place to ask for support.',description:'Imagine a community hub with local staff, a familiar welcome area, and a robot support station. People could collect staff-selected supplies or ask to connect with the care team.',notes:['A visible welcome point with a non-digital alternative','Private space for a conversation with qualified staff','Local partners responsible for maintenance and support'],diagramTitle:'Community hub support-station concept',diagramDescription:'An original diagram of a shared community building. Its welcome point connects a robot support station, sealed supply storage and a human care-team link.'},
 other:{kicker:'OTHER ACCESSIBLE VENUES / CONCEPT 03',title:'Adapt the station to the community.',description:'A library, shared campus, or another locally chosen venue could be explored. Start with the people who use the place, then evaluate access, staffing, privacy, and the tasks a support robot could safely perform.',notes:['A setting chosen with the community, not assumed for it','Accessible routes, controls, and human assistance','Site-specific testing and review before any real deployment'],diagramTitle:'Locally designed accessible-venue concept',diagramDescription:'An original diagram of a flexible community venue. The illustration connects a support station, sealed supplies and qualified human care without representing an existing installation.'}
};
const $=id=>document.getElementById(id);
function showPlacement(name){
 const placement=PLACEMENTS[name];if(!placement)return;
 document.body.dataset.placement=name;
 document.querySelectorAll('button[data-placement]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.placement===name)));
 for(const [id,key]of [['placement-kicker','kicker'],['placement-title','title'],['placement-description','description'],['plan-title','diagramTitle'],['plan-description','diagramDescription']])$(id).textContent=placement[key];
 const notes=$('placement-notes');notes.replaceChildren();
 for(const text of placement.notes){const item=document.createElement('li');item.textContent=text;notes.append(item);}
 document.querySelectorAll('[data-plan]').forEach(plan=>{if(plan.dataset.plan===name)plan.removeAttribute('hidden');else plan.setAttribute('hidden','');});
}
document.querySelectorAll('button[data-placement]').forEach(button=>button.addEventListener('click',()=>showPlacement(button.dataset.placement)));
showPlacement('apartment');
document.body.dataset.placementReady='ready';
