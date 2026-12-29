const icons={
cube:'M12 2 3 7v10l9 5 9-5V7z M3 7l9 5 9-5 M12 12v10',
external:'M14 4h6v6 M20 4 10 14 M10 5H5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-5',
keyboard:'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2 M6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 15h8',
download:'M12 2v13m-5-5 5 5 5-5M4 15v5h16v-5',upload:'M12 16V3M7 8l5-5 5 5M4 15v5h16v-5',
code:'m7 6-6 6 6 6m10-12 6 6-6 6m-3-15-4 18',
scan:'M3 9V5a2 2 0 0 1 2-2h4m6 0h4a2 2 0 0 1 2 2v4m0 6v4a2 2 0 0 1-2 2h-4m-6 0H5a2 2 0 0 1-2-2v-4M6 12h12m-6-5v10',
chevron:'m6 9 6 6 6-6',top:'M3 12 12 6l9 6-9 6zM3 16l9 6 9-6M12 2v4',
focus:'M3 8V4a1 1 0 0 1 1-1h4m8 0h4a1 1 0 0 1 1 1v4m0 8v4a1 1 0 0 1-1 1h-4m-8 0H4a1 1 0 0 1-1-1v-4M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',cursor:'M4 3 21 11l-7 2 4 7-3 1.5-4-7L6 20Z',
cuboid:'M12 2 3 7v10l9 5 4-2 M3 7l9 5 9-5L12 2M12 12v10M21 7v5M19 14v7m-3.5-3.5h7',
hand:'M8 12V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7a7 7 0 0 1-7 7c-5 0-6-3-10-9-1-2 1-4 3-2l2 2z',
undo:'M4 6v6h6M4 12q4-6 9-6a8 8 0 0 1 8 8v4',redo:'M20 6v6h-6m6 0q-4-6-9-6a8 8 0 0 0-8 8v4',
mouse:'M5 10a7 7 0 1 1 14 0v5a7 7 0 0 1-14 0z M12 6v4',tag:'M3 4h9l9 9-8 8-10-10zM8 8h.1',panel:'M3 4h18v16H3zM14 4v16',
prev:'M5 5v14M18 5 8 12l10 7z',next:'M19 5v14M6 5l10 7-10 7z',play:'M6 4v16l14-8z',pause:'M6 5h4v14H6zM14 5h4v14h-4z',
loop:'M18 2l3 3-3 3M21 5H8a5 5 0 0 0-5 5v2m3 10-3-3 3-3m-3 3h13a5 5 0 0 0 5-5v-2',
eye:'M2 12Q12-3 22 12 12 27 2 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',off:'M3 3l18 18M8 6Q16 3 22 12l-3 4M4 9l-2 3q6 8 14 5',
plus:'M12 5v14M5 12h14',close:'M5 5l14 14M19 5 5 19',trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
Car:'M4 11 6.4 6h11.2L20 11M4 11h16l1 2v5H3v-5zM5 18v2m14-2v2M6 14h2m8 0h2M2 10h2m16 0h2',
Truck:'M3 17H1V5h13v12H8m6-9h5l4 5v4h-2m-7 0h2M8 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M21 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
Pedestrian:'M15 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0M5 13l2-4 5-2 4 5h3M12 8l-2 7 5 3 1 4M10 15l-2 4-3 3',
Cyclist:'M8 17a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M23 17a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M15 4a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0M12 18v-5l-5-2 4-5 4 4h4',
db:'M3 6a9 3.5 0 1 1 18 0 9 3.5 0 1 1-18 0M3 6v12a9 3.5 0 0 0 18 0V6M3 12a9 3.5 0 0 0 18 0',
camera:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
impact:'M13 2 9 9 3 7l3 6-4 5 7-1 3 5 3-6 7 1-4-6 3-6-7 3Z',
path:'M2 18a3 3 0 1 1 6 0 3 3 0 1 1-6 0M16 6a3 3 0 1 1 6 0 3 3 0 1 1-6 0M8 18h7a3 3 0 1 0 0-6H8a3 3 0 1 1 0-6h8'
};
function icon(name){
 return '<svg class="ico" viewBox="0 0 24 24" fill="'+(['play','pause','prev','next','cursor'].includes(name)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(icons[name]||icons.cube)+'"/></svg>';
}
document.querySelectorAll('[data-i]').forEach(el=>el.outerHTML=icon(el.dataset.i));
for(let x=0;x<5;x++)for(let y=0;y<5;y++){
 const d=Math.abs(x-2)+Math.abs(y-2);
 if(d<4)document.getElementById('mark').innerHTML+='<circle cx="'+(4+x*6)+'" cy="'+(6+y*5-x*.8)+'" r="'+(2.5-d*.32)+'" fill="#c0fa68"/>';
}
