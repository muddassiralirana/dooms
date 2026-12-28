// One geometry extractor for the Blender scene and standalone binary glTF.
window.collectParts=function(T,title){
  const assert=value=>{if(!value)throw Error('Invalid model geometry')};
  const {island}=window.realmKit(T);
  const groups={};
  const point=new T.Vector3(),matrix=new T.Matrix4();
  function collect(name,root){
    root.updateMatrixWorld(true);
    root.traverse(o=>{
      if(!o.isMesh)return;
      const m=o.material,g=o.geometry,p=g.attributes.position;
      const id=[name,m.color.getHexString(),m.type,g.type].join('.');
      const batch=groups[id]??={name,color:m.color.toArray(),metal:m.metalness||0,
        rough:m.roughness||.45,glow:m.isMeshBasicMaterial||false,
        smooth:/Sphere|Torus|Tube|Buffer/.test(g.type)&&!m.flatShading,vertices:[],faces:[]};
      for(let j=0;j<(o.isInstancedMesh?o.count:1);j++){
        if(o.isInstancedMesh){o.getMatrixAt(j,matrix);matrix.premultiply(o.matrixWorld)}
        else matrix.copy(o.matrixWorld);
        const offset=batch.vertices.length;
        for(let i=0;i<p.count;i++){
          point.fromBufferAttribute(p,i).applyMatrix4(matrix);
          const coords=[point.x,-point.z,point.y].map(n=>+n.toFixed(6));
          assert(coords.every(Number.isFinite));
          batch.vertices.push(coords);
        }
        for(let i=0;i<(g.index?.count??p.count);i+=3){
          const face=[0,1,2].map(k=>(g.index?g.index.getX(i+k):i+k)+offset);
          assert(face.every(n=>n>=offset&&n<batch.vertices.length));
          batch.faces.push(face);
        }
      }
    });
  }
  if(title!=='Battleworld')collect('Doom',window.buildDoom(T).bust);
  if(title!=='Doom')['Latveria','Valhalla','Earth','Baxter Tower','Westchester','Wakanda','Talokan','Watchtower']
    .forEach((name,i)=>collect(name,island(i)));
  return groups;
};
window.modelBlob=function(T,groups,title){
  const doc={asset:{version:'2.0',generator:'Doomsday fan site'},scene:0,
    scenes:[{name:title,nodes:[]}],nodes:[],meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[]};
  const bytes=[],nodes=new Map();
  let size=0;
  function attribute(values,index,bounds={}){
    const data=new Uint8Array(values.buffer,values.byteOffset,values.byteLength);
    const bufferView=doc.bufferViews.length;
    bytes.push(data);
    doc.bufferViews.push({buffer:0,byteOffset:size,byteLength:data.length,target:index?34963:34962});
    size+=data.length;
    return doc.accessors.push({bufferView,componentType:index?5125:5126,count:values.length/(index?1:3),
      type:index?'SCALAR':'VEC3',...bounds})-1;
  }
  for(const part of Object.values(groups)){
    if((title==='Doom')!==(part.name==='Doom'))continue;
    const {name,color,glow,metal,rough}=part;
    if(!nodes.has(name)){
      const mesh=doc.meshes.length,angle=mesh*Math.PI/4;
      const translation=name==='Doom'?[0,0,0]:[5.7*Math.sin(angle),.55*Math.sin(angle*3),5.7*Math.cos(angle)];
      doc.scenes[0].nodes.push(doc.nodes.length);
      doc.nodes.push({name,mesh,translation});
      nodes.set(name,mesh);
      doc.meshes.push({name,primitives:[]});
    }
    const geom=new T.BufferGeometry();
    const coords=part.vertices.flatMap(([x,y,z])=>[x,z,-y]);
    geom.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    geom.setIndex(part.faces.flat());
    geom.computeVertexNormals();geom.computeBoundingBox();
    const {min,max}=geom.boundingBox;
    const attributes={POSITION:attribute(geom.attributes.position.array,false,{min:min.toArray(),max:max.toArray()})};
    if(part.smooth)attributes.NORMAL=attribute(geom.attributes.normal.array,false);
    const indices=attribute(new Uint32Array(geom.index.array),true);
    const material=doc.materials.push({name:name+' '+doc.materials.length,doubleSided:true,
      pbrMetallicRoughness:{baseColorFactor:[...color,1],metallicFactor:metal,roughnessFactor:rough},
      emissiveFactor:glow?color:[0,0,0]})-1;
    doc.meshes[nodes.get(name)].primitives.push({attributes,indices,material});
  }
  doc.buffers.push({byteLength:size});
  const json=new TextEncoder().encode(JSON.stringify(doc));
  const padding=new Uint8Array((4-json.length%4)%4).fill(32);
  const len=json.length+padding.length;
  return new Blob([new Uint32Array([0x46546c67,2,28+len+size,len,0x4e4f534a]),
    json,padding,new Uint32Array([size,0x004e4942]),...bytes],{type:'model/gltf-binary'});
};

if(typeof document!=='undefined'){
  for(const button of document.querySelectorAll('[data-export]')){
    button.onclick=()=>{
      const title=button.dataset.export;
      if(!window.THREE){button.textContent='Three.js unavailable';return}
      const blob=modelBlob(THREE,collectParts(THREE,title),title);
      const link=document.createElement('a');
      link.href=URL.createObjectURL(blob);link.download=title+'.glb';
      link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    };
  }
}
