import { createClient } from "npm:@supabase/supabase-js@2";
import { createResendProvider, handleFormsRequest, type FormServiceOptions } from "./forms.ts";

export function serveForms(mode:"management"|"submissions"|"worker") {
  const env=(name:string)=>Deno.env.get(name)?.trim()??"";
  const url=env("SUPABASE_URL"),serviceKey=env("SUPABASE_SERVICE_ROLE_KEY");
  const admin=url&&serviceKey?createClient(url,serviceKey,{auth:{persistSession:false,autoRefreshToken:false}}):null;
  const key=env("FORMS_RESEND_KEY"),from=env("FORMS_SENDER");
  const configuration:FormServiceOptions = {
    appOrigin:env("FORMS_APP_ORIGIN"),pepper:env("FORMS_HASH_SECRET"),workerSecret:env("FORMS_WORKER_SECRET"),
    management:Boolean(admin)&&env("FORMS_MANAGEMENT_ENABLED")==="true",
    submissions:Boolean(admin)&&env("FORMS_PUBLIC_ENABLED")==="true",
    worker:Boolean(admin)&&env("FORMS_WORKER_ENABLED")==="true",
    email:key&&from&&env("FORMS_EMAIL_ENABLED")==="true"?createResendProvider(key,from):undefined,
    backend:{
      async owner(token){
        if(!admin)return null;
        const {data,error}=await admin.auth.getUser(token);
        return error?null:data.user?.id??null;
      },
      async rpc(method,args){
        if(!admin)throw new Error("Unavailable");
        const {data,error}=await admin.rpc(method,args??{});
        if(error)throw new Error("Unavailable");
        return data;
      },
    },
  };
  Deno.serve((request)=>handleFormsRequest(mode,request,configuration));
}
