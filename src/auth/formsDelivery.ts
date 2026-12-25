import {supabase} from "@/auth/supabaseClient";

export async function verifyEnquiryAddress(input:{action:"status"|"begin"|"confirm";websiteId:string;formId:string;expectedEmail:string;code?:string}){
  if(!supabase)return {code:"unavailable"};
  const {data,error}=await supabase.functions.invoke<{code:string;state?:string}>("forms-management",{body:input});
  if(data?.code)return data;
  const context=(error as {context?:unknown}|null)?.context;
  if(context instanceof Response){
    const value=await context.json().catch(()=>null) as {code?:string}|null;
    if(value?.code)return {code:value.code};
  }
  return {code:"unavailable"};
}
