<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import source from '../config/cash-book.json'
import { compileBookConfig, type ProfileId, type FieldId } from '../src/config'
import { balances, createProject, financialYear, kinds, parseRupees, post, reports, type Kind, type Account } from '../src/core'
const config=compileBookConfig(source)
const profile=ref<ProfileId>('SHG')
const language=ref<'en'|'as'>('en')
const initial=(year=2025)=>{const p=financialYear(year);return createProject(profile.value,'TRAINING',p.start,p.end,{cash:0,bank:0,loans:{},savings:{},fund:0})}
const project=shallowRef(initial())
const year=ref('2025'),openingCash=ref('0'),openingBank=ref('0'),openingFund=ref('0'),openingVerified=ref(false),setupError=ref('')
const openingRows=ref<{key:number;party:string;loan:string;savings:string}[]>([])
let nextOpeningKey=1
const kind=ref<Kind>('savings'),amount=ref(''),date=ref(project.value.start),party=ref('M01'),reference=ref(''),verified=ref(false),error=ref('')
watch([year,openingCash,openingBank,openingFund,openingRows],()=>{openingVerified.value=false},{deep:true,flush:'sync'})
watch([kind,amount,date,party,reference],()=>{verified.value=false},{flush:'sync'})
const needsParty=computed(()=>['savings','principal','interest','loan'].includes(kind.value))
const summary=computed(()=>balances(project.value))
const annual=computed(()=>reports(project.value))
const locked=computed(()=>project.value.entries.length>0)
const activeYear=computed(()=>project.value.start.slice(0,4)+'–'+project.value.end.slice(0,4))
const columns=computed(()=>config.columns.map(id=>config.fields.find(f=>f.id===id)!))
const profileConfig=computed(()=>config.profiles.find(p=>p.id===profile.value)!)
const text=(id:FieldId)=>config.fields.find(f=>f.id===id)![language.value]
const money=(n:number)=>(n/100).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})
function clearDraft(){year.value=project.value.start.slice(0,4);openingCash.value='0';openingBank.value='0';openingFund.value='0';openingRows.value=[];openingVerified.value=false;setupError.value=''}
function changeProfile(){
  if(locked.value||summary.value.assets!==0){profile.value=project.value.profile;setupError.value='Clear the training project before switching organisation type.';return}
  project.value=initial(Number(project.value.start.slice(0,4)));party.value=profile.value==='SHG'?'M01':'SHG01';date.value=project.value.start;clearDraft();error.value=''
}
function addOpeningParty(){if(openingRows.value.length>=100){setupError.value='Maximum 100 opening parties in this training candidate.';return}openingRows.value.push({key:nextOpeningKey++,party:'',loan:'0',savings:'0'})}
function applyOpening(){
  setupError.value=''
  try{
    if(locked.value)throw Error('OPENING_LOCKED')
    if(!openingVerified.value)throw Error('OPENING_REVIEW_REQUIRED')
    if(!/^\d{4}$/.test(year.value))throw Error('INVALID_FINANCIAL_YEAR')
    const p=financialYear(Number(year.value)),loans=new Map<string,number>(),savings=new Map<string,number>()
    for(const row of openingRows.value){
      if(loans.has(row.party))throw Error('DUPLICATE_OPENING_PARTY')
      loans.set(row.party,parseRupees(row.loan,true));savings.set(row.party,parseRupees(row.savings,true))
    }
    project.value=createProject(profile.value,'TRAINING',p.start,p.end,{cash:parseRupees(openingCash.value,true),bank:parseRupees(openingBank.value,true),fund:parseRupees(openingFund.value,true),loans:Object.fromEntries(loans),savings:Object.fromEntries(savings)})
    date.value=p.start;openingVerified.value=false;verified.value=false;error.value=''
  }catch(e){openingVerified.value=false;setupError.value=e instanceof Error?e.message:'INVALID_OPENING'}
}
function reset(){project.value=initial(Number(project.value.start.slice(0,4)));date.value=project.value.start;clearDraft();verified.value=false;error.value='';amount.value='';reference.value=''}

function submit(){error.value='';try{project.value=post(project.value,{id:'T'+(project.value.entries.length+1),date:date.value,kind:kind.value,amount:parseRupees(amount.value),...(needsParty.value?{party:party.value}:{}),reference:reference.value,verified:verified.value});amount.value='';reference.value='';verified.value=false}catch(e){verified.value=false;error.value=e instanceof Error?e.message:'INVALID_TRANSACTION'}}
const accountNames:Record<Account,string>={cash:'Cash',bank:'Bank',loan:'Loan receivable',savings:'Member / SHG savings',interest:'Interest income',expense:'Expense',fund:'Opening own fund'}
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
    <section aria-label="Opening balances"><h2>Financial year and opening balances</h2><p>Training opening assets must equal opening savings and own fund. Apply before posting; locked after the first transaction.</p>
      <form @submit.prevent="applyOpening">
        <fieldset :disabled="locked"><legend>Opening balances (₹)</legend>
          <div class="opening-grid">
            <label>Financial year start year <input v-model="year" inputmode="numeric" maxlength="4" required></label>
            <label>Opening cash (₹) <input v-model="openingCash" inputmode="decimal" maxlength="15" required></label>
            <label>Opening bank (₹) <input v-model="openingBank" inputmode="decimal" maxlength="15" required></label>
            <label>Opening own fund (₹) <input v-model="openingFund" inputmode="decimal" maxlength="15" required></label>
          </div>
          <div v-for="(row,i) in openingRows" :key="row.key" class="opening-grid opening-party">
            <label>Opening party {{i+1}} ID <input v-model="row.party" required maxlength="64"></label>
            <label>Opening party {{i+1}} loan (₹) <input v-model="row.loan" inputmode="decimal" maxlength="15" required></label>
            <label>Opening party {{i+1}} savings (₹) <input v-model="row.savings" inputmode="decimal" maxlength="15" required></label>
            <button type="button" @click="openingRows=openingRows.filter(x=>x.key!==row.key)">Remove opening party {{i+1}}</button>
          </div>
          <div class="opening-actions"><button type="button" @click="addOpeningParty">Add opening party</button><label class="check"><input v-model="openingVerified" type="checkbox" required> I verified the opening balances</label><button type="submit">Apply opening balances</button></div>
        </fieldset>
      </form>
      <p v-if="locked">Opening balances locked for posted transactions.</p><p v-if="setupError" role="alert">{{setupError}}</p>
    </section>
    <h2>{{profileConfig[language]}} · FY {{activeYear}}</h2>
    <div class="summary"><div>Cash <strong>₹{{money(summary.cash)}}</strong></div><div>Bank <strong>₹{{money(summary.bank)}}</strong></div><div>Loans <strong>₹{{money(summary.loans)}}</strong></div><div>Assets <strong>₹{{money(summary.assets)}}</strong></div></div>
    <section><h2>Record verified transaction</h2><form @submit.prevent="submit">
      <label>{{text('date')}} <input v-model="date" type="date" :min="project.start" :max="project.end" required></label>
      <label>{{text('particulars')}} <select v-model="kind"><option v-for="k in kinds" :key="k" :value="k">{{names[k]}}</option></select></label>
      <label v-if="needsParty">{{profileConfig.partyLabel}} <input v-model="party" required maxlength="64"></label>
      <label>{{text('reference')}} <input v-model="reference" required maxlength="120"></label>
      <label>Amount (₹) <input v-model="amount" inputmode="decimal" required maxlength="15"></label>
      <label class="check"><input v-model="verified" type="checkbox" required> I verified the source and amount</label>
      <button type="submit">Post transaction</button>
    </form><p v-if="error" role="alert">{{error}}</p></section>
    <section><h2>Cash and bank book</h2><div class="table-scroll" tabindex="0" role="region" aria-label="Cash and bank book table"><table><thead><tr><th v-for="c in columns" :key="c.id" scope="col">{{c[language]}}</th></tr></thead><tbody><tr v-for="row in summary.rows" :key="row.entry.id"><td v-for="c in columns" :key="c.id">{{cell(row,c.id)}}</td></tr></tbody></table></div><p v-if="!summary.rows.length">No posted transactions.</p></section>
    <section aria-label="Annual reports"><h2>Monthly cash and bank summary</h2><p>Posted records only; completeness is not established. “No records” does not mean verified zero activity. Internal bank deposits are excluded from external totals.</p>
      <div class="table-scroll" tabindex="0" role="region" aria-label="Monthly summary"><table><thead><tr><th scope="col">Month</th><th scope="col">Cash opening</th><th scope="col">Cash receipts</th><th scope="col">Cash payments</th><th scope="col">Cash closing</th><th scope="col">Bank opening</th><th scope="col">Bank receipts</th><th scope="col">Bank payments</th><th scope="col">Bank closing</th><th scope="col">Records</th></tr></thead><tbody><tr v-for="m in annual.months" :key="m.month"><th scope="row">{{m.month}}</th><td>{{money(m.openingCash)}}</td><td>{{money(m.cashReceipts)}}</td><td>{{money(m.cashPayments)}}</td><td>{{money(m.closingCash)}}</td><td>{{money(m.openingBank)}}</td><td>{{money(m.bankReceipts)}}</td><td>{{money(m.bankPayments)}}</td><td>{{money(m.closingBank)}}</td><td>{{m.entries||'No records'}}</td></tr></tbody></table></div>
      <p>External receipts: ₹{{money(annual.totals.externalReceipts)}} · External payments: ₹{{money(annual.totals.externalPayments)}}</p>
      <h2>Trial balance</h2><div class="table-scroll"><table aria-label="Trial balance"><thead><tr><th scope="col">Account</th><th scope="col">Debit (₹)</th><th scope="col">Credit (₹)</th></tr></thead><tbody><tr v-for="r in annual.trialBalance" :key="r.account"><th scope="row">{{accountNames[r.account]}}</th><td>{{money(r.debit)}}</td><td>{{money(r.credit)}}</td></tr></tbody><tfoot><tr><th scope="row">Total</th><td>{{money(annual.debit)}}</td><td>{{money(annual.credit)}}</td></tr></tfoot></table></div>
      <h2>Party balances</h2><table aria-label="Party balances"><thead><tr><th scope="col">{{profileConfig.partyLabel}}</th><th scope="col">Loan receivable (₹)</th><th scope="col">Savings (₹)</th></tr></thead><tbody><tr v-for="p in annual.partyBalances" :key="p.party"><th scope="row">{{p.party}}</th><td>{{money(p.loan)}}</td><td>{{money(p.savings)}}</td></tr></tbody></table>
      <h2>Income and expenditure</h2><dl><dt>Interest income</dt><dd>₹{{money(annual.incomeExpenditure.income)}}</dd><dt>Expenditure</dt><dd>₹{{money(annual.incomeExpenditure.expense)}}</dd><dt>Surplus / deficit</dt><dd>₹{{money(annual.incomeExpenditure.surplus)}}</dd></dl>
      <h2>Financial position</h2><dl><dt>Total assets</dt><dd>₹{{money(annual.position.assets)}}</dd><dt>Member / SHG savings</dt><dd>₹{{money(annual.position.savings)}}</dd><dt>Opening own fund</dt><dd>₹{{money(annual.position.fund)}}</dd><dt>Current surplus / deficit</dt><dd>₹{{money(annual.position.surplus)}}</dd><dt>Total liabilities and funds</dt><dd>₹{{money(annual.position.liabilitiesAndFunds)}}</dd></dl>
    </section>
    <footer>Provisional training format. Real financial records and official register validation are outside this candidate.</footer>
  </main>
</template>
<style>
*{box-sizing:border-box}body{margin:0;background:#f5f7f8;color:#172a33;font:16px system-ui,sans-serif}main{max-width:1120px;margin:auto;padding:24px}header{border-bottom:1px solid #ccd8de;margin-bottom:20px}header p:first-child{font-size:12px;letter-spacing:1px;font-weight:700}h1{font-size:32px;margin:8px 0}h2{font-size:20px}section{background:white;border:1px solid #ccd8de;border-radius:8px;padding:16px;margin:16px 0}.settings,form{display:flex;flex-wrap:wrap;align-items:end;gap:14px}label{display:grid;gap:6px}input,select,button{font:inherit;padding:9px;border:1px solid #7c929c;border-radius:5px;background:white;color:inherit;max-width:100%}button{background:#164c58;color:white;cursor:pointer}button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #167a86;outline-offset:2px}.check{display:flex;align-items:center}.summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px}.summary div{padding:14px;background:white;border:1px solid #ccd8de;border-radius:8px}.summary strong{display:block;font-size:22px;margin-top:5px}.table-scroll{overflow:auto}table{border-collapse:collapse;width:100%;white-space:nowrap}td,th{border:1px solid #ccd8de;padding:10px;text-align:left}th{background:#eef4f5}p[role=alert]{color:#a02020}footer{font-size:14px;color:#455c65}
fieldset{border:1px solid #ccd8de;border-radius:6px;padding:12px;min-width:0;width:100%}.opening-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:12px;align-items:end}.opening-party{margin-top:12px}.opening-actions{display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin-top:16px}fieldset:disabled button{opacity:.55;cursor:not-allowed}dl{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px}dd{margin:0;font-variant-numeric:tabular-nums}
</style>
