// Joins src/ into the single offline page: node tools/build.mjs [output]
// With --appstore it makes the page inside the iPhone app instead.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Script} from 'node:vm';
import {appStoreOrder,appStoreSource} from './appstore-edition.mjs';
const apple=process.argv.includes('--appstore'),target=process.argv.slice(2).find(a=>!a.startsWith('--'));
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const src=name=>{const text=readFileSync(resolve(root,'src',name),'utf8');return apple?appStoreSource(name,text):text};
export const order=('three turn core pipeline assets cars dents vehicle-render pass hud-draw audio sounds wheel garage noise '+
 'pbr-cars batch memory pool curb film highway traffic-bodies landscape mirror summit cabin free-camera hands vake-map vake-extra vake-roofs vake-trees vake-detail vake-numbers vake-art vake-streets '+
 'avenue frontage market buildings park landmarks city atlas survey numbers art grounds detail stadium real-car-data real-cars tricks scooters scooter-parts scooter-models scooter-hud economy store-key store police cinema phone missions people jobs main').split(' ');
let page=src('shell.html');
for(const name of apple?appStoreOrder(order):order){
 let code=src(name+'.js');
 if(name==='three'){
  // Range meshes (src/pool.js) draw many parts of one buffer in a single call.
  const from='if(r.isBatchedMesh)_.renderMultiDraw(';
  if(code.split(from).length!==2)throw Error('three.js changed: multi draw hook not found');
  code=code.replace(from,'if(r.isBatchedMesh||r.isRangeMesh)_.renderMultiDraw(')
 }
 if(name!=='three'&&name!=='assets')new Script(code,{filename:name+'.js'}); // stop on a syntax error
 if(/<\/script/i.test(code))throw Error(name+'.js holds a closing script tag');
 page+='<script>'+code+'</script>';
}
page+='\n<script type="text/plain" id="font-licenses">'+src('licenses.txt')+'</script>\n</body></html>\n';
const out=resolve(target||resolve(root,apple?'ios/VakeRush/index.html':'dist/Alpine-Rush-V21.html'));
mkdirSync(dirname(out),{recursive:true});writeFileSync(out,page);
console.log(out,(page.length/1048576).toFixed(2)+' MB');
