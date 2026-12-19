<script setup lang="ts">
import {computed,nextTick,ref,shallowRef,watch} from 'vue'
import {type FinacleHeaderCandidate,type matchedBankDraft,bankFieldView,type BankPage,type FinaclePreprocessMode,type StatementProblem,bankColumns,bankReviewTargets,bankEditSummary,BANK_REVIEW_SIZE,reviewWindow,findBankMovements,sourceMatches,type BankObservation,checkStatementControls,finaclePurpose,finacleParticularsSuggestion,type FinacleParticulars,type StatementControls,type StatementHints,type projectFinacleBankDraft} from '../src/config'
type EditLine={page:number;cells:string[];observed?:BankObservation}
const bankLines=defineModel<EditLine[]>("bankLines",{required:true})
const props=defineProps<{
 hints:StatementHints
 bankProjection:ReturnType<typeof projectFinacleBankDraft>|null
 bankPages:readonly BankPage[]
 matchedScan:ReturnType<typeof matchedBankDraft>
 bankHeaderNotice:string
 bankHeaderCandidates:readonly FinacleHeaderCandidate[]
 reading:boolean
 readMessage:string
 undoIndex:number
 problem:StatementProblem|null
 bankErrorLine:number|null
 bankReviewSpans:readonly {firstLine:number;lastLine:number}[]
 language:'en'|'as'
 bankParticulars:FinacleParticulars
 bankParticularsError:string
 bankReviewed:boolean
 uploadBusy:boolean
 imageExportBusy:boolean
}>()
const emit=defineEmits<{
 layout:[index:number,kind:'first'|'continuation']
 suggest:[index:number]
 project:[index:number]
 retry:[index:number,mode:FinaclePreprocessMode|'estimate'|'suggested']
 header:[candidate:FinacleHeaderCandidate]
 scan:[]
 cancel:[]
 undo:[]
 restore:[index:number]
 invalidate:[];reread:[index:number,column:number];particulars:[index:number,value:string];review:[value:boolean]}>()
const labelLanguages=computed(()=>props.language==='as'?['as','en'] as const:['en','as'] as const)
const dismissed=ref(new Set<number>())
watch(()=>props.bankProjection,()=>dismissed.value.clear(),{flush:'sync'})
const gapsReviewed=ref(false)
const repeated=ref(new Set<number>())
watch(()=>props.bankProjection,()=>{gapsReviewed.value=false;repeated.value.clear()},{flush:'sync'})
const busy=computed(()=>props.uploadBusy||props.imageExportBusy)
const controls=defineModel<StatementControls>('controls',{required:true})
const comparison=computed(()=>checkStatementControls(props.bankProjection!,controls.value))
const skipped=ref(new Set<keyof StatementControls>())
watch(()=>props.bankProjection,()=>skipped.value.clear(),{flush:'sync'})
const figures=computed(()=>comparison.value.fields.map(field=>{
 const hints=props.hints.figures.filter(f=>f.key===field.key)
 return {...field,hints,pending:hints.length>0&&field.status==='absent'&&!skipped.value.has(field.key)}
}))
const pending=computed(()=>figures.value.some(f=>f.pending))
const canReview=computed(()=>!!props.bankProjection&&(props.bankReviewed||!results.value.filtered)&&!busy.value&&!props.bankParticularsError&&!comparison.value.blocked&&!pending.value&&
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
const gapPage=ref(1)
const gapWindow=computed(()=>reviewWindow(props.problem?.gaps??[],gapPage.value))
watch(()=>props.problem,()=>{gapPage.value=1},{flush:'sync'})
const fieldName=(column:number)=>assamese.value?
 ['খতিয়ানৰ তাৰিখ','মূল্য তাৰিখ','নম্বৰ','উলিওৱা ধন (Dr)','জমা (Cr)','বাকী (Cr)','বিৱৰণ'][column]:bankColumns[column]
function checkEndpoint(line:number|null,endpoint:'opening'|'closing'){
 if(busy.value)return
 if(line!==null){void focusBankLine(line,5);return}
 document.getElementById('bank-'+endpoint)?.focus()
}
const endpointName=(line:number|null,start:boolean)=>line!==null?(assamese.value?'শাৰী ':'Line ')+line:
 start?(assamese.value?'আৰম্ভণিৰ বাকী':'Opening balance'):(assamese.value?'শেষৰ বাকী':'Closing balance')

// Keep the source rectangle bound to the immutable observation, even after
// a cell edit. Never guess the location of an empty or manually added field.
const inspector=ref<HTMLDialogElement|null>(null),detailIndex=ref(-1),detailColumn=ref(0)
const contextView=ref(false),requestedField=ref(false)
const detail=computed(()=>{
 const line=bankLines.value[detailIndex.value],original=line?.observed
 if(!line||!original||original.page!==line.page)return null
 const page=props.bankPages[line.page-1]
 if(!page||page.retryNotice)return null
 const view=bankFieldView(original,detailColumn.value,page.width,page.height,contextView.value)
 return view?{line,original,page,...view}:null
})
function inspectLine(index:number){
 const first=bankLines.value[index]?.observed?.regions?.findIndex(Boolean)??-1
 if(first<0||busy.value)return
 detailIndex.value=index;detailColumn.value=first;contextView.value=false;requestedField.value=false
 if(detail.value)inspector.value?.showModal()
}
function inspectReread(){
 if(!detail.value||busy.value)return
 requestedField.value=true;emit('reread',detailIndex.value,detailColumn.value)
}
function editInspected(){
 const line=detailIndex.value+1,column=detailColumn.value
 inspector.value?.close()
 void focusBankLine(line,column)
}
watch(bankLines,()=>{inspector.value?.close();detailIndex.value=-1},{flush:'sync'})

// Editors retain all source rows. Only the displayed range changes.
const bankTargets=computed(()=>bankReviewTargets(bankLines.value))
const editGroups=['amount','date','other','manual'] as const
type EditGroup=typeof editGroups[number]
const editLabels={
 en:{amount:'Amount edits',date:'Date edits',other:'Instrument or narrative edits',manual:'Manual lines'},
 as:{amount:'টকাৰ অংকৰ সংশোধন',date:'তাৰিখৰ সংশোধন',other:'নম্বৰ বা বিৱৰণৰ সংশোধন',manual:'হাতে লিখা শাৰী'}
}
const showEdits=ref(false)
const edits=computed(()=>showEdits.value?bankEditSummary(bankLines.value):null)
const selectedEdit=ref<{group:EditGroup;index:number}|null>(null)
watch(edits,()=>{selectedEdit.value=null})
function nextEdit(group:EditGroup){
 const items=edits.value?.positions[group]
 if(!items?.length||busy.value)return
 const previous=selectedEdit.value
 const index=previous?.group===group?(previous.index+1)%items.length:0
 selectedEdit.value={group,index}
 const position=items[index]!
 void focusBankLine(Math.floor(position/bankColumns.length)+1,position%bankColumns.length)
}
const sourcePage=ref(1),sourceQuery=ref(''),changesOnly=ref(false),matchIndex=ref(-1)
const sourceWindow=computed(()=>reviewWindow(bankLines.value,sourcePage.value))
const matches=computed(()=>sourceMatches(bankLines.value,sourceQuery.value,changesOnly.value))
const removed=shallowRef<{index:number;line:EditLine}|null>(null)
watch(matches,()=>{matchIndex.value=-1},{flush:'sync'})
watch(bankLines,()=>{
 sourcePage.value=1;removed.value=null;sourceQuery.value='';changesOnly.value=false
},{flush:'sync'})
async function focusBankLine(line:number,column=0){
 if(busy.value||!bankLines.value[line-1])return
 sourcePage.value=Math.floor((line-1)/BANK_REVIEW_SIZE)+1
 await nextTick()
 const input=document.getElementById('bank-line-'+line+'-'+column)
 if(input instanceof HTMLInputElement){input.focus({preventScroll:true});input.scrollIntoView({block:'center',inline:'nearest'})}
}
function jumpMatch(step:number){
 const n=matches.value.length
 if(!n)return
 matchIndex.value=matchIndex.value<0?(step<0?n-1:0):(matchIndex.value+step+n)%n
 const target=matches.value[matchIndex.value]!
 void focusBankLine(target.line,target.column)
}
function restoreBankCell(line:EditLine,column:number){
 if(!line.observed||busy.value)return
 line.cells[column]=line.observed.cells[column]!
 emit('invalidate')
}
function insertBankLine(index:number,page=bankLines.value[index]?.page){
 if(busy.value||!page||!props.bankPages[page-1]||bankLines.value.length>=8000)return
 removed.value=null
 emit('invalidate')
 bankLines.value.splice(index,0,{page,cells:Array(7).fill('')})
 void focusBankLine(index+1)
}
function addBankLine(page:number){
 const index=bankLines.value.findIndex(row=>row.page>page)
 insertBankLine(index<0?bankLines.value.length:index,page)
}
function removeLine(index:number){
 const line=bankLines.value[index]
 if(!line||busy.value)return
 removed.value={line,index}
 emit('invalidate')
 bankLines.value.splice(index,1)
 sourcePage.value=sourceWindow.value.page
}
function undoRemoval(){
 if(!removed.value||busy.value||bankLines.value.length>=8000)return
 const {line,index}=removed.value
 removed.value=null
 emit('invalidate')
 bankLines.value.splice(index,0,line)
 void focusBankLine(index+1)
}

const movementText=ref(''),movementMonth=ref(''),movementAmount=ref(''),movementSide=ref<'all'|'receipt'|'payment'>('all')
const movementPage=ref(1)
const results=computed(()=>findBankMovements(props.bankProjection!,movementText.value,movementSide.value,movementMonth.value,movementAmount.value))
const movementWindow=computed(()=>reviewWindow(results.value.rows,movementPage.value))
watch([movementText,movementMonth,movementAmount,movementSide],()=>{movementPage.value=1},{flush:'sync'})
function resetSearch(){
 movementText.value='';movementAmount.value='';movementSide.value='all';movementMonth.value='';movementPage.value=1
}
watch(()=>props.bankProjection,resetSearch,{flush:'sync'})
</script>
<template>
      <div v-for="(page,index) in bankPages" :key="page.digest">
        <h3>Source page {{index+1}} — {{page.name}}</h3><p>Recognition: {{page.recognition==='pdf-text'?'PDF text layer (not OCR confidence)':'Local OCR'}}</p>
        <img :src="page.preview" :alt="'Bank statement source page '+(index+1)" class="document-preview">
        <details><summary>Adjust transaction-table boundaries</summary><p>Coordinates are thousandths of the normalized image. Adjust only after comparing the source. Applying replaces this page's editable fragments, without rerunning recognition.</p><p v-if="page.headerTop!==null">Candidate table header boundary: {{page.headerTop}} / 1000. Compare against the first transaction; this is not verified.</p><button type="button" :disabled="uploadBusy" @click="emit('layout',index,'first')">Use scanned first-page layout</button><button type="button" :disabled="uploadBusy" @click="emit('layout',index,'continuation')">Use scanned continuation layout</button><button v-if="page.recognition==='ocr'" type="button" :disabled="uploadBusy||imageExportBusy" @click="emit('suggest',index)">Suggest header column boundaries</button>
          <label>Top <input v-model.number="page.top" type="number" min="0" max="1000" :disabled="uploadBusy"></label>
          <label>Bottom <input v-model.number="page.bottom" type="number" min="0" max="1000" :disabled="uploadBusy"></label>
          <label>Eight column edges <input v-model="page.edges" :disabled="uploadBusy"></label>
          <label v-if="page.recognition!=='pdf-text'">Row tilt (degrees) <input v-model.number="page.rowTiltDegrees" type="number" min="-3" max="3" step="0.1" :disabled="uploadBusy"></label><p v-if="page.recognition!=='pdf-text'">Optional: use the visible row angle, positive when text descends to the right. Changes grouping only, not text or columns. Reproject and compare every cell; prior edits on this page are replaced.</p>
          <button type="button" :disabled="uploadBusy" @click="emit('project',index)">Reproject page {{index+1}}</button>
        </details>
        <details v-if="page.recognition==='ocr'" aria-label="Optional local OCR preprocessing"><summary>{{assamese?'ছাঁ, কাত হোৱা বা অস্পষ্ট ছবিখন পুনৰ পঢ়ক':'Retry OCR for shadows, tilt or faint print'}}</summary><p>Replaces this page's editable fragments after successful recognition, never the original preview. Compare every field. Header suggestions remain from the original.</p>
          <button type="button" :disabled="busy" @click="emit('retry',index,'shadow')">{{assamese?'ছাঁ কমাই পুনৰ পঢ়ক':'Retry OCR with shadow correction'}}</button>
          <p>{{assamese?'পোহৰ সমান নোহোৱা ফটোৰ বাবে। মূল ছবিত তাৰিখ, দশমিক বিন্দু আৰু টকাৰ অংক মিলাই চাওক।':'For unevenly lit photos. Compare dates, decimal points and amounts with the original before review.'}}</p>
          <div class="bank-tools">
            <button type="button" :disabled="busy" @click="emit('retry',index,'estimate')">{{assamese?'পৃষ্ঠাৰ হেলন জোখক':'Estimate page tilt'}}</button>
            <span v-if="page.tiltSuggestion===null" role="status" data-testid="bank-no-angle">{{assamese?'স্পষ্ট হেলন পোৱা নগ’ল।':'No clear tilt detected. Leave unchanged or adjust manually.'}}</span>
            <template v-else-if="page.tiltSuggestion!=null">
              <span data-testid="bank-tilt">{{page.tiltSuggestion}}°</span>
              <button type="button" :disabled="busy" @click="emit('retry',index,'suggested')">{{assamese?'এই কোণত পুনৰ পঢ়ক':'Retry OCR with estimated tilt'}}</button>
            </template>
          </div>
          <p v-if="undoIndex===index">
            <button type="button" :disabled="busy" @click="emit('undo')">{{assamese?'আগৰ লিখনি ঘূৰাই আনক':'Undo OCR retry'}}</button>
            {{assamese?'সম্পাদনা বা হিচাপ মিলোৱাৰ আগতে ঘূৰাই আনক।':'Restore the previous transcription and edits before changing fields, retrying or reconciling.'}}
          </p>
          <button type="button" :disabled="uploadBusy||imageExportBusy" @click="emit('retry',index,'contrast')">Retry contrast OCR</button><button type="button" :disabled="uploadBusy||imageExportBusy" @click="emit('retry',index,'median-contrast')">Retry noise and contrast OCR</button><button type="button" :disabled="uploadBusy||imageExportBusy||!page.rowTiltDegrees" @click="emit('retry',index,'deskew-contrast')">Retry deskew and contrast OCR</button><p>Deskew uses the entered row angle, fits the whole image and resets row tilt to zero on success. Check column boundaries again; original preview stays unchanged.</p><button type="button" :disabled="uploadBusy||imageExportBusy" @click="emit('restore',index)">Restore original OCR words</button><p v-if="page.retryNotice" data-testid="bank-retry-digest">{{page.retryNotice}}</p></details>
        <details v-if="page.initial?.length">
          <summary>Initial extraction · page {{index+1}} · {{page.initial.length}} lines</summary>
          <p>Before edits, retries or boundary changes. Compare with the source image. Column order follows the review table.</p>
          <ol :data-testid="'bank-initial-'+index"><li v-for="item in page.initial" :key="item.line">{{item.cells.map(v=>v||'—').join(' | ')}}</li></ol>
        </details>
        <p v-if="page.unplaced.length">Unplaced words: {{page.unplaced.join(' · ')}}. Compare and restore any missing source fields below.</p>
      </div>
   <slot name="headers"/>
        <p>Keep date fragments on their original lines and page. Join wrapped dates only through the reconciliation step. Add or remove lines only after comparing the source.</p>
        <div role="region" aria-label="OCR balance suggestions">
          <p>Suggested header balances come from explicit recognized labels and adjacent amounts, including side-by-side header fields. They are not verified. Compare the source image before using one; conflicting candidates are shown separately. Manual entry is always available.</p>
          <div v-if="matchedScan" data-testid="bank-scan-match">
            <p>{{language==='as'?'মূল নথিৰ সৈতে মিলাওক':'Compare with the source'}} · {{matchedScan.transactionCount}} · {{matchedScan.opening.raw}} → {{matchedScan.closing.raw}} · {{matchedScan.order}}</p>
            <button type="button" :disabled="uploadBusy||imageExportBusy" @click="emit('scan')">{{language==='as'?'মিল থকা বাকী ব্যৱহাৰ কৰি পৰীক্ষা কৰক':'Use matching balances and review scan'}}</button>
          </div>
          <p v-if="bankHeaderNotice">{{bankHeaderNotice}}</p>
          <p v-if="!bankHeaderCandidates.length">No labelled credit balance suggestions found.</p>
          <button v-for="(candidate,i) in bankHeaderCandidates" :key="i" type="button" :disabled="uploadBusy||imageExportBusy" @click="emit('header',candidate)">Use suggested {{candidate.kind}} balance {{candidate.raw}} (page {{candidate.page}})</button>
        </div>
   <slot name="balances"/>
        <p v-if="bankPages.some(p=>p.recognition==='ocr')">OCR scores show the lowest word confidence in each cell (0–100). Check every value against the image, including high scores. Edits are compared with the latest projection.</p>
        <div v-if="bankTargets.length" role="region" aria-label="OCR review shortcuts">
          <p>Lowest scores for unchanged dates and amounts (up to five)</p>
          <button v-for="t in bankTargets" :key="t.line+'-'+t.column" type="button" :disabled="busy" @click="focusBankLine(t.line,t.column)">Line {{t.line}} · {{bankColumns[t.column]}} · {{t.score.toFixed(1)}}</button>
        </div>
        <fieldset data-testid="source-navigation" :disabled="busy">
          <legend>{{assamese?'উৎসৰ শাৰী বিচাৰক':'Find source lines'}}</legend>
          <details data-testid="bank-changes" @toggle="showEdits=($event.target as HTMLDetailsElement).open">
            <summary>{{assamese?'সকলো পৃষ্ঠাৰ সংশোধন':'Changes across all pages'}}</summary>
            <template v-if="edits">
              <p data-testid="edit-counts">{{assamese?'সংশোধিত ঘৰ':'Edited cells'}} {{edits.editedCells}} · {{assamese?'সংশোধিত শাৰী':'Edited lines'}} {{edits.editedLines}} · {{editLabels[language].manual}} {{edits.positions.manual.length}}</p>
              <p>{{assamese?'শেহতীয়া পঠনৰ সৈতে তুলনা। আঁতৰোৱা শাৰী গণনা কৰা হোৱা নাই। পৰৱৰ্তী ঘৰলৈ যাবলৈ তলত বাছক।':'Compared with the latest extraction on each page. Removed lines are excluded. Choose a category to visit the next field.'}}</p>
              <div class="bank-tools">
                <button v-for="group in editGroups" :key="group" type="button" :data-testid="'change-'+group" :disabled="!edits.positions[group].length" @click="nextEdit(group)">
                  {{editLabels[language][group]}} · <span v-if="selectedEdit?.group===group">{{selectedEdit.index+1}} / </span>{{edits.positions[group].length}}
                </button>
              </div>
            </template>
          </details>
          <div class="bank-tools">
            <label>{{assamese?'কোষৰ পাঠ্য':'Cell text'}} <input v-model="sourceQuery" type="search" maxlength="120" autocomplete="off" @keydown.enter.prevent="jumpMatch(1)"></label>
            <label class="check"><input v-model="changesOnly" type="checkbox">{{assamese?'কেৱল সংশোধিত বা হাতে লিখা':'Edited or manual cells only'}}</label>
            <template v-if="sourceQuery.trim()||changesOnly">
              <span aria-live="polite">{{matchIndex+1}} / {{matches.length}} {{assamese?'শাৰী':'matching lines'}}</span>
              <button type="button" :disabled="!matches.length" @click="jumpMatch(-1)">{{assamese?'আগৰ মিল':'Previous match'}}</button>
              <button type="button" :disabled="!matches.length" @click="jumpMatch(1)">{{assamese?'পিছৰ মিল':'Next match'}}</button>
            </template>
            <button v-if="removed" type="button" @click="undoRemoval">{{assamese?'শাৰী পুনৰুদ্ধাৰ কৰক':'Undo removal of line'}} {{removed.index+1}}</button>
          </div>
          <div v-if="sourceWindow.count>1" class="bank-tools">
            <button type="button" :disabled="sourceWindow.page===1" @click="sourcePage=sourceWindow.page-1">{{assamese?'আগৰ শাৰীসমূহ':'Previous lines'}}</button>
            <label>{{assamese?'শাৰীৰ পৰিসৰ':'Line range'}} <select v-model="sourcePage">
              <option v-for="n in sourceWindow.count" :key="n" :value="n">{{(n-1)*BANK_REVIEW_SIZE+1}}–{{Math.min(n*BANK_REVIEW_SIZE,bankLines.length)}}</option>
            </select></label>
            <button type="button" :disabled="sourceWindow.page===sourceWindow.count" @click="sourcePage=sourceWindow.page+1">{{assamese?'পিছৰ শাৰীসমূহ':'Next lines'}}</button>
          </div>
        </fieldset>
        <dialog ref="inspector" class="field-detail" aria-labelledby="detail-title" data-testid="bank-detail" @close="detailIndex=-1">
          <template v-if="detail">
            <div class="detail-bar">
              <h3 id="detail-title">{{assamese?'মূল পৃষ্ঠা':'Source page'}} {{detail.line.page}} · {{endpointName(detailIndex+1,false)}}</h3>
              <button type="button" @click="inspector?.close()">{{assamese?'বন্ধ কৰক':'Close'}}</button>
            </div>
            <p>{{assamese?'চিহ্নিত অংশটো মূল পৃষ্ঠাৰ সৈতে মিলাওক।':'The outline marks the detected text. Check the full page for missing or misplaced words.'}}</p>
            <div class="bank-tools">
              <label>{{assamese?'ঘৰ':'Source field'}}
                <select v-model="detailColumn" :disabled="busy" @change="requestedField=false">
                  <template v-for="(bounds,i) in detail.original.regions" :key="i"><option v-if="bounds" :value="i">{{fieldName(i)}}</option></template>
                </select>
              </label>
              <label><input v-model="contextView" type="checkbox"> {{assamese?'শাৰীৰ সম্পূৰ্ণ প্ৰস্থ':'Full row width'}}</label>
            </div>
            <svg class="source-lens" :viewBox="detail.box" role="img" :aria-label="fieldName(detailColumn)" preserveAspectRatio="xMidYMid meet" overflow="hidden">
              <image :href="detail.page.preview" :width="detail.page.width" :height="detail.page.height"/>
              <rect :x="detail.cell.left-1" :y="detail.cell.top-1" :width="detail.cell.width+2" :height="detail.cell.height+2" fill="none" stroke="#00747b" stroke-width="2" vector-effect="non-scaling-stroke"/>
            </svg>
            <dl>
              <dt>{{assamese?'প্ৰথমে পঢ়া মান':'Extracted'}}</dt><dd>{{detail.original.cells[detailColumn]}}</dd>
              <dt>{{assamese?'বৰ্তমানৰ মান':'Current'}}</dt><dd>{{detail.line.cells[detailColumn]||'—'}}</dd>
            </dl>
            <div class="bank-tools">
              <button v-if="detail.page.sourceBlob" type="button" :disabled="busy" @click="inspectReread">{{assamese?'এই ঘৰটো পুনৰ পঢ়ক':'Reread this field'}}</button>
              <button type="button" :disabled="busy" @click="editInspected">{{assamese?'ঘৰটো সম্পাদনা কৰক':'Go to editable field'}}</button>
            </div>
            <p v-if="requestedField" role="status">{{readMessage}}</p>
            <button type="button" v-if="reading" @click="emit('cancel')">{{assamese?'পুনৰ পঢ়া বাতিল কৰক':'Cancel field reread'}}</button>
          </template>
        </dialog>
        <div class="table-scroll" data-testid="source-editor"><table><thead><tr><th>Page · line</th><th v-for="column in bankColumns" :key="column">{{column}}</th><th>Action</th></tr></thead><tbody>
          <tr v-for="{line,index} in sourceWindow.items" :key="index"><td>{{line.page}} · {{index+1}}<small v-if="!line.observed"> Manual</small><small v-else> · Page line {{line.observed.line}}</small>
            <button v-if="line.observed?.regions?.some(Boolean)&&!bankPages[line.page-1]?.retryNotice" type="button" :disabled="busy" @click="inspectLine(index)">{{assamese?'মূল শাৰী চাওক':'Inspect source line'}} {{index+1}}</button></td><td v-for="(column,j) in bankColumns" :key="column"><input :id="'bank-line-'+(index+1)+'-'+j" v-model="line.cells[j]" :aria-label="'Bank line '+(index+1)+' '+column" maxlength="500" :disabled="busy" @input="emit('invalidate')">
            <template v-if="line.observed">
              <small v-if="line.cells[j]!==line.observed.cells[j]" data-testid="bank-edited">Edited · was {{line.observed.cells[j]||'blank'}}
                <button type="button" :disabled="uploadBusy||imageExportBusy" @click="restoreBankCell(line,j)">Restore line {{index+1}} {{column}}</button>
              </small>
              <small v-else-if="line.observed.scores?.[j]!=null" data-testid="bank-confidence">OCR {{line.observed.scores[j]!.toFixed(1)}} / 100</small>
            </template>
            <button v-if="j>=3&&j<=5&&line.cells[j]&&bankPages[line.page-1]?.sourceBlob&&!bankPages[line.page-1]?.retryNotice" type="button" :disabled="uploadBusy||imageExportBusy" @click="emit('reread',index,j)">Reread line {{index+1}} {{column}}</button></td><td><button type="button" :disabled="busy||bankLines.length>=8000" @click="insertBankLine(index)">Insert before line {{index+1}}</button><button type="button" :disabled="busy" @click="removeLine(index)">Remove line {{index+1}}</button></td></tr>
        </tbody></table></div>
        <button v-for="(_,index) in bankPages" :key="index" type="button" :disabled="busy||bankLines.length>=8000" @click="addBankLine(index+1)">Add line to page {{index+1}}</button>
   <slot name="actions"/>
   <div v-if="problem&&(problem.cell||problem.header||problem.gaps.length)" class="problem" data-testid="bank-problem">
     <template v-if="problem.cell">
       <p>{{assamese?'মূল নথিৰ সৈতে চিহ্নিত ঘৰটো আৰু ওচৰৰ শাৰীসমূহ মিলাওক।':'Check the indicated field and any wrapped lines against the original.'}}</p>
       <button type="button" :disabled="busy" @click="focusBankLine(problem.cell!.line,problem.cell!.column)">
         {{endpointName(problem.cell.line,false)}} · {{fieldName(problem.cell.column)}}
       </button>
     </template>
     <template v-else-if="problem.header">
       <p>{{assamese?'দুটা দশমিক স্থান আৰু Cr ব্যৱহাৰ কৰক।':'Check the printed balance. Use two decimal places followed by Cr.'}}</p>
       <button type="button" :disabled="busy" @click="checkEndpoint(null,problem.header!)">{{endpointName(null,problem.header==='opening')}}</button>
     </template>
     <template v-else>
       <p>{{assamese?'বাকীৰ অমিল':'Balance differences'}} · {{problem.gaps.length}}</p>
       <p>{{assamese?'দুয়োটা বাকী আৰু মাজৰ লেনদেন মূল নথিত পৰীক্ষা কৰক। এটা ভুলৰ বাবে দুটা অমিল হ’ব পাৰে।':'Each difference compares two consecutive balances and the movement between them. Check both endpoints and the movement. One incorrect balance may cause two differences.'}}</p>
       <div v-for="{line:gap,index} in gapWindow.items" :key="index" class="bank-tools">
         <button type="button" :disabled="busy" @click="checkEndpoint(gap.previous,'opening')">{{endpointName(gap.previous,true)}}</button>
         <span>→</span>
         <button type="button" :disabled="busy" @click="checkEndpoint(gap.line,'closing')">{{endpointName(gap.line,false)}}</button>
         <strong>₹{{money(Math.abs(gap.variance))}} {{gap.variance>0?(assamese?'বেছি':'over'):(assamese?'কম':'short')}}</strong>
       </div>
       <div v-if="gapWindow.count>1" class="bank-tools">
         <button type="button" :disabled="gapPage===1" @click="gapPage--">{{assamese?'আগৰ অমিল':'Previous differences'}}</button>
         <span>{{gapPage}} / {{gapWindow.count}}</span>
         <button type="button" :disabled="gapPage===gapWindow.count" @click="gapPage++">{{assamese?'পিছৰ অমিল':'Next differences'}}</button>
       </div>
     </template>
   </div>
        <p v-if="bankErrorLine">Check source line {{bankErrorLine}} and neighboring fragments against the original page. No amount or date was inferred. <button type="button" @click="focusBankLine(bankErrorLine!)">Go to source line {{bankErrorLine}}</button></p>
 <div v-if="bankProjection" role="region" aria-label="Reconciled bank statement">
 <div data-testid="bank-review-panel">
  <p>Bank balances reconcile: {{bankProjection.transactionCount}} transactions · Opening ₹{{money(bankProjection.openingBankPaise)}} · Deposits ₹{{money(bankProjection.depositPaise)}} · Withdrawals ₹{{money(bankProjection.withdrawalPaise)}} · Closing ₹{{money(bankProjection.closingBankPaise)}}.</p>
  <fieldset data-testid="bank-find" :disabled="busy">
    <legend>{{assamese?'লেনদেন বিচাৰক':'Find transactions'}}</legend>
    <div class="opening-grid">
      <label>{{assamese?'বিৱৰণ, নম্বৰ বা তাৰিখ':'Narrative, instrument or date'}}
        <input v-model="movementText" type="search" maxlength="120" autocomplete="off">
      </label>
      <label>{{assamese?'সঠিক পৰিমাণ (₹)':'Exact amount (₹)'}}
        <input v-model="movementAmount" inputmode="decimal" maxlength="24" placeholder="0.00" autocomplete="off" :aria-invalid="results.invalidAmount">
      </label>
      <label>{{assamese?'লেনদেনৰ প্ৰকাৰ':'Movement'}}
        <select v-model="movementSide" aria-label="Movement">
          <option value="all">{{assamese?'সকলো':'Both'}}</option>
          <option value="receipt">{{assamese?'জমা':'Deposits'}}</option>
          <option value="payment">{{assamese?'উলিওৱা ধন':'Withdrawals'}}</option>
        </select>
      </label>
      <label>{{assamese?'খতিয়ানৰ মাহ':'Ledger month'}}
        <select v-model="movementMonth" aria-label="Ledger month">
          <option value="">{{assamese?'সকলো মাহ':'All activity months'}}</option>
          <option v-for="m in bankProjection.months" :key="m.month" :value="m.month">{{m.month}}</option>
        </select>
      </label>
    </div>
    <p v-if="results.invalidAmount" role="alert">{{assamese?'দুটা দশমিক স্থান ব্যৱহাৰ কৰক।':'Enter a nonnegative amount with two decimal places.'}}</p>
    <p v-else aria-live="polite" data-testid="bank-find-subtotal">{{assamese?'মিল থকা লেনদেন':'Matching transactions'}} {{results.rows.length}} / {{bankProjection.transactionCount}} · Cr ₹{{money(results.credits)}} · Dr ₹{{money(results.debits)}}</p>
    <p v-if="results.filtered">{{assamese?'নিশ্চিত কৰাৰ আগতে সকলো লেনদেন দেখুৱাওক। প্ৰতিবেদনত নিৰ্বাচিত সময়ছোৱাৰ সকলো লেনদেন থাকিব।':'Clear the search before confirming review. Reports still use the full selected period.'}}</p>
    <div class="bank-tools">
      <button v-if="results.filtered" type="button" @click="resetSearch">{{assamese?'সকলো লেনদেন দেখুৱাওক':'Show all transactions'}}</button>
      <template v-if="movementWindow.count>1">
        <button type="button" :disabled="movementWindow.page===1" @click="movementPage--">{{assamese?'আগৰ লেনদেন':'Previous transactions'}}</button>
        <span>{{movementWindow.offset+1}}–{{movementWindow.offset+movementWindow.items.length}} / {{results.rows.length}}</span>
        <button type="button" :disabled="movementWindow.page===movementWindow.count" @click="movementPage++">{{assamese?'পিছৰ লেনদেন':'Next transactions'}}</button>
      </template>
    </div>
  </fieldset>
  <div class="table-scroll" data-testid="bank-find-results"><table><thead><tr><th>Ledger date</th><th>Value date</th><th>Instrument</th><th>Narrative</th><th>Bank movement</th><th>Balance</th><th>Source pages</th><th>Source lines</th></tr></thead><tbody><tr v-for="{line:row} in movementWindow.items" :key="row.sourceIndex"><td>{{row.ledgerDate}}</td><td>{{row.valueDate}}</td><td>{{row.instrument}}</td><td>{{row.narrative}}</td><td>{{row.side==='receipt'?'Cr':'Dr'}} {{money(row.bankPaise)}}</td><td>{{money(row.balancePaise)}}</td><td>{{row.sourcePageStart}}–{{row.sourcePageEnd}}</td><td><button v-if="bankReviewSpans[row.sourceIndex]" type="button" @click="focusBankLine(bankReviewSpans[row.sourceIndex]!.firstLine)">Lines {{bankReviewSpans[row.sourceIndex]!.firstLine}}–{{bankReviewSpans[row.sourceIndex]!.lastLine}}</button></td></tr></tbody></table></div>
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
      <button v-for="index in group" :key="index" type="button" :disabled="!bankReviewSpans[index]" @click="focusBankLine(bankReviewSpans[index]!.firstLine)">{{bankReviewSpans[index]?.firstLine}}–{{bankReviewSpans[index]?.lastLine}}</button>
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
    <div>
      <div v-for="{line:row} in movementWindow.items" :key="row.sourceIndex" class="bank-particulars-row">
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
 <slot/>
 </div>
</template>
<style scoped>
.field-detail{width:min(92vw,46rem);max-height:90vh;overflow:auto;box-sizing:border-box;border:1px solid #bed2d5;border-radius:12px;padding:1rem;color:#152c34;background:white}
.field-detail::backdrop{background:#122d39a8}
.detail-bar{display:flex;align-items:center;justify-content:space-between;gap:.5rem}
.detail-bar h3{margin:0}
.field-detail dt{font-weight:bold}
.field-detail dd{margin:0 0 .5rem;overflow-wrap:anywhere}
.field-detail p{overflow-wrap:anywhere}
.source-lens{display:block;width:100%;height:auto;max-height:34vh;outline:1px solid #bed2d5;background:white;margin:.85rem auto}
@media print{.field-detail{display:none}}
.problem{background:#fff7ed;border-left:4px solid #ac450c;padding:12px;margin-block:12px}
.problem p:first-child{margin-top:0;font-weight:600}
.bank-tools{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.bank-tools+.bank-tools{margin-top:12px}
.bank-tools label,.bank-tools input,.opening-grid select{max-width:100%;min-width:0}
.opening-grid select{width:100%}
[data-testid="source-editor"] input:focus{outline:3px solid #176057;outline-offset:-3px;background:#e2f6ec}
.opening-grid{align-items:start}
.opening-grid input{width:100%;min-width:0}
.summary-hint{border-left:3px solid #387978;padding-left:8px;margin-top:8px}
.summary-hint button{max-width:100%;overflow-wrap:anywhere;white-space:normal;margin-top:4px}
input[aria-invalid=true]{border-color:#ac450c;background:#fff7ed}
small{display:block;overflow-wrap:anywhere}
strong,[role=alert]{color:#8a330c}
</style>
