const es=require('esbuild'),fs=require('fs'),p=require('path');const out=process.argv[2];
(async()=>{const o={bundle:true,minify:true,write:false,format:'iife',target:'chrome80',loader:{'.wasm':'base64','.png':'dataurl','.svg':'text','.txt':'text'},define:{'import.meta.url':'""'},external:[],platform:'browser',alias:{fs:'./empty.js',path:'./empty.js'},absWorkingDir:__dirname};
fs.writeFileSync(p.join(__dirname,'empty.js'),'module.exports={}');
const w=await es.build({...o,entryPoints:['worker.js']});
const wk='window.__wk=function(scope){var postMessage=function(m,t){scope.post(m,t)};'+w.outputFiles[0].text+'};\n';
const a=await es.build({...o,entryPoints:['app.js']});
fs.writeFileSync(p.join(out,'app.js'),wk+a.outputFiles[0].text);
const g=fs.readFileSync(p.join(__dirname,'../brand/logo.svg'),'utf8').match(/<g [\s\S]*<\/g>/)[0].replace('fill="#000000"','');
const f=fs.readdirSync(p.join(__dirname,'node_modules/@fontsource-variable/instrument-sans/files')).find(x=>/latin-wght-normal/.test(x)&&!/ext/.test(x));
const fd='data:font/woff2;base64,'+fs.readFileSync(p.join(__dirname,'node_modules/@fontsource-variable/instrument-sans/files',f)).toString('base64');
fs.writeFileSync(p.join(out,'index.html'),fs.readFileSync(p.join(__dirname,'index.html'),'utf8').replaceAll('LOGO',g).replaceAll('WORDMARK','The Dentoscans').replace('FONTDATA',fd).replace('WMDATA','data:font/woff2;base64,'+fs.readFileSync(p.join(__dirname,'node_modules/@fontsource/marcellus/files/marcellus-latin-400-normal.woff2')).toString('base64')));
// the same page for the web: content only, the host adds the document skeleton
const h=fs.readFileSync(p.join(out,'index.html'),'utf8'),W=p.join(__dirname,'../site');fs.mkdirSync(W,{recursive:true});
const st=h.slice(h.indexOf('<style>'),h.indexOf('</style>')+8),bd=h.slice(h.indexOf('<section'),h.indexOf('</body>')).replace('<div class="lock">','<claude-share style="position:absolute;right:16px;top:16px;--claude-color:#06383e"></claude-share><div class="lock">');
fs.writeFileSync(p.join(W,'index.html'),'<title>The Dentoscans</title>\n<meta name="claude:search" content="A dental 3D scan viewer. Open a CBCT scan ZIP (DICOM) and see axial, coronal, sagittal and 3D views together, measure lengths, add notes and save pictures. Teal and aqua, with a contour-line tooth logo.">\n<meta name="claude:viewport-fit-sides" content="cover">\n'+st+'\n<script>document.body.dataset.s="home"</script>\n'+bd);
fs.copyFileSync(p.join(out,'app.js'),p.join(W,'app.js'));
// one self-contained file that opens straight from a phone or computer
const js=fs.readFileSync(p.join(out,'app.js'),'utf8').replace(/<\/script/gi,'<\\/script');
fs.writeFileSync(p.join(__dirname,'../The-Dentoscans.html'),h.replace('<script src="app.js"></script>',()=>'<script>'+js+'</script>'));
console.log('ok',fs.statSync(p.join(out,'app.js')).size)})();
