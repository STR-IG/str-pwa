import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS={
  "Access-Control-Allow-Origin":"https://str-ig.github.io",
  "Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods":"POST, OPTIONS",
  "Content-Type":"application/json"
};
const enc=new TextEncoder();
const respond=(body:Record<string,unknown>,status=200)=>new Response(JSON.stringify(body),{status,headers:CORS});

async function hashCode(email:string, code:string, secret:string){
  const key=await crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  const sig=await crypto.subtle.sign("HMAC",key,enc.encode(`str-ig-partner-otp|${email}|${code}`));
  return [...new Uint8Array(sig)].map(b=>b.toString(16).padStart(2,"0")).join("");
}

Deno.serve(async(req)=>{
  if(req.method==="OPTIONS") return new Response("ok",{headers:CORS});
  if(req.method!=="POST") return respond({ok:false},405);

  try{
    const body=await req.json().catch(()=>({}));
    const email=String(body?.email??"").trim().toLowerCase();
    const code=String(body?.code??"").replace(/\D/g,"").slice(0,6);
    if(!email || !email.includes("@") || code.length!==6) return respond({ok:false,reason:"invalid_input"});

    const url=Deno.env.get("SUPABASE_URL");
    const service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if(!url || !service) return respond({ok:false,reason:"server"});
    const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});

    const {data:allowed}=await admin.from("dubi_test_reader").select("uid").eq("login",email).eq("active",true).maybeSingle();
    if(!allowed) return respond({ok:false,reason:"not_allowed"});

    const {data:row,error}=await admin.from("partner_login_otp")
      .select("id,code_hash,expires_at,attempts,max_attempts,consumed_at")
      .eq("email",email).order("created_at",{ascending:false}).limit(1).maybeSingle();

    if(error || !row) return respond({ok:false,reason:"invalid_or_expired"});
    if(row.consumed_at || row.attempts>=row.max_attempts || new Date(row.expires_at).getTime()<Date.now()){
      return respond({ok:false,reason:"invalid_or_expired"});
    }

    const incoming=await hashCode(email,code,service);
    const nextAttempts=row.attempts+1;
    if(incoming!==row.code_hash){
        return respond({ok:false,reason:nextAttempts>=row.max_attempts?"locked":"wrong_code",attempts_left:Math.max(0,row.max_attempts-nextAttempts)});
    }

    const consumedAt=new Date().toISOString();
    const {data:consumed,error:consumeError}=await admin.from("partner_login_otp")
      .update({attempts:nextAttempts,consumed_at:consumedAt})
      .eq("id",row.id).eq("attempts",row.attempts).is("consumed_at",null)
      .select("id").maybeSingle();
    if(consumeError || !consumed) return respond({ok:false,reason:"invalid_or_expired"});

    const {data:account,error:accountError}=await admin.auth.admin.getUserById(allowed.uid);
    if(accountError || account.user?.email?.toLowerCase()!==email || !account.user.email_confirmed_at) return respond({ok:false,reason:"not_allowed"});
    const {data:linkData,error:linkError}=await admin.auth.admin.generateLink({type:"magiclink",email});
    if(linkError || !linkData?.properties?.hashed_token){
      console.error("PARTNER_OTP_GENERATE_LINK_ERROR",linkError?.message??"missing hashed token");
      return respond({ok:false,reason:"server"});
    }

    return respond({
      ok:true,
      verified:true,
      token_hash:linkData.properties.hashed_token,
      token_type:"magiclink"
    });
  }catch(e){
    console.error("PARTNER_OTP_VERIFY_ERROR",e);
    return respond({ok:false,reason:"server"});
  }
});
