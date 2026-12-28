import {build} from 'esbuild';
import assert from 'node:assert/strict';
const js=await build({entryPoints:['src/paths.ts'],bundle:true,write:false,format:'esm'});
const {validatePath,paths,savePath,deletePath}=await import('data:text/javascript;base64,'+Buffer.from(js.outputFiles[0].contents).toString('base64'));
const origin='https://example.org';
const old={origin,version:1,buttons:['Settings','Grid']};
const key='stepora.buttons.v1:'+origin;
const db={[key]:old};
globalThis.chrome={storage:{local:{
  get:async k=>k?{[k]:db[k]}:{...db},
  set:async data=>Object.assign(db,data),
  remove:async keys=>keys.forEach(k=>delete db[k])
}}};
assert.equal((await savePath(old)).id,key);
for(const patch of [{version:2},{origin:'http://example.org'},{origin:'https://example.org/path'},{origin:'https://user@example.org'},{origin:'file:///'},{buttons:['Pay']},{buttons:['Delete']},{buttons:['<img>']},{text:'PRIVATE'},{buttons:Array(21).fill('Grid')}]){
  assert.equal(validatePath({...old,...patch}),null);
}
const dark={...old,buttons:['Settings','Dark']};
const [a,b]=await Promise.all([savePath(dark),savePath({...old,buttons:['Light']})]);
await savePath(dark);
await savePath({...dark,origin:'https://other.example'});
assert.equal((await paths(origin)).length,3);
assert.equal((await paths(origin))[0].id,a.id);
await deletePath(a.id);
assert.deepEqual((await paths(origin)).map(p=>p.id).sort(),[key,b.id].sort());
assert.deepEqual(db[key],old);
assert.equal((await paths('https://other.example')).length,1);
console.log('PASS legacy guide, concurrent saves, deduplication, isolated deletion and invalid transfer data');
