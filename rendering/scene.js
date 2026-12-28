// Single perspective camera. World units at a plane depend on its distance to the lens.
window.createJourney=function(screen,photos,wake){
 const T=window.THREE, scene=new T.Scene(), camera=new T.PerspectiveCamera(48,1,.08,135);
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
 const canvas=renderer.domElement, space=screen.querySelector('#space'), layer=photos[0].parentElement;
 canvas.setAttribute('aria-hidden','true');
 const mesh=(geo,mat,order=0)=>{
   const m=new T.Mesh(geo,mat);m.renderOrder=order;scene.add(m);return m;
 };
 const unit=new T.PlaneGeometry(1,1);
 const vertexShader=`
 varying vec2 vUv;
 varying vec3 vN, vView;
 void main(){
   vUv=uv;
   vec4 eye=modelViewMatrix*vec4(position,1.);
   vN=normalMatrix*normal;
   vView=-eye.xyz;
   gl_Position=projectionMatrix*eye;
 }`;
 function shader(fragmentShader,values,add=false){
   const uniforms={};
   for(const [key,value] of Object.entries(values)) uniforms[key]={value};
   return new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,transparent:true,depthWrite:false,
     blending:add?T.AdditiveBlending:T.NormalBlending});
 }
 // Browser security can forbid uploading file:// images. Keep projected HTML plates there.
 const textures=location.protocol!=='file:';
 let loaded=false,lost=false;
 // Never upload the responsive <img> itself. Its layout width can exceed the
 // decoded bitmap, so WebGL allocates a padded texture on first upload.
 const originals=textures?photos.map(photo=>{
   const image=new Image();
   image.src=photo.src;
   return image;
 }):[];
 // A shallow relief behind each mask supplies real vertex depth. Blend the
 // two projected photographs with a moving green edge rather than flipping a card.
 const relief=new T.PlaneGeometry(1,1,92,54);
 const plates=originals.map((img,k)=>{
   const hero=k===0||k===7;
   const mat=shader(`
     varying vec2 vUv;
     uniform sampler2D still;
     uniform float opacity,amount;
     void main(){
       vec2 uv=vUv;
       vec3 color=texture2D(still,${photos[k].hasAttribute('data-turn')?'vec2(uv.y,1.-uv.x)':'uv'}).rgb;
       float a=opacity;
       ${k===1?'color=mix(color,vec3(1.,.79,.37)*dot(color,vec3(.24,.65,.11)),.55)*1.18;a*=1.-smoothstep(.58,1.,uv.x);':''}
       ${k===2?'a*=smoothstep(.212,.31,uv.x)*(1.-smoothstep(.68,.79,uv.x));':''}
       ${k===3||k===4?'a*=smoothstep(0.,.19,uv.x);':''}
       ${k===7?`
         float r=length((uv-vec2(.48,.71))*vec2(1.45,1.));
         float front=amount*1.44-.19-r+.021*sin(uv.y*29.+uv.x*22.);
         a*=smoothstep(-.14,.12,front);
         color+=vec3(.36,1.,.55)*exp(-abs(front)*38.)*.82;
       `:''}
       ${hero?'':'a*=smoothstep(0.,.09,uv.y)*smoothstep(0.,.08,1.-uv.y);'}
       gl_FragColor=vec4(color,a);
     }`,{still:new T.Texture(img),opacity:0,amount:0});
   if(hero){
     mat.vertexShader=`
       varying vec2 vUv;
       uniform float amount;
       void main(){
         vUv=uv;
         vec2 delta=(uv-vec2(.48,.71))*vec2(6.,3.3);
         float depth=exp(-dot(delta,delta));
         vec3 pos=position;
         pos.z=depth*(.34+.55*sin(amount*3.14159));
         gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
       }`;
   }
   return mesh(hero?relief:unit,mat,k===4?2:10+k);
 });
 if(textures)Promise.all(originals.map(img=>img.decode())).then(()=>{
   plates.forEach(m=>m.material.uniforms.still.value.needsUpdate=true);
   loaded=true;wake();
 }).catch(()=>{loaded=false});
 // Scattering along a grazing view and low-angle sunlight give each sphere a thin luminous limb.
 const surface=`
 varying vec3 vN,vView;
 uniform vec3 tint;
 uniform float kind,opacity,clock,fracture;
 float hash(vec3 p){
   p=fract(p*.1031);p+=dot(p,p.yzx+33.33);
   return fract((p.x+p.y)*p.z);
 }
 float noise(vec3 p){
   vec3 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);
   vec2 d=vec2(0,1);
   return mix(mix(mix(hash(i),hash(i+d.yxx),f.x),mix(hash(i+d.xyx),hash(i+d.yyx),f.x),f.y),
              mix(mix(hash(i+d.xxy),hash(i+d.yxy),f.x),mix(hash(i+d.xyy),hash(i+1.),f.x),f.y),f.z);
 }
 float clouds(vec3 p){
   float v=0., amp=.51;
   for(int j=0;j<6;j++){v+=amp*noise(p);p=p.yzx*2.12+11.7;amp*=.51;}
   return v;
 }
 void main(){
   vec3 n=normalize(vN),eye=normalize(vView);
   float a=kind*2.0944+clock*.031;
   vec3 light=normalize(vec3(cos(a),sin(a),-.42));
   float sun=dot(n,light);
   float edge=1.-clamp(dot(n,eye),0.,1.);
   vec3 p=n;
   float rot=clock*.054;
   p.xz=mat2(cos(rot),sin(rot),-sin(rot),cos(rot))*p.xz;
   float flow=clouds(p*3.8);
   float t=clouds(p*13.+flow*2.);
   vec3 c;
   if(kind<.5){
     float land=smoothstep(.46,.52,flow*.6+.4*t);
     c=mix(vec3(.014,.11,.23),vec3(.19,.29,.25),land);
     c=mix(c,vec3(.82,.88,.93),smoothstep(.49,.69,clouds(20.*p+flow*4.)));
   }else if(kind<1.5){
     float band=sin((p.y-.22*p.x)*113.+flow*10.+t*4.);
     c=mix(vec3(.26,.095,.06),vec3(1.,.72,.38),.4*band+.6*t);
   }else{
     c=mix(vec3(.12,.07,.24),vec3(.74,.63,.95),smoothstep(.42,.64,t));
   }
   vec3 atmosphere=tint*(pow(edge,3.)*.87+pow(edge,12.)*.96)*smoothstep(-.46,.58,sun);
   c=c*(.065+1.13*smoothstep(-.05,.92,sun))+atmosphere+tint*.021;
   if(kind>1.5)c+=tint*.35*exp(-abs(flow-.52)*140.)*t;
   // The contact front burns through the crust, leaving incandescent edges.
   float seam=.34*flow+.42*t+.24*noise(p*44.)-fracture;
   if(seam<0.)discard;
   c+=vec3(1.,.54,.16)*exp(-seam*23.)*3.*smoothstep(.08,.32,fracture);
   gl_FragColor=vec4(c,opacity);
 }`;
 const globe=new T.SphereGeometry(1,96,64);
 const worlds=[0x68caff,0xffa054,0xb988ff].map((color,k)=>{
   const tint=new T.Color(color).convertLinearToSRGB();
   const sphere=mesh(globe,shader(surface,{tint,kind:k,opacity:0,clock:0,fracture:0}),3+k);
   const glow=mesh(unit,shader(`
     varying vec2 vUv;
     uniform vec3 tint;
     uniform float opacity;
     void main(){
       float r=length(vUv-.5)*3.;
       float s=exp(-max(0.,r-1.)*16.)*.32+max(0.,1.5-r)*.13;
       gl_FragColor=vec4(tint,s*opacity);
     }`,{tint,opacity:0},true),1);
   return {sphere,glow};
 });
 // Thin bright fragments at different depths catch opposite key and rim lights.
 scene.add(new T.HemisphereLight(0x8fe4dd,0x111413,1.35));
 for(const [x,color] of [[-6,0x51ffc7],[6,0xffc174]]){
   const light=new T.DirectionalLight(color,3.3);light.position.set(x,3,1);scene.add(light);
 }
 let seed=759;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const fragment=new T.OctahedronGeometry(1);
 const shardMat=new T.MeshStandardMaterial({color:0x58605c,metalness:.68,roughness:.26,flatShading:true,transparent:true});
 const shards=Array.from({length:38},(_,k)=>{
   const shard=mesh(fragment,shardMat,22);
   return {shard,x:(k%2?1:-1)*(.30+rand()*.28),y:rand()-.5,z:rand()*18,size:.016+rand()**4*.14,spin:rand()*6};
 });
 const points=new T.BufferGeometry(), positions=[], colors=[];
 for(let i=0;i<8200;i++){
   positions.push((rand()-.5)*35,(rand()-.5)*23,12-rand()*182);
   const c=new T.Color([0xffac52,0xffdf98,0xff9238,0xb2eee2][i%4]).convertLinearToSRGB();
   colors.push(c.r,c.g,c.b,.28+rand()**3);
 }
 points.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 points.setAttribute('ember',new T.Float32BufferAttribute(colors,4));
 const dust=new T.Points(points,new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{clock:{value:0},scale:{value:1}},
   vertexShader:`
    attribute vec4 ember; varying vec4 hue; uniform float clock,scale;
    void main(){
     vec3 p=position;
     p.y+=sin(clock*.32+position.x)*.36;
     p.x+=cos(clock*.22+position.z)*.25;
     vec4 v=modelViewMatrix*vec4(p,1.);
     gl_Position=projectionMatrix*v;
     gl_PointSize=clamp(ember.w*scale/max(.3,-v.z),1.6,27.);
     hue=vec4(ember.rgb,(.66+.33*sin(clock+position.x))*smoothstep(.3,2.,-v.z)*(1.-smoothstep(10.,55.,-v.z)));
    }`,
   fragmentShader:`
    varying vec4 hue;
    void main(){
     float r=length(gl_PointCoord-.5);
     gl_FragColor=vec4(hue.rgb,hue.a*(exp(-r*r*20.)+1.2*exp(-r*r*160.)));
    }`
 }));
 dust.renderOrder=21;scene.add(dust);
 // The knots define a physical route. Gates, planets and the debris belts
 // stay in world coordinates as the lens passes through them.
 const route=new T.CatmullRomCurve3([
   [0,0],[1.8,-1],[3.4,.5],[.2,2],[-3.5,.6],[-2.7,-2],
   [1,-1],[3,1.4],[1,1],[-1.4,-.8],[0,0],[.5,.6],[0,0],[0,0],[0,0]
 ].map(([x,y],i)=>new T.Vector3(x,y,12-12*i)),false,'catmullrom',.5);
 const track=p=>route.getPoint(Math.min(1,Math.max(0,p/7)));
 const foundry=window.createFoundry(T,scene,track,rand);
 const sculpt=window.doomStage(T,scene);
 const realms=window.createRealms(T,scene,photos);
 const focus=new T.Vector3();
 const sky=mesh(unit,shader(`
   varying vec2 vUv;
   uniform float clock,travel,aspect;
   uniform vec3 light;
   float rnd(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.54);}
   float mist(vec2 p){
     vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
     return mix(mix(rnd(i),rnd(i+vec2(1,0)),f.x),mix(rnd(i+vec2(0,1)),rnd(i+1.),f.x),f.y);
   }
   void main(){
     vec2 q=(vUv-.5)*vec2(aspect,1.);
     vec2 p=q*3.+vec2(travel*.32,clock*.015);
     float a=0.,scale=.52;
     for(int j=0;j<5;j++){
       a+=scale*mist(p);
       p=mat2(1.7,1.2,-1.2,1.7)*p+vec2(6.,2.);
       scale*=.51;
     }
     float glow=exp(-abs(q.y+.3*q.x+.22*sin(travel*2.)+a*.57-.28)*5.);
     vec3 nebula=light*pow(max(a,0.),2.5)*(.16+.86*glow);
     gl_FragColor=vec4(nebula,1.);
   }`,{clock:0,travel:0,aspect:1,light:new T.Color()},true),0);
 const hues=[0x6affcf,0x519deb,0xff993c,0xb785ff,0x65c5c2,0x829bfc,0xffaa5d,0x7bdec0].map(c=>new T.Color(c).convertLinearToSRGB());
 // Backlit dust radiates out from the point of contact.
 const burstPositions=[];
 for(let i=0;i<950;i++){
   const a=rand()*Math.PI*2, r=rand()**.65;
   burstPositions.push(r*Math.cos(a),r*Math.sin(a),rand()-.5);
 }
 const burstGeo=new T.BufferGeometry();
 burstGeo.setAttribute('position',new T.Float32BufferAttribute(burstPositions,3));
 const burst=new T.Points(burstGeo,new T.PointsMaterial({transparent:true,color:0xffd89a,blending:T.AdditiveBlending,depthWrite:false,size:.024}));
 burst.renderOrder=23;scene.add(burst);
 const blast=mesh(unit,shader(`
   varying vec2 vUv;
   uniform float strength,age;
   void main(){
     vec2 p=vUv-.5;
     float r=length(p), a=atan(p.y,p.x);
     float rays=pow(.5+.5*sin(a*35.+sin(a*13.+age)*4.),5.);
     float glow=exp(-r*14.)+exp(-r*36.)*3.5+rays*exp(-r*11.)*.47;
     glow+=exp(-abs(p.y)*360.-abs(p.x)*6.)*1.1;
     glow+=.38*exp(-abs(r-.105-.005*sin(a*7.+age))*190.);
     gl_FragColor=vec4(vec3(1.,.56,.22)*glow,strength*(1.-smoothstep(.35,.5,r)));
   }`,{strength:0,age:0},true),18);
  
 function fallback(){
   lost=true;canvas.hidden=true;document.querySelector('#planet').classList.remove('live');space.hidden=layer.hidden=false;
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});
 canvas.addEventListener('webglcontextrestored',()=>{lost=canvas.hidden=false;wake()});
 renderer.debug.onShaderError=fallback;
 screen.insertBefore(canvas,screen.querySelector('#grade'));
 let width,height;
 return ({p,w,h,mobile,mx,my,time,frames,impact,flash,globe:map,summoned})=>{
   if(lost)return;
   if(w!==width||h!==height){
     width=w;height=h;camera.aspect=w/h;camera.updateProjectionMatrix();
     renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(1500000/(w*h))));
     renderer.setSize(w,h,false);
   }
   const wave=Math.sin(Math.PI*p),bank=wave*wave;
   camera.position.copy(track(p));
   camera.position.x+=mx*.55+Math.sin(time*.38)*.14;
   camera.position.y-=my*.33+Math.cos(time*.31)*.095;
   camera.rotation.set(.055*bank*Math.cos(p*4.1)-my*.018,
     .105*bank*Math.sin(p*3.1)+mx*.027,
     .21*wave*bank+.016*Math.sin(time*.41));
   camera.fov=48+bank*9+flash*6;
   camera.updateProjectionMatrix();
   const span=2*Math.tan(camera.fov*Math.PI/360);
   const at=(obj,u,v,z)=>{
     obj.position.set(u*z*span*w/h,v*z*span,-z).applyQuaternion(camera.quaternion).add(camera.position);
   };
   at(sky,0,0,101);sky.quaternion.copy(camera.quaternion);sky.scale.set(101*span*w/h,101*span,1);
   const fog=sky.material.uniforms;
   fog.travel.value=p;fog.clock.value=time;fog.aspect.value=w/h;
   fog.light.value.copy(hues[Math.floor(p)]).lerp(hues[Math.ceil(p)],p%1);
   plates.forEach((m,k)=>{
     const {a,d,cx,cy,fw,fit}=frames[k];
     m.visible=loaded&&a>.001;
     if(!m.visible)return;
     const z=(k===4?16:10)-d*9;
     at(m,cx/w-.5,.5-cy/h,z);
     m.scale.set(fw/h*z*span,fit/h*z*span,1);
     m.quaternion.copy(camera.quaternion);
     m.rotateY(.55*d);m.rotateZ(.10*d);
     const amount=frames[k].green;
     if(k===0||k===7){
       m.rotateY(mx*.09+Math.sin(amount*Math.PI)*.085);
       m.rotateX(my*.09);
     }
     m.material.uniforms.amount.value=amount;
     m.material.uniforms.opacity.value=k===7?frames[0].a:a;
   });
   const ease=T.MathUtils.smoothstep;
   const reveal=ease(p,4.22,4.87);
   const ratio=Math.min(1,w/h);
   // Keep the collision in the lens as the camera banks past the last gate.
   const depth=camera.position.z+151;
   focus.set(0,depth*span*.104,-depth).applyQuaternion(camera.quaternion).add(camera.position);
   const end=ease(p,5.58,5.98);
   const fireball=ease(p,5.52,5.81)*(1-ease(p,6.18,6.75));
   blast.visible=fireball>0;
   blast.position.copy(focus);
   blast.position.z+=1.3;
   blast.lookAt(camera.position);
   blast.scale.setScalar((camera.position.z-focus.z)*span*(1.2+flash*.6)*Math.min(1,ratio+.3));
   blast.material.uniforms.strength.value=fireball*(.9+flash);
   blast.material.uniforms.age.value=time*.22+p*4;
   worlds.forEach(({sphere,glow},k)=>{
     const leg=p-k, crossing=ease(leg,.085,.4)*(1-ease(leg,.57,.87));
     const opacity=Math.max(reveal,crossing);
     sphere.visible=glow.visible=opacity>.002;
     if(!sphere.visible)return;
     let r;
     if(p<3.16){
       // Fixed horizon. As the camera approaches, its apparent size grows naturally.
       sphere.position.copy(track(k+.5));
       sphere.position.z-=11.8;
       sphere.position.x+=[-3.6,3.1,2.8][k]*ratio;
       sphere.position.y+=[-.55,.35,.22][k];
       r=5.2*(mobile?.74:1);
     }else{
       const z=camera.position.z-focus.z;
       const approach=ease(p,4.34,5.14);
       const angle=k*Math.PI*2/3-.15+(p-5)*.48+.05*Math.sin(time*.36);
       const spread=(1-impact*.83)*(.69-.425*approach);
       sphere.position.copy(focus);
       sphere.position.x-=Math.cos(angle)*spread*z*span*(mobile?.91*w/h:Math.min(1.45,w/h));
       sphere.position.y+=Math.sin(angle)*spread*z*span*(mobile?.59:.40);
       if(!mobile){
         const line=1-ease(p,5.16,5.56);
         sphere.position.x=T.MathUtils.lerp(sphere.position.x,focus.x+(k-1)*.244*w/h*z*span,line*approach);
       }
       sphere.position.z+=Math.cos(angle*2+.75)*1.35*(1-impact)+k*.12;
       r=ratio*(mobile?7.40-.68*k:6.1-.36*k)*(1-.54*impact)*(1+.35*end);
     }
     sphere.scale.setScalar(r);glow.scale.setScalar(r*3.05);
     glow.position.copy(sphere.position);
     glow.lookAt(camera.position);
     sphere.material.uniforms.clock.value=time+p*5;
     sphere.material.uniforms.fracture.value=end;
     if(end===1)sphere.visible=glow.visible=false;
     sphere.material.uniforms.opacity.value=opacity;
     glow.material.uniforms.opacity.value=opacity*(1-end)*(1+flash);
     sphere.renderOrder=3+Math.round((sphere.position.z-focus.z+2)*.5);
   });
   foundry({p,time,camera,worlds,w,h,flash,impact,focus});
   sculpt({p:summoned?p:-1,camera,time,w,h});
   realms(map,camera,span,w,h);
   shards.forEach(({shard,x,y,z,size,spin})=>{
     shard.visible=p>.26&&p<6.62;
     if(!shard.visible)return;
     const depth=1.5+((z-10*p+54)%18);
     const zoom=1.19-.025*depth;
     at(shard,x*zoom+mx*.09/depth,y*zoom+.022*Math.sin(time*.3+z)+my*.12/depth,depth);
     const s=Math.min(.085,size)*Math.min(w/h,1)*Math.min(1,depth-1.5)*Math.min(1,19.5-depth)*2.35*(1-.8*impact);
     shard.scale.set(s*.26,s,s*.11);
     shard.rotation.set(spin+time*.09,z+p*2,-x*1.6+.65*Math.sin(spin+time*.13));
   });
   burst.visible=p>5.65&&p<6.33;
   if(burst.visible){
     const progress=Math.min(1,(p-5.65)/.68);
     burst.position.copy(focus);
     burst.scale.setScalar(29*progress);
     burst.material.size=.09;
     burst.material.opacity=Math.sin(progress*Math.PI)*.94;
   }
   dust.material.uniforms.clock.value=time;
   dust.material.uniforms.scale.value=h*renderer.getPixelRatio()*(.127+flash*.18);
   renderer.render(scene,camera);
   if(!lost){layer.hidden=loaded;space.hidden=true}
 };
};
