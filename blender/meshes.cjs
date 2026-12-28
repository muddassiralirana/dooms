// Optional Blender bridge. Run with Node 18+. No packages needed.
const {createHash}=require('node:crypto');
const vm=require('node:vm');
const assert=require('node:assert/strict');
global.window={};
require('../models/export.js');
require('../rendering/doom.js');
require('../rendering/realms.js');

async function exportMeshes(){
  const response=await fetch('https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.min.js');
  const source=await response.text();
  assert.equal(createHash('sha256').update(source).digest('hex'),
    '170c6789f43217c96b3170f4b42fafe135de7f7cd48497a4218f9757ee1d49fa','Unexpected Three.js build');
  const T={};
  vm.runInNewContext(source,{exports:T,module:{exports:T}}, {timeout:5000});
  const groups=window.collectParts(T);
  if(process.argv.includes('--check')||process.argv.includes('--glb')){
    const fs=require('node:fs'),path=require('node:path');
    for(const title of ['Doom','Battleworld']){
      const blob=window.modelBlob(T,groups,title);
      const data=Buffer.from(await blob.arrayBuffer());
      assert.equal(data.readUInt32LE(8),data.length);
      const offset=20+data.readUInt32LE(12);
      const doc=JSON.parse(data.subarray(20,offset).toString());
      assert.equal(doc.nodes.length,title==='Doom'?1:8);
      assert.equal(doc.buffers[0].byteLength,data.length-offset-8);
      const tris=doc.accessors.filter(a=>a.type==='SCALAR').reduce((n,a)=>n+a.count/3,0);
      console.log(title,tris,'triangles',data.length,'bytes');
      const out=path.join(__dirname,'..','models',title+'.glb');
      if(process.argv.includes('--glb')&&!fs.existsSync(out))fs.writeFileSync(out,data,{flag:'wx'});
    }
  }else process.stdout.write(JSON.stringify(groups));
}
exportMeshes().catch(e=>{console.error(e.message);process.exitCode=1});
