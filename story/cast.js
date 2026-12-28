(() => {
 const source = {
   d23: 'https://d23.com/what-to-know-before-avengers-doomsday-premieres/',
   marvel: 'https://www.youtube.com/watch?v=8bhA4SeNt4I'
 };
 // The groups organize the browser. They do not imply new team affiliations.
 const groups = {
   'Doom': [
     ['Doctor Doom','Robert Downey Jr.','rings','Victor von Doom']
   ],
   'Avengers': [
     ['Thor','Chris Hemsworth','sun'],['Steve Rogers','Chris Evans','rings'],
     ['Captain America','Anthony Mackie','rings','Sam Wilson'],['Ant-Man','Paul Rudd','phase','Scott Lang']
   ],
   'Fantastic Four': [
     ['Mister Fantastic','Pedro Pascal','phase','Reed Richards'],['Invisible Woman','Vanessa Kirby','rings','Sue Storm'],
     ['Human Torch','Joseph Quinn','fire','Johnny Storm'],['The Thing','Ebon Moss-Bachrach','fire','Ben Grimm']
   ],
   'X-Men': [
     ['Professor X','Patrick Stewart','rings','Charles Xavier'],['Magneto','Ian McKellen','rings','Erik Lehnsherr'],
     ['Cyclops','James Marsden','beam','Scott Summers'],['Beast','Kelsey Grammer','phase','Hank McCoy'],
     ['Nightcrawler','Alan Cumming','phase','Kurt Wagner'],['Mystique','Rebecca Romijn','phase','Raven Darkholme'],
     ['Gambit','Channing Tatum','bolt','Remy LeBeau']
   ],
   'New Avengers': [
     ['Yelena Belova','Florence Pugh','beam'],['Bucky Barnes','Sebastian Stan','phase','Winter Soldier'],
     ['U.S. Agent','Wyatt Russell','rings','John Walker'],['Red Guardian','David Harbour','rings','Alexei Shostakov'],
     ['Ghost','Hannah John-Kamen','phase','Ava Starr'],['Sentry','Lewis Pullman','fire','Bob Reynolds']
   ],
   'Wakanda & Talokan': [
     ['Black Panther','Letitia Wright','bolt','Shuri'],['M’Baku','Winston Duke','beam'],
     ['Namor','Tenoch Huerta Mejía','rings'],['Namora','Mabel Cadena','rings'],['Attuma','Alex Livinalli','phase']
   ],
   'Other characters': [
     ['Shang-Chi','Simu Liu','rings'],['Loki','Tom Hiddleston','phase'],['Peggy Carter','Hayley Atwell','beam'],
     ['Falcon','Danny Ramirez','phase','Joaquin Torres'],['Cassie Lang','Kathryn Newton','rings'],
     ['Kate Bishop','Hailee Steinfeld','beam'],['Ms. Marvel','Iman Vellani','bolt','Kamala Khan']
   ]
 };
 const dialog=document.querySelector('#roster'), find=s=>dialog.querySelector(s);
 const portrait=find('#portrait'), search=find('input'), filter=find('select'), list=find('#roles');
 const rows=[];
 const provinces=['Latveria','Valhalla','Earth','Baxter Tower','Westchester','Wakanda','Talokan','Watchtower'];
 function territory(name,group){
   if(group==='Doom')return 0;
   if(['Thor','Loki'].includes(name))return 1;
   if(group==='Fantastic Four')return 3;
   if(group==='X-Men')return 4;
   if(['Black Panther','M’Baku'].includes(name))return 5;
   if(group==='Wakanda & Talokan')return 6;
   return group==='New Avengers'?7:2;
 }
 let selected;
 const box=find('#still');
 function framePortrait(){
   const img=box.querySelector('img');
   if(!selected||img.hidden||!img.naturalWidth||!box.clientWidth)return;
   const [,,,x,y,zoom]=window.portraits[selected.id];
   const w=box.clientWidth,h=box.clientHeight;
   const scale=Math.max(w/img.naturalWidth,h/img.naturalHeight)*zoom;
   const width=img.naturalWidth*scale,height=img.naturalHeight*scale;
   const narrow=matchMedia('(max-aspect-ratio:1/1),(max-width:700px)').matches;
   const left=Math.max(w-width,Math.min(0,w*(narrow?.55:.52)-width*x/100));
   const top=Math.max(h-height,Math.min(0,h*(narrow?.37:.30)-height*y/100));
   img.style.cssText='width:'+width+'px;height:'+height+'px;left:'+left+'px;top:'+top+'px';
 }
 new ResizeObserver(framePortrait).observe(box);
 function preview(row){
   if(selected===row)return;
   selected?.button.setAttribute('aria-pressed','false');
   selected=row;
   const {name,actor,alias,power,group,button}=row;
   button.setAttribute('aria-pressed','true');
   const still=find('#still img'), note=find('.note');
   const [src,label,href]=window.portraits[row.id];
   still.hidden=true;
   still.alt=name;
   still.onload=()=>{still.hidden=false;framePortrait()};
   still.onerror=()=>{still.hidden=true};
   if(src)still.src=src;else still.removeAttribute('src');
   const attribution=document.createElement('a');
   attribution.textContent=label;
   if(href){attribution.href=href;attribution.target='_blank';attribution.rel='noopener';attribution.textContent+=' ↗'}
   note.replaceChildren('Image · ',attribution);
   portrait.dataset.power=power;
   find('#locate').textContent='Fan map · '+provinces[row.region]+' ↗';
   find('#locate').onclick=()=>{dialog.close();window.visitBattleworld(name)};
   portrait.dataset.name=name;

   const tone={Thor:'#ffce52','Doctor Doom':'#4ffd89',Cyclops:'#ff2014',Magneto:'#e347ed','Red Guardian':'#ff3935',
     'Human Torch':'#ff6500','Black Panther':'#be48ff',Gambit:'#ff36de',Loki:'#44f382','Shang-Chi':'#ffb343'};
   portrait.style.setProperty('--tone',tone[name]||({bolt:'#78d9ff',beam:'#e0adff',fire:'#ffae46',rings:'#6cbbff',phase:'#57dfe3'})[power]);
   const energy=find('.energy');
   energy.replaceWith(energy.cloneNode());
   find('.identity small').textContent=alias||group;
   find('h3').textContent=name;
   find('.identity p').textContent=actor;
   const credit=find('.identity a');
   const key=name==='Ms. Marvel'?'marvel':'d23';
   credit.href=source[key];
   credit.textContent=({marvel:'Marvel',d23:'D23'})[key]+' ↗';
 }
 for(const [group,members] of Object.entries(groups)){
   filter.add(new Option(group,group));
   for(const [name,actor,power,alias] of members){
     const button=document.createElement('button'), sub=document.createElement('span');
     const row={button,group,name,actor,power,alias,region:territory(name,group),id:rows.length};
     rows.push(row);
     sub.textContent=actor;
     button.append(name,sub);
     button.onclick=button.onfocus=()=>preview(row);
     button.onpointerenter=e=>{if(e.pointerType==='mouse') preview(row)};
     button.setAttribute('aria-pressed','false');
   }
 }
 const districts=document.querySelector('#districts'),residents=document.querySelector('#residents');
 const planet=document.querySelector('#planet');
 const coords=[[-.09,-.21],[.22,-.65],[-.61,-.35],[.46,-.22],[-.52,.11],[.16,.21],[-.27,.60],[.60,.37]];
 const atlas=window.atlas={rows,provinces,current:0,selected:0,
   select(name){
     const row=rows.find(r=>r.name===name)||rows[0];
     atlas.current=row.region;atlas.selected=row.id;
     [...districts.children].forEach((btn,k)=>btn.setAttribute('aria-pressed',k===row.region));
     residents.querySelector('h3').textContent=provinces[row.region];
     const list=residents.querySelector('div');
     list.replaceChildren();
     rows.filter(r=>r.region===row.region).forEach((r,i)=>{
       if(i)list.append(' · ');
       const item=document.createElement(r===row?'strong':'span');
       item.textContent=r.name;
       list.append(item);
     });
     window.drawAgain?.();
   },
   layout(w,h,mobile,p,mx,my,time){
     planet.hidden=p<6.36;
     if(planet.hidden)return;
     const phase=Math.min(1,(p-6.36)/.56);
     const opacity=phase*phase*(3-2*phase);
     const cx=w*(mobile?.50:.64),cy=h*(mobile?.455:.5);
     const r=Math.min(w*(mobile?.425:.276),h*(mobile?.265:.386))*(.33+opacity*.67);
     const angle=.09*Math.sin(time*.36)+mx*.23+(1-opacity)*.46;
     planet.style.cssText='left:'+cx+'px;top:'+cy+'px;width:'+2*r+'px;opacity:'+opacity;
     const live=planet.classList.contains('live');
     coords.forEach(([x,y],i)=>{
       const z=Math.sqrt(1-x*x-y*y);
       const u=live?x*Math.cos(angle)+z*Math.sin(angle):x;
       districts.children[i].style.transform='translate(-50%,-50%) translate('+(cx+r*u)+'px,'+(cy+r*y)+'px)';
     });
     return {cx,cy,r,angle,opacity};
   }
 };
 provinces.forEach((name,k)=>{
   const b=document.createElement('button'), local=rows.filter(r=>r.region===k);
   b.setAttribute('aria-label',name+' — '+local.map(r=>r.name).join(', '));
   b.title=name;
   b.onclick=b.onfocus=()=>atlas.select(local[0].name);
   b.onpointerenter=e=>{if(e.pointerType==='mouse')b.onclick()};
   districts.append(b);
 });
 atlas.select('Doctor Doom');
 const clean=str=>str.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'');
 function refresh(){
   const visible=rows.filter(r=>(!filter.value||filter.value===r.group)&&clean([r.name,r.actor,r.alias].join(' ')).includes(clean(search.value)));
   list.replaceChildren(...visible.map(r=>r.button));
   list.scrollTop=0;
   find('#matches').textContent=visible.length?visible.length+' of '+rows.length+' roles':'No matching role. Try another name.';
   portrait.style.visibility=visible.length?'visible':'hidden';
   portrait.inert=!visible.length;
   if(visible.length) preview(visible[0]);
 }
 search.oninput=filter.onchange=refresh;
 list.onkeydown=e=>{
   if(!['ArrowUp','ArrowDown'].includes(e.key)) return;
   e.preventDefault();
   const n=list.children.length;
   list.children[([...list.children].indexOf(e.target)+(e.key==='ArrowDown'?1:-1)+n)%n].focus();
 };
 document.querySelectorAll('[data-cast]').forEach(b=>b.onclick=()=>{
   search.value='';filter.value=b.dataset.cast; refresh();dialog.showModal();
 });
 find('#close').onclick=()=>dialog.close();
 dialog.onclick=e=>{
   const r=dialog.getBoundingClientRect();
   if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close();
 };
})();
