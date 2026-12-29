"use strict";
const $ = id => document.getElementById(id);
const urlId = value => {try{const u=new URL(value);let id=null;if(["youtube.com","www.youtube.com","m.youtube.com"].includes(u.hostname)){id=u.searchParams.get("v");if(!id&&u.pathname.startsWith("/shorts/"))id=u.pathname.split("/")[2]}else if(["youtu.be","www.youtu.be"].includes(u.hostname))id=u.pathname.slice(1).split("/")[0];return id&&/^[a-zA-Z0-9_-]{11}$/.test(id)?id:null}catch{return null}};
async function getItems(){const s=await chrome.storage.local.get("captured");return Array.isArray(s.captured)?s.captured:[]}
chrome.tabs.query({active:true,currentWindow:true}, tabs => {const tab=tabs[0];$("page").textContent=tab&&urlId(tab.url)?"Ready: "+(tab.title||tab.url):"Open an individual YouTube watch/Shorts page, then click Capture."});
$("capture").addEventListener("click",async()=>{
 const tabs=await chrome.tabs.query({active:true,currentWindow:true}),tab=tabs[0],id=tab&&urlId(tab.url);
 if(!id){$("status").textContent="Not a supported individual YouTube video URL.";return}
 const items=await getItems();items.unshift({id,title:(tab.title||"YouTube video").replace(/\s*-\s*YouTube$/i,""),url:"https://www.youtube.com/watch?v="+id,watchedAt:new Date().toISOString(),notes:$("notes").value.slice(0,8000),source:"explicit-extension-capture"});
 await chrome.storage.local.set({captured:items.slice(0,500)});$("status").textContent="Saved locally ("+Math.min(items.length,500)+" captures). Export JSON to transfer to Helios.";
});
$("export").addEventListener("click",async()=>{
 const items=await getItems();if(!items.length){$("status").textContent="No captures to export.";return}
 const blob=new Blob([JSON.stringify({source:"helios-yt-capture",version:1,items},null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="helios-youtube-captures.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
 $("status").textContent="Exported "+items.length+" captures. Import JSON in Discovery Studio."
});
$("clear").addEventListener("click",async()=>{if(confirm("Delete all video captures stored in this extension?")){await chrome.storage.local.remove("captured");$("status").textContent="Captures cleared."}});
