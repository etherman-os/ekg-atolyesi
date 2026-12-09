import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
const root=resolve(process.env.EKG_DIR||'public');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2','.glb':'model/gltf-binary','.webp':'image/webp','.txt':'text/plain; charset=utf-8','.md':'text/plain; charset=utf-8','.xml':'application/xml'};
createServer(async(req,res)=>{
 try {
  const url=new URL(req.url,'http://localhost');
  let file=resolve(root,'.'+decodeURIComponent(url.pathname));
  if(file!==root&&!file.startsWith(root+sep))throw Error('path');
  if((await stat(file)).isDirectory())file=resolve(file,'index.html');
  if(!(await stat(file)).isFile())throw Error('file');
  res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  createReadStream(file).pipe(res);
 }catch{res.writeHead(404,{'Content-Type':'text/html; charset=utf-8'});createReadStream(resolve(root,'404.html')).pipe(res)}
}).listen(Number(process.env.PORT||8080),'127.0.0.1',()=>console.log('ECG Workshop: http://localhost:'+(process.env.PORT||8080)));
