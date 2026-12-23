const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('classic command queue checks shared consent before execution and before returning private data', async () => {
  let complete, valid=true, ran=false;
  const context=vm.createContext({window:{},GLOW_CMDS:{snapshot:{params:[],fn:()=>new Promise(resolve=>{complete=resolve;})},select:{params:[],fn:()=>{ran=true;}}},
    CmdError:Error,GLOW_API:'test',randSeed:1,setTimeout,clearTimeout});
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../../src/api/run.js'),'utf8'),context);
  const guard=()=>{if(!valid)throw Error('revoked');};
  const first=context.window.glow.run('snapshot',{},guard);await Promise.resolve();
  const second=context.window.glow.run('select',{},guard);
  const rejected=[assert.rejects(first,/revoked/),assert.rejects(second,/revoked/)];
  valid=false;complete('private-bytes');await Promise.all(rejected);assert.equal(ran,false);
});
