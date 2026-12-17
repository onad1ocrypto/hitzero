const fs=require('fs'),esbuild=require('esbuild');
const read=path=>fs.readFileSync(path,'utf8');
const enc=(path,mime)=>'data:'+mime+';base64,'+fs.readFileSync(path).toString('base64');
const fsdir='node_modules/@fontsource/';
const license=['node_modules/three/LICENSE',fsdir+'nunito/LICENSE',fsdir+'lilita-one/LICENSE'].map(read).join('\n\n');
let js=esbuild.buildSync({entryPoints:['src/main.mjs'],write:false,bundle:true,target:['es2020'],platform:'browser',format:'iife',minify:true,legalComments:'inline',logLevel:'warning'}).outputFiles[0].text;
if(fs.existsSync('src/sky.webp'))js=js.replace('__SKY__',enc('src/sky.webp','image/webp'));
const css=read('src/style.css').replace('__HERO__',enc('src/hero.webp','image/webp')).replace('__LILITA__',enc(fsdir+'lilita-one/files/lilita-one-latin-400-normal.woff2','font/woff2')).replace('__NUNITO__',enc(fsdir+'nunito/files/nunito-latin-800-normal.woff2','font/woff2'));
const html=read('src/shell.html')
 .replace('__TAVI_VIDEO__',()=>enc('src/tavi-intro.mp4','video/mp4'))
 .replace('__TAVI_POSTER__',()=>enc('src/tavi-intro-poster.webp','image/webp'))
 .replace('/*STYLE*/',()=>css).replace('/*SCRIPT*/',()=>js).replace('</body>',()=>'<!--\n'+license.replaceAll('--','—')+'\n-->\n</body>');
if(/__(?:LILITA|NUNITO|HERO|TAVI_VIDEO|TAVI_POSTER)__/.test(html))throw Error('Unresolved asset');
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/index.html',html);console.log('Bundled Hit Zero:',Buffer.byteLength(html),'bytes');

