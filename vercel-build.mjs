import app from './index.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
const response=await app.fetch(new Request('https://localhost/'))
let html=await response.text()
if(!html.includes('fetch(base+path,')||!html.includes('id="violet"'))throw Error('Unexpected Flowlane source')
html=html.replace('fetch(base+path,', "fetch(path==='/functions/v1/flowlane-users'?'/api/members':base+path,")
 .replace("connect-src https:", "connect-src 'self' https:")
const script=html.match(/<script nonce="([^"]+)">([\s\S]*?)<\/script>/)
const hash=createHash('sha256').update(script[2].replace(/\r\n?/g,'\n')).digest('base64')
html=html.replace('nonce-'+script[1],'sha256-'+hash).replace(script[0],()=>'<script>'+script[2]+'</script>')
if(!html.includes("script-src 'sha256-")||html.includes('sb_secret_')||html.includes('WORKSPACE_KEY'))throw Error('Unexpected build output')
await mkdir('public',{recursive:true})
await writeFile('public/index.html',html)
