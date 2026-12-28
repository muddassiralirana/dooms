// Original low-poly sculpture built from the supplied Doom frame. Coordinates
// are local to the figure, +Y up, face looking down +Z. No photo plane.
window.buildDoom=function(T){
 const bust=new T.Group(), skull=new T.Group();bust.add(skull);skull.position.y=1.65;
 const material=(color,metalness,roughness)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const steel=material(0x9fa9b7,.87,.34),light=material(0xcad4de,.86,.29), graphite=material(0x26312e,.62,.38);
 const gold=material(0xb89455,.8,.32),cloth=material(0x03241c,.08,.91),seam=material(0x144132,.28,.67);
 const black=material(0x020706,.1,.66),emerald=new T.MeshBasicMaterial({color:0x8affbf});
 function part(parent,g,m,x=0,y=0,z=0){
   const obj=new T.Mesh(g,m);obj.position.set(x,y,z);parent.add(obj);return obj;
 }
 const orb=new T.SphereGeometry(1,28,20), box=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,32);
 function form(parent,g,m,pos,size,angle=0){
   const o=part(parent,g,m,...pos);o.scale.set(...size);o.rotation.z=angle;return o;
 }
 function cable(parent,points,r,m){
   const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
   return part(parent,new T.TubeGeometry(curve,Math.max(12,points.length*3),r,7,false),m);
 }
 function surface(parent,m,rows,cols,point){
   const ps=[],idx=[];
   for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
     ps.push(...point(i/rows,j/cols));
     if(i&&j){const n=i*(cols+1)+j;idx.push(n-cols-2,n-1,n,n-cols-2,n,n-cols-1)}
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setIndex(idx);g.computeVertexNormals();
   const fabric=m.clone();fabric.side=T.DoubleSide;
   return part(parent,g,fabric);
 }
 // The hood is a pleated shell. Its open edge encloses the face and flares out at the collar.
 function fold(t,v){
   const a=(v-.5)*4.82, dip=Math.pow(Math.abs(v-.5)*2,2);
   const fluting=.035*Math.sin(a*9+t*3)+.018*Math.sin(18*a-t*4);
   const radius=.83+.5*t**3+fluting;
   return [Math.sin(a)*radius,1.13-t*2.28-.34*dip*(1-t),-.86*Math.cos(a)+.07+.21*dip+fluting];
 }
 surface(skull,cloth,28,80,fold);
 surface(skull,cloth,20,72,(t,v)=>{
   const a=(v-.5)*4.82, q=fold(0,v);
   const r=Math.cos(t*Math.PI/2);
   return [q[0]*r,q[1]+.20*Math.sin(t*3.14)+(.14+.34*(a/2.41)**2)*t,q[2]*r];
 });
 for(const v of [0,1])cable(skull,Array.from({length:18},(_,i)=>fold(i/17,v)),.048,seam);
 cable(skull,[fold(0,0),[-.43,1.09,.83],[0,1.24,.76],[.43,1.09,.83],fold(0,1)],.055,seam);
 form(skull,orb,black,[0,.04,.02],[.75,1.11,.71]);
 form(skull,orb,cloth,[0,.93,.27],[.81,.38,.58]);
 // Facets, cheek ridges, separate eye sockets and a recessed mouth vent.
 function plate(m,s,pts){
   const g=new T.BufferGeometry(),p=pts.map(([x,y,z])=>[s*x,y,z]);
   const c=[0,1,2].map(k=>p.reduce((v,a)=>v+a[k],0)/p.length);c[2]+=.024;
   const verts=[];
   p.forEach((v,i)=>verts.push(...c,...v,...p[(i+1)%p.length]));
   g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.computeVertexNormals();
   const mat=m.clone();mat.side=T.DoubleSide;mat.flatShading=true;
   part(skull,g,mat);
 }
 for(const s of [-1,1]){
   plate(steel,s,[[0,1,.51],[.37,.87,.53],[.58,.56,.58],[.48,.43,.76],[.15,.32,.87],[0,.39,.9]]);
   plate(light,s,[[0,.4,.91],[.5,.49,.72],[.57,.39,.73],[.13,.235,.93],[0,.27,.95]]);
   plate(graphite,s,[[.56,.6,.59],[.678,.43,.4],[.63,-.27,.44],[.45,-.12,.77],[.54,.27,.75]]);
   plate(steel,s,[[.12,.079,.89],[.54,.22,.73],[.52,-.02,.76],[.32,-.21,.82],[.17,-.15,.88]]);
   plate(light,s,[[0,.32,.93],[.086,.25,.93],[.175,-.14,.88],[.105,-.235,.98],[0,-.19,1.04]]);
   plate(steel,s,[[.52,-.07,.74],[.65,-.29,.43],[.48,-.68,.6],[.365,-.79,.67],[.33,-.32,.82]]);
   plate(light,s,[[0,-.204,.971],[.125,-.254,.91],[.3,-.219,.84],[.34,-.38,.85],[.23,-.32,.92],[0,-.32,.96]]);
   plate(steel,s,[[0,-.48,.94],[.29,-.48,.85],[.355,-.79,.68],[.18,-.91,.72],[0,-.91,.77]]);
   cable(skull,[[.11*s,.1,.907],[.33*s,.15,.84],[.53*s,.22,.76]],.016,light);
   form(skull,orb,emerald,[s*.307,.197,.805],[.099,.012,.016],s*.23);
   for(const [x,y,z] of [[.48,.38,.77],[.48,-.33,.756],[.3,-.68,.79],[.155,.61,.797]]){
     form(skull,orb,graphite,[s*x,y,z],[.026,.026,.02]);
   }
 }
 form(skull,box,black,[0,-.4,.82],[.62,.17,.13]);
 for(let i=-4;i<=4;i++)form(skull,box,graphite,[.058*i,-.406,.907],[.021,.116,.065]);
 form(bust,orb,graphite,[0,-.72,0],[1.35,1.83,.72]);
 surface(bust,cloth,36,62,(t,v)=>{
   const a=(v-.5)*4.36,r=1.47+.55*t+.098*Math.sin(v*58+t*3);
   return [r*Math.sin(a),.76-4.5*t-.30*Math.sin(a)**2,-r*.65*Math.cos(a)-.29*t];
 });
 for(let j=0;j<9;j++){
   const y=.41-j*.298,w=1.24-.039*j;
   form(bust,box,graphite,[0,y,.614],[w*1.76,.249,.24]);
   for(let i=-3;i<=3;i++)form(bust,box,i%2?graphite:black,[i*w*.238,y,.748],[w*.193,.178,.058]);
 }
 for(const s of [-1,1]){
   // Drapery swept down from the hood over each shoulder.
   surface(bust,cloth,36,42,(t,v)=>{
     const a=v*2.9-.9;
     const pleat=.056*Math.sin(25*v-2*t)*Math.sin(Math.PI*t);
     const w=.71+.085*Math.cos(5*a)+pleat;
     return [s*(.45+1.43*t+.16*Math.sin(a)),.89-t*t*.99+w*(Math.cos(a)-.55),w*Math.sin(a)+.07];
   });
   for(let i=0;i<4;i++){
     const a=i*.09;
     cable(bust,[[s*.54,.84-a,.6],[s*(.78+a),.69-a,.78],[s*1.41,.42-a,.76],[s*1.77,-.19-a,.54],[s*1.91,-1.36-a,.19]],.037+i*.014,cloth);
   }
   const shoulder=form(bust,orb,cloth,[1.25*s,.11,-.03],[.77,.62,.83],-.34*s);
   shoulder.rotation.y=.3*s;
   form(bust,orb,cloth,[.76*s,.58,.33],[.96,.35,.58],-.31*s);
   form(bust,orb,graphite,[1.67*s,-.64,0],[.419,.99,.438],s*.33);
   form(bust,orb,steel,[2.02*s,-1.1,.33],[.32,.76,.36],s*.84);
   for(let j=0;j<5;j++){
     const m=form(bust,cyl,graphite,[s*(1.86+j*.081),-1.02-j*.065,.32+j*.057],[.36,.057,.36],s*.84);
     m.rotation.x=-.38;
   }
   for(let j=0;j<4;j++){
     const guard=form(bust,cyl,j===0?gold:graphite,[s*(2.18+j*.061),-1.37,.58+j*.074],[.31-j*.012,.066,.29],s*1.3);
     guard.rotation.x=.49;
   }
   form(bust,orb,graphite,[2.48*s,-1.42,.84],[.38,.18,.37]);
   for(let j=0;j<4;j++)form(bust,orb,steel,[s*(2.28+j*.143),-1.33+j*.034,1.16],[.071,.185,.116],-s*.45);
   for(const [r,z,m] of [[.325,.78,graphite],[.28,.83,gold],[.22,.88,steel]]){
     const clasp=form(bust,cyl,m,[s*1.04,.431,z],[r,.087,r]);clasp.rotation.x=Math.PI/2;
   }
   form(bust,box,gold,[s*1.04,.431,.945],[.049,.335,.037],s*.42);
   form(bust,box,gold,[s*1.04,.431,.946],[.318,.049,.037],s*.42);
 }
 const link=new T.TorusGeometry(.069,.019,6,16);
 for(let i=-8;i<=8;i++){
   const o=part(bust,link,gold,i*.10,.17+i*i*.0035,.95);
   o.rotation.x=i%2?1.02:0;
 }
 form(bust,box,graphite,[0,-2,.3],[1.95,.31,.89]);
 form(bust,box,gold,[0,-2,.8],[.55,.365,.13]);
 return {bust,skull};
};

window.doomStage=function(T,scene){
 const {bust,skull}=buildDoom(T),stage=new T.Group();
 scene.add(stage);stage.add(bust);
 const panel=document.querySelector('#moveDoom'),buttons=[...document.querySelectorAll('[data-spell]')];
 let x=0,y=0,yaw=0,spell=0,pointer;
 function select(i){
   spell=i;buttons.forEach((b,k)=>b.setAttribute('aria-pressed',i===k));window.drawAgain?.();
 }
 buttons.forEach((b,i)=>b.onclick=()=>select(i));
 document.querySelector('#resetDoom').onclick=()=>{x=y=yaw=0;select(0)};
 const move=(dx,dy)=>{
   x=T.MathUtils.clamp(x+dx,-1,1);y=T.MathUtils.clamp(y+dy,-1,1);yaw=x*.64;window.drawAgain?.();
 };
 panel.onpointerdown=e=>{pointer=[e.clientX,e.clientY];panel.setPointerCapture(e.pointerId)};
 panel.onpointermove=e=>{
   if(!pointer)return;
   move((e.clientX-pointer[0])/120,(pointer[1]-e.clientY)/120);
   pointer=[e.clientX,e.clientY];
 };
 panel.onlostpointercapture=()=>pointer=null;
 panel.onkeydown=e=>{
   if(e.key.startsWith('Arrow')){e.preventDefault();move((e.key==='ArrowRight')*.18-(e.key==='ArrowLeft')*.18,(e.key==='ArrowUp')*.18-(e.key==='ArrowDown')*.18)}
   if(e.key==='Enter')select((spell+1)%3);
 };
 const powers=buttons.map(()=>{const g=new T.Group();stage.add(g);return g});
 const glow=(color,a)=>new T.MeshBasicMaterial({color,opacity:a,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
 for(let j=0;j<10;j++){
   const band=new T.Mesh(new T.TorusGeometry(2.95+.055*j,.012+.004*(j%3),6,110,Math.PI*(1+j%3*.38)),glow(0x56ffac,.73));
   band.rotation.z=j*2.36;band.rotation.y=.14*Math.sin(j);powers[0].add(band);
   const ring=new T.Mesh(new T.TorusGeometry(.65+j*.14,.028,7,86),glow(0x66ffbc,.82));
   ring.position.z=-.45*j; powers[1].add(ring);
 }
 for(const s of [-1,1]){
   for(let j=0;j<6;j++){
     const flare=new T.Mesh(new T.SphereGeometry(.10+j*.083,20,16),glow(0x59ffad,j===0?1:.052));
     flare.position.set(2.45*s,-.78,1);bust.add(flare);
   }
   for(let j=0;j<13;j++){
     const ray=new T.Mesh(new T.ConeGeometry(.045,2.9,7),glow(0xb0ffde,.72));
     ray.position.set(s*(2.48+.31*Math.sin(j*1.9)),.63,1+.4*Math.cos(j*2.1));ray.rotation.z=.22*Math.sin(j);powers[2].add(ray);
   }
 }
 const green=new T.PointLight(0x3aff96,22,7);stage.add(green);
 const rim=new T.PointLight(0xe3efff,27,9);rim.position.set(1.8,3.5,3.2);stage.add(rim);
 const edge=new T.PointLight(0x42ffbb,55,7);edge.position.set(-2,2.5,-2);stage.add(edge);
 return ({p,camera,time,w,h})=>{
   const d=p-4;stage.visible=Math.abs(d)<.55;
   if(!stage.visible)return;
   const mobile=w<=h||w<=700;
   const scale=mobile?Math.min(.68,.91*w/h):.89;
   stage.position.set((mobile?0:1.24*w/h)+x*.72,(mobile?1.09:-.28)+y*.53,-8.4+d*3).applyQuaternion(camera.quaternion).add(camera.position);
   stage.quaternion.copy(camera.quaternion);
   stage.scale.setScalar(scale*(1-T.MathUtils.smoothstep(Math.abs(d),.20,.55)));
   stage.rotation.y+=yaw+Math.sin(time*.56)*.10-.14+d*1.7;
   skull.rotation.y=Math.sin(time*.69)*.075;
   skull.rotation.x=.055*Math.sin(time*.78);
   green.position.set(Math.cos(time*1.26)*1.8,-.42,2.24);
   green.intensity=9+spell*8+Math.sin(time*3.1)*5;
   powers.forEach((power,i)=>{power.visible=spell===i;power.rotation.z=i===2?0:time*(i?-.6:.29)});
   powers[0].rotation.x=.34*Math.sin(time*.6);
   powers[1].position.set(-1.6,.15,-1.24);powers[1].rotation.y=.78;
   powers[1].children.forEach((ring,i)=>ring.scale.setScalar(.93+Math.sin(time*2+i)*.12));
   powers[2].children.forEach((ray,i)=>ray.scale.y=.63+.36*Math.sin(time*4+i));
 };
};
