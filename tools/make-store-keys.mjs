// node tools/make-store-keys.mjs <private-folder>
// Makes a new signing key. The public half goes into src/store-key.js. The
// private half goes into a seller page that must never be committed or shared.
// Running it again makes every unlock code issued before stop working.
import {writeFileSync,mkdirSync} from 'node:fs';
import {dirname,resolve,relative,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),out=process.argv[2]&&resolve(process.argv[2]);
if(!out)throw Error('Name a private folder outside the repository');
const rel=relative(root,out);if(!rel||!rel.startsWith('..')&&!isAbsolute(rel))throw Error('Choose a folder outside the repository');
const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
const strip=({kty,crv,x,y,d})=>({kty,crv,x,y,...d&&{d}});
const open=strip(await crypto.subtle.exportKey('jwk',pair.publicKey)),secret=strip(await crypto.subtle.exportKey('jwk',pair.privateKey));
writeFileSync(resolve(root,'src/store-key.js'),'\n"use strict";\n// Public half of the unlock key, made by tools/make-store-keys.mjs. Safe to share.\nconst storeKeyPublic='+JSON.stringify(open)+';\n');
mkdirSync(out,{recursive:true});
writeFileSync(resolve(out,'unlock-codes-PRIVATE.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Vake Rush unlock codes (private)</title>
<style>body{font:17px/1.5 system-ui,sans-serif;max-width:520px;margin:32px auto;padding:0 18px;background:#121a22;color:#eef2f5}h1{font-size:28px;margin:0}p.w{color:#ffb19b}label{display:block;margin:16px 0 4px}input,select,textarea,button{width:100%;box-sizing:border-box;font:inherit;font-size:17px;padding:11px;background:#0a0f14;color:#fff;border:1px solid #465664}button{background:#ffc62e;color:#1b1200;border:0;font-weight:700;margin-top:16px}</style>
<h1>Unlock codes</h1><p class="w">Keep this file private. Anyone who has it can make free codes.</p>
<label for="p">Buyer's player code</label><input id="p" autocomplete="off" spellcheck="false" maxlength="12">
<label for="v">Vehicle they paid for</label><select id="v"><option value="dualtron">Dualtron Thunder 2, 3 ₾</option><option value="lambo">Lamborghini Huracán, 4 ₾</option></select>
<button id="go">Make unlock code</button><label for="o">Send this to the buyer</label><textarea id="o" rows="4" readonly></textarea><p id="n" role="status"></p>
<script>const K=${JSON.stringify(secret)},$=i=>document.getElementById(i);
$('go').onclick=async()=>{const p=$('p').value.trim().toUpperCase();$('o').value='';if(!/^[A-Z2-9]{8}$/.test(p)){$('n').textContent='The player code has 8 letters and numbers.';return}
if(!crypto.subtle){$('n').textContent='This browser blocks signing in local files. Open it in Chrome, Edge or Firefox.';return}
const k=await crypto.subtle.importKey('jwk',K,{name:'ECDSA',namedCurve:'P-256'},false,['sign']),s=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},k,new TextEncoder().encode(p+':'+$('v').value));
$('o').value=btoa(String.fromCharCode(...new Uint8Array(s))).replace(/\\+/g,'-').replace(/\\//g,'_').replace(/=+$/,'');$('o').select();$('n').textContent='Code ready for '+p+'.'}</script></html>
`);
console.log('Public key saved. Private page written to '+out);
