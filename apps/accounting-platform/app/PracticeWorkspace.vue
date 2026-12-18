<script setup lang="ts">
import {computed,ref,shallowRef,watch,onBeforeUnmount} from 'vue'
import {generatePracticeBook,PRACTICE_NOTICE,parseRupees,type PracticePage} from '../src/core'
import {registerHeadings,registerMonthLabel,type BookConfig,asrlmPhysicalColumns,type AsrlmFormat,type ProfileId} from '../src/config'
import {renderDocumentImages,renderDocumentPdf,type DocumentImageFormat,type DocumentImageSheet} from '../src/document-image'
const money=(n:number)=>(n/100).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})
const practiceError=ref(''),practiceStatus=ref('')
const props=defineProps<{open:boolean;busy:boolean;format:AsrlmFormat;book:BookConfig}>()
const emit=defineEmits<{ 'update:busy':[value:boolean] }>()
const practiceBusy=computed({get:()=>props.busy,set:(value:boolean)=>emit('update:busy',value)})
const physicalColumns=computed(()=>asrlmPhysicalColumns(props.format))
const practiceForm=ref({profile:'SHG' as ProfileId,language:'as' as 'as'|'en',year:'2025',startMonth:4 as 1|4,participants:12,meetingWeekday:1,savings:'30',opening:'5000',loan:'1500',interest:'20',expense:'50',deposit:'200'})
const practiceResult=shallowRef<ReturnType<typeof generatePracticeBook>|null>(null),practiceMonth=ref('')
const practiceImages=shallowRef<readonly {name:string;blob:Blob}[]>([])
let practiceEpoch=0
function clearPractice(){practiceEpoch++;practiceResult.value=null;practiceMonth.value='';practiceImages.value=[];practiceError.value='';practiceStatus.value=''}
watch(practiceForm,clearPractice,{deep:true,flush:'sync'})
watch(()=>props.open,clearPractice,{flush:'sync'})
onBeforeUnmount(clearPractice)
function createPractice(){
 clearPractice()
 try{
   const f=practiceForm.value
   if(!/^\d{4}$/.test(f.year))throw Error('PRACTICE_YEAR')
   practiceResult.value=generatePracticeBook({profile:f.profile,year:Number(f.year),startMonth:f.startMonth,participants:f.participants,meetingWeekday:f.meetingWeekday,weeklySavingsPaise:parseRupees(f.savings),openingCashPaise:parseRupees(f.opening,true),loanPaise:parseRupees(f.loan,true),monthlyInterestPaise:parseRupees(f.interest,true),monthlyExpensePaise:parseRupees(f.expense,true),monthlyDepositPaise:parseRupees(f.deposit,true)},props.format,f.language)
   practiceMonth.value=practiceResult.value.start.slice(0,7)
 }catch(e){practiceError.value=e instanceof Error?e.message:'PRACTICE_GENERATION'}
}
const practicePages=computed(()=>practiceResult.value?.pages.filter(p=>p.month===practiceMonth.value)??[])
const practiceMonths=computed(()=>[...new Set(practiceResult.value?.pages.map(p=>p.month)??[])])
watch(practiceMonth,()=>{practiceEpoch++;practiceImages.value=[];practiceStatus.value=''},{flush:'sync'})
const sampleMonthLabel=(month:string)=>registerMonthLabel(props.format,month,practiceForm.value.language)
const sampleHeadings=(page:PracticePage)=>registerHeadings(props.book,practiceResult.value!.headings,page.side,practiceForm.value.language)
function practiceSheet(p:PracticePage):DocumentImageSheet{
 const result=practiceResult.value!
 return {title:PRACTICE_NOTICE,layout:'annual',datedEntryInk:'blue',
   ...(p.part===p.parts?{summaryRows:p.side==='receipt'?1 as const:3 as const}:{}),
   headings:sampleHeadings(p),widths:physicalColumns.value.map(c=>c.width),rows:p.rows,notes:[props.format.organisationTitle+' · '+props.format.bookTitle,result.settings.profile+' · '+sampleMonthLabel(p.month)+' · '+(p.side==='receipt'?'জমা / Receipts':'খৰচ / Payments')+' · Part '+p.part+'/'+p.parts,'Fictitious scenario — no bank statement or actual financial evidence. Not posted.']}
}
async function exportPracticePdf(monthOnly:boolean){
 const result=practiceResult.value;if(!result||practiceBusy.value)return
 practiceBusy.value=true;practiceError.value='';practiceStatus.value='Preparing sample PDF…'
 const epoch=practiceEpoch,month=practiceMonth.value,current=()=>props.open&&practiceEpoch===epoch&&practiceResult.value===result
 try{
   const selected=monthOnly?practicePages.value:result.pages
   const pdf=await renderDocumentPdf(selected.map(practiceSheet),current)
   if(current()){downloadReport(pdf.blob,'SAMPLE-practice-'+result.settings.profile+'-'+(monthOnly?month:result.start.slice(0,7))+'.pdf');practiceStatus.value='Prepared '+pdf.pageCount+' sample PDF pages.'}
 }catch(e){if(current()){practiceError.value=e instanceof Error?e.message:'PRACTICE_PDF';practiceStatus.value=''}}
 finally{practiceBusy.value=false}
}
async function preparePracticeImage(p:PracticePage,format:DocumentImageFormat){
 const result=practiceResult.value;if(!result||practiceBusy.value||!result.pages.includes(p))return
 practiceBusy.value=true;practiceError.value='';practiceImages.value=[];practiceStatus.value='Preparing sample images…'
 const epoch=practiceEpoch,current=()=>props.open&&practiceEpoch===epoch&&practiceResult.value===result
 try{
   const blobs=await renderDocumentImages(practiceSheet(p),format)
   if(current()){practiceImages.value=blobs.map((blob,i)=>({blob,name:'SAMPLE-practice-'+p.month+'-'+p.side+'-'+p.part+'-'+(i+1)+(format==='jpeg'?'.jpg':'.png')}));practiceStatus.value='Sample images ready.'}
 }catch(e){if(current()){practiceError.value=e instanceof Error?e.message:'PRACTICE_IMAGE';practiceStatus.value=''}}
 finally{practiceBusy.value=false}
}
function downloadReport(blob:Blob,filename:string){
 const url=URL.createObjectURL(blob)
 const link=document.createElement('a');link.href=url;link.download=filename
 document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
</script>

<template>
    <section v-if="props.open" aria-label="Isolated practice generator" class="practice-workspace">
      <h2>{{PRACTICE_NOTICE}}</h2><p>Generate a fictitious full-year SHG or VO cash book without uploading a statement or touching the existing journal. All dates, members, savings, loans and transfers here are simulated; no source evidence or backup can be created.</p>
      <form @submit.prevent="createPractice"><fieldset :disabled="practiceBusy"><legend>Practice scenario</legend><div class="opening-grid">
        <label>Practice organisation <select v-model="practiceForm.profile"><option value="SHG">SHG</option><option value="VO">VO</option></select></label>
        <label>Practice field language <select v-model="practiceForm.language"><option value="as">অসমীয়া</option><option value="en">English</option></select></label>
        <label>Practice start year <input v-model="practiceForm.year" inputmode="numeric" maxlength="4" required></label>
        <label>Practice year type <select v-model.number="practiceForm.startMonth"><option :value="4">April–March</option><option :value="1">January–December</option></select></label>
        <label>Practice participant count <input v-model.number="practiceForm.participants" type="number" min="1" max="16" required></label>
        <label>Practice meeting day <select v-model.number="practiceForm.meetingWeekday"><option v-for="(d,i) in ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']" :key="i" :value="i">{{d}}</option></select></label>
        <label>Weekly savings per participant (₹) <input v-model="practiceForm.savings" inputmode="decimal" required></label>
        <label>Practice opening cash (₹) <input v-model="practiceForm.opening" inputmode="decimal" required></label>
        <label>Practice loan to first participant (₹) <input v-model="practiceForm.loan" inputmode="decimal" required></label>
        <label>Interest per monthly instalment (₹) <input v-model="practiceForm.interest" inputmode="decimal" required></label>
        <label>Monthly practice expenses (₹) <input v-model="practiceForm.expense" inputmode="decimal" required></label>
        <label>Monthly cash-to-bank transfer (₹) <input v-model="practiceForm.deposit" inputmode="decimal" required></label>
      </div><p>One sample loan on day 15 of the first month; six equal-principal instalments with remainder paise distributed exactly, plus specified interest. Opening cash is fictional own fund. Insufficient cash rejects the scenario rather than inventing receipts.</p><button type="submit">Generate sample cash book</button></fieldset></form>
      <p v-if="practiceError" role="alert">{{practiceError}}</p>
      <template v-if="practiceResult">
        <p><strong>{{practiceResult.notice}}</strong> · {{practiceResult.start}} to {{practiceResult.end}} · {{practiceResult.meetings.length}} scheduled meetings · {{practiceResult.pages.length}} register pages.</p>
        <div class="summary" aria-label="Practice totals"><div>Simulated savings <strong>₹{{money(practiceResult.totals.savings)}}</strong></div><div>Closing cash <strong>₹{{money(practiceResult.totals.cash)}}</strong></div><div>Closing bank <strong>₹{{money(practiceResult.totals.bank)}}</strong></div><div>Outstanding loan <strong>₹{{money(practiceResult.totals.loans)}}</strong></div><div>Interest <strong>₹{{money(practiceResult.totals.interest)}}</strong></div><div>Expenses <strong>₹{{money(practiceResult.totals.expenses)}}</strong></div></div>
        <details><summary>Sample participant balances</summary><div class="table-scroll"><table><thead><tr><th>Fictitious participant</th><th>Savings (₹)</th><th>Loan (₹)</th></tr></thead><tbody><tr v-for="p in practiceResult.participantBalances" :key="p.party"><td>{{p.party}}</td><td>{{money(p.savings)}}</td><td>{{money(p.loan)}}</td></tr></tbody></table></div></details>
        <label>Practice preview month <select aria-label="Practice preview month" v-model="practiceMonth" :disabled="practiceBusy"><option v-for="m in practiceMonths" :key="m" :value="m">{{sampleMonthLabel(m)}}</option></select></label>
        <div v-for="p in practicePages" :key="p.side+'-'+p.part" class="bank-register-preview">
          <p><strong>{{PRACTICE_NOTICE}}</strong> · {{format.organisationTitle}} · {{format.bookTitle}} · {{sampleMonthLabel(p.month)}} · {{p.side==='receipt'?'জমা / Receipts':'খৰচ / Payments'}} · {{p.part}}/{{p.parts}}</p>
          <div class="table-scroll"><table><caption>{{p.side==='receipt'?'Sample receipts':'Sample payments'}}</caption><thead><tr><th v-for="(h,i) in sampleHeadings(p)" :key="i">{{h}}</th></tr></thead><tbody><tr v-for="(row,i) in p.rows" :key="i" :class="{'bank-filled-entry':!!row[0]}"><td v-for="(v,j) in row" :key="j">{{v}}</td></tr></tbody></table></div>
          <button type="button" :disabled="practiceBusy" @click="preparePracticeImage(p,'png')">Prepare sample PNG</button><button type="button" :disabled="practiceBusy" @click="preparePracticeImage(p,'jpeg')">Prepare sample JPG</button>
        </div>
        <button type="button" :disabled="practiceBusy" @click="exportPracticePdf(false)">Download sample annual PDF</button><button type="button" :disabled="practiceBusy" @click="exportPracticePdf(true)">Download sample month PDF</button>
        <p v-if="practiceStatus" role="status">{{practiceStatus}}</p><button v-for="item in practiceImages" :key="item.name" type="button" :disabled="practiceBusy" @click="downloadReport(item.blob,item.name)">Download {{item.name}}</button>
        <button type="button" :disabled="practiceBusy" @click="clearPractice">Discard sample result</button>
      </template>
    </section>
</template>
