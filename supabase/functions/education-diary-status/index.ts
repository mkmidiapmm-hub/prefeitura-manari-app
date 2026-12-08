import {createClient} from 'npm:@supabase/supabase-js@2.120.0';
import {createHandler} from './handler.mjs';

const admin = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  {auth:{persistSession:false,autoRefreshToken:false}}
);
Deno.serve(createHandler((payload:unknown,key:string) =>
  admin.rpc('edu_receive_diary_status',{p_payload:payload,p_key:key})
));
