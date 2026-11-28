import {installSocialFlow} from './social.mjs?v=20261026-booking-v1';
import {panelSizes} from './packages.mjs?v=ecoviva-20261128';
import {estimateSolar} from './model.mjs?v=ecoviva-20261128';
import {compareSolar,scenarioRecord} from './advice.mjs?v=ecoviva-20261128';
import {renderAdvice} from './advice-ui.mjs?v=3';
const form=document.querySelector('#solar-calculator'),c=JSON.parse(document.querySelector('#sc-copy').textContent),lang=document.documentElement.lang;
const money=new Intl.NumberFormat(lang,{style:'currency',currency:'EUR',maximumFractionDigits:0}),number=new Intl.NumberFormat(lang,{maximumFractionDigits:0});
let data=null,last=null,step=0,lastSummary='',socialFlow=null;
// Dedicated Solar intake starts on contact details; general enquiries keep their existing form.
// One dedicated intake is shared by all website languages. Hidden region options retain the legacy Fillout labels.
const intakeByLanguage={en:{id:'vXyCV7KGHWus',client:'I have a property or project',solar:'Solar and battery installation'},es:{id:'vXyCV7KGHWus',client:'I have a property or project',solar:'Solar and battery installation'},de:{id:'vXyCV7KGHWus',client:'I have a property or project',solar:'Solar and battery installation'}};
const valueInput=form.elements.consumption,calculate=document.querySelector('#sc-calculate'),error=document.querySelector('#sc-error');
calculate.disabled=true;calculate.textContent=c.loading;
fetch('/assets/solar-calculator/pvgis-data.json?v=2').then(r=>{if(!r.ok)throw new Error('data');return r.json()}).then(d=>{data=d;calculate.disabled=false;calculate.textContent=c.calculate+' →'}).catch(()=>{error.textContent=c.unavailable;calculate.textContent=c.calculate});
function show(n,scroll=true){step=n;document.querySelectorAll('[data-step]').forEach(el=>el.hidden=Number(el.dataset.step)!==n);document.querySelectorAll('[data-progress]').forEach(el=>{if(Number(el.dataset.progress)===n)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current')});socialFlow?.onShow(n);if(n===2)document.querySelector('#result-title').focus({preventScroll:true});if(scroll)(document.querySelector('.sc-request-layout')||document.querySelector('.sc-shell')).scrollIntoView({behavior:'smooth',block:'start'});}
function read(){return {phase:form.elements.phase?.value||'unknown',ev:form.elements.ev.value,occupancy:form.elements.occupancy.value,region:form.elements.region.value,roof:form.elements.roof.value,use:form.elements.use.value,shade:form.elements.shade.value,mode:form.elements.mode.value,value:Number(valueInput.value),tariff:Number(form.elements.tariff.value),fixed:Number(form.elements.fixed.value),panels:form.elements.panels.value,battery:form.elements.battery.value,vat:Number(form.elements.vat.value)/100,investment:form.elements.investment.value,exportRate:Number(form.elements.exportRate.value),support:Number(form.elements.support.value),aidScheme:form.elements.aidScheme.value,aidConfirmed:form.elements.aidConfirmed.checked,taxAvailable:form.elements.taxAvailable.value,grantTax:form.elements.grantTax.value===''?'':Number(form.elements.grantTax.value)/100,supportYear:Number(form.elements.supportYear.value)};}
function roundRange(range,unit){return range.map((x,i)=>unit==='money'?money.format(i?Math.ceil(x/10)*10:Math.floor(x/10)*10):number.format(i?Math.ceil(x/100)*100:Math.floor(x/100)*100)).join(' – ')}
function selectedText(name){return form.querySelector(`input[name="${name}"]:checked`).closest('label').querySelector('span').textContent.replace(/[☀☾◐◒●▣?✓]/g,'').trim()||'Not sure'}
function handoff(input,r){
 const wizard={region:input.region,roof:input.roof,occupancy:input.occupancy,phase:input.phase,mode:input.mode,value:input.value,tariff:input.tariff,fixed:input.fixed,use:input.use,shade:input.shade,battery:r.battery,panels:r.panels,language:lang};
 const summary=['ECOVIVA SOLAR ESTIMATE','EcoViva wizard v1: '+JSON.stringify(wizard),`Locale: ${lang}`,`Area: ${selectedText('region')}`,`Town: ${input.region==='unknown'?(form.elements.town.value.trim()||'not specified'):'nearest selected reference area'}`,`Mounting: ${selectedText('roof')}`,`Input: ${input.value} ${input.mode==='bill'?'EUR/month':'kWh/year'}`,`Annual consumption: ${Math.round(r.consumption)} kWh (bill-derived when applicable)`,`Occupancy: ${selectedText('occupancy')}`,`Residence: ${selectedText('residence')}`,`Usage: ${selectedText('use')}`,`EV home charging: ${selectedText('ev')}; already included demand is not added again; planned charging requires review`,`Shade: ${selectedText('shade')}`,`Model: ${r.panels} Bauer modules / ${r.kwp.toFixed(2)} kWp / suitable Solis / battery: ${r.battery}`,`Production: ${r.production.map(Math.round).join('-')} kWh/year`,`Savings reference: ${Math.round(r.centralSavings)} EUR/year; scenario range ${r.savings.map(Math.round).join('-')}`,`Investment excluding applicable VAT: ${Math.round(last.comparison.selectedExVat)} EUR; calculation total: ${Math.round(r.investment)} EUR incl. VAT assumption ${r.vat*100}% (indicative budget, subject to final quotation)`,`Support route: ${r.aidScheme}; ceiling ${r.aidCeiling} EUR; receipt year ${r.supportYear}. Conditional scenario, not an award.`,
 `User-entered / simulated support scenario: ${r.support} EUR; net investment ${r.netInvestment} EUR; simple payback ${r.supportedPayback?.toFixed(1)||'not finite'} years (not an eligibility decision)`,`Simple payback: ${r.centralPayback?.toFixed(1)||'not finite'} years`,`Surplus credit: ${Math.round(r.exportCredit)} EUR/year at ${r.exportRate} EUR/kWh, capped monthly; no peak battery sales`, `Battery: ${r.battery==='yes'?`${r.batteryUnits} Marstek VENUS E / ${r.batteryNominalKwh} kWh nominal / 90% usable / 90% efficiency`:'none'}`,`Assumed tariff: ${r.tariff} EUR/kWh; fixed charges: ${r.fixed} EUR/month`,`Orientation unknown; low-pitch roof assumption 8.5 degrees (15%); flat mounting 10 degrees east-west (provisional); ground rack 30 degrees; regional PVGIS; no roof survey; no battery export arbitrage`].join('\n')+'\n\nECOVIVA ADVICE COMPARISON\n'+JSON.stringify({version:last.comparison.version,inputs:{...input,town:input.region==='unknown'?form.elements.town.value.trim():'',panels_preference:input.panels,battery_preference:input.battery,residence:form.elements.residence.value,export_rate:input.exportRate},selected:scenarioRecord(r,last.comparison.selectedExVat),recommended:scenarioRecord(last.comparison.recommended),battery_comparison:[...new Set([r.panels,last.comparison.recommended.panels])].flatMap(panels=>['no','yes'].map(battery=>scenarioRecord(estimateSolar({...input,panels,battery,investment:'',aidScheme:'none',support:0,supportYear:0},data)))),reason:last.adviceReason,provisional:last.comparison.provisional,custom_budget:last.comparison.customBudget},(k,v)=>typeof v==='number'?Math.round(v*1000)/1000:v);
 lastSummary=summary;
 const intake=intakeByLanguage[lang]||intakeByLanguage.en;
 const url=new URL(`https://ecoviva-mallorca.fillout.com/t/${intake.id}`);
 const inbound=new URLSearchParams(location.search);
 const params={contact_type_code:intake.client,request_type_code:intake.solar,solar_summary:summary,solar_budget:r.investment<5000?'Under €5k':r.investment<10000?'€5k–€10k':r.investment<20000?'€10k–€20k':'€20k+',solar_region:({palma:'Palma',calvia:'Calvià',andratx:'Andratx',north:'North / Alcúdia',east:'East / Manacor',unknown:'Elsewhere in the Balearic Islands'})[input.region],solar_roof:({pitched:'Pitched roof',flat:'Flat roof',ground:'Ground mounting',unknown:'Not sure'})[input.roof],solar_battery:input.battery==='auto'?'Not sure':input.battery==='yes'?'Yes':'No',locale:lang,language_code:({en:'English',es:'Spanish',de:'German'})[lang],source:'solar_calculator',source_page:location.pathname,form_variant:'solar-calculator',schema_version:'solar-v3',request_context:'solar_calculator',utm_source:inbound.get('utm_source')||'website',utm_medium:inbound.get('utm_medium')||'calculator',utm_campaign:inbound.get('utm_campaign')||'solar_savings'};
 ['utm_content','utm_term'].forEach(k=>{if(inbound.get(k))params[k]=inbound.get(k)});
 Object.entries(params).forEach(([k,v])=>url.searchParams.set(k,k.startsWith('utm_')?String(v).slice(0,100):v));
 document.querySelector('#solar-intake-link').href=url.toString();
}
form.addEventListener('submit',event=>{event.preventDefault();error.textContent='';if(!data){error.textContent=c.unavailable;return}try{if(!valueInput.value||['occupancy','use','shade','ev'].some(name=>!form.elements[name].value)){error.textContent=c.completeQuestions;return}const input=read(),comparison=compareSolar(input,data),r=comparison.selected;last={input,result:r,comparison};document.querySelector('#saving-central').textContent=money.format(Math.round(r.centralSavings/10)*10);
document.querySelector('#saving-range').textContent=c.rangeLabel+': '+roundRange(r.savings,'money');
document.querySelector('#monthly-range').textContent=money.format(Math.round(r.centralSavings/12))+' · '+c.month;
document.querySelector('#production-central').textContent=number.format(Math.round(r.centralProduction/100)*100);
document.querySelector('#production-range').textContent=c.rangeLabel+': '+roundRange(r.production,'energy');
document.querySelector('#investment-result').textContent=money.format(comparison.selectedExVat);
document.querySelector('#saving-breakdown').textContent=c.directLabel+': '+money.format(r.selfUseSaving)+' · '+c.exportResult+': '+money.format(r.exportCredit);
document.querySelector('#export-assumption').textContent=c.exportLabel+': '+new Intl.NumberFormat(lang,{maximumFractionDigits:2}).format(r.exportRate)+' €/kWh';
const years=x=>x===null?c.notRecovered:new Intl.NumberFormat(lang,{maximumFractionDigits:1}).format(x)+' '+c.years;
document.querySelector('#payback-central').textContent=years(r.support>0?r.supportedPayback:r.centralPayback);
document.querySelector('#payback-title').textContent=r.support>0?c.supportedPaybackTitle:c.paybackTitle;
document.querySelector('#payback-baseline').hidden=r.support===0;
document.querySelector('#payback-baseline').textContent=c.baselinePayback+': '+years(r.centralPayback);
const annualBill=r.consumption*r.tariff+r.fixed*12;
document.querySelector('#bill-reduction').textContent=c.billReduction+': '+new Intl.NumberFormat(lang,{style:'percent',maximumFractionDigits:0}).format(r.centralSavings/annualBill);
document.querySelector('#remaining-bill').textContent=c.remainingBill+': '+money.format(Math.max(0,annualBill-r.centralSavings)/12);
document.querySelector('#support-result').hidden=r.support===0;
document.querySelector('#net-investment').textContent=money.format(r.netInvestment);
document.querySelector('#support-payback').textContent=c.aidPayback+': '+years(r.supportedPayback);
document.querySelector('#payback-range').textContent=(r.support>0?c.baselinePayback+' · ':'')+c.rangeLabel+': '+(r.payback[0]===null?c.notRecovered:r.payback[1]===null?years(r.payback[0])+' – '+c.notRecovered:years(r.payback[0])+' – '+years(r.payback[1]));
document.querySelector('#system-description').textContent=r.panels+' '+c.systemLabel+' · '+new Intl.NumberFormat(lang,{maximumFractionDigits:2}).format(r.kwp)+' kWp · '+(r.battery==='yes'?c.withBattery+' · '+new Intl.NumberFormat(lang,{maximumFractionDigits:2}).format(r.batteryNominalKwh)+' kWh':c.withoutBattery);
document.querySelector('#shade-warning').hidden=input.shade!=='heavy';
document.querySelector('#assumption-summary').textContent=`${c.assumptionLabels[0]}: ${number.format(r.consumption)} kWh · ${c.tariff}: ${r.tariff} €/kWh · ${c.assumptionLabels[1]}: ${r.fixed} € · ${c.vatLabel}: ${(r.vat*100).toFixed(0)}%`;
document.querySelector('#aid-ceiling-result').textContent=r.aidScheme==='none'?'':c.aidCeilingLabel+': '+money.format(r.aidCeiling)+' · '+c.aidReceipt+': '+r.supportYear;
const batteryOptions=['no','yes'].map(battery=>estimateSolar({...input,panels:comparison.recommended.panels,battery,investment:'',aidScheme:'none',support:0,supportYear:0},data));
last.batteryOptions=batteryOptions;
const [withoutStorage,withStorage]=batteryOptions;
const extraCost=withStorage.investment-withoutStorage.investment,extraSaving=withStorage.centralSavings-withoutStorage.centralSavings;
document.querySelector('#battery-advice').textContent=comparison.recommended.battery==='yes'?c.batteryAdviceYes:c.batteryAdviceNo;
document.querySelector('#battery-advice-basis').textContent=comparison.recommended.panels+' '+c.systemLabel+' · '+c.batteryComparisonBasis;
document.querySelector('#battery-options').innerHTML=batteryOptions.map(x=>`<article class="sc-battery-option ${x.battery===comparison.recommended.battery?'is-selected':''}"><h4>${x.battery==='yes'?c.batteryShortYes:c.batteryShortNo}</h4><p class="sc-battery-badge">${x.battery===comparison.recommended.battery?c.batteryChosen:'\u00a0'}</p><dl><div><dt>${c.investmentTitle}</dt><dd>${money.format(x.net)}</dd></div><div><dt>${c.batteryAnnual}</dt><dd>${money.format(x.centralSavings)}</dd></div><div><dt>${c.paybackTitle}</dt><dd>${years(x.centralPayback)}</dd></div></dl></article>`).join('');
document.querySelector('#battery-extra-cost').textContent=money.format(extraCost/(1+r.vat));
document.querySelector('#battery-extra-saving').textContent=money.format(extraSaving);
document.querySelector('#battery-extra-payback').textContent=years(extraSaving>0?extraCost/extraSaving:null);
document.querySelector('#battery-custom-budget').hidden=input.investment==='';
const comparisons=panelSizes.map(panels=>{try{return estimateSolar({...input,panels,investment:''},data)}catch(e){if(e.message==='invalid')return {panels,unavailable:true};throw e}});
document.querySelector('#system-comparison').innerHTML=comparisons.map(x=>`<tr><td>${x.panels}</td>${x.unavailable?`<td colspan="4">${c.comparisonUnavailable}</td>`:`<td>${money.format(x.centralSavings)}</td><td>${years(x.centralPayback)}</td><td>${x.support?years(x.supportedPayback):'—'}</td><td>${money.format(x.net)}</td>`}</tr>`).join('');
last.adviceReason=renderAdvice(input,comparison,form,lang).reason;handoff(input,r);show(2)}catch(e){socialFlow?.onError(e);error.textContent=e.message==='bill'?c.badBill:(c.aidErrors?.[e.message]||c.error);valueInput.focus()}});
form.addEventListener('click',event=>{const b=event.target.closest('[data-next]');if(b){const next=Number(b.dataset.next);if(step===0&&next===1&&['region','roof'].some(name=>!form.elements[name].value)){document.querySelector('#sc-property-error').textContent=c.completeQuestions;return}show(next)}});
form.addEventListener('change',event=>{if(event.target.name==='region'){document.querySelector('#solar-town-label').hidden=form.elements.region.value!=='unknown';}if(event.target.name==='mode'){const isKwh=form.elements.mode.value==='kwh';valueInput.min=isKwh?'500':'25';valueInput.max=isKwh?'40000':'1000';valueInput.value='';document.querySelector('#bill-slider').hidden=isKwh;document.querySelector('#value-label').textContent=isKwh?c.annual:c.value;document.querySelector('#value-unit').textContent=isKwh?c.units:c.billUnit;error.textContent='';} if(step===2&&event.target.name!=='residence'){document.querySelector('#solar-intake-link').removeAttribute('href');show(1)}});
const intakeLink=document.querySelector('#solar-intake-link');
const embedCopy={
 en:{back:'← Back to my estimate',loading:'Loading your Solar request…',retry:'Reload form'},
 es:{back:'← Volver a mi estimación',loading:'Cargando tu solicitud Solar…',retry:'Recargar formulario'},
 de:{back:'← Zurück zu meiner Schätzung',loading:'Ihre Solar-Anfrage wird geladen…',retry:'Formular neu laden'}
}[lang]||{back:'← Back to my estimate',loading:'Loading your Solar request…',retry:'Reload form'};
let intakeSection=null,embedContainer=null,embeddedUrl='';
function loadSolarEmbed(url){
 const parsed=new URL(url);
 if(embedContainer?.querySelector('iframe')){
  const iframe=embedContainer.querySelector('iframe');
  const embedded=new URL(iframe.src);
  for(const [key,value] of parsed.searchParams)embedded.searchParams.set(key,value);
  iframe.src=embedded.toString();
 }else{
  embedContainer.replaceChildren();
  const mount=document.createElement('div');
  mount.className='sc-fillout-mount';
  mount.setAttribute('data-fillout-id',(intakeByLanguage[lang]||intakeByLanguage.en).id);
  mount.setAttribute('data-fillout-embed-type','standard');
  mount.setAttribute('data-fillout-dynamic-resize','');
  for(const [key,value] of parsed.searchParams)mount.setAttribute('data-'+key,value);
  embedContainer.append(mount);
  const script=document.createElement('script');
  script.src='https://server.fillout.com/embed/v1/';
  script.async=true;
  script.onerror=()=>{
   const retry=document.createElement('button');
   retry.type='button';retry.className='sc-secondary';retry.textContent=embedCopy.retry;
   retry.addEventListener('click',()=>loadSolarEmbed(url));
   embedContainer.replaceChildren(retry);
  };
  embedContainer.append(script);
 }
 embeddedUrl=url;
}
intakeLink.addEventListener('click',event=>{
 event.preventDefault();
 if(!last)return;
 if(!intakeSection){
  intakeSection=document.createElement('section');
  intakeSection.className='sc-intake';intakeSection.setAttribute('aria-labelledby','sc-intake-title');
  const top=document.createElement('div');top.className='sc-intake-top';
  const back=document.createElement('button');
  back.type='button';back.className='sc-secondary';back.textContent=embedCopy.back;
  const title=document.createElement('h2');title.id='sc-intake-title';title.tabIndex=-1;title.textContent=c.cta;
  back.addEventListener('click',()=>{
   intakeSection.hidden=true;form.hidden=false;document.querySelector('.sc-progress').hidden=false;
   intakeLink.focus();intakeLink.scrollIntoView({block:'center',behavior:'smooth'});
  });
  top.append(back,title);embedContainer=document.createElement('div');embedContainer.className='sc-fillout';
  embedContainer.setAttribute('aria-label',c.cta);
  intakeSection.append(top,embedContainer);form.parentElement.append(intakeSection);
 }
 form.hidden=true;document.querySelector('.sc-progress').hidden=true;intakeSection.hidden=false;
 if(embeddedUrl!==intakeLink.href)loadSolarEmbed(intakeLink.href);
 document.querySelector('#sc-intake-title').focus({preventScroll:true});
 (intakeSection.closest('.sc-request-layout')||intakeSection).scrollIntoView({block:'start',behavior:'smooth'});
});
document.querySelectorAll('a[href*="/solar-calculator/"],a[href*="/calculadora-solar/"],a[href*="/solar-rechner/"]').forEach(a=>{const u=new URL(a.href);for(const [k,v] of new URLSearchParams(location.search))if(k.startsWith('utm_')||k==='view')u.searchParams.set(k,v.slice(0,100));a.href=u.toString()});
const billSlider=document.querySelector('#bill-slider');
billSlider.addEventListener('input',()=>{valueInput.value=billSlider.value;error.textContent=''});
valueInput.addEventListener('input',()=>{if(form.elements.mode.value==='bill')billSlider.value=valueInput.value});
form.addEventListener('change',event=>{if(event.target.name==='residence'&&last)handoff(last.input,last.result)});
show(0,false);

form.elements.aidScheme.addEventListener('change',()=>{const route=form.elements.aidScheme.value;document.querySelector('[data-aid-tax]').hidden=!['balearic','state40','state10'].includes(route);document.querySelector('[data-aid-grant]').hidden=route!=='factor';document.querySelector('[data-aid-confirm]').hidden=route==='none';form.elements.aidConfirmed.checked=false;});

const copySummaryButton=document.querySelector('#copy-solar-summary');
copySummaryButton?.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(lastSummary);document.querySelector('#copy-summary-status').textContent=c.summaryCopied;}catch{const box=document.querySelector('#solar-summary-copy');box.hidden=false;box.value=lastSummary;box.focus();box.select();document.querySelector('#copy-summary-status').textContent=c.copyManually;}});
if(new URLSearchParams(location.search).get('utm_source')==='fillout'){document.querySelector('#solar-return-to-form').hidden=false;}

if(document.documentElement.classList.contains('solar-social'))socialFlow=installSocialFlow(form,c,lang,show);

