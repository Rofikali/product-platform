<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {checkStatementControls,finaclePurpose,finacleParticularsSuggestion,type FinacleParticulars,type StatementControls,type StatementHints,type projectFinacleBankDraft} from '../src/config'
const props=defineProps<{
 hints:StatementHints
 bankProjection:ReturnType<typeof projectFinacleBankDraft>
 bankReviewSpans:readonly {firstLine:number;lastLine:number}[]
 language:'en'|'as'
 bankParticulars:FinacleParticulars
 bankParticularsError:string
 bankReviewed:boolean
 uploadBusy:boolean
 imageExportBusy:boolean
}>()
const emit=defineEmits<{'focus-line':[line:number];particulars:[index:number,value:string];review:[value:boolean]}>()
const labelLanguages=computed(()=>props.language==='as'?['as','en'] as const:['en','as'] as const)
const dismissed=ref(new Set<number>())
watch(()=>props.bankProjection,()=>dismissed.value.clear(),{flush:'sync'})
const gapsReviewed=ref(false)
const repeated=ref(new Set<number>())
watch(()=>props.bankProjection,()=>{gapsReviewed.value=false;repeated.value.clear()},{flush:'sync'})
const busy=computed(()=>props.uploadBusy||props.imageExportBusy)
const controls=defineModel<StatementControls>('controls',{required:true})
const comparison=computed(()=>checkStatementControls(props.bankProjection,controls.value))
const skipped=ref(new Set<keyof StatementControls>())
watch(()=>props.bankProjection,()=>skipped.value.clear(),{flush:'sync'})
const figures=computed(()=>comparison.value.fields.map(field=>{
 const hints=props.hints.figures.filter(f=>f.key===field.key)
 return {...field,hints,pending:hints.length>0&&field.status==='absent'&&!skipped.value.has(field.key)}
}))
const pending=computed(()=>figures.value.some(f=>f.pending))
const canReview=computed(()=>!busy.value&&!props.bankParticularsError&&!comparison.value.blocked&&!pending.value&&
 (!props.bankProjection.pagesWithoutRows.length||gapsReviewed.value)&&
 props.bankProjection.duplicateCandidates.every(group=>repeated.value.has(group[0]!)))
function setFigure(key:keyof StatementControls,value:string){
 emit('review',false)
 skipped.value.delete(key)
 controls.value={...controls.value,[key]:value}
}
function toggleSkip(key:keyof StatementControls){
 emit('review',false)
 if(skipped.value.has(key))skipped.value.delete(key)
 else skipped.value.add(key)
}
const money=(n:number)=>Math.floor(n/100).toLocaleString('en-IN')+'.'+String(n%100).padStart(2,'0')
const figure=(n:number,amount:boolean)=>amount?'₹'+money(n):String(n)
const labels={
 en:{depositPaise:'Total deposits',withdrawalPaise:'Total withdrawals',depositCount:'Deposit count',withdrawalCount:'Withdrawal count',transactionCount:'Transaction count'},
 as:{depositPaise:'মুঠ জমা',withdrawalPaise:'মুঠ উলিওৱা ধন',depositCount:'জমাৰ সংখ্যা',withdrawalCount:'উলিওৱাৰ সংখ্যা',transactionCount:'লেনদেনৰ সংখ্যা'}
}
const assamese=computed(()=>props.language==='as')
</script>
<template>
 <div data-testid="bank-review-panel">
  <p>Bank balances reconcile: {{bankProjection.transactionCount}} transactions · Opening ₹{{money(bankProjection.openingBankPaise)}} · Deposits ₹{{money(bankProjection.depositPaise)}} · Withdrawals ₹{{money(bankProjection.withdrawalPaise)}} · Closing ₹{{money(bankProjection.closingBankPaise)}}.</p>
  <div class="table-scroll"><table><thead><tr><th>Ledger date</th><th>Value date</th><th>Instrument</th><th>Narrative</th><th>Bank movement</th><th>Balance</th><th>Source pages</th><th>Source lines</th></tr></thead><tbody><template v-for="month in bankProjection.months" :key="month.month"><tr v-for="row in month.transactions" :key="row.sourceIndex"><td>{{row.ledgerDate}}</td><td>{{row.valueDate}}</td><td>{{row.instrument}}</td><td>{{row.narrative}}</td><td>{{row.side==='receipt'?'Cr':'Dr'}} {{money(row.bankPaise)}}</td><td>{{money(row.balancePaise)}}</td><td>{{row.sourcePageStart}}–{{row.sourcePageEnd}}</td><td><button v-if="bankReviewSpans[row.sourceIndex]" type="button" @click="emit('focus-line',bankReviewSpans[row.sourceIndex]!.firstLine)">Lines {{bankReviewSpans[row.sourceIndex]!.firstLine}}–{{bankReviewSpans[row.sourceIndex]!.lastLine}}</button></td></tr></template></tbody></table></div>
  <fieldset data-testid="bank-controls" :disabled="busy">
    <legend>{{assamese?'বেংক বিবৃতিৰ মুঠ অংক মিলাওক':'Compare printed statement totals'}}</legend>
    <p>{{assamese?'গোটেই বিবৃতিৰ মুঠ অংক আৰু সংখ্যা লিখক। নথকা ঘৰ খালী ৰাখক। টকাৰ অংক ১২৩.৪৫ ৰূপত লিখক।':'Enter only figures printed for the whole statement. Leave unavailable fields blank. Use two decimal places for amounts, for example 1,250.00.'}}</p>
    <p v-if="hints.incomplete">{{assamese?'কিছুমান তথ্য পঢ়িব পৰা নগ’ল। মূল নথি চাই নিজে লিখক।':'Some header values could not be read safely. Check the original and enter them manually.'}}</p>
    <div class="opening-grid">
      <div v-for="field in figures" :key="field.key">
        <label :for="'printed-'+field.key">{{labels[language][field.key]}}</label>
        <input :id="'printed-'+field.key" :inputmode="field.amount?'decimal':'numeric'" maxlength="24" autocomplete="off"
          :aria-describedby="'result-'+field.key" :aria-invalid="field.status==='invalid'||field.status==='different'"
          :value="controls[field.key]??''" @input="setFigure(field.key,($event.target as HTMLInputElement).value)">
        <small :id="'result-'+field.key">
          {{assamese?'গণনা কৰা':'Calculated'}} {{figure(field.actual,field.amount)}} ·
          <span v-if="field.status==='absent'">{{assamese?'মিলোৱা হোৱা নাই':'Unchecked'}}</span>
          <span v-else-if="field.status==='matched'">{{assamese?'মিলিছে':'Matches'}}</span>
          <strong v-else-if="field.status==='invalid'">{{assamese?'অংক পৰীক্ষা কৰক':field.amount?'Use 0.00 format':'Use whole digits'}}</strong>
          <strong v-else-if="field.difference!==null">{{figure(Math.abs(field.difference),field.amount)}} {{field.difference>0?(assamese?'বেছি':'over'):(assamese?'কম':'short')}}</strong>
        </small>
        <div v-if="field.hints.length" :data-testid="'hint-'+field.key" class="summary-hint">
          <small v-for="hint in field.hints" :key="hint.value">
            {{assamese?'পৃষ্ঠা':'Page'}} {{hint.page}} · {{hint.label}} — {{hint.raw}}
            <strong v-if="hint.value!==field.actual">{{assamese?'গণনাৰ সৈতে মিল নাই':'Differs from calculation'}}</strong>
          </small>
          <strong v-if="field.hints.length>1">{{assamese?'অংক মিল নাই। নিজে লিখক।':'Conflicting figures. Verify and type the value.'}}</strong>
          <button v-if="field.pending&&field.hints.length===1" type="button" @click="setFigure(field.key,field.hints[0]!.raw)">{{assamese?'বাছক':'Use'}} {{field.hints[0]!.raw}}</button>
          <button v-if="field.status==='absent'" type="button" @click="toggleSkip(field.key)">{{field.pending?(assamese?'এই তথ্য বাদ দিয়ক':'Dismiss figure'):(assamese?'আকৌ পৰীক্ষা কৰক':'Recheck figure')}}</button>
        </div>
      </div>
    </div>
    <p v-if="comparison.blocked" role="alert">{{assamese?'অংক বা সংখ্যা মিলা নাই। মূল নথি আৰু সকলো শাৰী পৰীক্ষা কৰক।':'Review blocked. Check the printed figures and every source row, including missing or repeated transactions.'}}</p>
    <p v-else-if="pending" role="status">{{assamese?'মূল নথি চাই প্ৰতিটো অংক বাছক, নিজে লিখক বা বাদ দিয়ক।':'Compare each suggested figure with the original. Use it, type a correction or dismiss it before review.'}}</p>
    <p v-else aria-live="polite">{{assamese?'মিলা ঘৰৰ সংখ্যা':'Printed figures matched'}} {{comparison.matched}} / {{comparison.fields.length}}</p>
  </fieldset>
  <div v-if="bankProjection.duplicateCandidates.length" role="region" aria-label="Possible repeated bank transactions">
    <p>{{language==='as'?'সম্ভাৱ্য পুনৰাবৃত্ত লেনদেন। মূল নথিৰ সৈতে পৰীক্ষা কৰক; কোনো লেনদেন স্বয়ংক্ৰিয়ভাৱে আঁতৰোৱা হোৱা নাই।':'Possible repeated transactions. Compare every occurrence with the source; no transaction was automatically removed.'}}</p>
    <div v-for="group in bankProjection.duplicateCandidates" :key="group[0]">{{language==='as'?'উৎস লাইন':'Source lines'}}:
      <button v-for="index in group" :key="index" type="button" :disabled="!bankReviewSpans[index]" @click="emit('focus-line',bankReviewSpans[index]!.firstLine)">{{bankReviewSpans[index]?.firstLine}}–{{bankReviewSpans[index]?.lastLine}}</button>
      <label class="check"><input type="checkbox" v-model="repeated" :value="group[0]" :disabled="busy" @change="emit('review',false)">
        {{assamese?'এই গোটৰ প্ৰতিটো লেনদেন পৃথক বুলি মূল নথিত পৰীক্ষা কৰিলোঁ।':'I checked that each entry in this group is a separate transaction.'}}
      </label>
    </div>
  </div>
  <div role="region" aria-label="Monthly bank reconciliation summary">
    <h3>Monthly bank reconciliation</h3>
    <p>Activity months only, using ledger dates. Months without rows are not certified zero activity. Opening and closing reflect the supplied statement's observed coverage, not necessarily the first/last calendar day.</p>
    <div class="table-scroll"><table><thead><tr><th>Month</th><th>Transactions</th><th>Opening bank</th><th>Deposits</th><th>Withdrawals</th><th>Closing bank</th></tr></thead><tbody>
      <tr v-for="m in bankProjection.months" :key="m.month"><td>{{m.month}}</td><td>{{m.transactions.length}}</td><td>{{money(m.openingBankPaise)}}</td><td>{{money(m.depositPaise)}}</td><td>{{money(m.withdrawalPaise)}}</td><td>{{money(m.closingBankPaise)}}</td></tr>
    </tbody></table></div>
  </div>
  <details open aria-label="Optional cash-book particulars">
    <summary>Optional: Assamese / English cash-book particulars</summary>
    <p>{{language==='as'?'বিৱৰণ আৰু প্ৰমাণ মিলাই পৰামৰ্শ বাছক বা নিজে লিখক। মূল বিৱৰণ অক্ষুণ্ণ থাকিব। ইয়াৰ দ্বাৰা হিচাপত কোনো লেনদেন যোগ নহয়।':'Check each label against the source and supporting records. A matching description is a suggestion only. Accept it, edit the text or dismiss it. The original narrative stays in the report. No entry is posted.'}}</p>
    <div v-for="month in bankProjection.months" :key="month.month">
      <h4>{{month.month}}</h4>
      <div v-for="row in month.transactions" :key="row.sourceIndex" class="bank-particulars-row">
        <p>{{row.ledgerDate}} · {{row.side==='receipt'?'Cr':'Dr'}} {{money(row.bankPaise)}} · {{row.narrative}}</p>
        <label>Particulars for source transaction {{row.sourceIndex+1}} <input :value="bankParticulars[row.sourceIndex]??''" maxlength="120" :disabled="busy" @input="emit('particulars',row.sourceIndex,($event.target as HTMLInputElement).value)"></label>
        <div v-if="!bankParticulars[row.sourceIndex]?.trim()" :data-testid="'purpose-'+row.sourceIndex">
          <button v-if="dismissed.has(row.sourceIndex)" type="button" :disabled="busy" @click="dismissed.delete(row.sourceIndex)">{{language==='as'?'পৰামৰ্শ দেখুৱাওক':'Show suggestion'}}</button>
          <template v-else>
            <span v-if="finaclePurpose(row)">{{language==='as'?'বেংকৰ বিৱৰণৰ সৈতে মিলিছে':'Matched statement wording and direction'}}</span>
            <span v-else>{{language==='as'?'উদ্দেশ্য অজ্ঞাত':'Purpose unknown'}}</span>
            <button v-for="lang in labelLanguages" :key="lang" type="button" :lang="lang" :disabled="busy" @click="emit('particulars',row.sourceIndex,finacleParticularsSuggestion(row,lang))">{{lang==='as'?'বাছক':'Use'}} {{finacleParticularsSuggestion(row,lang)}}</button>
            <button type="button" :disabled="busy" @click="dismissed.add(row.sourceIndex)">{{language==='as'?'বাদ দিয়ক':'Dismiss suggestion'}}</button>
          </template>
        </div>
        <button type="button" :disabled="busy" @click="emit('particulars',row.sourceIndex,'')">{{language==='as'?'বিৱৰণ মচক':'Clear particulars'}}</button>
      </div>
    </div>
    <p v-if="bankParticularsError" role="alert">{{bankParticularsError}}</p>
  </details>
  <div v-if="bankProjection.pagesWithoutRows.length" role="region" aria-label="Source pages without transactions">
    <p>No transaction touches page(s) {{bankProjection.pagesWithoutRows.join(', ')}}. A balanced statement can still omit movements. Inspect these pages for missing lines and correct the draft if necessary.</p>
    <label class="check"><input type="checkbox" v-model="gapsReviewed" :disabled="busy" @change="emit('review',false)"> I verified that these pages contain no missing transactions.</label>
  </div>
  <label class="check"><input type="checkbox" :checked="bankReviewed" @change="emit('review',canReview&&($event.target as HTMLInputElement).checked)" :disabled="!canReview"> I compared every transaction, page, date, balance and narrative with the source.</label>
  <p>Any chosen particulars must also be reviewed; they are descriptive labels, not accounting classifications.</p>
 </div>
</template>
<style scoped>
.opening-grid{align-items:start}
.opening-grid input{width:100%;min-width:0}
.summary-hint{border-left:3px solid #387978;padding-left:8px;margin-top:8px}
.summary-hint button{max-width:100%;overflow-wrap:anywhere;white-space:normal;margin-top:4px}
input[aria-invalid=true]{border-color:#ac450c;background:#fff7ed}
small{display:block;overflow-wrap:anywhere}
strong,[role=alert]{color:#8a330c}
</style>
