import assert from 'node:assert/strict';
import {build} from 'esbuild';
const bundle=await build({entryPoints:['src/search.ts'],bundle:true,write:false,format:'esm'});
const {findGuides,toolbarGoal}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
const cards=['Dark','Light','Grid','List'].map(x=>({title:'https://example.org',steps:['Settings',x]}));
cards.push({title:'Merit scholarship',steps:['Apply','Year','Programme','District','Preview'],link:'practice'});
const examples=[
 ['dark mode kaise lagaye',0],['turn on night theme',0],['डार्क मोड चालू करें',0],['কালো থিম চাই',0],
 ['switch to day mode',1],['white background please',1],['গ্রিড ভিউ চাই',2],['show rows please',3],
 ['how do I get financial aid',4],['छात्रवृत्ति कैसे',4],['জেলা চাই',4],['course kaise change kare',4],
 ['my college year',4],['check my application',4]
];
let literal=0;
for(const [query,i] of examples){
  if(findGuides(cards,query,false).matches.includes(cards[i]))literal++;
  assert.deepEqual(findGuides(cards,query,true).matches,[cards[i]],query);
}
for(const q of ['unknown','mode','dark light','dark mode off','delete account','night mode nahi','dark mode light mode','थीम','ভিউ']){
  assert.equal(findGuides(cards,q,true).matches.length,0,q);
}
assert.equal(findGuides(cards,'settings',true).matches.length,4);
assert.equal(findGuides(cards.slice(1),'night mode',true).matches.length,0);
assert.equal(findGuides([{title:'demo',steps:['Dark','Light']}],'night mode',true).matches.length,0);
for(const s of ['Search','Options','Show','Settings'])assert.equal(toolbarGoal(s),undefined);
const variants=['Night mode','Ease of access','Language settings','Help centre','Search filters','List view']
  .map(step=>({title:'Site',steps:['Menu',step]}));
for(const [i,q] of ['night theme','सुगम्यता','bhasha kaise badle','সাহায্য','फ़िल्टर','show rows'].entries()){
  assert.deepEqual(findGuides(variants,q,true).matches,[variants[i]],q);
}
for(const q of ['never enable night theme','not dark mode','भाषा नहीं','help language']){
  assert.deepEqual(findGuides(variants,q,true).matches,[],q);
}
console.log('PASS curated search cases, literal '+literal+'/'+examples.length+', smart '+examples.length+'/'+examples.length+', ambiguity, exclusions and missing guides');
