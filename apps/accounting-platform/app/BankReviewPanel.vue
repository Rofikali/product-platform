<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {finaclePurpose,finacleParticularsSuggestion,type FinacleParticulars,type projectFinacleBankDraft} from '../src/config'
const props=defineProps<{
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
watch(()=>props.bankProjection,()=>{gapsReviewed.value=false},{flush:'sync'})
const busy=computed(()=>props.uploadBusy||props.imageExportBusy)
const money=(n:number)=>(n/100).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})
</script>
<template>
 <div data-testid="bank-review-panel">
  <p>Bank balances reconcile: {{bankProjection.transactionCount}} transactions · Opening ₹{{money(bankProjection.openingBankPaise)}} · Deposits ₹{{money(bankProjection.depositPaise)}} · Withdrawals ₹{{money(bankProjection.withdrawalPaise)}} · Closing ₹{{money(bankProjection.closingBankPaise)}}.</p>
  <div class="table-scroll"><table><thead><tr><th>Ledger date</th><th>Value date</th><th>Instrument</th><th>Narrative</th><th>Bank movement</th><th>Balance</th><th>Source pages</th><th>Source lines</th></tr></thead><tbody><template v-for="month in bankProjection.months" :key="month.month"><tr v-for="row in month.transactions" :key="row.sourceIndex"><td>{{row.ledgerDate}}</td><td>{{row.valueDate}}</td><td>{{row.instrument}}</td><td>{{row.narrative}}</td><td>{{row.side==='receipt'?'Cr':'Dr'}} {{money(row.bankPaise)}}</td><td>{{money(row.balancePaise)}}</td><td>{{row.sourcePageStart}}–{{row.sourcePageEnd}}</td><td><button v-if="bankReviewSpans[row.sourceIndex]" type="button" @click="emit('focus-line',bankReviewSpans[row.sourceIndex]!.firstLine)">Lines {{bankReviewSpans[row.sourceIndex]!.firstLine}}–{{bankReviewSpans[row.sourceIndex]!.lastLine}}</button></td></tr></template></tbody></table></div>
  <div v-if="bankProjection.duplicateCandidates.length" role="region" aria-label="Possible repeated bank transactions">
    <p>{{language==='as'?'সম্ভাৱ্য পুনৰাবৃত্ত লেনদেন। মূল নথিৰ সৈতে পৰীক্ষা কৰক; কোনো লেনদেন স্বয়ংক্ৰিয়ভাৱে আঁতৰোৱা হোৱা নাই।':'Possible repeated transactions. Compare every occurrence with the source; no transaction was automatically removed.'}}</p>
    <p v-for="group in bankProjection.duplicateCandidates" :key="group[0]">{{language==='as'?'উৎস লাইন':'Source lines'}}:
      <button v-for="index in group" :key="index" type="button" :disabled="!bankReviewSpans[index]" @click="emit('focus-line',bankReviewSpans[index]!.firstLine)">{{bankReviewSpans[index]?.firstLine}}–{{bankReviewSpans[index]?.lastLine}}</button>
    </p>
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
  <label class="check"><input type="checkbox"  :checked="bankReviewed" @change="emit('review',($event.target as HTMLInputElement).checked)" :disabled="uploadBusy||!!bankParticularsError||(bankProjection.pagesWithoutRows.length>0&&!gapsReviewed)"> I compared every transaction, page, date, balance and narrative with the source.</label>
  <p>Any chosen particulars must also be reviewed; they are descriptive labels, not accounting classifications.</p>
 </div>
</template>
