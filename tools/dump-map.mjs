// Writes the game's map as JSON for build_vake_data.py: node tools/dump-map.mjs <folder>
import {readFileSync,writeFileSync} from 'node:fs';
const code=readFileSync(new URL('../src/vake-map.js',import.meta.url),'utf8');
const data=new Function(code+';return {VakeMap,VakeTerrain}')();
writeFileSync(process.argv[2]+'/vakemap.json',JSON.stringify(data));
