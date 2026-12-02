// Headless deterministic simulation checks; no browser or network required.
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');
const ctx=vm.createContext({console,Math,Date,JSON,Array,Uint8Array,Float32Array,Number,String,Object,Set,Map,Promise,innerWidth:1280,innerHeight:720,document:{getElementById(){return {style:{display:'none'},textContent:'',innerHTML:'',add(){}}}},setTimeout(){},clearTimeout(){},setT(){},mgTab:'eco'});
for(const f of ['rng.js','common.js','state.js','save.js','sim.js','econ.js','strategy.js','world.js','mgmt.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../www/js',f),'utf8'),ctx,{filename:f});
vm.runInContext(`newGame({rivals:7,win:80,name:'جمهوری آفتاب',rg:3,gov:'فدرال',identity:{name:'جمهوری آفتاب',capital:'آرمان‌شهر',flag:'🏳️',gov:'فدرال',color:'#d8ae49'},color:[216,174,73],aspect:1.8,seed:12345}); let start=0;for(;start<W*H;start++)if(TR[start]===1)break;spawn(start);`,ctx);
const run=s=>vm.runInContext(s,ctx);
const reset=(tax,extra='')=>run(`newGame({rivals:7,win:80,name:'T',rg:3,gov:'فدرال',identity:{name:'T',capital:'C',flag:'🏳️',gov:'فدرال',color:'#d8ae49'},color:[216,174,73],aspect:1.8,seed:777});M.tax=${tax};${extra}`);
const years=(n,f='')=>run(`for(let i=0;i<${n*120};i++){worldTick();${f}}`);
const P='WORLD.countries[0]';
// 1. no NaN / negative treasury across 30 years, all countries
reset(25);years(30);
assert(run(`WORLD.countries.every(c=>Number.isFinite(c.gdp)&&c.gdp>0&&c.treasury>=0&&Number.isFinite(c.pop)&&c.econ.unemp>=0&&c.econ.unemp<=1&&Number.isFinite(c.econ.infl))`),'economy stays finite/sane');
assert(run('validWorld(WORLD)'),'valid world');
// 2. default policy is roughly balanced
reset(25);years(1);let b=run(`${P}.econ.balance`);assert(Math.abs(b)<run(`${P}.gdp`)*.01/12,'default budget roughly balanced: '+b);
// 3. tax drives revenue; extreme tax hurts long-run GDP (Laffer drag)
reset(25);years(1);const r25=run(`${P}.econ.rev`);reset(40);years(1);const r40=run(`${P}.econ.rev`);assert(r40>r25,'higher tax raises revenue short-run');
reset(25);years(15);const g25=run(`${P}.gdp`);reset(55);years(15);const g55=run(`${P}.gdp`);assert(g55<g25,'very high tax lowers long-run GDP');
// 4. spending vs revenue: deficit creates debt and inflation, treasury spent
reset(5,`${P}.treasury=5;`);years(5);assert(run(`${P}.econ.debt`)>0,'deficit accumulates debt');
const infDef=run(`${P}.econ.infl`);reset(25);years(5);assert(infDef>run(`${P}.econ.infl`),'deficit is more inflationary than balanced budget');
// 5. budget share changes real outcomes
reset(25,`M.budget.science=40;`);years(10);const sc=run(`${P}.science`);reset(25,`M.budget.science=0;`);years(10);assert(sc>run(`${P}.science`),'science budget raises science');
reset(25,`M.budget.health=40;`);years(20);const pH=run(`${P}.pop`);reset(25,`M.budget.health=0;`);years(20);assert(pH>run(`${P}.pop`),'health budget grows population');
// 6. unemployment couples to stability
reset(25,`${P}.industry=5;`);years(5);const uLow=run(`${P}.econ.unemp`);reset(25,`${P}.industry=90;`);years(5);assert(uLow>run(`${P}.econ.unemp`),'industry lowers unemployment');
// 7. player legacy fields mirror the model
reset(25);years(2);assert.equal(run('M.unemp'),run(`${P}.econ.unemp*100`));
// 8. save validation
reset(25);years(1);assert(run('validSnap(snapshot())'));
run(`var s=snapshot();s.WORLD.countries[1].gdp=NaN;`);assert(!run('validSnap(s)'),'NaN gdp rejected');
run(`var s=snapshot();s.WORLD.countries[0].econ.tax=999;`);assert(!run('validSnap(s)'),'bad tax rejected');
run(`var s=snapshot();s.WORLD.countries.forEach(c=>delete c.econ);`);assert(run('validSnap(s)'),'old saves without econ remain valid');
run(`restore(JSON.parse(JSON.stringify(s)));`);years(1);assert(run(`${P}.econ.unemp>=0`),'old save upgrades lazily');
console.log('PASS: economy (tax/laffer, revenue/expense, debt, production/consumption, population/employment, save validation)');
