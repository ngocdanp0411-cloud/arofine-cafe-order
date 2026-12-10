import {spawnSync} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
const output='docs/design-audit';await mkdir(output,{recursive:true});
const env={...process.env,DO_NOT_TRACK:'1',IMPECCABLE_NO_TELEMETRY:'1',IMPECCABLE_HOME:process.env.IMPECCABLE_HOME??'.local/impeccable-engine'};
const jobs=[
 ['impeccable.json','.agents/skills/impeccable/scripts/impeccable',['detect','--json','src/']],
 ['hallmark-storefront.json',process.execPath,['.agents/skills/hallmark/scripts/sloplint.mjs','src/index.html','src/styles.css','src/refinements.css','--genre','editorial','--json']],
 ['hallmark-admin.json',process.execPath,['.agents/skills/hallmark/scripts/sloplint.mjs','src/admin.html','src/styles.css','src/refinements.css','--scope','app','--genre','editorial','--json']],
];
const results=[];
for(const [name,command,args] of jobs){
 const result=spawnSync(command,args,{env,encoding:'utf8',maxBuffer:16*1024*1024,timeout:55000});
 await writeFile(output+'/'+name,result.stdout||'');
 if(result.stderr)await writeFile(output+'/'+name+'.stderr.txt',result.stderr);
 results.push({report:output+'/'+name,exitCode:result.status,error:result.error?.message??null,verification:'static source only; no browser/render execution'});
}
await writeFile(output+'/summary.json',JSON.stringify(results,null,2)+'\n');
console.log(JSON.stringify(results));
if(results.some(r=>r.exitCode!==0))process.exitCode=2;
