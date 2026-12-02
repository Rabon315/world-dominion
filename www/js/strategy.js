/* WORLD DOMINION — AI personalities, diplomacy/trade deals and war (stage 3/4).
   War is resolved monthly from army, science, stability and treasury of each side (+allies), costs the economy, and ends by victory, defeat or exhaustion. */
const AI_TYPES={
 growth:{aggr:.15,share:{health:12,education:18,infra:24,defense:10,welfare:14,science:12,admin:10},name:'توسعه‌گرا'},
 military:{aggr:1,share:{health:8,education:8,infra:14,defense:34,welfare:10,science:12,admin:14},name:'نظامی‌گرا'},
 trade:{aggr:.25,share:{health:12,education:14,infra:22,defense:12,welfare:14,science:10,admin:16},name:'تجارت‌محور'},
 isolation:{aggr:.4,share:{health:16,education:14,infra:16,defense:18,welfare:20,science:6,admin:10},name:'انزواگرا'}};
function ensureAI(c){if(c.player||c.ai)return c.ai;const k=Object.keys(AI_TYPES),t=k[Math.floor(R()*k.length)];c.ai={type:t,aggr:AI_TYPES[t].aggr*(.7+R()*.6)};ensureEcon(c).shares=Object.assign({},AI_TYPES[t].share);return c.ai}
function warPower(c){return Math.max(1,c.army)*(1+c.science*.004)*(.6+c.stability/250)*(.7+Math.min(c.treasury,100)/300)}
function wars(){return WORLD.wars||(WORLD.wars=[])}
function warOf(a,b){return wars().find(w=>(w.a===a&&w.d===b)||(w.a===b&&w.d===a))}
function atWar(id){return wars().some(w=>w.aSide.includes(id)||w.dSide.includes(id))}
function ownedRegions(id){return WORLD.regions.filter(r=>r.owner===id)}
function declareWar(a,d){
 const A=worldCountry(a),D=worldCountry(d);if(!A||!D||a===d||!A.alive||!D.alive||warOf(a,d))return false;
 if((A.alliances||[]).includes(d))return false;
 const w={a,d,aSide:[a],dSide:[d],score:0,months:0};
 (D.alliances||[]).forEach(x=>{const X=worldCountry(x);if(X&&X.alive&&x!==a&&!atWar(x)&&R()<.6)w.dSide.push(x)});
 (A.alliances||[]).forEach(x=>{const X=worldCountry(x);if(X&&X.alive&&x!==d&&!w.dSide.includes(x)&&!atWar(x)&&R()<.4)w.aSide.push(x)});
 wars().push(w);WORLD.warCount=(WORLD.warCount||0)+1;
 for(const x of w.aSide)for(const y of w.dSide){const X=worldCountry(x),Y=worldCountry(y);X.relations[y]=5;Y.relations[x]=5;X.trade=(X.trade||[]).filter(i=>i!==y);Y.trade=(Y.trade||[]).filter(i=>i!==x)}
 A.legitimacy=Math.max(0,A.legitimacy-3);
 WORLD.history.unshift('⚔️ '+A.name+' به '+D.name+' اعلان جنگ داد'+(w.dSide.length+w.aSide.length>2?' و متحدان وارد جنگ شدند.':'.'));
 if(typeof toast==='function'&&(a===1||d===1))toast('⚔️ جنگ آغاز شد: '+A.name+' علیه '+D.name);
 return true}
function endWar(w,result){
 const A=worldCountry(w.a),D=worldCountry(w.d);wars().splice(wars().indexOf(w),1);
 if(result==='attacker'){const rs=ownedRegions(w.d);if(rs.length>1){const r=rs.sort((x,y)=>y.development-x.development)[0];r.owner=w.a;D.legitimacy=Math.max(0,D.legitimacy-8);A.legitimacy=Math.min(100,A.legitimacy+4);WORLD.history.unshift('🏳️ '+D.name+' شکست خورد و منطقه '+r.name+' را به '+A.name+' واگذار کرد.')}else WORLD.history.unshift('🏳️ '+A.name+' پیروز شد؛ '+D.name+' آخرین منطقه خود را نگه داشت.')}
 else if(result==='defender'){const rep=Math.min(A.treasury*.1,15);A.treasury-=rep;D.treasury+=rep;A.legitimacy=Math.max(0,A.legitimacy-8);WORLD.history.unshift('🛡️ '+D.name+' حمله '+A.name+' را دفع کرد.')}
 else WORLD.history.unshift('🕊️ جنگ '+A.name+' و '+D.name+' با آتش‌بس بدون برنده پایان یافت.');
 for(const x of w.aSide)for(const y of w.dSide){const X=worldCountry(x),Y=worldCountry(y);X.relations[y]=25;Y.relations[x]=25}}
// Player/AI peace request: accepted if the asker is not winning, or the other side is war-weary.
function worldPeace(askerId,otherId){const w=warOf(askerId,otherId);if(!w)return false;const askerAttacks=w.a===askerId,sc=askerAttacks?w.score:-w.score;
 if(sc>25&&w.months<18)return false;endWar(w,sc<-40?(askerAttacks?'defender':'attacker'):'draw');return true}
function warMonth(){
 for(const w of wars().slice()){
  const A=worldCountry(w.a),D=worldCountry(w.d);if(!A||!D){wars().splice(wars().indexOf(w),1);continue}
  const sa=w.aSide.reduce((s,i)=>s+warPower(worldCountry(i)),0),sd=w.dSide.reduce((s,i)=>s+warPower(worldCountry(i)),0)*1.12;
  w.months++;w.score=Math.max(-100,Math.min(100,w.score+Math.log(sa/sd)*16+(R()-.5)*12));
  const lossA=Math.min(2.5,.5+1.2*sd/(sa+sd)),lossD=Math.min(2.5,.5+1.2*sa/(sa+sd));
  for(const i of w.aSide){const c=worldCountry(i);c.army=Math.max(3,c.army-lossA);}
  for(const i of w.dSide){const c=worldCountry(i);c.army=Math.max(3,c.army-lossD);}
  for(const i of w.aSide.concat(w.dSide)){const c=worldCountry(i);c.treasury=Math.max(0,c.treasury-c.army*.02);c.gdp*=.997;c.stability=Math.max(0,c.stability-(.5+w.months*.03));const e=ensureEcon(c);if(c.treasury<=0)e.debt+=c.army*.02}
  if(w.score>=100)endWar(w,'attacker');else if(w.score<=-100)endWar(w,'defender');else if(w.months>=36)endWar(w,'draw');
  else if(!A.player&&!D.player&&w.months>=10&&Math.abs(w.score)<35&&R()<.15)endWar(w,'draw');
  else if(w.months>=6){for(const [x,s] of [[A,w.score],[D,-w.score]])if(!x.player&&s<-45&&R()<.25){worldPeace(x.id,x===A?D.id:A.id);break}}}}
// Trade deals: one per pair, permanent productivity benefit for both, cancelled by war.
function worldTradeDeal(aId,bId){const A=worldCountry(aId),B=worldCountry(bId);if(!A||!B||aId===bId||warOf(aId,bId))return false;A.trade=A.trade||[];B.trade=B.trade||[];if(A.trade.includes(bId))return false;
 A.trade.push(bId);B.trade.push(aId);ensureEcon(A).tfp*=1.004;ensureEcon(B).tfp*=1.004;A.relations[bId]=Math.min(100,(A.relations[bId]||50)+8);B.relations[aId]=Math.min(100,(B.relations[aId]||50)+8);return true}
function aiMonth(c){
 if(c.player||!c.alive)return;const ai=ensureAI(c),others=WORLD.countries.filter(o=>o.id!==c.id&&o.alive);
 if(WORLD.turn%30===0){ // every 3 months
  if(ai.type==='growth'&&c.treasury>35){c.treasury-=12;c.industry=Math.min(100,c.industry+2);c.science=Math.min(100,c.science+1)}
  if(ai.type==='military'&&c.treasury>30&&!atWar(c.id)){c.treasury-=12;c.army=Math.min(100,c.army+3)}
  if(ai.type==='trade'||ai.type==='growth'){const p=others.filter(o=>!warOf(c.id,o.id)&&(c.relations[o.id]||50)>55&&!(c.trade||[]).includes(o.id)).sort((x,y)=>(c.relations[y.id]||50)-(c.relations[x.id]||50))[0];if(p&&R()<.5)worldTradeDeal(c.id,p.id)}
  if(ai.type==='isolation')c.stability=Math.min(100,c.stability+.5)}
 if(WORLD.turn%60===0&&!atWar(c.id)&&WORLD.turn>1200){ // every 6 months after year 10
  const vics=others.filter(o=>!(c.alliances||[]).includes(o.id)&&!atWar(o.id)&&(c.relations[o.id]||50)<55&&warPower(c)>warPower(o)*1.35&&ownedRegions(o.id).length>0&&ownedRegions(c.id).length>0);
  if(vics.length&&R()<ai.aggr*.25){vics.sort((x,y)=>warPower(x)-warPower(y));declareWar(c.id,vics[0].id)}}}
function strategyMonth(){WORLD.countries.forEach(c=>{if(!c.player)ensureAI(c)});warMonth();if(WORLD.turn%10===0)WORLD.countries.forEach(aiMonth)}
