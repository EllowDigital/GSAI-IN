// @vitest-environment node
import {expect,it,vi} from 'vitest';
import {withCors} from '../supabase/functions/_shared/cors';
const request=(origin,method='OPTIONS')=>new Request('https://example.invalid',{method,headers:{origin,'Access-Control-Request-Headers':'apikey, authorization, content-type'}});
it.each(['http://localhost:8080','https://localhost:5173','http://127.0.0.1:9000','http://[::1]:5173','https://ghataksportsacademy.com','https://www.ghataksportsacademy.com'])('handles preflight and error responses for %s', async origin=>{
  const action=vi.fn(async()=>Response.json({error:'Unauthorized'},{status:401}));
  const serve=withCors(action);
  const pre=await serve(request(origin));
  expect(pre.status).toBe(204);
  expect(action).not.toHaveBeenCalled();
  for (const name of ['apikey','authorization','content-type','x-client-info','x-test-key'])expect(pre.headers.get('access-control-allow-headers')).toContain(name);
  const post=await serve(request(origin,'POST'));
  expect(post.status).toBe(401);
  const get=await serve(request(origin,'GET'));
  expect(get.status).toBe(405);
  for(const r of [pre,post,get]){
    expect(r.headers.get('access-control-allow-origin')).toBe(origin);
    expect(r.headers.get('vary')).toContain('Origin');
  }
});
it.each(['null','https://localhost.attacker.example','https://ghataksportsacademy.com.attacker.example','https://example.invalid','http://localhost@evil.example'])('rejects untrusted origin %s',async origin=>{
 const handle=vi.fn();
 const r=await withCors(handle)(request(origin));
 expect(r.status).toBe(403);
 expect(r.headers.has('access-control-allow-origin')).toBe(false);
 expect(handle).not.toHaveBeenCalled();
});
it('preserves headers without leaking a thrown error',async()=>{
 const log=vi.spyOn(console,'error').mockImplementation(()=>{});
 try{
   const r=await withCors(async()=>{throw Error('fixture details')})(request('http://localhost:8080','POST'));
   expect(r.status).toBe(500);
   expect(r.headers.get('access-control-allow-origin')).toBe('http://localhost:8080');
   expect(await r.text()).not.toContain('fixture details');
 }finally{log.mockRestore()}
});
