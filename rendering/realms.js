// The locations and insignia are original map artwork, not canonical positions.
window.realmKit=function(T){
 const tau=2*Math.PI;
 const colors=[0x59ffa0,0xffcc54,0x72c3ff,0x8ae5ff,0xc3a0ff,0xe890ff,0x55f9eb,0xff8564];
 const mat=(color,metalness=.24,roughness=.63)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const luminous=color=>new T.MeshBasicMaterial({color});
 const group=parent=>{const g=new T.Group();parent.add(g);return g};
 const box=new T.BoxGeometry(), rock=new T.IcosahedronGeometry(1,0);
 const pillar=new T.CylinderGeometry(.87,1,1,10),spire=new T.ConeGeometry(1,1,8);
 const disk=new T.CylinderGeometry(1,1,.21,48), rim=new T.TorusGeometry(.956,.055,6,48);
 const brass=mat(0xb69249,.66,.29), slate=mat(0x273641),dark=mat(0x101c20),ivory=mat(0xb6a585),windowLight=luminous(0xffdb8d);
 const roofs=mat(0x283139),cedar=mat(0x0f4337);
 let seed=1234;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 function mesh(parent,geo,m,x,y,z,w=1,h=w,d=w){
   const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o;
 }
 // Each district is one instanced batch per material/geometry pair.
 function combine(g){
   const bins=new Map();
   for(const m of [...g.children]){
     if(!m.isMesh)continue;
     const id=m.geometry.uuid+m.material.uuid;
     if(!bins.has(id))bins.set(id,[]);
     bins.get(id).push(m);
   }
   for(const list of bins.values()){
     if(list.length<2)continue;
     const batch=new T.InstancedMesh(list[0].geometry,list[0].material,list.length);
     list.forEach((m,i)=>{m.updateMatrix();batch.setMatrixAt(i,m.matrix);g.remove(m)});
     g.add(batch);
   }
 }
 function island(k){
   const g=new T.Group(),tint=mat(colors[k],.58,.42),signal=luminous(colors[k]);
   const base=mesh(g,new T.CylinderGeometry(1.66,.66,1.05,13),dark,0,-.59,0);
   base.rotation.y=k;
   for(let i=0;i<66;i++){
     const a=i*2.4,r=1.48*rand()**.38,s=.2+rand()*.24;
     const o=mesh(g,rock,i%6?slate:tint,r*Math.cos(a),-.39-rand()*.21,r*Math.sin(a),s,s+rand()*.36,s);
     o.rotation.set(a,rand(),rand()*.4);
   }
   mesh(g,pillar,slate,0,-.13,0,1.57,.26,1.57);
   mesh(g,pillar,signal,0,-.18,0,1.59,.032,1.59);
   const tower=(x,z,h,r,castle)=>{
     mesh(g,castle?pillar:box,k===1?ivory:slate,x,h/2,z,r,h,r);
     mesh(g,castle?pillar:box,brass,x,h,z,r*1.18,.076,r*1.18);
     if(castle)mesh(g,spire,k===1?brass:roofs,x,h+r*1.5,z,r*1.29,r*3,r*1.29);
     for(let j=.2;j<h-.04;j+=.18)mesh(g,box,j<.5?signal:windowLight,x,j,z+r*(castle?.88:.51),r*.38,.036,.018);
     if(castle){
       for(let i=0;i<8;i++){
         const a=tau*i/8;
         mesh(g,box,brass,x+Math.cos(a)*r*.92,h*.5,z+Math.sin(a)*r*.92,.021,h,.021);
         if(r>.25)mesh(g,box,windowLight,x+Math.cos(a)*r*.97,h*.68,z+Math.sin(a)*r*.97,.065,.23,.065);
       }
       mesh(g,pillar,brass,x,h*.28,z,r*1.06,.035,r*1.06);
       mesh(g,pillar,brass,x,h+r*2.96,z,.014,.42,.014);
     }
   };
   if(k===4){
     // The school, two wings, a clock tower and a tree-lined courtyard.
     for(let a=-1;a<=1;a++){
       const x=a*.79,h=a===0?1.22:.87;
       mesh(g,box,ivory,x,h*.5,0,.81,h,.63);
       mesh(g,spire,roofs,x,h+.18,0,.67,.44,.6).rotation.y=Math.PI/8;
       for(let u=-1;u<=1;u++)for(let v=1;v<=3;v++)
         mesh(g,box,v===2?windowLight:dark,x+u*.21,v*.229,.324,.094,.14,.023);
     }
     for(const s of [-1,1])tower(s*1.08,.27,1.17,.17,true);
     tower(0,0,1.65,.197,true);
     for(let j=0;j<22;j++){
       const a=j*.285;
       if(Math.sin(a)>.74)continue;
       mesh(g,spire,cedar,1.37*Math.cos(a),.31,1.36*Math.sin(a),.18,.47+rand()*.46,.18);
     }
     for(let i=0;i<8;i++)mesh(g,box,ivory,0,.12-i*.014,.45+i*.13,.68,.05,.133);
   }else if(k===1){
     for(let i=-3;i<=3;i++){
       tower(i*.37,0,2.4-Math.abs(i)*.47,.162,true);
       for(const side of [-1,1])mesh(g,pillar,brass,side*.94,.43,i*.32,.078,.87,.078);
     }
     for(let j=0;j<8;j++)mesh(g,box,brass,0,.2-j*.024,.34+j*.15,1+.08*j,.062,.16);
     mesh(g,rim,signal,0,1.38,-.35,1.18);
   }else if(k===0){
     for(let j=0;j<10;j++){
       const a=j*tau/10;
       tower(1.13*Math.cos(a),1.13*Math.sin(a),.95+.51*Math.cos(3*a),.22,true);
       mesh(g,box,slate,1.08*Math.cos(a+.31),.25,1.08*Math.sin(a+.31),.27,.58,.78).rotation.y=-a-.31;
     }
     tower(0,0,2.18,.52,true);
   }else if(k===6){
     for(let j=0;j<19;j++){
       const a=j*2.4,r=rand()*1.3;
       mesh(g,spire,tint,r*Math.cos(a),.43,r*Math.sin(a),.13,.72+rand()*1.25,.15).rotation.z=Math.sin(a)*.28;
     }
     for(let j=0;j<4;j++)mesh(g,rim,signal,0,.22+j*.29,0,1.42-.18*j).rotation.x=1.57;
   }else{
     for(let j=-3;j<=3;j++)for(let n=-2;n<=2;n++){
       const r=Math.hypot(j,n);
       if(r>3.4)continue;
       tower(j*.35,n*.35,(1.9-r*.35)*(.42+.66*rand()),.21+rand()*.092,k===5);
     }
     if(k===3)for(let j=0;j<5;j++)mesh(g,box,j===4?signal:ivory,0,.45+j*.45,0,.59,.34,.54);
     if(k===7)mesh(g,rim,signal,0,1.19,0,1.09).rotation.x=1.04;
   }
   // Stepped, broken basalt and gilded struts below the inhabited surface.
   for(let i=0;i<27;i++){
     const a=i*tau/27,r=1.3+rand()*.15;
     const o=mesh(g,rock,i%5?dark:roofs,r*Math.cos(a),-.59,r*Math.sin(a),.21,.28+rand()*.72,.24);
     o.rotation.z=-Math.cos(a)*.35;o.rotation.x=Math.sin(a)*.35;
     if(i%3===0)mesh(g,box,brass,r*Math.cos(a),-.28,r*Math.sin(a),.057,.43,.057);
   }
   combine(g);
   return g;
 }
 return {island,mesh,box,brass,rim,disk,colors,luminous,tau,group};
};
// The source is a front view, so keep the camera on that hemisphere.
// Project the art along the local Z axis and rotate the mesh together with its pins.
window.createRealms=function(T,scene){
 const fallback=document.getElementById('planet');
 const uniforms={
   picture:{value:null},center:{value:new T.Vector2()},radius:{value:new T.Vector2()},alpha:{value:0}
 };
 const globe=new T.Mesh(new T.SphereGeometry(1,128,88),new T.ShaderMaterial({
   transparent:true,depthWrite:false,depthTest:false,uniforms,
   vertexShader:`
     uniform vec2 center,radius;
     varying vec3 surface,viewNormal;
     void main(){
       surface=position;
       viewNormal=mat3(modelMatrix)*normal;
       gl_Position=vec4(center+radius*viewNormal.xy,-.5*viewNormal.z,1.);
     }`,
   fragmentShader:`
     uniform sampler2D picture;
     uniform float alpha;
     varying vec3 surface,viewNormal;
     void main(){
       vec3 n=normalize(viewNormal);
       vec2 uv=vec2(.499,.501)+.386*normalize(surface).xy;
       vec3 color=texture2D(picture,uv).rgb;
       float edge=pow(1.-clamp(n.z,0.,1.),3.);
       float light=clamp(dot(n,normalize(vec3(-.6,.8,.3))),0.,1.);
       color*=.94+.19*light;
       color+=vec3(.25,.64,1.)*edge*(.19+.73*light);
       gl_FragColor=vec4(color,alpha);
     }`
 }));
 globe.frustumCulled=false;globe.renderOrder=30;
 scene.add(globe);
 if(location.protocol!=='file:')new T.TextureLoader().load('Battleworld.jpeg',tex=>{
   uniforms.picture.value=tex;
   window.drawAgain?.();
 });
 return (map,camera,span,w,h)=>{
   globe.visible=!!map&&!!uniforms.picture.value;
   fallback.classList.toggle('live',globe.visible);
   if(!globe.visible)return;
   const {cx,cy,r,angle,opacity}=map;
   globe.rotation.y=angle;
   uniforms.center.value.set(2*cx/w-1,1-2*cy/h);
   uniforms.radius.value.set(2*r/w,2*r/h);
   uniforms.alpha.value=opacity;
 };
};
