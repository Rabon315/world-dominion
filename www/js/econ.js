/* WORLD DOMINION — coherent national economy (stage 2).
   Units: gdp/treasury/debt in $B (annual GDP), pop in millions, rates as fractions unless noted.
   Identity used each month: demand D = C + I + G; if government budget is balanced D == Y.
   Deficit => demand > output => inflation pressure; surplus => slack. */
const ECON_SHARES={health:12,education:14,infra:18,defense:20,welfare:16,science:8,admin:12};
const GOV_SHARE=.20;            // government spending target, share of GDP
const ECON_DEBT_RATE=.035;      // annual interest on debt
function econClamp(v,a,b){return v<a?a:v>b?b:v}
function ensureEcon(c){
 if(c.econ)return c.econ;
 c.econ={tax:c.player?(typeof M!=='undefined'&&M&&Number.isFinite(M.tax)?M.tax:25):[18,22,26][(c.id||0)%3],
  shares:Object.assign({},ECON_SHARES),debt:0,unemp:.08,infl:2.5,rev:0,exp:0,balance:0,prod:c.gdp,cons:0,inv:0,gap:0,tfp:1,workers:0};
 return c.econ}
function econShares(c){const e=ensureEcon(c);if(c.player&&typeof M!=='undefined'&&M&&M.budget){const b=M.budget,k=Object.keys(ECON_SHARES);for(const x of k)if(Number.isFinite(b[x]))e.shares[x]=econClamp(b[x],0,40)}return e.shares}
function econTaxRate(c){const e=ensureEcon(c);if(c.player&&typeof M!=='undefined'&&M&&Number.isFinite(M.tax))e.tax=econClamp(M.tax,0,60);return e.tax}
// Potential output (annual $B) from labour, productivity and tax drag.
function econPotential(c,infra,empl){const e=ensureEcon(c),t=econTaxRate(c)/100;
 const labour=c.pop*.45*empl;                                   // million workers
 const ppw=4+c.industry*.08+c.science*.07+infra*.04;            // $k per worker
 return labour*ppw*e.tfp*(1-t*t*.9)}
// Calibrate a country's starting GDP to its own fundamentals so the model starts in equilibrium.
function econCalibrate(c,infra){const e=ensureEcon(c);c.gdp=econPotential(c,infra,.92);e.prod=c.gdp;return c.gdp}
function econMonth(c,infra){
 const e=ensureEcon(c),sh=econShares(c),t=econTaxRate(c)/100;
 const sum=Object.values(sh).reduce((a,b)=>a+b,0)||100;
 // 1) employment responds to last month's demand gap, industry, infrastructure and tax burden
 const empl=econClamp(.915+e.gap*1.5+(c.industry-40)*.0012+(infra-40)*.0006-Math.max(0,t*100-35)*.002,.6,.98);
 e.unemp=1-empl;e.workers=c.pop*.45*empl;
 // 2) production
 e.tfp*=1.0008;                                                 // ~1%/yr baseline productivity growth
 const Y=econPotential(c,infra,empl);e.prod=Y;
 // 3) public finances (monthly flows)
 const comp=.55+c.legitimacy*.004;                              // tax compliance 55%..95%
 const T=Y*t*comp,G=Y*GOV_SHARE,interest=e.debt*ECON_DEBT_RATE;
 e.rev=T/12;e.exp=(G+interest)/12;e.balance=e.rev-e.exp;
 c.treasury+=e.balance;
 if(c.treasury<0){e.debt-=c.treasury;c.treasury=0}              // overdraft becomes debt
 else if(e.debt>0&&c.treasury>60){const pay=Math.min(e.debt,(c.treasury-60)*.25);e.debt-=pay;c.treasury-=pay}
 // 4) expenditure identity -> demand gap
 const sav=econClamp(.12+(c.stability-50)*.0008,.04,.25),disp=Y-T;
 const C=disp*(1-sav),I=disp*sav,D=C+I+G;e.cons=C;e.inv=I;
 e.gap=econClamp((D-Y)/Y,-.15,.15);
 e.infl=econClamp(e.infl+(2.5+e.gap*100-e.infl)*.08,-2,40);
 const slack=e.gap*.5-Math.max(0,e.infl-6)*.004;
 c.gdp=Math.max(10,c.gdp+(Y*(1+slack)-c.gdp)*.06);
 // 5) spending effects (relative to default share)
 const f=k=>(sh[k]/sum*100)/ECON_SHARES[k];
 c.science=econClamp(c.science+(f('science')-1)*.05+(f('education')-1)*.03,0,100);
 c.army=econClamp(c.army+(f('defense')-1)*.06-.01,0,100);
 const debtRatio=e.debt/Math.max(c.gdp,1);
 // 6) society: stability/legitimacy respond to jobs, prices, welfare, debt
 const social=-(e.unemp*100-8)*.03-(e.infl-3)*.02+(f('welfare')-1)*.05+(f('health')-1)*.03-Math.max(0,debtRatio-.9)*.2;
 c.stability=econClamp(c.stability+social,0,100);
 c.legitimacy=econClamp(c.legitimacy-(t*100-30)*.002-Math.max(0,e.unemp-.1)*.2+(f('welfare')-1)*.01,0,100);
 // 7) population: health, stability, joblessness
 const g=.006+.004*(f('health')-1)+(c.stability-50)*.0001-Math.max(0,e.unemp-.1)*.03;
 c.pop=Math.max(1,c.pop*(1+g/12));
 return {infraDelta:(f('infra')-1)*.06}}
// Fiscal rule for AI states (player sets tax/budget manually).
function econAI(c){const e=ensureEcon(c);if(c.player)return;const dr=e.debt/Math.max(c.gdp,1);
 if(dr>.6||e.balance<0)e.tax=econClamp(e.tax+.2,10,40);else if(e.balance>c.gdp*.002&&e.unemp>.1)e.tax=econClamp(e.tax-.2,10,40)}
function validWorld(W){
 if(!W||typeof W!=='object')return false;
 if(!Number.isFinite(W.year)||!Number.isFinite(W.month)||W.month<1||W.month>12||!Number.isFinite(W.turn))return false;
 if(!Array.isArray(W.countries)||W.countries.length<2||W.countries.length>60||!Array.isArray(W.regions)||!W.regions.length)return false;
 const ids=new Set();
 for(const c of W.countries){
  if(!c||!Number.isInteger(c.id)||ids.has(c.id))return false;ids.add(c.id);
  for(const k of ['gdp','pop','treasury','stability','legitimacy','industry','science','army'])if(!Number.isFinite(c[k]))return false;
  if(c.gdp<0||c.pop<0||c.stability<0||c.stability>100||c.legitimacy<0||c.legitimacy>100)return false;
  if(c.econ){const e=c.econ;for(const k of ['tax','debt','unemp','infl','tfp'])if(!Number.isFinite(e[k]))return false;if(e.tax<0||e.tax>60||e.debt<0||e.unemp<0||e.unemp>1)return false}}
 if(!ids.has(1))return false;
 for(const r of W.regions){if(!r||!Number.isFinite(r.development)||!Number.isFinite(r.infrastructure))return false;if(r.owner!==0&&!ids.has(r.owner))return false}
 if(W.wars!==undefined){if(!Array.isArray(W.wars))return false;for(const w of W.wars){if(!w||!ids.has(w.a)||!ids.has(w.d)||!Number.isFinite(w.score)||!Array.isArray(w.aSide)||!Array.isArray(w.dSide))return false}}
 if(W.selectedCountry!==undefined&&!ids.has(W.selectedCountry))return false;
 return true}
