// Structures live on the camera path, not in screen space. Each ring uses
// instanced parts so its individual plates can open without hundreds of draws.
window.createFoundry=function(T,scene,track,rand){
 const tau=2*Math.PI, V=T.Vector3, dummy=new T.Object3D();
 const palette=[0x78ffce,0xffde70,0xffb762,0xc1a0ff,0x4bff94];
 const add=(parent,obj,order=0)=>{parent.add(obj);obj.renderOrder=order;return obj};
 const group=parent=>add(parent,new T.Group());
 const box=new T.BoxGeometry(1,1,1), rock=new T.DodecahedronGeometry(1,0);
 function alloy(color,roughness=.34){
   return new T.MeshStandardMaterial({color,roughness,metalness:.63,flatShading:true,transparent:true});
 }
 function fire(color,opacity){
   return new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending});
 }
 function batch(parent,geo,material,n,order){
   const b=add(parent,new T.InstancedMesh(geo,material,n),order);
   b.frustumCulled=false;
   b.instanceMatrix.setUsage(T.DynamicDrawUsage);
   return b;
 }
 function pose(b,i,x,y,z,rx,ry,rz,sx,sy,sz){
   dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(sx,sy,sz);
   dummy.updateMatrix();b.setMatrixAt(i,dummy.matrix);
 }
 // Chamfer the faces to pick up changing rim highlights.
 const profile=new T.Shape();
 profile.moveTo(-.46,-.36);
 profile.lineTo(.42,-.46);profile.lineTo(.46,.4);profile.lineTo(-.46,.46);profile.closePath();
 const block=new T.ExtrudeGeometry(profile,{depth:.82,bevelEnabled:true,bevelSize:.06,bevelThickness:.09,bevelSegments:2});
 block.center();
 const frames=palette.map((color,k)=>{
   const mount=group(scene),gate=group(mount), metal=alloy(k===2?0x9b7e55:0x465356), rim=alloy(0xcfab6e,.23);
   const glow=fire(color,.9), haze=fire(color,.08);
   const casing=batch(gate,block,metal,72,14), teeth=batch(gate,box,rim,144,15);
   const slits=batch(gate,box,glow,72,16);
   const rings=[];
   for(let j=0;j<4;j++){
     const hub=group(gate);
     const radius=[.914,.96,1.055,1.155][j], arc=[.72,.92,.42,.62][j];
     const n=[3,5,8,2][j];
     const geo=new T.TorusGeometry(radius,j===1?.007:.0028,6,70,tau/n*arc);
     for(let a=0;a<n;a++){
       const band=add(hub,new T.Mesh(geo,j===2?rim:glow),16);
       band.rotation.z=a*tau/n;
     }
     if(j===1){
       const bloom=add(hub,new T.Mesh(new T.TorusGeometry(radius,.033,8,120),haze),17);
       bloom.scale.z=.65;
     }
     rings.push(hub);
   }
   return {mount,gate,metal,rim,glow,haze,casing,teeth,slits,rings};
 });
 // Three belts in different orbital planes. The camera actually passes through the debris.
 const belts=[0,1,2].map(k=>{
   const pivot=group(scene), mat=alloy([0x738ba7,0xa08b72,0x94829d][k],.61);
   const rocks=batch(pivot,rock,mat,410,7), dust=batch(pivot,box,fire(palette[k+1],.62),400,8);
   for(const b of [rocks,dust]){
     for(let i=0;i<b.count;i++){
       const angle=rand()*tau,r=1.2+rand()**2*.78;
       const size=b===rocks?.004+rand()**6*.052:.0008+rand()*.002;
       pose(b,i,Math.cos(angle)*r,Math.sin(angle)*r,(rand()-.5)*.15,rand()*3,rand()*3,angle,size,size*.64,size*.7);
     }
     b.instanceMatrix.needsUpdate=true;
   }
   for(let j=0;j<12;j++){
     add(pivot,new T.Mesh(new T.TorusGeometry(1.18+rand()*.6,.0009+rand()*.0025,4,144),fire(palette[k+1],.06+rand()*.20)),6);
   }
   return {pivot,rocks,dust};
 });
 // Golden solar halo for the Valhalla chapter.
 const halo=group(scene);
 for(let j=0;j<8;j++){
   const band=add(halo,new T.Mesh(new T.TorusGeometry(.62+j*.041,j%3?.002:.009,6,100,tau*(.64+j*.04)),fire(0xffce57,.78)),18);
   band.rotation.z=j;
 }
 // Three travelling light trails connect the chapters and end at the point of contact.
 const streams=[0,1,2].map(k=>{
   const core=fire(palette[k+1],.86), halo=fire(palette[k+1],.16);
   const trail=group(scene);
   const positions=new Float32Array(112*3);
   const geometry=new T.BufferGeometry();
   geometry.setAttribute('position',new T.BufferAttribute(positions,3));
   const line=add(trail,new T.Line(geometry,core),18);
   line.frustumCulled=false;
   const glow=new T.SphereGeometry(1,16,12);
   const head=add(trail,new T.Mesh(glow,core),19);
   add(head,new T.Mesh(glow,halo),19).scale.setScalar(3);
   return {trail,core,halo,positions,geometry,head};
 });
 const key=add(scene,new T.PointLight(0xffb15f,65,24,1.7));
 const fill=add(scene,new T.PointLight(0x58ebb4,44,19,1.7));
 const ejecta=batch(scene,rock,alloy(0xb08051,.36),450,20);
 const fragments=Array.from({length:ejecta.count},(_,i)=>{
   const a=rand()*tau, size=.025+rand()**4*.34;
   ejecta.setColorAt(i,new T.Color([0xffdc92,0xe47437,0x6a7f8b,0x9c8883][i%4]));
   return {a,size,speed:2+rand()**1.3*16,z:rand()*12-5,spin:rand()*6};
 });
 const shock=group(scene);
 for(let k=0;k<5;k++){
   const band=add(shock,new T.Mesh(new T.TorusGeometry(1,.002+k*.002,6,144),fire(0xffcc92,.45)),20);
   band.rotation.x=k*.27;band.rotation.z=k*.85;
 }
 const center=new V(), local=new V();
 const ease=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
 return ({p,time,camera,worlds,w,h,flash,impact,focus})=>{
   const aspect=w/h, mobile=aspect<1, spin=time*.14+p*1.8;
   key.position.copy(camera.position).add(local.set(4*Math.cos(spin),3*Math.sin(spin),-3));
   key.intensity=100+Math.sin(spin*3)*40+flash*210;
   fill.position.copy(camera.position).add(local.set(-3,2*Math.cos(spin),-2));
   fill.color.set(palette[Math.min(4,Math.round(p))]);
   frames.forEach(({mount,gate,metal,rim,glow,haze,casing,teeth,slits,rings},k)=>{
     const d=p-k;
     gate.visible=k!==4&&p>.24&&p<6.54&&d>-.73&&d<.38;
     if(!gate.visible)return;
     const opacity=ease(d,-.73,-.4)*(1-ease(d,.15,.34))*
       (k===2||k===3?.36+.64*ease(Math.abs(d),.06,.23):1);
     const broken=(k===1||k===3);
     const brass=k===2;
     const mechanical=k===0||k===4;
     const plateAlpha=mechanical?1:brass?.66:.32;
     // Keep the portrait and its silhouettes in front of the machinery.
     const behind=(k===2||k===3);
     gate.renderOrder=behind?-1:0;
     rings.forEach(r=>r.renderOrder=gate.renderOrder);
     metal.depthWrite=rim.depthWrite=!behind;
     const open=ease(d,.015,.31),radius=6.7*(mobile?aspect*.56:Math.min(.91,.415*aspect));
     // Keep the aperture upright on portrait screens while the mechanism turns inside it.
     mount.position.copy(track(k));mount.position.z-=7.5;
     const padding=mobile?1.07:1;
     mount.scale.set(radius*padding,mobile?Math.max(radius,3.7):radius,radius);
     mount.rotation.set(.085*Math.sin(spin+k),.10*Math.cos(spin*.84+k),0);
     gate.rotation.z=time*.068+d*.95+k;
     metal.opacity=rim.opacity=opacity*plateAlpha;
     glow.opacity=opacity*(.71+.24*Math.sin(time*1.8+k));
     haze.opacity=.11*opacity;
     rings.forEach((ring,j)=>{
       ring.rotation.set(.07*Math.cos(spin+j)+open*j*.24,.10*Math.sin(spin+j),spin*(j%2?-.64:.9)+j);
       ring.position.z=.09*(j-1)+open*j*.11;
     });
     for(let i=0;i<72;i++){
       const a=i*tau/72, wave=Math.sin(7*a+time*1.3);
       const r=1.015+open*(.28+.20*wave)+(i%9===0?.052:0)+(broken?.088*wave:0);
       const x=Math.cos(a),y=Math.sin(a),z=wave*.022+open*Math.sin(a*4)*.22;
       const angle=a+.045*wave+open*.8;
       const thickness=(broken?.038:brass?.054:.085)+.022*wave;
       pose(casing,i,r*x,r*y,z,0,.17+open*1.8,angle,thickness,.080,.091);
       pose(slits,i,(r-.052)*x,(r-.052)*y,z+.053,0,open,a,.012,.061,.006);
       for(let j=0;j<2;j++){
         const q=r+.04+j*.057;
         pose(teeth,i*2+j,q*x,q*y,z+.047,.14,open,a,.039,j?.008:.031,.018);
       }
     }
     for(const b of [casing,teeth,slits])b.instanceMatrix.needsUpdate=true;
   });
   belts.forEach(({pivot,rocks,dust},k)=>{
     const sphere=worlds[k].sphere, opacity=sphere.material.uniforms.opacity.value;
     pivot.visible=sphere.visible&&opacity>.03&&impact<.98;
     if(!pivot.visible)return;
     pivot.position.copy(sphere.position);
     pivot.scale.setScalar(sphere.scale.x*(1+.28*impact));
     pivot.rotation.set(1.28+.11*Math.sin(spin*.64+k),[.45,-.26,.62][k]+p*.06,spin*.29);
     rocks.rotation.z=spin*.28; dust.rotation.z=-spin*.37;
     rocks.material.opacity=opacity*(1-impact);
     dust.material.opacity=opacity*(1-impact)*.74;
     for(const o of pivot.children.slice(2))o.material.opacity=opacity*(1-impact)*.13;
   });
   halo.visible=p>.56&&p<1.34;
   if(halo.visible){
     halo.position.copy(track(1));halo.position.z-=7.9;
     halo.position.x-=2.15*Math.min(1,aspect);halo.position.y+=1.18;
     halo.scale.setScalar(2.75*Math.min(1,aspect));
     halo.rotation.set(.19,.31,spin*.7);
     halo.children.forEach((b,i)=>b.material.opacity=(.53+.30*Math.sin(time*2+i))*ease(p,.56,.86)*(1-ease(p,1.11,1.34)));
   }
   streams.forEach(({trail,core,halo,positions,geometry,head},k)=>{
     trail.visible=p>.24&&p<5.8;
     if(!trail.visible)return;
     const phase=k*tau/3;
     const mid=Math.sin(p*Math.PI)**2;
     const alpha=(.18+.68*mid+.45*ease(p,4.3,5))*(1-ease(p,5.55,5.8));
     core.opacity=alpha;halo.opacity=.19*alpha;
     for(let i=0;i<112;i++){
       const t=i/111, depth=1.35+t*10.5;
       const angle=phase+spin+t*2.1;
       const r=(.54-.32*mid+.11*Math.sin(t*5+spin))*(1-.85*impact);
       center.copy(track(Math.min(6.6,p+depth/24)));
       center.x+=Math.cos(angle)*depth*r*Math.min(aspect,1.55);
       center.y+=Math.sin(angle)*depth*r;
       center.lerp(focus,ease(p,5.12,5.82)*t);
       center.toArray(positions,i*3);
     }
     geometry.attributes.position.needsUpdate=true;
     head.position.fromArray(positions,3*Math.floor(45+33*Math.sin(spin+phase)));
     head.scale.setScalar(.025+.02*mid);
   });
   const phase=ease(p,5.58,6.28);
   ejecta.visible=phase>0&&p<6.67;
   if(ejecta.visible){
     ejecta.position.copy(focus);
     ejecta.material.opacity=ease(phase,0,.18)*(1-ease(p,6.19,6.67));
     fragments.forEach(({a,size,speed,z,spin},i)=>{
       const angle=a+time*.038+phase*.6;
       const r=1.55+speed*phase;
       pose(ejecta,i,r*Math.cos(angle),r*Math.sin(angle)*.68,z*phase,
         time*.6+spin+phase*6,angle+phase*3,a,size*.53,size,size*.41);
     });
     ejecta.instanceMatrix.needsUpdate=true;
     key.position.copy(focus);key.position.z+=1.6;
     key.color.set(0xffbd77);key.intensity=640;
   }else key.color.set(0xffb15f);
   const domain=1-T.MathUtils.smoothstep(Math.abs(p-4),.17,.54);
   key.intensity*=1-domain*.86;
   fill.intensity=44-32*domain;
   const f=ease(p,5.63,6.22);
   shock.visible=f>0&&f<1;
   shock.position.copy(focus);
   shock.rotation.z=spin*.3;
   shock.children.forEach((band,i)=>{
     band.scale.setScalar(.05+f*(9+i*2));
     band.material.opacity=(1-f)*(.72-i*.12);
   });
 };
};
