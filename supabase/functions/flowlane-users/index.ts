import { createClient } from 'npm:@supabase/supabase-js@2.57.4'
const headers={'Access-Control-Allow-Origin':'https://flowlane-kanban.courteoussunbird64.chatgpt.site','Access-Control-Allow-Headers':'authorization, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store'}
const reply=(data,status=200)=>Response.json(data,{headers,status})
const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}})
const api=db.auth.admin
Deno.serve(async req=>{
 if(req.method==='OPTIONS') return new Response('ok',{headers})
 if(req.method!=='POST')return reply({},405)
 try{
 const {action,email,password,id,role,active}=await req.json()
 const token=req.headers.get('Authorization')?.replace(/^Bearer /,'')||''
 const valid=typeof password==='string'&&password.length>=12&&password.length<=72
 
 const {data:{user}}=await db.auth.getUser(token)
 if(!user || !['admin','member'].includes(user.app_metadata.flow_role)||user.app_metadata.flow_active!==true)return reply({error:'Access denied'},403)
 if(action==='password'&&valid){
 const {error}=await api.updateUserById(user.id,{password,app_metadata:{flow_setup:false}})
 return error?reply({error:error.message},400):reply({ok:true})
 }
 if(user.app_metadata.flow_setup || (action!=='directory' && user.app_metadata.flow_role!=='admin'))return reply({error:'Admin required'},403)
 if(action==='list'||action==='directory'){
 const users=[]
 for(let page=1;;page++){
 const {data,error}=await api.listUsers({page,perPage:100})
 if(error)throw error
 for(const u of data.users)if(['admin','member'].includes(u.app_metadata.flow_role)&&u.email)users.push({email:u.email,id:u.id,role:u.app_metadata.flow_role,active:u.app_metadata.flow_active})
 if(data.users.length<100)break
 }
 if(action==='directory')return reply({users:users.filter(u=>u.active===true).map(({id,email})=>({id,email}))})
 return reply({users})
 }
 if(action==='create'&&valid&&role==='member'){
 const {error}=await api.createUser({email,password,email_confirm:true,app_metadata:{flow_role:role,flow_active:true,flow_setup:true}})
 return error?reply({error:error.message},400):reply({ok:true})
 }
 if(action==='access'&&typeof active==='boolean'&&id!==user.id&&/^[a-f0-9-]{36}$/.test(id)){
 const {data}=await api.getUserById(id)
 if(data.user?.app_metadata.flow_role!=='member')return reply({error:'Only members can be suspended'},403)
 const {error}=await api.updateUserById(id,{app_metadata:{flow_active:active},ban_duration:active?'none':'876000h'})
 return error?reply({error:error.message},400):reply({ok:true})
 }
 return reply({error:'Invalid request'},400)
 }catch{return reply({error:'Request failed'},400)}
})