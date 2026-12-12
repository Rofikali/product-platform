<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue'
import source from '../config/cash-book.json'
import { compileBookConfig, type ProfileId, type FieldId } from '../src/config'
import { balances, createProject, kinds, parseRupees, post, type Kind } from '../src/core'
const config=compileBookConfig(source)
const profile=ref<ProfileId>('SHG')
const language=ref<'en'|'as'>('en')
const start='2025-04-01',end='2026-03-31'
const initial=()=>createProject(profile.value,'TRAINING',start,end,{cash:0,bank:0,loans:{},savings:{},fund:0})
const project=shallowRef(initial())
const kind=ref<Kind>('savings'),amount=ref(''),date=ref(start),party=ref('M01'),reference=ref(''),verified=ref(false),error=ref('')
const needsParty=computed(()=>['savings','principal','interest','loan'].includes(kind.value))
const summary=computed(()=>balances(project.value))
const columns=computed(()=>config.columns.map(id=>config.fields.find(f=>f.id===id)!))
const profileConfig=computed(()=>config.profiles.find(p=>p.id===profile.value)!)
const text=(id:FieldId)=>config.fields.find(f=>f.id===id)![language.value]
const money=(n:number)=>(n/100).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})
function changeProfile(){ if(project.value.entries.length){profile.value=project.value.profile;error.value='Clear the training project before switching organisation type.';return}project.value=initial();party.value=profile.value==='SHG'?'M01':'SHG01';error.value='' }
function reset(){project.value=initial();verified.value=false;error.value='';amount.value='';reference.value=''}
function submit(){error.value='';try{project.value=post(project.value,{id:'T'+(project.value.entries.length+1),date:date.value,kind:kind.value,amount:parseRupees(amount.value),...(needsParty.value?{party:party.value}:{}),reference:reference.value,verified:verified.value});amount.value='';reference.value='';verified.value=false}catch(e){error.value=e instanceof Error?e.message:'INVALID_TRANSACTION'}}
const names:Record<Kind,string>={savings:'Savings',principal:'Loan principal recovery',interest:'Interest received',loan:'Loan disbursed',deposit:'Cash deposited to bank',expense:'Expense'}
function cell(row:ReturnType<typeof balances>['rows'][number],id:FieldId):string {
  if(id==='date')return row.entry.date
  if(id==='particulars')return names[row.entry.kind]
  if(id==='party')return row.entry.party??'—'
  if(id==='reference')return row.entry.reference
  return money(row[id])
}
</script>
<template>
  <main>
    <header><p>PRODUCT PLATFORM / DEVELOPMENT CANDIDATE</p><h1>Accounting Platform</h1><p>SHG and VO manual bookkeeping — training only. No OCR, save or upload. Reload discards records.</p></header>
    <section aria-label="Project settings" class="settings">
      <label>Organisation type <select v-model="profile" @change="changeProfile"><option v-for="p in config.profiles" :key="p.id" :value="p.id">{{p[language]}}</option></select></label>
      <label>Field language <select v-model="language"><option value="en">English</option><option value="as">অসমীয়া</option></select></label>
      <button type="button" @click="reset">Clear training project</button>
    </section>
    <h2>{{profileConfig[language]}} · FY 2025–26</h2>
    <div class="summary"><div>Cash <strong>₹{{money(summary.cash)}}</strong></div><div>Bank <strong>₹{{money(summary.bank)}}</strong></div><div>Loans <strong>₹{{money(summary.loans)}}</strong></div><div>Assets <strong>₹{{money(summary.assets)}}</strong></div></div>
    <section><h2>Record verified transaction</h2><form @submit.prevent="submit">
      <label>{{text('date')}} <input v-model="date" type="date" :min="start" :max="end" required></label>
      <label>{{text('particulars')}} <select v-model="kind"><option v-for="k in kinds" :key="k" :value="k">{{names[k]}}</option></select></label>
      <label v-if="needsParty">{{profileConfig.partyLabel}} <input v-model="party" required maxlength="64"></label>
      <label>{{text('reference')}} <input v-model="reference" required maxlength="120"></label>
      <label>Amount (₹) <input v-model="amount" inputmode="decimal" required maxlength="15"></label>
      <label class="check"><input v-model="verified" type="checkbox" required> I verified the source and amount</label>
      <button type="submit">Post transaction</button>
    </form><p v-if="error" role="alert">{{error}}</p></section>
    <section><h2>Cash and bank book</h2><div class="table-scroll" tabindex="0" role="region" aria-label="Cash and bank book table"><table><thead><tr><th v-for="c in columns" :key="c.id" scope="col">{{c[language]}}</th></tr></thead><tbody><tr v-for="row in summary.rows" :key="row.entry.id"><td v-for="c in columns" :key="c.id">{{cell(row,c.id)}}</td></tr></tbody></table></div><p v-if="!summary.rows.length">No posted transactions.</p></section>
    <footer>Provisional training format. Real financial records and official register validation are outside this candidate.</footer>
  </main>
</template>
<style>
*{box-sizing:border-box}body{margin:0;background:#f5f7f8;color:#172a33;font:16px system-ui,sans-serif}main{max-width:1120px;margin:auto;padding:24px}header{border-bottom:1px solid #ccd8de;margin-bottom:20px}header p:first-child{font-size:12px;letter-spacing:1px;font-weight:700}h1{font-size:32px;margin:8px 0}h2{font-size:20px}section{background:white;border:1px solid #ccd8de;border-radius:8px;padding:16px;margin:16px 0}.settings,form{display:flex;flex-wrap:wrap;align-items:end;gap:14px}label{display:grid;gap:6px}input,select,button{font:inherit;padding:9px;border:1px solid #7c929c;border-radius:5px;background:white;color:inherit;max-width:100%}button{background:#164c58;color:white;cursor:pointer}button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #167a86;outline-offset:2px}.check{display:flex;align-items:center}.summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px}.summary div{padding:14px;background:white;border:1px solid #ccd8de;border-radius:8px}.summary strong{display:block;font-size:22px;margin-top:5px}.table-scroll{overflow:auto}table{border-collapse:collapse;width:100%;white-space:nowrap}td,th{border:1px solid #ccd8de;padding:10px;text-align:left}th{background:#eef4f5}p[role=alert]{color:#a02020}footer{font-size:14px;color:#455c65}
</style>
