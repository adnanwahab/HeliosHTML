import {childcareBudget,childcareDefaults} from './childcare-budget.js';
const $=id=>document.getElementById(id),money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:Number.isInteger(n)?0:2}).format(n),number=n=>new Intl.NumberFormat('en-US').format(n);
const inputs={hours:$('care-hours'),rate:$('care-rate'),subsidy:$('care-subsidy'),families:$('care-families')};
function render(){
 const data=Object.fromEntries(Object.entries(inputs).map(([key,input])=>[key,Number(input.value)])),m=childcareBudget({...data,utilization:100}),a=m.assumptions;
 // Household values remain meaningful even when the program has zero families.
 const family=a.hours*m.parentPerHour,publicPart=a.hours*m.governmentPerHour,caregiver=a.hours*a.rate;
 $('hours-value').textContent=number(a.hours);$('rate-value').textContent=money(a.rate);$('subsidy-value').textContent=a.subsidy+'%';$('families-value').textContent=number(a.families);
 $('family-monthly').textContent=money(family);$('family-line').textContent=money(family);$('family-hourly').textContent=money(m.parentPerHour)+' per hour after the contribution';$('public-monthly').textContent=money(publicPart);$('caregiver-monthly').textContent=money(caregiver);$('caregiver-rate').textContent='Full agreed pay: '+money(a.rate)+' per hour × '+a.hours+' hours.';$('family-saving').textContent='Illustrative annual family savings: '+money(m.savingsPerFamily)+'.';
 $('public-segment').style.width=a.subsidy+'%';$('family-segment').style.width=(100-a.subsidy)+'%';$('payment-bar').setAttribute('aria-label','Public contribution '+a.subsidy+'%; family payment '+(100-a.subsidy)+'%');
 $('program-assumptions').textContent=number(a.families)+' families × '+a.hours+' hours/month × '+money(a.rate)+'/hour × '+a.subsidy+'% × 12 months';$('annual-public-cost').textContent=money(m.annualPublicCost);
 document.body.dataset.babysittingReady='true';
}
Object.values(inputs).forEach(input=>input.addEventListener('input',render));$('reset-care').addEventListener('click',()=>{for(const[key,input]of Object.entries(inputs))input.value=childcareDefaults[key];render();});render();
