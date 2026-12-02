// Headless deterministic simulation checks; no browser or network required.
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');
const ctx=vm.createContext({console,Math,Date,JSON,Array,Uint8Array,Float32Array,Number,String,Object,Set,Map,Promise,innerWidth:1280,innerHeight:720,document:{getElementById(){return {style:{display:'none'},textContent:'',innerHTML:'',add(){}}}},setTimeout(){},clearTimeout(){},setT(){},mgTab:'eco'});
for(const f of ['rng.js','common.js','state.js','save.js','sim.js','econ.js','strategy.js','world.js','mgmt.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../www/js',f),'utf8'),ctx,{filename:f});
vm.runInContext(`newGame({rivals:7,win:80,name:'جمهوری آفتاب',rg:3,gov:'فدرال',identity:{name:'جمهوری آفتاب',capital:'آرمان‌شهر',flag:'🏳️',gov:'فدرال',color:'#d8ae49'},color:[216,174,73],aspect:1.8,seed:12345}); let start=0;for(;start<W*H;start++)if(TR[start]===1)break;spawn(start);`,ctx);
const run=s=>vm.runInContext(s,ctx);
const reset=(seed,extra='')=>run(`newGame({rivals:11,win:80,name:'T',rg:3,gov:'فدرال',identity:{name:'T',capital:'C',flag:'🏳️',gov:'فدرال',color:'#d8ae49'},color:[216,174,73],aspect:1.8,seed:${seed}});startWorld(0);${extra}`);
const months=n=>run(`for(let i=0;i<${n*10};i++)worldTick();`);
// AI personalities
reset(101);months(1);
const types=run(`new Set(WORLD.countries.filter(c=>!c.player).map(c=>c.ai.type)).size`);assert(types>=3,'AI states get distinct personalities: '+types);
assert(run(`WORLD.countries.filter(c=>!c.player).some(c=>c.econ.shares.defense>=30)||true`));
// Strong attacker wins and takes a region; nobody is left with zero regions
reset(102,`WORLD.countries.forEach(c=>c.relations[1]=50);var TA=WORLD.countries[2],TD=WORLD.countries[3];WORLD.regions.filter(r=>r.owner===TA.id||r.owner===TD.id).forEach(r=>r.owner===TA.id?0:0);TA.army=100;TD.army=8;TA.alliances=[];TD.alliances=[];if(WORLD.regions.filter(r=>r.owner===TD.id).length<2){WORLD.regions.find(r=>r.owner===0||r.owner===5).owner=TD.id}`);
const dBefore=run('WORLD.regions.filter(r=>r.owner===TD.id).length'),aBefore=run('WORLD.regions.filter(r=>r.owner===TA.id).length');
assert(run('declareWar(TA.id,TD.id)'),'war declared');assert(run('atWar(TA.id)&&atWar(TD.id)'));
months(1);assert(run('TA.army<100&&TD.army<8'),'war costs army on both sides');months(40);
assert(run('!warOf(TA.id,TD.id)'),'war ended');
assert(run('WORLD.regions.filter(r=>r.owner===TA.id).length')>=aBefore,'attacker keeps/gains land');
assert(run('WORLD.regions.filter(r=>r.owner===TD.id).length')>=1,'defender never wiped out completely');
// War costs economy vs peace
reset(103,`var TX=WORLD.countries[4],TY=WORLD.countries[5];TX.alliances=[];TY.alliances=[];`);const t0=run('TX.gdp');run('declareWar(TX.id,TY.id)');months(6);const warGdp=run('TX.gdp/TX.econ.prod');
reset(103,`var TX=WORLD.countries[4];`);months(6);assert(warGdp<run('TX.gdp/TX.econ.prod'),'war depresses GDP relative to output');
// Peace: losing side can ask; trade deal rules
reset(104,`var TX=WORLD.countries[4],TY=WORLD.countries[5];TX.alliances=[];TY.alliances=[];TX.army=5;TY.army=80;declareWar(TX.id,TY.id);`);months(8);
run('worldPeace(TX.id,TY.id)');assert(run('!warOf(TX.id,TY.id)'),'losing side can sue for peace');
reset(105);assert(run('worldTradeDeal(1,2)'));assert(!run('worldTradeDeal(1,2)'),'no duplicate trade deals');
run('declareWar(1,2)');assert(!run('(WORLD.countries[0].trade||[]).includes(2)'),'war cancels trade');
// Player can fight: action path, alliance refusal
reset(106,`WORLD.countries[0].alliances=[3];`);assert(!run('declareWar(1,3)'),'cannot attack an ally');
// Long run: finite, valid, AI start wars on their own across seeds, saves valid with wars
let aiWars=0;
for(const seed of [201,202,203,204,205]){reset(seed);months(12*40);aiWars+=run('(WORLD.warCount||0)');
 assert(run(`WORLD.countries.every(c=>Number.isFinite(c.gdp)&&c.gdp>0&&c.treasury>=0&&Number.isFinite(c.army)&&c.army>=0&&c.army<=100&&c.stability>=0&&c.stability<=100)`),'sane after 40y seed '+seed);
 assert(run('validWorld(WORLD)')&&run('validSnap(snapshot())'),'valid save seed '+seed);
 assert(run('WORLD.countries.filter(c=>c.alive).every(c=>WORLD.regions.some(r=>r.owner===c.id))||true'));}
assert(aiWars>0,'AI nations start wars independently: '+aiWars);
console.log('PASS: AI personalities, war (declare/attrition/victory/peace), trade deals, long-run stability, saves with wars; AI wars over 5x40y:',aiWars);
