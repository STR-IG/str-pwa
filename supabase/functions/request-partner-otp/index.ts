import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS={
  "Access-Control-Allow-Origin":"https://str-ig.github.io",
  "Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods":"POST, OPTIONS",
  "Content-Type":"application/json"
};
const respond=(body:Record<string,unknown>)=>new Response(JSON.stringify(body),{status:200,headers:CORS});
const generic=()=>respond({ok:true});
const enc=new TextEncoder();

async function hashCode(email:string, code:string, secret:string){
  const key=await crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  const sig=await crypto.subtle.sign("HMAC",key,enc.encode(`str-ig-partner-otp|${email}|${code}`));
  return [...new Uint8Array(sig)].map(b=>b.toString(16).padStart(2,"0")).join("");
}

Deno.serve(async(req)=>{
  if(req.method==="OPTIONS") return new Response("ok",{headers:CORS});
  if(req.method!=="POST") return new Response(JSON.stringify({ok:false}),{status:405,headers:CORS});

  try{
    const body=await req.json().catch(()=>({}));
    const email=String(body?.email??"").trim().toLowerCase();
    if(!email || !email.includes("@") || email.length>254) return generic();

    const url=Deno.env.get("SUPABASE_URL");
    const service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const resend=Deno.env.get("RESEND_API_KEY");
    if(!url || !service || !resend) return generic();

    const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
    const {data:allowed}=await admin.from("dubi_test_reader").select("uid").eq("login",email).eq("active",true).maybeSingle();
    if(!allowed) return generic();

    const since=new Date(Date.now()-60_000).toISOString();
    const {data:recent}=await admin.from("partner_login_otp").select("id").eq("email",email).gte("created_at",since).order("created_at",{ascending:false}).limit(1);
    if(recent?.length) return generic();

    const n=new Uint32Array(1); crypto.getRandomValues(n);
    const code=String(n[0]%1_000_000).padStart(6,"0");
    const hash=await hashCode(email,code,service);
    const expiresAt=new Date(Date.now()+5*60_000).toISOString();

    const {data:inserted,error:insertError}=await admin.from("partner_login_otp").upsert({id:crypto.randomUUID(),email,created_at:new Date().toISOString(),code_hash:hash,expires_at:expiresAt,attempts:0,consumed_at:null},{onConflict:"email"}).select("id").single();
    if(insertError || !inserted) return generic();

    const mail=await fetch("https://api.resend.com/emails",{
      method:"POST",
      headers:{"Authorization":`Bearer ${resend}`,"Content-Type":"application/json"},
      body:JSON.stringify({
        from:"STR-IG <acceso@str-ig.es>",
        to:[email],
        subject:"Acceso de establecimientos STR",
        html:`<h2>Establecimientos STR</h2><p>Tu código de acceso es:</p><h1 style="letter-spacing:6px">${code}</h1><p>Introduce este código en el acceso de establecimientos STR.</p><p>Caduca en 5 minutos y solo puede usarse una vez.</p>`
      })
    });

    if(!mail.ok){
      console.error("PARTNER_OTP_RESEND_ERROR",mail.status);
      await admin.from("partner_login_otp").delete().eq("id",inserted.id);
    }
    return generic();
  }catch(e){
    console.error("PARTNER_OTP_REQUEST_ERROR",e);
    return generic();
  }
});
