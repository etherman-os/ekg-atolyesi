import {cp,mkdir,rm,readFile,writeFile,readdir,rename} from 'node:fs/promises';
import {createHash} from 'node:crypto';
await rm('dist',{recursive:true,force:true});
await cp('public','dist',{recursive:true});
const h=createHash('sha256');
for(const f of (await readdir('public/assets/app')).sort()){h.update(f);h.update(await readFile('public/assets/app/'+f));}
h.update(await readFile('public/style.css'));
const version=h.digest('hex').slice(0,12);
await rename('dist/assets/app','dist/assets/'+version);
await cp('dist/style.css','dist/style-'+version+'.css');
for(const f of ['index.html','en/index.html','es/index.html']){
 const s=await readFile('dist/'+f,'utf8');
 await writeFile('dist/'+f,s.replaceAll('/assets/app/','/assets/'+version+'/').replaceAll('/style.css','/style-'+version+'.css'));
}
console.log('Built dist/ '+version);
