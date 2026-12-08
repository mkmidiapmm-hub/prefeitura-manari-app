import test from 'node:test';
import assert from 'node:assert/strict';
import {createHandler,validDecision} from '../supabase/functions/education-diary-status/handler.mjs';

const key='a'.repeat(64);
const decision={
  source_project:'fuinhvqwmwmjxxjvmhfs',event_id:'00000000-0000-4000-8000-000000000001',
  revision:1,request_id:'00000000-0000-4000-8000-000000000002',
  protocol:'TESTE-TECNICO',school_id:'00000000-0000-4000-8000-000000000003',
  status:'pendencia',note:'Apresentar o documento solicitado.',
  event_at:'2026-12-08T20:00:00.000Z',enrollment_confirmed:false
};
const request=(body=decision,credential=key)=>new Request('https://example.invalid/',{
  method:'POST',headers:{'X-Integration-Key':credential},body:JSON.stringify(body)
});

test('accepts authenticated decision and returns the database acknowledgement',async()=>{
  let calls=0;
  const handle=createHandler(async(payload,credential)=>{
    calls++;assert.deepEqual(payload,decision);assert.equal(credential,key);
    return {data:{received:true,applied:true,outcome:'applied'}};
  });
  const result=await handle(request());
  assert.equal(result.status,200);assert.equal(calls,1);
  assert.equal(result.headers.get('Cache-Control'),'no-store');
  assert.deepEqual(await result.json(),{received:true,applied:true,outcome:'applied'});
});
test('duplicate and stale decisions are acknowledged without claiming a new application',async()=>{
  for(const outcome of ['duplicate','stale','conflict']){
    const result=await createHandler(async()=>({data:{received:true,applied:false,outcome}}))(request());
    assert.equal(result.status,200);assert.equal((await result.json()).applied,false);
  }
});
test('rejects missing or wrong credentials and does not expose database error detail',async()=>{
  let calls=0;
  const handle=createHandler(async()=>{calls++;return {error:{code:'28000',message:'sensitive'}};});
  assert.equal((await handle(request(decision,''))).status,401);assert.equal(calls,0);
  const result=await handle(request());assert.equal(result.status,401);
  assert.equal(calls,1);assert.equal(JSON.stringify(await result.json()).includes('sensitive'),false);
});
test('rejects wrong source, extra personal data, invalid status and unconfirmed enrollment',async()=>{
  for(const patch of [
    {source_project:'another-project'},{student_name:'must not be transmitted'},
    {status:'confirmado'},{status:'matriculada',enrollment_confirmed:false},
    {event_at:'invalid'},{revision:0},{revision:1.5},{note:'x'.repeat(2001)}
  ]){
    const payload={...decision,...patch};assert.equal(validDecision(payload),false);
    let called=false;
    assert.equal((await createHandler(async()=>{called=true;})(request(payload))).status,400);
    assert.equal(called,false);
  }
  assert.equal(validDecision({...decision,status:'matriculada',enrollment_confirmed:true}),true);
});
test('rejects oversized UTF-8 and malformed JSON before making any database call',async()=>{
  const handle=createHandler(async()=>{throw Error('must not be reached');});
  const oversized=new Request('https://example.invalid/',{method:'POST',headers:{'X-Integration-Key':key},body:'á'.repeat(7000)});
  assert.equal((await handle(oversized)).status,413);
  const malformed=new Request('https://example.invalid/',{method:'POST',headers:{'X-Integration-Key':key},body:'{'});
  assert.equal((await handle(malformed)).status,400);
});
test('only POST is accepted; temporary failures are retryable and never acknowledged',async()=>{
  const get=await createHandler(async()=>({}))(new Request('https://example.invalid/'));
  assert.equal(get.status,405);
  for(const receive of [async()=>({error:{code:'08006',message:'internal'}}),async()=>({data:null}),async()=>{throw Error('internal');}]){
    const result=await createHandler(receive)(request());assert.equal(result.status,503);
    assert.equal((await result.json()).received,undefined);
  }
});
