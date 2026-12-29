// The App Store edition: Apple's payment in place of store.js, and plain badges
// instead of drawn maker logos. The normal build does not use this file.
// Set realNames to false for made-up vehicle and shop names, in case App Review
// asks for that. Then change store/LISTING.md and the screenshots to match.
const realNames=true;
const vehicles={
 'KuKirin G2':'Falcon X1','Xiaomi Pro 2':'Metro Lite','Ninebot Max G3':'Metro Ultra','Dualtron Thunder 2':'Twin Storm','KuKirin G4':'Falcon X4','Teverun Blade Mini Ultra':'Amber Blade',
 'Lada 2107':'Retro 07','Opel Astra':'Comet Hatch','Opel Zafira':'Comet Family','Toyota Prius':'Eco Hybrid','Ford Transit':'Cargo Van',
 'Škoda Octavia':'Boreal Liftback','Toyota Camry':'Regent Saloon','Subaru Forester':'Ridge 4×4','Lamborghini Huracán':'Furia V10','The Zhiguli':'Classic saloon'
};
// [from, to]. Longer names come first so that they win.
const places=[
 ['LIBERTY BANK','VAKE BANK'],['Liberty Bank','Vake Bank'],['LIBERTY','VAKE BANK'],['Liberty','Vake Bank'],['ლიბერთი ბანკი','ვაკე ბანკი'],['ლიბერთი','ვაკე ბანკი'],
 ['SPAR','FRESH'],['Spar','Fresh'],['სპარი','ფრეში'],['NIKORA','GEMO'],['Nikora','Gemo'],['ნიკორა','გემო'],
 ['BasisBank','Park Bank'],['Basis Bank','Park Bank'],['ბაზისბანკი','პარკ ბანკი'],['ბაზის ბანკი','პარკ ბანკი'],
 ['TBC LEASING','RIVER LEASING'],['TBC Leasing','River Leasing'],['TBC','River'],['თიბისი','რივერ'],['BOG ','CITY '],
 ['Rompetrol','Road Fuel'],['rompetrol','road fuel'],['რომპეტროლი','საწვავი'],["'Connect'","'City Fuel'"],['"Connect"','"City Fuel"'],["'CONNECT'","'CITY FUEL'"],['ქონექთი','საწვავი'],
 ['Aromateque','Perfume Room'],['aromateque','perfume room'],['არომატეკა','პარფიუმერია'],['FANSHOP.GE','FAN STORE'],['FanShop.ge','Fan Store'],['FanShop.Ge','Fan Store'],
 ['MEAMA  COLLECT','COFFEE POINT'],['MEAMA COLLECT','COFFEE POINT'],['Meama Collect','Coffee Point'],['მეამა','ყავა'],
 ['Caffeine by WorkIn','Corner Coffee'],['WorkIn','Cowork'],['WORKIN','COWORK'],['ვორქინი','კოვორკინგი'],
 ['TURKISH AIRLINES','AIR TICKETS'],['Turkish Airlines','Air Tickets'],['თურქეთის ავიახაზები','ავიაბილეთები'],['Penti','Socks & Co'],['პენტი','წინდები'],
 ['Sakurami','Sushi House'],['საკურამი','სუში'],['GILICH','JEWELRY'],['Gilich','Jewelry'],['გილიჩი','სამკაულები'],
 ['RICO CREDIT','CITY CREDIT'],['Rico Credit','City Credit'],["'RICO'","'CREDIT'"],['რიკო კრედიტი','სითი კრედიტი'],
 ['İşbank','Blue Bank'],['IsBank','Blue Bank'],['isbank','bank'],['ისბანკი','ლურჯი ბანკი'],['CARTU BANK','HILL BANK'],['Cartu Bank','Hill Bank'],['CARTU GROUP','HILL GROUP'],['ქართუ','ჰილ'],
 ['PSP','PHARMACY'],['პსპ ',''],['AVERSI','GREEN PHARMACY'],['Aversi','Green Pharmacy'],['ავერსი','მწვანე აფთიაქი'],['Pharmadepot','Med Depot'],['ფარმადეპო','მედ დეპო'],["'GPC     +'","'PHARMACY     +'"],['"GPC"','"Pharmacy"'],
 ['terabank','stone bank'],['Terabank','Stone Bank'],['ტერაბანკი','ქვის ბანკი'],['CHITI','BIRD'],["'Chiti'","'Bird Cafe'"],['"Chiti"','"Bird Cafe"'],
 ['L I V I N','H O M E'],['Livin','Home Store'],['ლივინი','სახლი'],['Cinnamon','Bakery'],['სინამონი','საცხობი'],['MRCHEVELI','CLINIC'],['Mrcheveli','Clinic'],['მრჩეველი','კლინიკა'],
 ['Printarea','Print Shop'],['პრინტარეა','ბეჭდვა'],["'MEA'","'BEAUTY'"],["'Mea'","'Cosmetics'"],['"Mea"','"Cosmetics"'],['მეა ','კოსმეტიკა '],
 ['D A P H A','G R I L L'],['Dapha','Grill House'],['დაფა','გრილი'],['LAN SI','BEAUTY ROOM'],['Lan Si','Beauty Room'],['ლან სი','სილამაზე'],['PM DENTAL','DENTAL'],['PM Dental','Dental Clinic'],['პმ დენტალი','სტომატოლოგია'],
 ['AGROHUB','FARM MARKET'],['Agrohub','Farm Market'],['გორგია','მაღაზია'],['GORGIA','HOME & CO'],['Gorgia','Home & Co'],['CITY FITNESS','VAKE GYM'],['City Fitness','Vake Gym'],
 ['Pullman Tbilisi Axis Towers','Axis Towers Hotel'],['პულმანი    pullman','სასტუმრო    hotel'],['Mi Store     •     iTechnics','GADGET STORE'],['Mi Store','Gadget Store'],['iTechnics','Gadget Store'],
 ['GFF     •     საქართველო','FOOTBALL     •     საქართველო'],['EMBASSY OF IRAN','EMBASSY'],['ირანის საელჩო','საელჩო'],['VR VAKE SKYVIEW TOWER','SKY TOWER']
];
const placeFiles=new Set(['frontage','market','avenue','atlas','grounds','vake-map','vake-streets','buildings','park','landmarks','stadium','cinema','main'].map(n=>n+'.js'));
const badge=(y,r)=>`P.dot(0,${y},${r},'#20262b').ring(0,${y},${r},chromeInk,.010)`;
// Maker badges and lettering on the bodywork.
const bodywork=[
 [`.word('V',0,.71,.05,'#fff')`,''],[`P.word('LADA',-.60,.868,.034,chromeInk).word('2107',.60,`,`P.word('RETRO',-.60,.868,.034,chromeInk).word('07',.60,`],
 [`P.dot(0,.70,.062,'#2f6fb5').ring(0,.70,.062,chromeInk,.012);P.c.save();P.c.translate(0,.70);P.c.scale(1,.72);P.ring(0,0,.030,chromeInk,.010);P.c.restore();P.line([[0,.742],[0,.66]],chromeInk,.009)`,badge('.70','.05')],
 [`P.dot(0,.845,.045,'#2f6fb5').ring(0,.845,.045,chromeInk,.010)`,badge('.845','.040')],[`P.word('PRIUS',`,`P.word('ECO',`],
 [`P.ring(0,.648,.045,chromeInk,.013).line([[-.075,.632],[.01,.655],[-.01,.641],[.075,.664]],chromeInk,.012)`,badge('.648','.036')],
 [`P.ring(0,.86,.040,chromeInk,.012).line([[-.066,.846],[.01,.866],[-.01,.854],[.066,.874]],chromeInk,.011)`,badge('.86','.034')],[`P.word('ASTRA',`,`P.word('COMET',`],
 [`P.ring(0,.692,.045,chromeInk,.013).line([[-.075,.676],[.01,.699],[-.01,.685],[.075,.708]],chromeInk,.012)`,badge('.692','.036')],
 [`P.ring(0,.955,.040,chromeInk,.012).line([[-.066,.941],[.01,.961],[-.01,.949],[.066,.969]],chromeInk,.011)`,badge('.955','.034')],[`P.word('ZAFIRA',`,`P.word('COMET',`],
 [`P.word('TRANSIT',2.16`,`P.word('CARGO',2.16`],[`P.c.save();P.c.translate(0,.945);P.c.scale(1,.5);P.dot(0,0,.10,'#173a78').ring(0,0,.10,chromeInk,.014);P.c.restore();P.word('Ford',0,.945,.06,'#fff')`,badge('.945','.05')],
 [`P.word('TRANSIT',-.55,.70,.055,chromeInk).word('Ford',.56,.70,.06,chromeInk)`,`P.word('CARGO',-.55,.70,.055,chromeInk)`],
 [`P.dot(0,.795,.050,'#e8edf0').ring(0,.795,.050,chromeDark,.008).dot(0,.795,.034,'#1a6b3a')`,badge('.795','.045')],[`P.dot(0,.90,.045,'#e8edf0').ring(0,.90,.045,chromeDark,.008).dot(0,.90,.030,'#1a6b3a')`,badge('.90','.040')],
 [`P.word('ŠKODA',-.38,.815,.036,chromeInk).word('OCTAVIA',.38`,`P.word('BOREAL',.38`],
 [`P.c.save();P.c.translate(0,.705);P.c.scale(1,.72);P.dot(0,0,.085,'#1b1f22').ring(0,0,.080,'#eef2f4',.016).ring(0,.02,.045,'#eef2f4',.013);P.line([[0,.075],[0,-.075]],'#eef2f4',.014);P.c.restore()`,badge('.705','.05')],
 [`P.c.save();P.c.translate(0,.955);P.c.scale(1,.72);P.ring(0,0,.055,chromeInk,.012).ring(0,.014,.030,chromeInk,.010);P.c.restore();P.word('CAMRY',-.42`,badge('.955','.036')+`;P.word('REGENT',-.42`],
 [`P.dot(0,0,.10,'#163f8e').ring(0,0,.10,chromeInk,.014);for(const [x,y,r] of [[-.045,.025,.018],[.005,.03,.010],[.04,.03,.010],[-.01,-.02,.010],[.03,-.025,.010],[.065,0,.010]])P.dot(x,y,r,'#fff')`,`P.dot(0,0,.07,'#20262b').ring(0,0,.07,chromeInk,.012)`],
 [`P.dot(0,0,.070,'#163f8e').ring(0,0,.070,chromeInk,.012)`,`P.dot(0,0,.06,'#20262b').ring(0,0,.06,chromeInk,.012)`],[`P.word('FORESTER',-.42,.735,.038,chromeInk).word('SUBARU',.42,.735,.036,chromeInk)`,`P.word('RIDGE',-.42,.735,.038,chromeInk)`],
 [`P.word('HURACAN',`,`P.word('FURIA',`],[`P.word('Lamborghini',0`,`P.word('FURIA',0`],['LA-610-MB','FU-510-RA'],['SK-205-OC','BO-205-RL'],['FO-212-SU','RI-212-DG'],['TR-206-FD','CG-206-VN'],['PR-300-US','EC-300-OO'],['ZA-701-FI','CO-701-MT'],['CA-040-MR','RG-040-NT']
];
const scooterWords=[["'KuKirin'","'FALCON'"],["'G2'","'X1'"],["'KuKirin G2'","'FALCON X1'"],["'KuKirin G4'","'FALCON X4'"],["'TEVERUN'","'AMBER'"],["'TEVERUN BLADE MINI'","'AMBER BLADE MINI'"],["'SEGWAY'","'METRO'"],["'MI PRO 2'","'LITE'"],["'DUALTRON'","'TWIN'"],["'THUNDER 2'","'STORM'"]];
// Several hundred small businesses become plain descriptions.
const trades=[[/hotel|hostel|apart|suites/i,['HOTEL','CITY HOTEL','GUEST HOUSE']],[/coffee|cafe|кофе|ყავა|კაფე|ქოფი/i,['CAFE','COFFEE','COFFEE & CAKE']],[/barber|men.s cut/i,['BARBER']],[/beauty|salon|nail|hair|brow|esthet|aesthetic|სილამაზ/i,['BEAUTY SALON','NAIL STUDIO','HAIR STUDIO']],
 [/bar|wine|vintage|havana|lounge|pub|smuggl/i,['WINE BAR','BAR & GRILL']],[/fitness|fit |yoga|pilates|boxing|fittmix/i,['FITNESS','YOGA STUDIO']],[/flower|roses|bloom|flora/i,['FLOWERS']],[/bike|velo/i,['BIKE SHOP']],[/pet|animal|zoo|groom/i,['PET SHOP']],[/book|photo/i,['BOOKS','PHOTO']],
 [/bank|liberty|ლიბერთი|ბანკი/i,['BANK']],[/market|carrefour|spar|nikora|product|agro/i,['SUPERMARKET','GROCERIES']],[/bakery|gâteau|puri|bouchon|cannol/i,['BAKERY']],[/restaurant|kitchen|sushi|burger|wok|shawarma|steak|bistro|dining|noodle|poke|pizz/i,['RESTAURANT','KITCHEN','GRILL']]];
const anyShop=['BOUTIQUE','SHOP','STORE','RESTAURANT','CAFE','GALLERY','FASHION','GIFTS','DESIGN STUDIO','მაღაზია','კაფე','რესტორანი'];
const keepSign=/Philharmonic/;
function plainSigns(text){
 const at=text.indexOf('"signs":');let i=text.indexOf('[',at),depth=0,j=i,inside=false;
 for(;j<text.length;j++){const c=text[j];if(inside){if(c==='\\')j++;else if(c==='"')inside=false;continue}if(c==='"')inside=true;else if(c==='[')depth++;else if(c===']'&&!--depth)break}
 const signs=JSON.parse(text.slice(i,j+1)).map((s,n)=>{
  if(keepSign.test(s[0]))return s;
  const pool=trades.find(([test])=>test.test(s[0]))?.[1]||anyShop;return [pool[n%pool.length],...s.slice(1)]
 });
 return text.slice(0,i)+JSON.stringify(signs)+text.slice(j+1)
}
function swap(name,text,list){
 for(const [a,b] of list){if(!text.includes(a))throw Error(name+' no longer holds '+a);text=text.replaceAll(a,b)}
 return text
}
export const appStoreOrder=order=>order.filter(n=>n!=='store-key').map(n=>n==='store'?'apple':n);
export function appStoreSource(name,text){
 if(realNames){
  if(name==='real-car-data.js')text=swap(name,text,bodywork.filter(([a])=>/^(P\.(dot|ring|c\.)|\.word\('V')/.test(a)).map(([a,b])=>[a,b.replace("'REGENT'","'CAMRY'")]))
 }else text=madeUp(name,text);
 if(name==='economy.js')text=swap(name,text,[["const cashPrice=v=>v.cash+' ₾';",'const cashPrice=v=>applePrice(v);'],["cashPrice(v)+' · real money'",'cashPrice(v)'],["'Get it · '","'Buy · '"]]);
 if(name==='shell.html'){
  const from=text.indexOf('<p>This one costs real money'),to=text.indexOf('</form>',from);
  if(from<0||to<0)throw Error('The purchase dialog moved');
  text=text.slice(0,from)+'\n '+text.slice(to) // apple.js builds the App Store dialog
 }
 if(name==='shell.html')text=swap(name,text,[['<title>Redline · Vake Rush</title>','<title>Vake Rush</title>']]);
 return text
}
function madeUp(name,text){
 if(/^(economy|scooters|real-car-data)\.js$/.test(name))for(const [a,b] of Object.entries(vehicles))text=text.replaceAll("'"+a+"'","'"+b+"'").replaceAll("'"+a+' ·',"'"+b+' ·');
 if(name==='real-car-data.js')text=swap(name,text,bodywork);
 if(name==='scooter-models.js')text=swap(name,text,scooterWords);
 if(name==='vake-extra.js')text=plainSigns(text);
 if(name==='police.js')text=swap(name,text,[['Patrol Police  ·  პატრული','Police  ·  პოლიცია']]);
 if(name==='atlas.js')text=swap(name,text,[["{Liberty:['#cc2341','L']","{Vake:['#cc2341','V']"],["SPAR:['#087c54','S']","FRESH:['#087c54','F']"],["'#a91335','N']","'#a91335','G']"]]);
 if(name==='market.js')text=swap(name,text,[["label('N',69","label('G',69"]]);
 if(placeFiles.has(name))for(const [a,b] of places)text=text.replaceAll(a,b);
 return text
}
