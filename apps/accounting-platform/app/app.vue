<script setup lang="ts">
import { computed, ref, shallowRef, watch, onBeforeUnmount, nextTick } from 'vue'
import {openBrowserStorage, type BrowserStorage} from '@product-platform/browser-storage'
import type { ImageOptions } from '@product-platform/image-tools'
import { createImageWorker, type ImageWorker } from '@product-platform/image-tools/worker-client'
import imageWorkerUrl from '@product-platform/image-tools/worker-entry?worker&url'
import source from '../config/cash-book.json'
import asrlmSource from '../config/asrlm-basic.json'
import {renderAccountingPdf,isAccountingPdf} from '../src/pdf'
import {generatePracticeBook,PRACTICE_NOTICE,type PracticePage} from '../src/core'
import {BANK_PDF_TOTAL_PNG_BYTES,finacleDigitalBatch,finacleAnnualPages,FINACLE_CASH_CATEGORIES,FINACLE_CASH_RECORD_LIMIT,FINACLE_MEETING_LIMIT,FINACLE_PARTY_LIMIT,FINACLE_PARTY_KINDS,finacleParticipantReport,type FinaclePartyKind,type FinaclePartyBankInput,type FinaclePartyLedgerInput,type FinacleMeeting,type FinacleAnnualPage,type FinacleCashCategory,type FinacleCashRecord,type FinacleCashSupplement} from '../src/config'
import {renderDocumentImages,renderDocumentPdf,type DocumentImageFormat,type DocumentImageSheet} from '../src/document-image'
import {type AccountingPdfPage,looksLikeFinacleStatement,extractFinacleHeaderCandidates,extractFinacleSpatialHeaderCandidates,type FinacleHeaderCandidate,finacleScannedLayout,suggestFinacleHeaderTop,extractFinaclePageLines,assembleFinacleLineReview,finacleCreditAmount,projectFinacleBankDraft,finacleMonthlyReport,finacleParticularsSuggestion,validateFinacleParticulars,type FinacleParticulars,type FinacleBankStatement,planAsrlmSplit,asrlmSourceConflicts,type AsrlmSplitSource,measureAsrlmCellAccuracy,measureAsrlmReferenceJson,asrlmTextTargets,asrlmTextCandidate,asrlmNumericTargets,asrlmNumericCandidate,type AsrlmNumericCandidate,suppressAsrlmGridLines,suggestGridDeskew,asrlmSummaryProgress,asrlmReviewIssues,type AsrlmReviewIssue,ASRLM_AI_DRAFT_LIMIT,asrlmAiPrompt,parseAsrlmAiDraft,asrlmAiHasUnclear,compileAsrlmFormat,asrlmPhysicalColumns,asrlmPageCrop,projectAsrlmFullPage,asrlmDisplayDate,extractAsrlmBody,reviewAsrlmBody,captureAsrlmPage,reconcileAsrlmSourcePair,asrlmSourceCsvRows,type AsrlmSourcePage,type AsrlmSide,type AsrlmRole} from '../src/config'
import { compileBookConfig, extractConfiguredTable, formatIsoDateCandidate, mapOcrDraft, mapOcrTable, measureOcrQuality, type ProfileId, type FieldId, type RegisterId } from '../src/config'
import { BANK_TIMING_ITEM_LIMIT, bankTimingReconciliation, bankTimingCandidates, JOURNAL_ENTRY_LIMIT, OPENING_PARTY_ROW_LIMIT, openingPartyMaps, YEAR_END_PACKAGE_BYTES, balances, carryForward, closePeriod, correctPosting, createProject, csvReport, financialYear, financialSnapshotAsOf, generalLedger, journalLines, kinds, ledgerAccounts, parseRupees, partyLedger, periodMovement, post, postBatch, possibleDuplicates, projectViews, reconcile, reconcileAsOf, restoreBackup, restoreYearEndPackage, reverse, serializeBackup, serializeYearEndPackage, type Kind, type Account, type RegisterRow, type SourceEvidence, type Input, type CsvCell } from '../src/core'
const config=compileBookConfig(source)
const profile=ref<ProfileId>('SHG')
const language=ref<'en'|'as'>('en')
const initial=(year=2025)=>{const p=financialYear(year);return createProject(profile.value,'TRAINING',p.start,p.end,{cash:0,bank:0,loans:{},savings:{},fund:0})}
const project=shallowRef(initial())
function nextEntryId(offset=0){
 const used=new Set(project.value.entries.map(e=>e.id))
 let n=project.value.entries.length+1
 while(used.has('T'+n)||offset>0){if(!used.has('T'+n))offset--;n++}
 return 'T'+n
}
const year=ref('2025'),openingCash=ref('0'),openingBank=ref('0'),openingFund=ref('0'),openingVerified=ref(false),setupError=ref('')
const openingRows=ref<{key:number;party:string;loan:string;savings:string}[]>([])
let nextOpeningKey=1
const kind=ref<Kind>('savings'),amount=ref(''),date=ref(project.value.start),party=ref('M01'),reference=ref(''),verified=ref(false),error=ref('')
watch([year,openingCash,openingBank,openingFund,openingRows],()=>{openingVerified.value=false},{deep:true,flush:'sync'})
watch([kind,amount,date,party,reference],()=>{verified.value=false},{flush:'sync'})
const meetingDate=ref(''),ledgerFolio=ref('')
watch([meetingDate,ledgerFolio],()=>{verified.value=false},{flush:'sync'})
const views=computed(()=>projectViews(project.value))
const register=computed(()=>views.value.register)
const sides=['receipt','payment'] as const
const asrlm=compileAsrlmFormat(asrlmSource),physicalColumns=asrlmPhysicalColumns(asrlm)
const asrlmEnglishColumns:Record<(typeof asrlm.columns)[number]['id'],string>={date:'Date',particulars:'Particulars',ledgerFolio:'General ledger folio no.',reference:'Receipt no.',cash:'Cash',bank:'Bank',total:'Total'}
const asrlmEnglishRoles:Record<AsrlmRole,string>={opening:'Opening balance',receiptTotal:'Total receipts',paymentTotal:'Total payments',closing:'Closing balance',overall:'Grand total'}
const asrlmOrganisationLabel=computed(()=>language.value==='en'?'Assam State Rural Livelihoods Mission (ASRLM)':asrlm.organisationTitle)
const asrlmBookLabel=computed(()=>language.value==='en'?'Cash book':asrlm.bookTitle)
function asrlmSideLabel(side:AsrlmSide){return language.value==='en'?asrlm.sides[side].english:asrlm.sides[side].title}
function asrlmColumnLabel(col:(typeof asrlm.columns)[number]){return language.value==='en'?asrlmEnglishColumns[col.id]:col.label}
function asrlmRoleLabel(role:AsrlmRole){return language.value==='en'?asrlmEnglishRoles[role]:asrlm.roles[role]}
const basicShow=ref(false)
const basicSide=ref<AsrlmSide>('receipt')
function basicCashBookRow(row:RegisterRow):CsvCell[]{
 const particulars=row.entry?(row.entry.reversalOf?'Reversal of '+row.entry.reversalOf+': ':'')+kindName(row.entry.kind)+(row.entry.party?' · '+row.entry.party:'')+(row.entry.reason?' · '+row.entry.reason:''):asrlmRoleLabel(row.type==='opening'?'opening':'closing')
 return [asrlmDisplayDate(row.actualDate),particulars,row.ledgerFolio,row.reference,row.cash,row.bank,row.total]
}
function basicSummaryRows(side:AsrlmSide):CsvCell[][]{
 const all=register.value,tot=all.totals[side]
 const closing=all.payment.find(row=>row.type==='closing')!
 const amounts:Record<AsrlmRole,readonly [number,number,number]>={opening:[0,0,0],receiptTotal:[tot.cash,tot.bank,tot.total],paymentTotal:[tot.cash-closing.cash,tot.bank-closing.bank,tot.total-closing.total],closing:[closing.cash,closing.bank,closing.total],overall:[tot.cash,tot.bank,tot.total]}
 return asrlm.sides[side].summary.map(role=>[role==='closing'?asrlmDisplayDate(closing.actualDate):'',asrlmRoleLabel(role),'','',...amounts[role]])
}
function basicRows(side:AsrlmSide){return [...register.value[side].filter(row=>row.type!=='closing').map(basicCashBookRow),...basicSummaryRows(side)]}
const basicPages=computed(()=>{
 const rows=basicRows(basicSide.value),pages:(CsvCell[]|null)[][]=[]
 for(let offset=0;offset<rows.length;offset+=asrlm.rowsPerPage){
   const page:(CsvCell[]|null)[]=rows.slice(offset,offset+asrlm.rowsPerPage)
   while(page.length<asrlm.rowsPerPage)page.push(null)
   pages.push(page)
 }
 return pages
})
function basicPhysicalRow(row:readonly CsvCell[]):string[]{
 return row.flatMap((value,i)=>{
   if(i===4||i===5){if(typeof value!=='number')throw Error('ASRLM_AMOUNT');return [Math.floor(value/100).toLocaleString('en-IN'),String(value%100).padStart(2,'0')]}
   return [typeof value==='number'?money(value):value]
 })
}
function basicCashBookExport(side:AsrlmSide):CsvCell[][]{
 // CSV/XLSX keep seven logical columns and typed exact decimal money.
 return [[asrlmOrganisationLabel.value,'','','','','',''],[asrlmBookLabel.value,'','','','','',''],[asrlmSideLabel(side),'','','','','',''],[asrlm.notice,'','','','','',''],asrlm.columns.map(asrlmColumnLabel),...basicRows(side)]
}
const asrlmDraftSide=ref<AsrlmSide>('receipt'),asrlmDraft=ref<string[][]>([]),asrlmDraftError=ref('')
const advancedTools=ref(false)
const dataExportTools=ref(false),imageExportBusy=ref(false)
const documentImages=shallowRef<readonly {name:string;blob:Blob}[]>([])
let imageExportEpoch=0
function clearDocumentImages(){imageExportEpoch++;documentImages.value=[]}
watch(project,clearDocumentImages,{flush:'sync'})
async function prepareDocumentImages(sheet:DocumentImageSheet,format:DocumentImageFormat,filename:string,current:()=>boolean){
 if(imageExportBusy.value)return
 imageExportBusy.value=true;clearDocumentImages();const epoch=imageExportEpoch
 try{const blobs=await renderDocumentImages(sheet,format);if(epoch!==imageExportEpoch||!current())return;documentImages.value=blobs.map((blob,i)=>({blob,name:filename+'-page-'+(i+1)+'.'+(format==='jpeg'?'jpg':'png')}))}
 finally{imageExportBusy.value=false}
}
function downloadPreparedDocumentImage(index:number){const item=documentImages.value[index];if(item)downloadReport(item.blob,item.name)}
const practiceOpen=ref(false),practiceBusy=ref(false),practiceError=ref(''),practiceStatus=ref('')
const practiceForm=ref({profile:'SHG' as ProfileId,language:'as' as 'as'|'en',year:'2025',startMonth:4 as 1|4,participants:12,meetingWeekday:1,savings:'30',opening:'5000',loan:'1500',interest:'20',expense:'50',deposit:'200'})
const practiceResult=shallowRef<ReturnType<typeof generatePracticeBook>|null>(null),practiceMonth=ref('')
const practiceImages=shallowRef<readonly {name:string;blob:Blob}[]>([])
let practiceEpoch=0
function clearPractice(){practiceEpoch++;practiceResult.value=null;practiceMonth.value='';practiceImages.value=[];practiceError.value='';practiceStatus.value=''}
watch(practiceForm,clearPractice,{deep:true,flush:'sync'})
function togglePractice(){
 if(uploadBusy.value||imageBusy.value||ocrBusy.value||mappingBusy.value||imageExportBusy.value||practiceBusy.value)return
 clearPractice();practiceOpen.value=!practiceOpen.value
}
function createPractice(){
 clearPractice()
 try{
   const f=practiceForm.value
   if(!/^\d{4}$/.test(f.year))throw Error('PRACTICE_YEAR')
   practiceResult.value=generatePracticeBook({profile:f.profile,year:Number(f.year),startMonth:f.startMonth,participants:f.participants,meetingWeekday:f.meetingWeekday,weeklySavingsPaise:parseRupees(f.savings),openingCashPaise:parseRupees(f.opening,true),loanPaise:parseRupees(f.loan,true),monthlyInterestPaise:parseRupees(f.interest,true),monthlyExpensePaise:parseRupees(f.expense,true),monthlyDepositPaise:parseRupees(f.deposit,true)},asrlm,f.language)
   practiceMonth.value=practiceResult.value.start.slice(0,7)
 }catch(e){practiceError.value=e instanceof Error?e.message:'PRACTICE_GENERATION'}
}
const practicePages=computed(()=>practiceResult.value?.pages.filter(p=>p.month===practiceMonth.value)??[])
const practiceMonths=computed(()=>[...new Set(practiceResult.value?.pages.map(p=>p.month)??[])])
watch(practiceMonth,()=>{practiceEpoch++;practiceImages.value=[];practiceStatus.value=''},{flush:'sync'})
function practiceSheet(p:PracticePage):DocumentImageSheet{
 const result=practiceResult.value!
 return {title:PRACTICE_NOTICE,headings:result.headings,widths:physicalColumns.map(c=>c.width),rows:p.rows,notes:[result.settings.profile+' · '+p.month+' · '+(p.side==='receipt'?'জমা / Receipts':'খৰচ / Payments')+' · Part '+p.part+'/'+p.parts,'Fictitious scenario — no bank statement or actual financial evidence. Not posted.']}
}
async function exportPracticePdf(monthOnly:boolean){
 const result=practiceResult.value;if(!result||practiceBusy.value)return
 practiceBusy.value=true;practiceError.value='';practiceStatus.value='Preparing sample PDF…'
 const epoch=practiceEpoch,month=practiceMonth.value,current=()=>practiceOpen.value&&practiceEpoch===epoch&&practiceResult.value===result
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
 const epoch=practiceEpoch,current=()=>practiceOpen.value&&practiceEpoch===epoch&&practiceResult.value===result
 try{
   const blobs=await renderDocumentImages(practiceSheet(p),format)
   if(current()){practiceImages.value=blobs.map((blob,i)=>({blob,name:'SAMPLE-practice-'+p.month+'-'+p.side+'-'+p.part+'-'+(i+1)+(format==='jpeg'?'.jpg':'.png')}));practiceStatus.value='Sample images ready.'}
 }catch(e){if(current()){practiceError.value=e instanceof Error?e.message:'PRACTICE_IMAGE';practiceStatus.value=''}}
 finally{practiceBusy.value=false}
}
const sourceMode=ref<'cashbook'|'bank'>('cashbook')
type BankPage={name:string;digest:string;preview:string;recognition?:'pdf-text'|'ocr';tsv:string;width:number;height:number;top:number;bottom:number;edges:string;headerTop:number|null;unplaced:string[]}
const bankPages=ref<BankPage[]>([]),bankLines=ref<{page:number;cells:string[]}[]>([])
const bankHeaderCandidates=ref<FinacleHeaderCandidate[]>([]),bankHeaderNotice=ref('')
const bankOpening=ref(''),bankClosing=ref(''),bankOrder=ref<'newest-first'|'oldest-first'>('newest-first')
const bankBatch=ref(''),bankStatus=ref(''),bankError=ref(''),bankReviewed=ref(false),bankMonth=ref('')
const bankStatement=shallowRef<FinacleBankStatement|null>(null),bankPrint=ref(false),bankPrintAll=ref(false)
const bankParticulars=shallowRef<FinacleParticulars>({}),bankParticularsError=ref('')
const bankReportParticulars=computed(()=>Object.fromEntries(Object.entries(bankParticulars.value).map(([key,value])=>[key,value.trim()]).filter(([,value])=>value)))
const bankReviewSpans=shallowRef<readonly {firstLine:number;lastLine:number}[]>([]),bankErrorLine=ref<number|null>(null)
let bankEpoch=0,bankPdfAbort:AbortController|null=null
const bankPdfPages=shallowRef<readonly AccountingPdfPage[]|undefined>(undefined)
const bankColumns=['Ledger date','Value date','Instrument','Withdrawal (Dr)','Deposit (Cr)','Balance (Cr)','Narrative']
const bankProjection=computed(()=>bankStatement.value?projectFinacleBankDraft(bankStatement.value):null)
const bankReport=computed(()=>bankStatement.value&&bankReviewed.value&&bankMonth.value?finacleMonthlyReport(asrlm,bankStatement.value,bankMonth.value,true,language.value,bankReportParticulars.value):null)
const bankAnnualStart=ref(''),bankCoverageStart=ref(''),bankCoverageEnd=ref(''),bankCoverageConfirmed=ref(false),bankAnnualMonth=ref(''),bankAnnualPrint=ref(false)
const bankPrintReports=computed(()=>{
 if(bankAnnualPrint.value||!bankReport.value)return []
 if(!bankPrintAll.value)return [bankReport.value]
 if(!bankStatement.value||!bankProjection.value||bankProjection.value.months.length>12)return []
 return bankProjection.value.months.map(m=>finacleMonthlyReport(asrlm,bankStatement.value!,m.month,true,language.value,bankReportParticulars.value))
})
watch([bankReport,sourceMode],clearDocumentImages,{flush:'sync'})
type CashEdit={id:string;date:string;kind:'cash'|'contra';category:FinacleCashCategory;amount:string;sourceIndex:number;reference:string;ledgerFolio:string;particulars:string;participant:string;meetingDate:string}
const bankCashEnabled=ref(false),bankCashReviewed=ref(false),bankCashOpening=ref(''),bankCashClosing=ref(''),bankCashOpeningEvidence=ref(''),bankCashClosingEvidence=ref('')
const bankCashRows=ref<CashEdit[]>([])
const bankMeetings=ref<{id:number;date:string;reference:string;attendance:number}[]>([])
const bankPartyEnabled=ref(false)
const bankPartyRows=ref<{id:number;participant:string;openingSavings:string;openingLoan:string;closingSavings:string;closingLoan:string;openingEvidence:string;closingEvidence:string}[]>([])
const bankPartyBankRows=ref<{id:number;sourceIndex:number;kind:FinaclePartyKind|'non-party'|'';participant:string;reference:string}[]>([])
let partySequence=0
const partyKinds=Object.entries(FINACLE_PARTY_KINDS) as [FinaclePartyKind,typeof FINACLE_PARTY_KINDS[FinaclePartyKind]][]
function addPartyBalance(){if(bankPartyRows.value.length<FINACLE_PARTY_LIMIT&&!imageExportBusy.value)bankPartyRows.value.push({id:++partySequence,participant:'',openingSavings:'',openingLoan:'',closingSavings:'',closingLoan:'',openingEvidence:'',closingEvidence:''})}
function addPartyBankRow(){if(bankPartyBankRows.value.length<(bankStatement.value?.rows.length??0)&&!imageExportBusy.value)bankPartyBankRows.value.push({id:++partySequence,sourceIndex:-1,kind:'',participant:'',reference:''})}
function reviewedPartyLedger():FinaclePartyLedgerInput|undefined{
 if(!bankPartyEnabled.value)return undefined
 const bank:FinaclePartyBankInput[]=bankPartyBankRows.value.map(row=>{if(!row.kind)throw Error('FINACLE_PARTY_BANK_KIND');return row.kind==='non-party'?{sourceIndex:row.sourceIndex,kind:row.kind,reference:row.reference.trim()}:{sourceIndex:row.sourceIndex,kind:row.kind,participant:row.participant.trim(),reference:row.reference.trim()}})
 return {reviewed:true,parties:bankPartyRows.value.map(p=>({participant:p.participant.trim(),openingSavingsPaise:parseRupees(p.openingSavings,true),openingLoanPaise:parseRupees(p.openingLoan,true),closingSavingsPaise:parseRupees(p.closingSavings,true),closingLoanPaise:parseRupees(p.closingLoan,true),openingEvidence:p.openingEvidence.trim(),closingEvidence:p.closingEvidence.trim()})),bank}
}
let meetingSequence=0
function addBankMeeting(){if(bankMeetings.value.length<FINACLE_MEETING_LIMIT&&!imageExportBusy.value)bankMeetings.value.push({id:++meetingSequence,date:'',reference:'',attendance:1})}
let bankCashSequence=0
const cashCategories=Object.entries(FINACLE_CASH_CATEGORIES) as [FinacleCashCategory,typeof FINACLE_CASH_CATEGORIES[FinacleCashCategory]][]
function addBankCashRecord(kind:'cash'|'contra'){
 if(bankCashRows.value.length>=FINACLE_CASH_RECORD_LIMIT||imageExportBusy.value)return
 bankCashRows.value.push({id:'cash-'+(++bankCashSequence),date:'',kind,category:'savings',amount:'',sourceIndex:-1,reference:'',ledgerFolio:'',particulars:'',participant:'',meetingDate:''})
}
function chooseBankContra(row:CashEdit){
 const source=bankStatement.value?.rows[row.sourceIndex]
 if(source)row.date=source.ledgerDate
}
function resetBankCash(){
 bankCashEnabled.value=false;bankCashReviewed.value=false;bankCashOpening.value='';bankCashClosing.value='';bankCashOpeningEvidence.value='';bankCashClosingEvidence.value='';bankCashRows.value=[];bankCashSequence=0;bankMeetings.value=[];meetingSequence=0;bankPartyEnabled.value=false;bankPartyRows.value=[];bankPartyBankRows.value=[];partySequence=0
}
watch(bankStatement,resetBankCash,{flush:'sync'})
watch([bankCashEnabled,bankCashOpening,bankCashClosing,bankCashOpeningEvidence,bankCashClosingEvidence,bankCashRows,bankMeetings,bankPartyEnabled,bankPartyRows,bankPartyBankRows,bankAnnualStart,bankCoverageStart,bankCoverageEnd,bankReviewed,bankCoverageConfirmed],()=>{bankCashReviewed.value=false},{deep:true,flush:'sync'})
function verifiedBankCashSupplement():FinacleCashSupplement|undefined{
 if(!bankCashEnabled.value)return undefined
 if(!bankCashReviewed.value||!bankStatement.value)throw Error('FINACLE_CASH_REVIEW_REQUIRED')
 const records:FinacleCashRecord[]=bankCashRows.value.map(row=>{
   const base={id:row.id,date:row.date,reference:row.reference.trim(),ledgerFolio:row.ledgerFolio.trim(),particulars:row.particulars.trim(),verified:true as const}
   return row.kind==='cash'?{...base,kind:'cash',category:row.category,amountPaise:parseRupees(row.amount),...(row.participant.trim()?{participant:row.participant.trim()}:{}),...(row.meetingDate?{meetingDate:row.meetingDate}:{})}:{...base,kind:'contra',sourceIndex:row.sourceIndex}
 })
 const partyLedger=reviewedPartyLedger()
 return {mode:'verified-cash',...(partyLedger?{partyLedger}:{}),sourceSha256:bankStatement.value.sourceSha256,periodStart:bankAnnualStart.value,openingCashPaise:parseRupees(bankCashOpening.value,true),closingCashPaise:parseRupees(bankCashClosing.value,true),openingEvidence:bankCashOpeningEvidence.value.trim(),closingEvidence:bankCashClosingEvidence.value.trim(),records,meetings:bankMeetings.value.map(m=>({date:m.date,reference:m.reference.trim(),attendance:m.attendance,verified:true} satisfies FinacleMeeting)),reviewed:true}
}
const bankAnnualResult=computed(()=>{
 if(!bankStatement.value||!bankReviewed.value||!bankCoverageConfirmed.value||(bankCashEnabled.value&&!bankCashReviewed.value))return {report:null,error:''}
 try{return {report:finacleAnnualPages(asrlm,bankStatement.value,{startMonth:bankAnnualStart.value,coverageStart:bankCoverageStart.value,coverageEnd:bankCoverageEnd.value,coverageConfirmed:true},true,language.value,bankReportParticulars.value,verifiedBankCashSupplement()),error:''}}
 catch(e){return {report:null,error:e instanceof Error?e.message:'FINACLE_ANNUAL_REPORT'}}
})
const bankAnnualPreview=computed(()=>bankAnnualResult.value.report?.pages.filter(p=>p.month===bankAnnualMonth.value)??[])
watch(bankStatement,statement=>{
 bankCoverageConfirmed.value=false;bankCoverageStart.value='';bankCoverageEnd.value=''
 const first=statement?projectFinacleBankDraft(statement).months[0]?.month:''
 bankAnnualStart.value=first?first.slice(0,4)+'-01':''
 bankAnnualMonth.value=bankAnnualStart.value
},{flush:'sync'})
watch([bankAnnualStart,bankCoverageStart,bankCoverageEnd],()=>{
 bankCoverageConfirmed.value=false;bankAnnualMonth.value=bankAnnualStart.value
},{flush:'sync'})
watch([bankAnnualResult,bankAnnualMonth],clearDocumentImages,{flush:'sync'})
function annualCoverageLabel(page:FinacleAnnualPage){
 return page.coverage==='covered'?'Covered by confirmed statement dates':page.coverage==='partial'?'Partial statement coverage — recorded movements only':'Outside confirmed statement coverage — activity unknown'
}
async function printBankAnnual(){
 const result=bankAnnualResult.value.report
 if(!result||uploadBusy.value||imageExportBusy.value)return
 bankError.value='';bankAnnualPrint.value=true;bankPrint.value=true
 try{await nextTick();if(bankAnnualResult.value.report===result)window.print()}
 catch(e){bankError.value=e instanceof Error?e.message:'FINACLE_ANNUAL_PRINT'}
 finally{bankAnnualPrint.value=false;bankPrint.value=false}
}
function bankAnnualSheet(page:FinacleAnnualPage):DocumentImageSheet{
 return {title:asrlmOrganisationLabel.value+' · '+asrlmBookLabel.value+' · '+asrlmSideLabel(page.side)+' · '+page.month,
   headings:page.headings,widths:physicalColumns.map(c=>c.width),rows:page.rows,
   notes:[bankAnnualResult.value.report?.cash?'CASH-SUPPLEMENTED DRAFT — NOT POSTED OR CERTIFIED':'BANK-DERIVED DRAFT — NOT A COMPLETE CASH BOOK',annualCoverageLabel(page),'Part '+page.part+'/'+page.parts+(bankAnnualResult.value.report?.cash?' · Cash from user-reviewed records; unclassified bank rows retained':' · Cash, folio and voucher unknown'),
   'Source SHA-256: '+bankBatch.value,...(bankPdfPages.value??[]).map(p=>'PDF page '+p.pageIndex+'/'+p.pageCount+' · Raster PNG SHA-256: '+p.pngSha256),...(bankAnnualResult.value.report?.cash?[...(page.month===bankAnnualResult.value.report.draft.months[0]!.month?['Opening cash evidence: '+bankAnnualResult.value.report.cash.openingEvidence]:[]),...(page.month===bankAnnualResult.value.report.draft.months.at(-1)!.month?['Closing cash evidence: '+bankAnnualResult.value.report.cash.closingEvidence]:[])]:[])]}
}
const partyReportId=ref(''),partyReportStatus=ref('')
watch(bankAnnualResult,()=>{partyReportId.value='';partyReportStatus.value=''},{flush:'sync'})
watch(partyReportId,()=>{clearDocumentImages();partyReportStatus.value=''},{flush:'sync'})
function participantSheets():{summary:DocumentImageSheet;details:DocumentImageSheet[]}{
 if(!bankStatement.value||!bankAnnualResult.value.report?.cash?.partyLedger)throw Error('FINACLE_PARTY_REPORT_REVIEW')
 const supplement=verifiedBankCashSupplement()
 if(!supplement)throw Error('FINACLE_PARTY_REPORT_REVIEW')
 const report=finacleParticipantReport(bankStatement.value,{startMonth:bankAnnualStart.value,coverageStart:bankCoverageStart.value,coverageEnd:bankCoverageEnd.value,coverageConfirmed:bankCoverageConfirmed.value},bankReviewed.value,supplement,partyReportId.value,language.value)
 const title=language.value==='as'?'সদস্য / গোটৰ সঞ্চয় আৰু ঋণ':'Participant savings and loan report'
 const summary={title,headings:report.summaryHeadings,widths:[70,30],rows:report.summary,notes:report.notes}
 const details:DocumentImageSheet[]=[]
 for(let i=0;i<report.lines.length;i+=150)details.push({title:title+' — '+(language.value==='as'?'লেনদেন':'Movements'),headings:report.lineHeadings,widths:[16,23,12,17,23,9],rows:report.lines.slice(i,i+150),notes:[...report.notes,'Movement records '+(i+1)+'–'+Math.min(i+150,report.lines.length)+' / '+report.lines.length]})
 return {summary,details}
}
async function downloadPartyReport(){
 const result=bankAnnualResult.value.report,id=partyReportId.value
 if(!result?.cash?.partyLedger||!id||uploadBusy.value||imageExportBusy.value)return
 clearDocumentImages();const epoch=imageExportEpoch
 imageExportBusy.value=true;bankError.value='';partyReportStatus.value='Preparing participant PDF…'
 const current=()=>bankAnnualResult.value.report===result&&partyReportId.value===id&&imageExportEpoch===epoch
 try{const {summary,details}=participantSheets();const pdf=await renderDocumentPdf([summary,...details],current);if(current()){downloadReport(pdf.blob,'reviewed-participant-'+id+'-'+bankAnnualStart.value+'.pdf');partyReportStatus.value='Prepared '+pdf.pageCount+' A4 participant report pages.'}}
 catch(e){if(current()){bankError.value=e instanceof Error?e.message:'FINACLE_PARTY_REPORT_PDF';partyReportStatus.value=''}}
 finally{imageExportBusy.value=false}
}
async function preparePartySummary(format:DocumentImageFormat){
 const result=bankAnnualResult.value.report,id=partyReportId.value
 if(!result?.cash?.partyLedger||!id||uploadBusy.value||imageExportBusy.value)return
 try{bankError.value='';await prepareDocumentImages(participantSheets().summary,format,'reviewed-participant-'+id+'-'+bankAnnualStart.value+'-summary',()=>bankAnnualResult.value.report===result&&partyReportId.value===id)}
 catch(e){bankError.value=e instanceof Error?e.message:'FINACLE_PARTY_REPORT_IMAGE'}
}
const bankAnnualExportStatus=ref('')
watch([bankAnnualResult,bankAnnualMonth],()=>{bankAnnualExportStatus.value=''},{flush:'sync'})
async function downloadBankAnnualPdf(monthOnly:boolean){
 const result=bankAnnualResult.value.report
 if(!result||uploadBusy.value||imageExportBusy.value)return
 const month=bankAnnualMonth.value,selected=monthOnly?result.pages.filter(p=>p.month===month):result.pages
 clearDocumentImages();const epoch=imageExportEpoch
 imageExportBusy.value=true;bankError.value='';bankAnnualExportStatus.value='Preparing local PDF…'
 const current=()=>bankAnnualResult.value.report===result&&imageExportEpoch===epoch&&(!monthOnly||bankAnnualMonth.value===month)
 try{
   const pdf=await renderDocumentPdf(selected.map(bankAnnualSheet),current)
   if(!current())return
   downloadReport(pdf.blob,(result.cash?'cash-supplemented-':'bank-derived-')+(monthOnly?month:bankAnnualStart.value)+'-draft.pdf')
   bankAnnualExportStatus.value='Prepared '+pdf.pageCount+' A4 PDF pages.'
 }catch(e){if(current()){bankError.value=e instanceof Error?e.message:'FINACLE_ANNUAL_PDF';bankAnnualExportStatus.value=''}}
 finally{imageExportBusy.value=false}
}
async function prepareBankAnnualImage(page:FinacleAnnualPage,format:DocumentImageFormat){
 const result=bankAnnualResult.value.report
 if(!result||!result.pages.includes(page)||uploadBusy.value||imageExportBusy.value)return
 bankError.value=''
 try{
   await prepareDocumentImages(bankAnnualSheet(page),
     format,(result.cash?'cash-supplemented-':'bank-annual-')+page.month+'-'+page.side+'-part-'+page.part,()=>bankAnnualResult.value.report===result)
 }catch(e){bankError.value=e instanceof Error?e.message:'FINACLE_ANNUAL_IMAGE'}
}
function invalidateBankReview(){clearDocumentImages();bankStatement.value=null;bankReviewed.value=false;bankMonth.value='';bankError.value='';bankReviewSpans.value=[];bankErrorLine.value=null;bankParticulars.value={};bankParticularsError.value=''}
function changeBankParticulars(index:number,value:string){
 if(uploadBusy.value||imageExportBusy.value||!bankStatement.value?.rows[index])return
 bankReviewed.value=false;clearDocumentImages();bankParticularsError.value=''
 try{
   validateFinacleParticulars(value);const next={...bankParticulars.value}
   if(value)next[index]=value;else delete next[index]
   bankParticulars.value=next
 }catch{bankParticularsError.value='Use at most 120 characters and no control characters. The previous valid label is retained.'}
}
function clearBankDraft(){
 bankEpoch++;bankPdfAbort?.abort();bankPdfAbort=null;bankPdfPages.value=undefined;for(const page of bankPages.value)URL.revokeObjectURL(page.preview)
 bankPages.value=[];bankLines.value=[];bankHeaderCandidates.value=[];bankHeaderNotice.value='';bankBatch.value='';bankOpening.value='';bankClosing.value='';bankOrder.value='newest-first';bankStatus.value='';invalidateBankReview()
}
watch(project,clearBankDraft,{flush:'sync'})
onBeforeUnmount(clearBankDraft)
function projectBankPage(index:number){
 const page=bankPages.value[index];if(!page||uploadBusy.value)return
 try{
   const layout={top:Number(page.top),bottom:Number(page.bottom),edges:page.edges.split(',').map(x=>Number(x.trim()))}
   const result=extractFinaclePageLines(page.tsv,page.width,page.height,index+1,layout)
   bankLines.value=[...bankLines.value.filter(x=>x.page<index+1),...result.fragments.map(x=>({page:x.page,cells:[...x.cells]})),...bankLines.value.filter(x=>x.page>index+1)]
   page.unplaced=result.unplaced;invalidateBankReview()
 }catch(e){invalidateBankReview();bankError.value=e instanceof Error?e.message:'FINACLE_LAYOUT'}
}
function useScannedBankLayout(index:number,kind:'first'|'continuation'){
 const page=bankPages.value[index];if(!page||uploadBusy.value)return
 const layout=finacleScannedLayout(kind)
 page.top=kind==='first'&&page.headerTop!==null&&page.headerTop<layout.bottom?Math.max(0,page.headerTop-5):layout.top;page.bottom=layout.bottom;page.edges=layout.edges.join(',')
 // This action selects the layout only; reproject explicitly after comparing.
}
function applyBankHeader(candidate:FinacleHeaderCandidate){
 if(uploadBusy.value||imageExportBusy.value)return
 invalidateBankReview()
 if(candidate.kind==='opening')bankOpening.value=candidate.raw
 else bankClosing.value=candidate.raw
}
function addBankLine(page:number){
 if(uploadBusy.value||bankLines.value.length>=8000||!bankPages.value[page-1])return
 invalidateBankReview()
 const index=bankLines.value.findIndex(x=>x.page>page)
 bankLines.value.splice(index<0?bankLines.value.length:index,0,{page,cells:Array(7).fill('')})
}
function focusBankLine(line:number){
 const input=document.getElementById('bank-line-'+line+'-0')
 if(input instanceof HTMLInputElement){input.focus({preventScroll:true});input.scrollIntoView({block:'center',inline:'nearest'})}
}
function insertBankLine(index:number){
 const row=bankLines.value[index]
 if(uploadBusy.value||!row||bankLines.value.length>=8000)return
 invalidateBankReview();bankLines.value.splice(index,0,{page:row.page,cells:Array(7).fill('')})
 void nextTick(()=>focusBankLine(index+1))
}
async function selectBankImages(event:Event){
 const input=event.target as HTMLInputElement,selected=Array.from(input.files??[]);input.value=''
 if(uploadBusy.value||!selected.length)return
 clearBankDraft()
 const pdfCount=selected.filter(isAccountingPdf).length
 if(selected.length>2||pdfCount>0&&(selected.length!==1||pdfCount!==1)){bankError.value='Select one bank PDF (up to six pages) or one/two PNG/JPEG page images, never mixed.';return}
 uploadBusy.value=true;const epoch=bankEpoch
 try{
   let files=selected,pdfSource:Awaited<ReturnType<typeof renderAccountingPdf>>|undefined
   if(pdfCount){
     bankStatus.value='Rendering PDF locally…';const abort=new AbortController();bankPdfAbort=abort
     pdfSource=await renderAccountingPdf(selected[0]!,abort.signal,true);if(epoch!==bankEpoch)return
     files=pdfSource.files
     const candidate=finacleDigitalBatch(pdfSource.digital,pdfSource.parentSha256)
     if(candidate&&new Set(pdfSource.pages.map(p=>p.pngSha256)).size===pdfSource.pages.length){
       for(const [index,result] of candidate.pages.entries()){
         const evidence=pdfSource.pages[index]!,file=files[index]!
         bankPages.value.push({name:file.name,digest:evidence.pngSha256,preview:URL.createObjectURL(file),recognition:'pdf-text',tsv:result.tsv,width:evidence.width,height:evidence.height,top:result.layout.top,bottom:result.layout.bottom,edges:result.layout.edges.join(','),headerTop:result.layout.top,unplaced:[]})
         bankLines.value.push(...result.fragments.map(x=>({page:x.page,cells:[...x.cells]})))
         for(const header of result.headers)if(!bankHeaderCandidates.value.some(c=>c.page===header.page&&c.kind===header.kind&&c.paise===header.paise))bankHeaderCandidates.value.push(header)
       }
       bankBatch.value=pdfSource.parentSha256;bankPdfPages.value=pdfSource.pages
       bankOpening.value=candidate.opening.raw;bankClosing.value=candidate.closing.raw;bankOrder.value=candidate.order
       bankStatus.value='Digital PDF text extracted locally — '+candidate.transactionCount+' candidate transactions reconcile. OCR skipped; compare every field and all source pages before reviewing.'
       return
     }
     bankStatus.value='PDF text unavailable or not safely reconciled. Falling back to local OCR…'
   }
   const hashes:string[]=[];let retainedPreviewBytes=0
   for(const [index,file] of files.entries()){
     bankStatus.value='Recognizing bank page '+(index+1)+'…'
     await prepareImage(file,true)
     if(epoch!==bankEpoch)return
     if(imageError.value||!preparedBlob||!previewDigest.value||!sourceDigest.value)throw Error(imageError.value||'FINACLE_IMAGE')
     const original=sourceDigest.value,digest=previewDigest.value,blob=preparedBlob,width=previewWidth.value,height=previewHeight.value
     retainedPreviewBytes+=blob.size
     if(pdfSource&&retainedPreviewBytes>BANK_PDF_TOTAL_PNG_BYTES)throw Error('PDF_BATCH_PREVIEW_LIMIT')
     if(pdfSource&&pdfSource.pages[index]?.pngSha256!==original)throw Error('PDF_RASTER_IDENTITY')
     if(hashes.includes(original))throw Error('Duplicate bank statement page.')
     hashes.push(original);ocrLanguage.value='eng'
     await recognizeImage(undefined,true)
     if(epoch!==bankEpoch)return
     if(ocrError.value||ocrSource.value!==digest||!ocrGeometry.value)throw Error(ocrError.value||'FINACLE_OCR')
     const estimate=index===0?finacleScannedLayout('first'):width>height*1.15?finacleScannedLayout('continuation'):{top:75,bottom:490,edges:[0,100,170,245,350,455,540,1000]}
     const layout={top:estimate.top,bottom:estimate.bottom,edges:estimate.edges.join(',')}
     const headerTop=suggestFinacleHeaderTop(ocrGeometry.value,width,height)
     if(index===0&&headerTop!==null&&headerTop<layout.bottom)layout.top=Math.max(0,headerTop-5)
     try{
       const spatial=index===0&&layout.top>0?extractFinacleSpatialHeaderCandidates(ocrGeometry.value,width,height,index+1,layout.top):[]
       const textual=extractFinacleHeaderCandidates(ocrText.value,index+1)
       // Keep conflicts visible; prefer the spatial raw spelling for identical values.
       for(const candidate of [...spatial,...textual])if(!bankHeaderCandidates.value.some(c=>c.page===candidate.page&&c.kind===candidate.kind&&c.paise===candidate.paise))bankHeaderCandidates.value.push(candidate)
     }catch{bankHeaderNotice.value='Header suggestions unavailable for at least one page. Enter balances from the source manually.'}
     const page={name:file.name,digest:original,preview:URL.createObjectURL(blob),recognition:'ocr' as const,tsv:ocrGeometry.value,width,height,...layout,headerTop,unplaced:[] as string[]}
     bankPages.value.push(page)
     const result=extractFinaclePageLines(page.tsv,width,height,index+1,{top:layout.top,bottom:layout.bottom,edges:layout.edges.split(',').map(Number)})
     bankPages.value[index]!.unplaced=result.unplaced
     bankLines.value.push(...result.fragments.map(x=>({page:x.page,cells:[...x.cells]})))
   }
   // An ordered image batch identity, not a fabricated original PDF digest.
   const identity=pdfSource?pdfSource.parentSha256:await sha256(new Blob([JSON.stringify({type:'finacle-image-batch-v1',pages:hashes})],{type:'application/json'}))
   if(epoch!==bankEpoch)return
   bankBatch.value=identity;bankPdfPages.value=pdfSource?.pages
   bankStatus.value='Extraction complete. Compare page order, column alignment, all fragments and both header balances.'
 }catch(e){if(epoch===bankEpoch){const error=e instanceof Error?e.message:'FINACLE_EXTRACTION';clearBankDraft();bankError.value=error;bankStatus.value=''}}
 finally{bankPdfAbort=null;uploadBusy.value=false;clearImage()}
}
function checkBankStatement(){
 invalidateBankReview()
 let spans:readonly {firstLine:number;lastLine:number}[]=[]
 try{
   if(!bankBatch.value||!bankPages.value.length)throw Error('Upload the statement PDF or page images first.')
   const assembled=assembleFinacleLineReview(bankLines.value,bankPages.value.length);spans=assembled.spans
   const statement:FinacleBankStatement={sourceSha256:bankBatch.value,pageCount:bankPages.value.length,...(bankPdfPages.value?{pdfPages:bankPdfPages.value}:{}),order:bankOrder.value,openingBankPaise:finacleCreditAmount(bankOpening.value,'Cr'),closingBankPaise:finacleCreditAmount(bankClosing.value,'Cr'),rows:assembled.rows}
   const draft=projectFinacleBankDraft(statement)
   bankReviewSpans.value=spans;bankStatement.value=statement;bankMonth.value=draft.months[0]?.month??''
 }catch(e){
   bankError.value=e instanceof Error?e.message:'FINACLE_RECONCILIATION'
   const line=/lines (\d+)–\d+/.exec(bankError.value)||/FINACLE_(?:ORPHAN_LINE|AMBIGUOUS_CONTINUATION|CONFLICTING_CONTINUATION|LINE)_(\d+)/.exec(bankError.value)
   const transaction=/FINACLE_RUNNING_BALANCE_(\d+)/.exec(bankError.value)
   const target=line?Number(line[1]):transaction?spans[Number(transaction[1])-1]?.firstLine:undefined
   if(target&&target<=bankLines.value.length)bankErrorLine.value=target
 }
}
async function prepareBankImages(side:AsrlmSide,format:DocumentImageFormat){
 const report=bankReport.value;if(!report||imageExportBusy.value||uploadBusy.value)return
 bankError.value=''
 try{
   const rows=side==='receipt'?report.physical.receipts:report.physical.payments
   const notes=['BANK-STATEMENT-DERIVED TRAINING DRAFT — not a complete cash book','Activity month: '+report.month+'; cash, folio and voucher unknown; bank-only amounts',...(bankPdfPages.value?[`Parent PDF SHA-256: ${bankBatch.value}`,...bankPdfPages.value.map(p=>`PDF page ${p.pageIndex}/${p.pageCount} | Raster PNG SHA-256: ${p.pngSha256}`)]:[`Source SHA-256: ${bankBatch.value}`])]
   await prepareDocumentImages({title:asrlm.sides[side].title+' — '+asrlm.sides[side].english,headings:report.physical.headers,widths:physicalColumns.map(c=>c.width),rows,notes},format,'training-bank-'+report.month+'-'+side,()=>bankReport.value===report)
 }catch(e){bankError.value=e instanceof Error?e.message:'DOCUMENT_IMAGE_EXPORT'}
}
async function exportBankReport(format:'csv'|'pdf'|'all-pdf'){
 const report=bankReport.value
 if(uploadBusy.value||imageExportBusy.value||!report)return
 bankError.value=''
 try{
   const name='training-bank-draft-'+report.month
   if(format==='csv')downloadReport(new Blob([csvReport(report.rows)],{type:'text/csv;charset=utf-8'}),name+'.csv')
   else{
     if(format==='all-pdf'&&(!bankProjection.value||bankProjection.value.months.length>12))throw Error('Print one activity month at a time when the statement has more than 12 activity months.')
     bankPrintAll.value=format==='all-pdf';bankPrint.value=true
     try{await nextTick();if(bankReport.value===report&&bankPrintReports.value.length)window.print()}finally{bankPrint.value=false;bankPrintAll.value=false}
   }
 }catch(e){bankError.value=e instanceof Error?e.message:'FINACLE_EXPORT'}
}
const asrlmPipelineBusy=ref(false),asrlmReviewOpen=ref(false),asrlmUnplaced=ref<string[]>([]),asrlmPipelineStatus=ref('')
const asrlmDraftResult=shallowRef<ReturnType<typeof reviewAsrlmBody>|null>(null)
const asrlmSourceReviewed=ref(false)
const asrlmPages=shallowRef<Readonly<Partial<Record<AsrlmSide,AsrlmSourcePage>>>>({})
watch(asrlmPages,clearDocumentImages,{flush:'sync'})
let preparedSplit:AsrlmSplitSource|null=null
const asrlmPairError=ref('')
const asrlmPair=computed(()=>{
 const {receipt,payment}=asrlmPages.value
 if(!receipt||!payment)return null
 try{return {report:reconcileAsrlmSourcePair(asrlm,receipt,payment),error:''}}
 catch(e){return {report:null,error:e instanceof Error?e.message:'ASRLM_PAIR_FAILED'}}
})
const asrlmPrint=ref(false)
const asrlmPrintSide=ref<AsrlmSide|'both'>('both')
const asrlmPrintPages=computed(()=>sides.flatMap(side=>{
 const page=asrlmPages.value[side]
 return page&&(asrlmPrintSide.value==='both'||asrlmPrintSide.value===side)?[page]:[]
}))
watch(project,()=>{asrlmPages.value={};asrlmPairError.value='';asrlmSourceReviewed.value=false},{flush:'sync'})
watch([asrlmDraftSide,asrlmDraft],()=>{asrlmDraftResult.value=null;asrlmDraftError.value='';asrlmSourceReviewed.value=false},{deep:true,flush:'sync'})
watch(asrlmDraftSide,()=>{asrlmDraft.value=[];asrlmUnplaced.value=[];asrlmPipelineStatus.value='';asrlmDraftError.value=''},{flush:'sync'})
function startAsrlmManualDraft(){
 if(!sourceDigest.value||!previewDigest.value||imageBusy.value||ocrBusy.value||mappingBusy.value)return
 asrlmDraft.value=Array.from({length:asrlm.rowsPerPage},()=>Array<string>(physicalColumns.length).fill(''))
}
function retainAsrlmPage(){
 asrlmDraftError.value=''
 try{
   if(!asrlmDraftResult.value||imageBusy.value||ocrBusy.value||mappingBusy.value)throw Error('ASRLM_SOURCE_REVIEW_REQUIRED')
   const side=asrlmDraftSide.value,other=side==='receipt'?'payment':'receipt'
   const page=captureAsrlmPage(asrlm,side,asrlmDraft.value,sourceDigest.value,previewDigest.value,asrlmSourceReviewed.value,preparedSplit??undefined)
   if(asrlmPages.value[other]&&asrlmSourceConflicts(asrlmPages.value[other]!,page))throw Error('ASRLM_PAIR_IDENTITY')
   if(asrlmPages.value[side])throw Error('ASRLM_REMOVE_EXISTING_PAGE_FIRST')
   asrlmPages.value=Object.freeze({...asrlmPages.value,[side]:page});asrlmSourceReviewed.value=false;asrlmPairError.value=''
 }catch(e){asrlmDraftError.value=e instanceof Error?e.message:'ASRLM_SOURCE_REVIEW_FAILED'}
}
function removeAsrlmPage(side:AsrlmSide){
 clearDocumentImages()
 const next={...asrlmPages.value};delete next[side];asrlmPages.value=Object.freeze(next);asrlmPairError.value=''
}
function exportAsrlmSource(side:AsrlmSide){
 asrlmPairError.value=''
 try{
   const page=asrlmPages.value[side];if(!page)throw Error('ASRLM_SOURCE_REVIEW_REQUIRED')
   downloadReport(new Blob([csvReport(asrlmSourceCsvRows(asrlm,page))],{type:'text/csv;charset=utf-8'}),'training-asrlm-source-'+side+'.csv')
 }catch(e){asrlmPairError.value=e instanceof Error?e.message:'ASRLM_EXPORT_FAILED'}
}
async function prepareAsrlmImages(side:AsrlmSide,format:DocumentImageFormat){
 const page=asrlmPages.value[side];if(!page||uploadBusy.value||imageExportBusy.value)return
 asrlmPairError.value=''
 try{
   const sourceRows=asrlmSourceCsvRows(asrlm,page)
   const headings=asrlm.columns.flatMap(c=>c.split===undefined?[c.label]:[c.label+' (₹)',c.label+' (পইচা)'])
   await prepareDocumentImages({title:asrlm.sides[side].title+' — '+asrlm.sides[side].english,headings,widths:physicalColumns.map(c=>c.width),rows:page.rows,notes:sourceRows.slice(0,5).map(r=>r[0]!)},format,'training-asrlm-source-'+side,()=>asrlmPages.value[side]===page)
 }catch(e){asrlmPairError.value=e instanceof Error?e.message:'DOCUMENT_IMAGE_EXPORT'}
}
async function printAsrlmSource(side:AsrlmSide|'both'){
 if(side==='both'&&!asrlmPair.value?.report)return
 if(side!=='both'&&!asrlmPages.value[side])return
 asrlmPrintSide.value=side;asrlmPrint.value=true
 await nextTick()
 try{window.print()}finally{asrlmPrint.value=false}
}
function extractAsrlmDraft(){
 asrlmDraft.value=[];asrlmDraftError.value='';asrlmUnplaced.value=[];asrlmReviewOpen.value=true
 if(ocrBusy.value||imageBusy.value||mappingBusy.value||!ocrSource.value||ocrSource.value!==previewDigest.value)return
 try{
   const unplaced:string[]=[]
   asrlmDraft.value=extractAsrlmBody(asrlm,ocrGeometry.value,previewWidth.value,previewHeight.value,word=>unplaced.push(word))
   asrlmUnplaced.value=unplaced
 }
 catch(e){asrlmDraftError.value=e instanceof Error?e.message:'ASRLM_GEOMETRY_FAILED'}
}
async function runAsrlmExtraction(fullPage:boolean,file?:File){
 if(asrlmPipelineBusy.value||imageBusy.value||ocrBusy.value||mappingBusy.value)return
 asrlmPipelineBusy.value=true;asrlmPipelineStatus.value='Preparing ASRLM page';asrlmReviewOpen.value=true
 const side=asrlmDraftSide.value
 try{
   if(file){
     const expected=generation+2
     await prepareImage(file,true)
     if(generation!==expected||!previewDigest.value||imageError.value)return
   }
   if(!imageSource||!previewDigest.value)return
   if(fullPage){
     const crop=asrlmPageCrop(asrlm,side,imageWidth.value,imageHeight.value)
     cropX.value=crop.x;cropY.value=crop.y;cropWidth.value=crop.width;cropHeight.value=crop.height
     rotation.value=0;deskew.value=0;contrast.value=100;threshold.value=0;grayscale.value=false
     const expected=generation+1,original=sourceDigest.value
     await prepareImage(imageSource,false,{crop})
     if(generation!==expected||sourceDigest.value!==original||imageError.value||previewWidth.value!==crop.width||previewHeight.value!==crop.height)return
   }
   if(asrlmDraftSide.value!==side)return
   asrlmPipelineStatus.value='Recognizing and placing text in the configured fields'
   const digest=previewDigest.value,original=sourceDigest.value
   await recognizeImage(undefined,true)
   if(asrlmDraftSide.value!==side||previewDigest.value!==digest||sourceDigest.value!==original||ocrSource.value!==digest||ocrError.value)return
   extractAsrlmDraft()
   if(asrlmDraft.value.length)asrlmPipelineStatus.value='ASRLM fields populated — review the crop, every cell and any unplaced words'
   else asrlmPipelineStatus.value='No usable field draft — adjust the crop or use the manual fallback'
 }catch(e){asrlmDraftError.value=e instanceof Error?e.message:'ASRLM_PIPELINE_FAILED'}
 finally{asrlmPipelineBusy.value=false;if(!asrlmDraft.value.length&&asrlmPipelineStatus.value.startsWith('Preparing'))asrlmPipelineStatus.value='Preparation stopped — check the image or crop error';else if(!asrlmDraft.value.length&&asrlmPipelineStatus.value.startsWith('Recognizing'))asrlmPipelineStatus.value='Recognition stopped — check the OCR error or retry with a manual crop'}
}
type ExtractionTiming={layoutMs:number;preparationMs:number;preprocessMs:number;recognitionMs:number;activePageMs:number}
type UploadDraft={id:number;bankMismatch:boolean;side:AsrlmSide|null;file:File;rows:string[][];unplaced:string[];preview:string;original:string;digest:string;error:string;checked:boolean;reviewed:boolean;ocrRuns:number;aiEligible:boolean;aiSide:AsrlmSide|'';aiText:string;aiReplace:boolean;aiImported:boolean;aiError:string;preparationDiagnostic:string;recognitionCached:boolean;manualFallback:boolean;ocrPreview:string;ocrDigest:string;preprocessStatus:string;numericAttempts:number;numericCandidates:AsrlmNumericCandidate[];numericStatus:string;textAttempts:number;textCandidates:AsrlmNumericCandidate[];textStatus:string;baselineRows:string[][]|null;referenceJson:string;referenceConfirmed:boolean;referenceError:string;independentMetrics:ReturnType<typeof measureAsrlmReferenceJson>|null;extractionMs:number;split:AsrlmSplitSource|null;pdf:AccountingPdfPage|null;parentPreview:string;timing:ExtractionTiming}
const uploadDrafts=ref<UploadDraft[]>([]),uploadBusy=ref(false),uploadStatus=ref('')
let uploadEpoch=0,nextUploadId=0,uploadPdfAbort:AbortController|null=null
const uploadRecognition=new Map<number,{tsv:string;width:number;height:number}>()
function clearUploadDrafts(){
 uploadEpoch++;uploadPdfAbort?.abort();uploadPdfAbort=null;uploadRecognition.clear();for(const item of uploadDrafts.value){if(item.preview)URL.revokeObjectURL(item.preview);if(item.ocrPreview)URL.revokeObjectURL(item.ocrPreview);if(item.parentPreview)URL.revokeObjectURL(item.parentPreview)}
 uploadDrafts.value=[];uploadStatus.value=''
}
watch(project,clearUploadDrafts,{flush:'sync'})
onBeforeUnmount(clearUploadDrafts)
function editUploadDraft(item:UploadDraft){item.checked=false;item.reviewed=false;item.error=''}
function removeUploadDraft(item:UploadDraft){
 if(uploadBusy.value)return
 uploadRecognition.delete(item.id)
 if(item.preview)URL.revokeObjectURL(item.preview)
 if(item.ocrPreview)URL.revokeObjectURL(item.ocrPreview)
 if(item.parentPreview)URL.revokeObjectURL(item.parentPreview)
 uploadDrafts.value=uploadDrafts.value.filter(x=>x.id!==item.id)
}
// Generate a separate, transient OCR input. The original prepared source
// remains the review image and retains its original/preview digest pair.
async function createAsrlmOcrVariant(blob:Blob,width:number,height:number){
 let bitmap:ImageBitmap|undefined,canvas:HTMLCanvasElement|undefined
 try{
   bitmap=await createImageBitmap(blob)
   if(bitmap.width!==width||bitmap.height!==height)throw Error('ASRLM_GRID_DIMENSIONS')
   canvas=document.createElement('canvas');canvas.width=width;canvas.height=height
   const ctx=canvas.getContext('2d',{willReadFrequently:true})
   if(!ctx)throw Error('ASRLM_GRID_CANVAS')
   ctx.drawImage(bitmap,0,0);const data=ctx.getImageData(0,0,width,height)
   const result=suppressAsrlmGridLines(asrlm,data.data,width,height)
   if(!result.removedPixels)return null
   data.data.set(result.pixels);ctx.putImageData(data,0,0)
   const output=await new Promise<Blob|null>(resolve=>canvas!.toBlob(resolve,'image/png'))
   if(!output||!output.size||output.size>limits.maxOutputBytes)throw Error('ASRLM_GRID_OUTPUT_LIMIT')
   return {blob:output,digest:await sha256(output),horizontalLines:result.horizontalLines,verticalLines:result.verticalLines,removedPixels:result.removedPixels}
 }finally{bitmap?.close();if(canvas){canvas.width=0;canvas.height=0}}
}
function switchBankMismatch(item:UploadDraft){if(uploadBusy.value||!item.bankMismatch)return;removeUploadDraft(item);advancedTools.value=false;sourceMode.value='bank';void nextTick(()=>document.getElementById('bank-upload-input')?.focus())}
function draftSource(item:UploadDraft){return {originalSha256:item.original,...(item.split?{split:item.split}:{}),...(item.pdf?{pdf:item.pdf}:{})}}
function duplicateUploadSource(item:UploadDraft){
 const source=draftSource(item)
 return uploadDrafts.value.some(x=>x.id!==item.id&&!!x.original&&asrlmSourceConflicts(source,draftSource(x)))||
   sides.some(side=>{const saved=asrlmPages.value[side];return !!saved&&asrlmSourceConflicts(source,saved)})
}
async function processUploadDraft(item:UploadDraft,chosen?:AsrlmSide,alreadyPrepared=false){
 const epoch=uploadEpoch,started=performance.now()
 item.error='';item.preparationDiagnostic='';item.checked=false;item.reviewed=false
 try{
   let recognized=uploadRecognition.get(item.id)
   if(!recognized){
     const expected=alreadyPrepared?generation:generation+2
     if(!alreadyPrepared){const t=performance.now();try{await prepareImage(item.file,true)}finally{item.timing.preparationMs+=Math.round(performance.now()-t)}}
     if(epoch!==uploadEpoch)return
     if(generation!==expected||!previewDigest.value||!preparedBlob||imageError.value){
       item.preparationDiagnostic=imageWorkerDiagnostic.value
       throw Error(imageError.value?'Image preparation failed: '+imageError.value:'Image preparation did not complete.')
     }
     if(item.preview)URL.revokeObjectURL(item.preview)
     item.preview=URL.createObjectURL(preparedBlob)
     item.original=sourceDigest.value;item.digest=previewDigest.value;preparedSplit=item.split
     if(item.pdf&&item.pdf.pngSha256!==item.original)throw Error('ASRLM_PDF_RASTER_IDENTITY')
     if(duplicateUploadSource(item))throw Error('This exact source image is already present. Remove the existing page before replacing it.')
     const width=previewWidth.value,height=previewHeight.value
     asrlmPageCrop(asrlm,'receipt',width,height)
     item.aiEligible=true
     ocrLanguage.value='both'
     item.ocrDigest=item.digest
     item.preprocessStatus='Original prepared image used — no confident grid suppression.'
     let variant:Awaited<ReturnType<typeof createAsrlmOcrVariant>>=null
     const preprocessingStarted=performance.now()
     try{variant=await createAsrlmOcrVariant(preparedBlob,width,height)}
     catch{item.preprocessStatus='Grid preprocessing unavailable; using original prepared image.'}
     finally{item.timing.preprocessMs+=Math.round(performance.now()-preprocessingStarted)}
     if(epoch!==uploadEpoch||generation!==expected||previewDigest.value!==item.digest||sourceDigest.value!==item.original)return
     if(variant){
       if(item.ocrPreview)URL.revokeObjectURL(item.ocrPreview)
       item.ocrPreview=URL.createObjectURL(variant.blob);item.ocrDigest=variant.digest
       item.preprocessStatus='Grid preprocessing applied — '+variant.horizontalLines+' horizontal, '+variant.verticalLines+' vertical line groups; '+variant.removedPixels+' dark pixels suppressed.'
     }
     item.ocrRuns++
     const recognitionStarted=performance.now()
     try{await recognizeImage(undefined,true,variant??undefined,item)}finally{item.timing.recognitionMs+=Math.round(performance.now()-recognitionStarted)}
     if(epoch!==uploadEpoch)return
     const sourceCurrent=()=>generation===expected&&previewDigest.value===item.digest&&sourceDigest.value===item.original
     if(variant&&sourceCurrent()&&!ocrBusy.value&&(ocrError.value||ocrSource.value!==item.ocrDigest||!ocrGeometry.value)){
       URL.revokeObjectURL(item.ocrPreview);item.ocrPreview='';item.ocrDigest=item.digest
       item.preprocessStatus='Enhanced recognition failed; retried original prepared image.'
       item.ocrRuns++;const fallbackStarted=performance.now()
       try{await recognizeImage(undefined,true,undefined,item)}finally{item.timing.recognitionMs+=Math.round(performance.now()-fallbackStarted)}
       if(epoch!==uploadEpoch)return
     }
     if(!sourceCurrent()||ocrError.value||ocrSource.value!==item.ocrDigest||!ocrGeometry.value)throw Error(ocrError.value||'No usable OCR geometry. Retry or use Advanced tools.')
     recognized={tsv:ocrGeometry.value,width,height}
     uploadRecognition.set(item.id,recognized);item.recognitionCached=true
   }
   if(looksLikeFinacleStatement(recognized.tsv)){item.bankMismatch=true;item.aiEligible=false;item.recognitionCached=false;uploadRecognition.delete(item.id);item.rows=[];item.side=null;item.error='This looks like a bank statement, not a handwritten ASRLM cash-book page. Use the Finacle workflow instead.';return}
   const result=projectAsrlmFullPage(asrlm,recognized.tsv,recognized.width,recognized.height,chosen)
   if(!result.side){item.error='Page heading could not be read confidently. Choose its type below to continue without running OCR again.';return}
   const side=result.side
   if(uploadDrafts.value.some(x=>x.id!==item.id&&x.side===side)||asrlmPages.value[side]){item.error='A page of this type already exists. Remove the existing page before replacing it.';return}
   item.side=side;item.rows=result.rows;item.unplaced=result.unplaced
   item.baselineRows=result.rows.map(row=>[...row]);item.extractionMs=Math.round(performance.now()-started)
   uploadRecognition.delete(item.id);item.recognitionCached=false
 }catch(e){if(epoch===uploadEpoch)item.error=e instanceof Error?e.message:'Image extraction failed.'}
 finally{if(epoch===uploadEpoch)item.timing.activePageMs+=Math.round(performance.now()-started)}
}
type UploadInput={file:File;split:AsrlmSplitSource|null;pdf?:AccountingPdfPage;parent?:Blob}
async function splitPreparedAsrlm(blob:Blob,parentSha256:string,width:number,height:number,filename:string):Promise<UploadInput[]|null>{
 const plan=planAsrlmSplit(width,height)
 if(!plan)return null
 let bitmap:ImageBitmap|undefined,canvas:HTMLCanvasElement|undefined
 try{
   bitmap=await createImageBitmap(blob)
   if(bitmap.width!==width||bitmap.height!==height)throw Error('ASRLM_SPLIT_DIMENSIONS')
   canvas=document.createElement('canvas')
   const result:UploadInput[]=[]
   for(const [i,region] of plan.regions.entries()){
     canvas.width=region.width;canvas.height=region.height
     const ctx=canvas.getContext('2d')
     if(!ctx)throw Error('ASRLM_SPLIT_CANVAS')
     ctx.drawImage(bitmap,region.x,region.y,region.width,region.height,0,0,region.width,region.height)
     const crop=await new Promise<Blob|null>(resolve=>canvas!.toBlob(resolve,'image/png'))
     if(!crop||!crop.size||crop.size>limits.maxInputBytes)throw Error('ASRLM_SPLIT_OUTPUT_LIMIT')
     const index=i===0?0:1
     result.push({file:new File([crop],filename+' — region '+(i+1)+'.png',{type:'image/png'}),split:{parentSha256,layout:plan.layout,index,width,height},parent:blob})
   }
   return result
 }finally{bitmap?.close();if(canvas){canvas.width=0;canvas.height=0}}
}
async function selectAsrlmImage(event:Event){
 if(advancedTools.value){selectImage(event);return}
 const input=event.target as HTMLInputElement,files=Array.from(input.files??[]);input.value=''
 if(uploadBusy.value||!files.length)return
 const pdfCount=files.filter(isAccountingPdf).length
 if(pdfCount&&(files.length!==1||pdfCount!==1)){uploadStatus.value='Select one PDF or page images, never mixed.';return}
 if(pdfCount&&(uploadDrafts.value.length||sides.some(side=>asrlmPages.value[side]))){uploadStatus.value='Remove existing drafts and saved pages before extracting a PDF.';return}
 if(files.length+uploadDrafts.value.length>2){uploadStatus.value='Select at most two images: one receipt and one payment page. Remove an old draft first.';return}
 uploadBusy.value=true
 const epoch=uploadEpoch,started=performance.now()
 let finished=false
 try{
   let entries:UploadInput[]=files.map(file=>({file,split:null})),alreadyPrepared=false,layoutMs=0
   if(pdfCount){
     uploadStatus.value='Rendering cash-book PDF locally…';const abort=new AbortController();uploadPdfAbort=abort
     const source=await renderAccountingPdf(files[0]!,abort.signal);if(epoch!==uploadEpoch)return
     entries=source.files.map((file,i)=>({file,split:null,pdf:source.pages[i]!}))
   }else if(files.length===1){
     uploadStatus.value='Inspecting image layout…'
     await prepareImage(files[0]!,true)
     if(epoch!==uploadEpoch)return
     alreadyPrepared=true
     if(preparedBlob&&!imageError.value&&sourceDigest.value){
       // Normalize with the existing bounded worker before examining geometry.
       // Unsupported layouts are rejected; no guessed free-form split.
       const split=await splitPreparedAsrlm(preparedBlob,sourceDigest.value,previewWidth.value,previewHeight.value,files[0]!.name)
       if(epoch!==uploadEpoch)return
       if(split){
         if(uploadDrafts.value.length||sides.some(side=>asrlmPages.value[side]))throw Error('Remove existing drafts and saved pages before extracting a combined image.')
         entries=split;alreadyPrepared=false
       }
     }
   }
   if(files.length===1)layoutMs=Math.round(performance.now()-started)
   for(const entry of entries){
     if(epoch!==uploadEpoch)return
     const id=++nextUploadId
     uploadDrafts.value.push({id,bankMismatch:false,side:null,file:entry.file,rows:[],unplaced:[],preview:'',original:'',digest:'',error:'',checked:false,reviewed:false,ocrRuns:0,aiEligible:false,aiSide:'',aiText:'',aiReplace:false,aiImported:false,aiError:'',preparationDiagnostic:'',recognitionCached:false,manualFallback:false,ocrPreview:'',ocrDigest:'',preprocessStatus:'',numericAttempts:0,numericCandidates:[],numericStatus:'',textAttempts:0,textCandidates:[],textStatus:'',baselineRows:null,referenceJson:'',referenceConfirmed:false,referenceError:'',independentMetrics:null,extractionMs:0,split:entry.split,pdf:entry.pdf??null,parentPreview:entry.parent?URL.createObjectURL(entry.parent):'',timing:{layoutMs,preparationMs:0,preprocessMs:0,recognitionMs:0,activePageMs:0}})
     const item=uploadDrafts.value.find(x=>x.id===id)!
     uploadStatus.value='Recognizing page '+uploadDrafts.value.length+'…'
     await processUploadDraft(item,undefined,alreadyPrepared)
     if(alreadyPrepared&&item.baselineRows)item.extractionMs=Math.round(performance.now()-started)
   }
   finished=true
 }catch(e){if(epoch===uploadEpoch)uploadStatus.value=e instanceof Error?e.message:'Image layout inspection failed.'}
 finally{uploadPdfAbort=null;uploadBusy.value=false;if(epoch===uploadEpoch&&finished)uploadStatus.value='Extraction finished. Check both pages and correct any unclear fields.'}
}
async function chooseUploadSide(item:UploadDraft,side:AsrlmSide){
 if(uploadBusy.value||!uploadRecognition.has(item.id))return
 uploadBusy.value=true
 try{await processUploadDraft(item,side)}finally{uploadBusy.value=false}
}
async function retryUploadExtraction(item:UploadDraft){
 if(uploadBusy.value||item.rows.length||!uploadDrafts.value.some(x=>x.id===item.id))return
 uploadBusy.value=true
 const epoch=uploadEpoch
 // Explicit retry only: revoke stale preview and clear previous eligibility.
 uploadRecognition.delete(item.id);item.recognitionCached=false
 if(item.preview)URL.revokeObjectURL(item.preview)
 if(item.ocrPreview)URL.revokeObjectURL(item.ocrPreview)
 item.baselineRows=null;item.referenceJson='';item.referenceConfirmed=false;item.referenceError='';item.independentMetrics=null;item.extractionMs=0;item.ocrPreview='';item.ocrDigest='';item.preprocessStatus='';item.numericAttempts=0;item.numericCandidates=[];item.numericStatus='';item.textAttempts=0;item.textCandidates=[];item.textStatus='';item.preview='';item.original='';item.digest='';item.aiEligible=false;item.aiSide='';item.aiText='';item.aiReplace=false;item.aiError=''
 uploadStatus.value='Retrying local extraction…'
 try{await processUploadDraft(item)}finally{uploadBusy.value=false;if(epoch===uploadEpoch)uploadStatus.value='Extraction finished. Check both pages and correct any unclear fields.'}
}
function startUploadManualFallback(item:UploadDraft,side:AsrlmSide){
 if(uploadBusy.value||item.rows.length||!item.aiEligible||!item.preview||!uploadDrafts.value.some(x=>x.id===item.id))return
 if(duplicateUploadSource(item)||uploadDrafts.value.some(x=>x.id!==item.id&&x.side===side)||asrlmPages.value[side]){item.error='Remove the existing source image or saved page first.';return}
 item.side=side;item.rows=Array.from({length:asrlm.rowsPerPage},()=>Array<string>(physicalColumns.length).fill(''));item.unplaced=[];item.manualFallback=true
 editUploadDraft(item);uploadRecognition.delete(item.id);item.recognitionCached=false
 item.aiSide='';item.aiText='';item.aiReplace=false;item.aiError=''
}
function applyAiTranscription(item:UploadDraft){
 item.aiError=''
 try{
   if(uploadBusy.value||!item.aiEligible||!item.preview||!item.aiReplace||!uploadDrafts.value.some(x=>x.id===item.id))throw Error('Confirm the source image and replacement first.')
   const side=item.side||item.aiSide
   if(!side)throw Error('Choose the page type.')
   const rows=parseAsrlmAiDraft(asrlm,item.aiText,side,item.original)
   if(duplicateUploadSource(item)||uploadDrafts.value.some(x=>x.id!==item.id&&x.side===side)||asrlmPages.value[side])throw Error('Remove the existing source image or saved page first.')
   item.side=side;item.rows=rows;item.unplaced=[];item.aiImported=true;item.manualFallback=false;item.numericCandidates=[];item.numericStatus='';item.textCandidates=[];item.textStatus=''
   editUploadDraft(item);uploadRecognition.delete(item.id);item.recognitionCached=false
   item.aiText='';item.aiReplace=false
 }catch(e){item.aiError=e instanceof Error?e.message:'ASRLM_AI_IMPORT_FAILED'}
}
const uploadIssues=computed(()=>new Map(uploadDrafts.value.map(item=>[item.id,item.side?asrlmReviewIssues(asrlm,item.side,item.rows):[]])))
function draftIssues(item:UploadDraft){return uploadIssues.value.get(item.id)??[]}
function activeNumericCandidates(item:UploadDraft){return item.numericCandidates.filter(candidate=>item.rows[candidate.row]?.[candidate.column]===candidate.previous)}
function applyNumericCandidate(item:UploadDraft,candidate:AsrlmNumericCandidate){
 if(uploadBusy.value||!activeNumericCandidates(item).includes(candidate))return
 item.rows[candidate.row]![candidate.column]=candidate.value
 item.numericCandidates=item.numericCandidates.filter(c=>c!==candidate)
 editUploadDraft(item)
}
function activeTextCandidates(item:UploadDraft){return item.textCandidates.filter(candidate=>item.rows[candidate.row]?.[candidate.column]===candidate.previous)}
function applyTextCandidate(item:UploadDraft,candidate:AsrlmNumericCandidate){
 if(uploadBusy.value||!activeTextCandidates(item).includes(candidate))return
 item.rows[candidate.row]![candidate.column]=candidate.value
 item.textCandidates=item.textCandidates.filter(c=>c!==candidate)
 editUploadDraft(item)
}
const uploadSummaryProgress=computed(()=>new Map(uploadDrafts.value.flatMap(item=>item.side?[[item.id,asrlmSummaryProgress(asrlm,item.side,item.rows)] as const]:[])))
function summaryProgress(item:UploadDraft){return uploadSummaryProgress.value.get(item.id)}
function focusSourceCell(item:UploadDraft,row:number,column:number){
 if(uploadBusy.value||!item.rows[row]||column<0||column>=physicalColumns.length)return
 const cell=document.getElementById('source-cell-'+item.id+'-'+row+'-'+column)
 if(cell instanceof HTMLInputElement){cell.focus({preventScroll:true});cell.scrollIntoView({block:'center',inline:'nearest'})}
}
function validationRow(item:UploadDraft){const match=/^Row (\d+):/.exec(item.error);return match?Number(match[1])-1:-1}
function applyReviewSuggestion(item:UploadDraft,issue:AsrlmReviewIssue){
 if(uploadBusy.value||!issue.suggestion||!draftIssues(item).some(i=>i.row===issue.row&&i.column===issue.column&&i.suggestion===issue.suggestion))return
 item.rows[issue.row]![issue.column]=issue.suggestion
 editUploadDraft(item)
}
function applySummaryLabel(item:UploadDraft,row:number,event:Event){
 const label=(event.target as HTMLSelectElement).value
 if(uploadBusy.value||!item.side||!item.rows[row]||!label||!asrlm.sides[item.side].summary.some(role=>asrlm.roles[role]===label))return
 item.rows[row]![1]=label
 editUploadDraft(item)
}
function referenceTemplate(item:UploadDraft){
 return JSON.stringify(['asrlm-reference-v1',item.side,item.original,Array.from({length:asrlm.rowsPerPage},()=>Array<string>(physicalColumns.length).fill(''))])
}
function resetIndependentReference(item:UploadDraft){item.referenceConfirmed=false;item.referenceError='';item.independentMetrics=null}
function measureIndependentReference(item:UploadDraft){
 if(uploadBusy.value||!item.baselineRows||!item.side||!item.referenceConfirmed||!uploadDrafts.value.some(x=>x.id===item.id))return
 item.referenceError='';item.independentMetrics=null
 try{
   item.independentMetrics=measureAsrlmReferenceJson(asrlm,item.side,item.original,item.baselineRows,item.referenceJson)
   item.referenceJson='';item.referenceConfirmed=false
 }catch(e){item.referenceError=e instanceof Error?e.message:'ASRLM_REFERENCE_FAILED';item.referenceConfirmed=false}
}
function reviewedOcrMetrics(item:UploadDraft){
 if(!item.baselineRows||!item.checked||!item.reviewed)return null
 try{return measureAsrlmCellAccuracy(asrlm,item.baselineRows,item.rows)}catch{return null}
}
function downloadOcrMetrics(item:UploadDraft){
 const metrics=reviewedOcrMetrics(item)
 if(uploadBusy.value||!metrics||!item.side)return
 // Aggregate counts only: no image, filename, digest or cell text exported.
 const report={version:1,reference:'user-reviewed-transcription',side:item.side,metrics,pageOcrRuns:item.ocrRuns,numericRereads:item.numericAttempts,textRereads:item.textAttempts,projectionElapsedMs:item.extractionMs,timing:{...item.timing},aiAssistedReview:item.aiImported,limitations:'Not independently verified ground truth. Timing is cumulative active page work (including retries, excluding time between actions) plus shared layout inspection, which is repeated in each composite report and must not be summed twice. Legacy projection elapsed covers the final projection invocation; stage totals are rounded.'}
 downloadReport(new Blob([JSON.stringify(report,null,2)+'\n'],{type:'application/json'}),'training-asrlm-ocr-metrics-'+item.side+'.json')
}
function checkUploadDraft(item:UploadDraft){
 item.checked=false;item.reviewed=false;item.error=''
 try{
   if(!item.side)throw Error('Choose the correct page type.')
   if(asrlmAiHasUnclear(item.rows))throw Error('Resolve every [unclear] cell against the source image before checking totals.')
   reviewAsrlmBody(asrlm,item.side,item.rows)
   // Also validate source dates and identity before enabling retention/export.
   captureAsrlmPage(asrlm,item.side,item.rows,item.original,item.digest,true,item.split??undefined,item.pdf??undefined)
   item.checked=true
 }catch(e){item.error=e instanceof Error?e.message:'Check the extracted fields.'}
}
function retainUploadDraft(item:UploadDraft){
 try{
   if(uploadBusy.value||!item.side||!item.checked||!item.reviewed||asrlmAiHasUnclear(item.rows))throw Error('Check and review the source page first.')
   const side=item.side,other=side==='receipt'?'payment':'receipt'
   const page=captureAsrlmPage(asrlm,side,item.rows,item.original,item.digest,true,item.split??undefined,item.pdf??undefined)
   if(asrlmPages.value[other]&&asrlmSourceConflicts(asrlmPages.value[other]!,page))throw Error('ASRLM_PAIR_IDENTITY')
   if(asrlmPages.value[side])throw Error('Remove the existing saved page first.')
   asrlmPages.value=Object.freeze({...asrlmPages.value,[side]:page})
   removeUploadDraft(item)
   return true
 }catch(e){item.error=e instanceof Error?e.message:'Unable to save source page.';return false}
}
function saveAndExportUploadDraft(item:UploadDraft,format:'csv'|'pdf'|DocumentImageFormat){
 const side=item.side
 if(!side||!retainUploadDraft(item))return
 if(format==='csv')exportAsrlmSource(side)
 else if(format==='pdf')void printAsrlmSource(side)
 else void prepareAsrlmImages(side,format)
}
function pairedSourceRows(){
 if(!asrlmPair.value?.report||!asrlmPages.value.receipt||!asrlmPages.value.payment)throw Error('ASRLM_PAIR_REVIEW_REQUIRED')
 return [...asrlmSourceCsvRows(asrlm,asrlmPages.value.receipt),Array<string>(9).fill(''),...asrlmSourceCsvRows(asrlm,asrlmPages.value.payment)]
}
function exportAsrlmPairCsv(){
 asrlmPairError.value=''
 try{downloadReport(new Blob([csvReport(pairedSourceRows())],{type:'text/csv;charset=utf-8'}),'training-asrlm-source-both.csv')}
 catch(e){asrlmPairError.value=e instanceof Error?e.message:'ASRLM_EXPORT_FAILED'}
}
function checkAsrlmDraft(){
 asrlmDraftResult.value=null;asrlmDraftError.value=''
 try{asrlmDraftResult.value=reviewAsrlmBody(asrlm,asrlmDraftSide.value,asrlmDraft.value)}
 catch(e){asrlmDraftError.value=e instanceof Error?e.message:'ASRLM_REVIEW_FAILED'}
}
const needsParty=computed(()=>['savings','principal','interest','loan','savings-refund','bank-savings-refund','bank-savings','bank-principal','bank-interest','bank-loan'].includes(kind.value))
const summary=computed(()=>views.value.summary)
const annual=computed(()=>views.value.annual)
const journal=computed(()=>journalLines(project.value))
const statementDate=ref(project.value.end)
watch([()=>project.value.start,()=>project.value.end],()=>{statementDate.value=project.value.end},{flush:'sync'})
const statement=computed(()=>{try{return financialSnapshotAsOf(project.value,statementDate.value)}catch{return null}})
const movementFrom=ref(project.value.start),movementTo=ref(project.value.end)
watch([()=>project.value.start,()=>project.value.end],()=>{movementFrom.value=project.value.start;movementTo.value=project.value.end},{flush:'sync'})
const movement=computed(()=>{try{return periodMovement(project.value,movementFrom.value,movementTo.value)}catch{return null}})
const ledgerAccount=ref<Account>('cash'),ledger=computed(()=>generalLedger(project.value,ledgerAccount.value))
const subsidiaryParty=ref(''),subsidiaryAccount=ref<'loan'|'savings'>('loan')
watch(project,()=>{subsidiaryParty.value=''}, {flush:'sync'})
const subsidiary=computed(()=>subsidiaryParty.value?partyLedger(project.value,subsidiaryParty.value,subsidiaryAccount.value):null)
const debitBalance=(n:number)=>Math.max(n,0),creditBalance=(n:number)=>Math.max(-n,0)
const duplicateReviewed=ref(false)
const manualDuplicates=computed(()=>{
 try{return possibleDuplicates(project.value,[{date:date.value,kind:kind.value,amount:parseRupees(amount.value),...(needsParty.value?{party:party.value}:{}),reference:reference.value}])}catch{return []}
})
watch([kind,amount,date,party,reference,meetingDate,ledgerFolio,project],()=>{duplicateReviewed.value=false},{flush:'sync'})
const closed=computed(()=>!!project.value.closure)
const locked=computed(()=>project.value.entries.length>0||closed.value)
const reversalTarget=ref(''),reversalDate=ref(project.value.start),reversalReference=ref(''),reversalReason=ref(''),reversalVerified=ref(false),reversalError=ref('')
const replaceAfterReversal=ref(false),replacementAmount=ref(''),replacementReference=ref(''),replacementDuplicateReviewed=ref(false)
watch([replaceAfterReversal,replacementAmount,replacementReference,reversalTarget,reversalDate,reversalReference,reversalReason,project],()=>{reversalVerified.value=false;replacementDuplicateReviewed.value=false},{flush:'sync'})
const replacementOriginal=computed(()=>project.value.entries.find(e=>e.id===reversalTarget.value))
const replacementMatches=computed(()=>{
 const original=replacementOriginal.value
 if(!replaceAfterReversal.value||!original)return []
 try{
   return (possibleDuplicates(project.value,[{date:reversalDate.value,kind:original.kind,amount:parseRupees(replacementAmount.value),...(original.party!==undefined?{party:original.party}:{}),reference:replacementReference.value}])[0]?.matches??[]).filter(id=>id!==original.id)
 }catch{return []}
})
const countCash=ref(''),countBank=ref(''),closingEvidence=ref(''),closingVerified=ref(false),recordsReviewed=ref(false),partiesReviewed=ref(false),closingError=ref('')
const reversible=computed(()=>{const reversed=new Set(project.value.entries.flatMap(e=>e.reversalOf?[e.reversalOf]:[]));return project.value.entries.filter(e=>!e.reversalOf&&!reversed.has(e.id))})
const interimDate=ref(project.value.start),interimCash=ref(''),interimBank=ref(''),interimEvidence=ref(''),interimReviewed=ref(false),interimError=ref('')
const interimResult=shallowRef<ReturnType<typeof reconcileAsOf>|null>(null)
function invalidateInterim(){interimResult.value=null;interimReviewed.value=false;interimError.value=''}
watch([interimDate,interimCash,interimBank,interimEvidence],invalidateInterim,{flush:'sync'})
watch(project,()=>{interimDate.value=project.value.entries.at(-1)?.date??project.value.start;interimCash.value='';interimBank.value='';interimEvidence.value='';invalidateInterim()},{flush:'sync'})
function calculateInterim(){
 invalidateInterim()
 try{
   if(!interimEvidence.value.trim()||interimEvidence.value.length>120||/[\u0000-\u001f\u007f]/.test(interimEvidence.value))throw Error('INVALID_RECONCILIATION_EVIDENCE')
   interimResult.value=reconcileAsOf(project.value,interimDate.value,parseRupees(interimCash.value,true),parseRupees(interimBank.value,true))
 }catch(e){interimError.value=e instanceof Error?e.message:'RECONCILIATION_FAILED'}
}
const timingDate=ref(project.value.start),timingStatement=ref(''),timingReference=ref(''),timingSelected=ref(''),timingEvidence=ref(''),timingOutstanding=ref(''),timingReviewed=ref(false),timingError=ref('')
const timingItems=shallowRef<readonly {entryId:string;evidence:string;outstanding:number}[]>([])
const timingResult=shallowRef<ReturnType<typeof bankTimingReconciliation>|null>(null)
const timingCandidates=computed(()=>{try{return bankTimingCandidates(project.value,timingDate.value)}catch{return []}})
function invalidateTiming(){timingResult.value=null;timingReviewed.value=false;timingError.value=''}
watch([timingStatement,timingReference,timingItems],invalidateTiming,{flush:'sync'})
function clearTimingItems(){timingItems.value=[];timingSelected.value='';timingEvidence.value='';timingOutstanding.value='';invalidateTiming()}
watch(timingDate,clearTimingItems,{flush:'sync'})
watch(project,()=>{timingDate.value=project.value.entries.at(-1)?.date??project.value.start;timingStatement.value='';timingReference.value='';clearTimingItems()},{flush:'sync'})
function addTimingItem(){
 invalidateTiming()
 try{
   if(timingItems.value.length>=BANK_TIMING_ITEM_LIMIT)throw Error('BANK_TIMING_LIMIT')
   const candidate=timingCandidates.value.find(e=>e.entryId===timingSelected.value)
   if(!candidate)throw Error('INVALID_TIMING_ITEM')
   if(timingItems.value.some(e=>e.entryId===timingSelected.value))throw Error('DUPLICATE_TIMING_ITEM')
   if(!timingEvidence.value.trim()||timingEvidence.value.length>120||/[\u0000-\u001f\u007f]/.test(timingEvidence.value))throw Error('INVALID_TIMING_EVIDENCE')
   const outstanding=timingOutstanding.value.trim()?parseRupees(timingOutstanding.value):candidate.amount
   if(outstanding>candidate.amount)throw Error('INVALID_TIMING_AMOUNT')
   timingItems.value=[...timingItems.value,{entryId:timingSelected.value,evidence:timingEvidence.value,outstanding}]
   timingSelected.value='';timingEvidence.value='';timingOutstanding.value=''
 }catch(e){timingError.value=e instanceof Error?e.message:'INVALID_TIMING_ITEM'}
}
function calculateTiming(){
 invalidateTiming()
 try{
   if(!timingReference.value.trim()||timingReference.value.length>120||/[\u0000-\u001f\u007f]/.test(timingReference.value))throw Error('INVALID_RECONCILIATION_EVIDENCE')
   if(timingSelected.value||timingEvidence.value||timingOutstanding.value)throw Error('UNADDED_TIMING_ITEM')
   timingResult.value=bankTimingReconciliation(project.value,timingDate.value,parseRupees(timingStatement.value,true),timingItems.value)
 }catch(e){timingError.value=e instanceof Error?e.message:'RECONCILIATION_FAILED'}
}
watch([timingSelected,timingEvidence,timingOutstanding],invalidateTiming,{flush:'sync'})
const reconciliation=computed(()=>{try{return reconcile(project.value,parseRupees(countCash.value,true),parseRupees(countBank.value,true))}catch{return null}})
watch([reversalTarget,reversalDate,reversalReference,reversalReason],()=>{reversalVerified.value=false},{flush:'sync'})
watch([countCash,countBank,closingEvidence],()=>{closingVerified.value=false;recordsReviewed.value=false;partiesReviewed.value=false},{flush:'sync'})
watch(project,()=>{closingVerified.value=false;recordsReviewed.value=false;partiesReviewed.value=false;reversalVerified.value=false},{flush:'sync'})
const activeYear=computed(()=>project.value.start.slice(0,4)+'–'+project.value.end.slice(0,4))
const columns=computed(()=>config.columns.map(id=>config.fields.find(f=>f.id===id)!))
const profileConfig=computed(()=>config.profiles.find(p=>p.id===profile.value)!)
const text=(id:FieldId)=>config.fields.find(f=>f.id===id)![language.value]
const money=(n:number)=>(n/100).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})
// Ephemeral, bounded image preparation. No OCR, persistence or network.
const imageBusy=ref(false),imageError=ref(''),imageWorkerDiagnostic=ref(''),previewUrl=ref(''),imageWidth=ref(0),imageHeight=ref(0)
const rotation=ref<0|90|180|270>(0),cropX=ref(0),cropY=ref(0),cropWidth=ref(0),cropHeight=ref(0)
const deskew=ref(0),contrast=ref(100),threshold=ref(0),grayscale=ref(false)
const deskewBusy=ref(false),deskewAdvice=ref('')
const previewWidth=ref(0),previewHeight=ref(0)
const sourceDigest=ref(''),previewDigest=ref('')
let imageSource:Blob|null=null, preparedBlob:Blob|null=null, generation=0
let activeWorker:ImageWorker|null=null, activeAbort:AbortController|null=null
const limits={maxPixels:8_000_000,maxSide:4096,maxInputBytes:12*1024*1024,maxOutputBytes:12*1024*1024,format:'image/png' as const}
function clearImage(){
 deskewAdvice.value='';clearRecognition();preparedBlob=null;preparedSplit=null;
 generation++;activeAbort?.abort();activeWorker?.close();activeAbort=null;activeWorker=null;imageBusy.value=false;imageSource=null;sourceDigest.value='';previewDigest.value=''
 if(previewUrl.value)URL.revokeObjectURL(previewUrl.value)
 previewUrl.value='';imageError.value='';imageWorkerDiagnostic.value='';imageWidth.value=0;imageHeight.value=0;previewWidth.value=0;previewHeight.value=0
 cropX.value=0;cropY.value=0;cropWidth.value=0;cropHeight.value=0;rotation.value=0;deskew.value=0;contrast.value=100;threshold.value=0;grayscale.value=false
}
function showImage(result:Awaited<ReturnType<ImageWorker['transform']>>){
 const next=URL.createObjectURL(result.blob)
 if(previewUrl.value)URL.revokeObjectURL(previewUrl.value)
 clearRecognition();preparedBlob=result.blob;previewUrl.value=next;previewWidth.value=result.width;previewHeight.value=result.height
}
async function sha256(blob:Blob){
 if(!globalThis.crypto?.subtle)throw Error('IMAGE_DIGEST_UNAVAILABLE')
 const digest=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())
 return Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')
}
// Diagnose the trusted static worker asset, never the selected document.
async function diagnoseImageWorker():Promise<string>{
 try{
   const url=new URL(imageWorkerUrl,location.href)
   if(url.origin!==location.origin||url.username||url.password||url.search||url.hash)return 'Worker asset URL is not an admitted same-origin URL.'
   const response=await fetch(url,{method:'HEAD',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(4000)})
   if(!response.ok)return 'Worker asset HTTP status '+response.status+'. Rebuild and open the current verified preview.'
   const type=(response.headers.get('content-type')??'').split(';')[0]!.trim().toLowerCase()
   if(!['text/javascript','application/javascript','text/ecmascript','application/ecmascript'].includes(type))return 'Worker asset has an invalid JavaScript content type. Use the verified preview server.'
   return 'Worker asset is reachable with a JavaScript content type, but execution failed. Check browser Console and Network for the worker error; restart the verified preview and retry.'
 }catch{return 'Worker asset could not be checked. Verify the preview server is still running and the browser can reach its static assets.'}
}
async function prepareImage(blob:Blob,first:boolean,options:ImageOptions={}){
 if(imageBusy.value)return
 if(first)clearImage()
 else clearRecognition()
 const ticket=++generation;imageBusy.value=true;imageError.value='';imageWorkerDiagnostic.value=''
 let worker:ImageWorker|null=null
 try{
   const abort=new AbortController();activeAbort=abort
   worker=createImageWorker(imageWorkerUrl,{concurrency:1,timeoutMs:15000});activeWorker=worker
   const result=await worker.transform(blob,{...limits,...options},{signal:abort.signal})
   if(ticket!==generation)return
   const originalHash=first?await sha256(blob):sourceDigest.value
   const processedHash=await sha256(result.blob)
   if(ticket!==generation)return
   if(first){imageSource=result.blob;sourceDigest.value=originalHash;imageWidth.value=result.width;imageHeight.value=result.height;cropWidth.value=result.width;cropHeight.value=result.height}
   showImage(result);previewDigest.value=processedHash
 }catch(e){
   if(ticket===generation){
     imageError.value=e instanceof Error?e.message:'IMAGE_PROCESS_FAILED'
     if(/WORKER_ERROR|START_FAILED|INVALID_URL/.test(imageError.value)){
       const diagnostic=await diagnoseImageWorker()
       if(ticket===generation)imageWorkerDiagnostic.value=diagnostic
     }
   }
 }finally{
   worker?.close()
   if(ticket===generation){activeWorker=null;activeAbort=null;imageBusy.value=false}
 }
}
function selectImage(event:Event){
 const input=event.target as HTMLInputElement
 const file=input.files?.[0];input.value=''
 if(file&&!imageBusy.value)void prepareImage(file,true)
}
async function adviseDeskew(){
 if(!imageSource||deskewBusy.value||imageBusy.value||ocrBusy.value||mappingBusy.value)return
 if(rotation.value!==0||cropX.value!==0||cropY.value!==0||cropWidth.value!==imageWidth.value||cropHeight.value!==imageHeight.value){deskewAdvice.value='Reset to the full unrotated source before estimating deskew.';return}
 const blob=imageSource,ticket=generation;deskewBusy.value=true;deskewAdvice.value=''
 let bitmap:ImageBitmap|undefined,canvas:HTMLCanvasElement|undefined
 try{
   bitmap=await createImageBitmap(blob)
   if(ticket!==generation||blob!==imageSource)return
   if(bitmap.width*bitmap.height>limits.maxPixels||bitmap.width>limits.maxSide||bitmap.height>limits.maxSide)throw Error('GRID_DESKEW_PIXELS')
   canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height
   const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('GRID_DESKEW_CANVAS')
   ctx.drawImage(bitmap,0,0);const result=suggestGridDeskew(ctx.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height)
   if(ticket!==generation||blob!==imageSource)return
   if(rotation.value!==0||cropX.value!==0||cropY.value!==0||cropWidth.value!==imageWidth.value||cropHeight.value!==imageHeight.value){deskewAdvice.value='Preparation options changed; reset and try again.';return}
   if(!result){deskewAdvice.value='No confident ruling angle. Leave the image unchanged or adjust manually.';return}
   deskew.value=result.correctionDegrees
   deskewAdvice.value='Suggested correction: '+result.correctionDegrees+'° from '+result.lineGroups+' thin ruling groups. Review the angle and choose Apply image preparation; source and preview are unchanged.'
 }catch{if(ticket===generation)deskewAdvice.value='Ruling estimate unavailable; adjust manually.'}
 finally{bitmap?.close();if(canvas)canvas.width=canvas.height=0;deskewBusy.value=false}
}
function applyImage(){
 if(!imageSource||ocrBusy.value||mappingBusy.value||deskewBusy.value)return
 deskewAdvice.value=''
 void prepareImage(imageSource,false,{crop:{x:cropX.value,y:cropY.value,width:cropWidth.value,height:cropHeight.value},rotation:rotation.value,deskew:deskew.value,contrast:contrast.value,threshold:threshold.value,grayscale:grayscale.value})
}
function resetImagePreparation(){
 if(!imageSource||imageBusy.value||ocrBusy.value||mappingBusy.value)return
 cropX.value=0;cropY.value=0;cropWidth.value=imageWidth.value;cropHeight.value=imageHeight.value
 rotation.value=0;deskew.value=0;contrast.value=100;threshold.value=0;grayscale.value=false
 applyImage()
}
// Recognition is a separate, unposted draft. No model cache or document upload.
const ocrLanguage=ref<'eng'|'asm'|'both'|'asm-first'>('both'),ocrBusy=ref(false),ocrError=ref(''),ocrStatus=ref(''),ocrText=ref(''),ocrReviewed=ref(false),ocrSource=ref('')
const ocrGeometry=ref(''),geometryError=ref(''),geometryInfo=ref('')
const retryRow=ref(1),retryField=ref<'date'|'reference'>('date')
const tableLayout=shallowRef<ReturnType<typeof extractConfiguredTable>|null>(null)
let layoutDraft=''
const fieldGrid=computed(()=>{
 const layout=tableLayout.value
 if(!layout||ocrSource.value!==previewDigest.value)return null
 const rows=ocrText.value.split('\n').map(row=>row.split('\t'))
 if(rows.length!==layout.rows+1||rows[0]?.join('\t')!==layout.text.split('\n')[0]||rows.some(row=>row.length!==config.ocrMapping.tableColumns.length))return null
 return rows.slice(1)
})
const gridFieldLabels={date:'Date',kind:'Transaction type',amount:'Amount',party:'Member / SHG ID',reference:'Receipt / voucher',meetingDate:'Meeting date',ledgerFolio:'Ledger folio'}
function editGridCell(row:number,column:number,event:Event){
 const rows=fieldGrid.value,layout=tableLayout.value
 if(!rows||!layout||ocrBusy.value||imageBusy.value||mappingBusy.value||!rows[row]||column<0||column>=config.ocrMapping.tableColumns.length)return
 const input=event.target as HTMLInputElement,value=input.value
 if(value.length>120||/[\u0000-\u001f\u007f]/.test(value)){input.value=rows[row]![column]??'';return}
 const next=rows.map(cells=>[...cells])
 next[row]![column]=value
 const text=[layout.text.split('\n')[0]!,...next.map(cells=>cells.join('\t'))].join('\n')
 if(text.length>40000){input.value=rows[row]![column]??'';return}
 ocrText.value=text // existing synchronous watchers revoke review and pending postings
}
async function recognizeIntoFields(){
 if(ocrBusy.value||imageBusy.value||mappingBusy.value||!previewDigest.value)return
 const digest=previewDigest.value,original=sourceDigest.value
 await recognizeImage()
 if(ocrBusy.value||imageBusy.value||ocrError.value||digest!==previewDigest.value||original!==sourceDigest.value||ocrSource.value!==digest)return
 if(!ocrGeometry.value){geometryError.value='OCR_GEOMETRY_UNAVAILABLE';return}
 extractImageTable()
}
const retryRaw=ref('')
const rawOcr=ref<string|null>(null),qualityReference=ref(''),qualityResult=shallowRef<ReturnType<typeof measureOcrQuality>|null>(null),qualityError=ref('')
watch(qualityReference,()=>{qualityResult.value=null;qualityError.value=''},{flush:'sync'})
function evaluateRawOcr(){
 qualityResult.value=null;qualityError.value=''
 if(rawOcr.value===null||ocrBusy.value||imageBusy.value)return
 try{qualityResult.value=measureOcrQuality(qualityReference.value,rawOcr.value)}catch(e){qualityError.value=e instanceof Error?e.message:'OCR_QUALITY_FAILED'}
}
type CellRetry={row:number;column:number;field:'date'|'reference';draft:string;rectangle:import('../src/config').CellRegion}
let ocrGeneration=0,ocrWorker:Awaited<ReturnType<typeof import('tesseract.js')['createWorker']>>|null=null
let ocrCancel:(()=>void)|null=null
const mappedEvidence=shallowRef<SourceEvidence|null>(null),mappingError=ref(''),mappingBusy=ref(false)
const batch=shallowRef<readonly Input[]>([]),batchVerified=ref(false),batchError=ref('')
const batchDuplicateReviewed=ref(false),batchDuplicates=computed(()=>possibleDuplicates(project.value,batch.value))
watch([batch,project],()=>{batchDuplicateReviewed.value=false},{flush:'sync'})
const exportType=ref<'basic-receipt'|'basic-payment'|'receipt'|'payment'|'monthly'|'trial'|'parties'|'income'|'position'|'as-of'|'movement'|'journal'|'ledger'|'subsidiary'|'reconciliation'|'bank-timing'>('receipt'),exportError=ref('')
let mappingGeneration=0
function invalidateMapping(){mappingGeneration++;mappedEvidence.value=null;mappingError.value='';verified.value=false;duplicateReviewed.value=false;batch.value=[];batchVerified.value=false;batchDuplicateReviewed.value=false;batchError.value=''}
watch([kind,amount,date,party,reference,meetingDate,ledgerFolio,project],invalidateMapping,{flush:'sync'})
watch([ocrLanguage,ocrText,ocrReviewed],invalidateMapping,{flush:'sync'})
watch([ocrLanguage,ocrText],()=>{ocrReviewed.value=false},{flush:'sync'})
watch(ocrLanguage,()=>clearRecognition(),{flush:'sync'})
function clearRecognition(){
 asrlmDraft.value=[];asrlmDraftError.value='';asrlmDraftResult.value=null;asrlmSourceReviewed.value=false;asrlmUnplaced.value=[]
 invalidateMapping();
 ocrGeneration++;ocrCancel?.();ocrCancel=null
 if(ocrWorker)void ocrWorker.terminate().catch(()=>{})
 ocrText.value='';ocrSource.value='';ocrReviewed.value=false;ocrError.value='';ocrStatus.value='';ocrGeometry.value='';geometryError.value='';geometryInfo.value='';tableLayout.value=null;layoutDraft='';retryRaw.value='';rawOcr.value=null;qualityReference.value='';qualityResult.value=null;qualityError.value=''
}
async function recognizeImage(retry?:CellRetry,asrlmMode=false,asrlmInput?:{blob:Blob;digest:string},asrlmDraftItem?:UploadDraft){
 if(ocrBusy.value||imageBusy.value||!preparedBlob||!previewDigest.value)return
 if(retry){ocrReviewed.value=false;invalidateMapping();ocrError.value='';retryRaw.value=''}else clearRecognition()
 const ticket=++ocrGeneration,blob=asrlmInput?.blob??preparedBlob,digest=asrlmInput?.digest??previewDigest.value
 const lang=retry?(retry.field==='date'?'asm':'eng'):ocrLanguage.value
 ocrBusy.value=true;ocrStatus.value='Loading local OCR assets'
 let worker:typeof ocrWorker=null, timer:ReturnType<typeof setTimeout>|undefined
 let initializing=false,expired=false
 try{
   const {createWorker,PSM}=await import('tesseract.js')
   if(ticket!==ocrGeneration)return
   const base=new URL('/ocr/',window.location.origin).href
   const deadline=new Promise<never>((_,reject)=>{
     ocrCancel=()=>reject(Error('OCR_CANCELLED'))
     timer=setTimeout(()=>{expired=true;reject(Error('OCR_TIMEOUT'))},60000)
   })
   initializing=true
   const pending=createWorker(lang==='both'?['eng','asm']:lang==='asm-first'?['asm','eng']:lang,1,{
     workerPath:base+'worker.min.js',corePath:base,langPath:base.slice(0,-1),
     workerBlobURL:false,cacheMethod:'none',gzip:true,
     logger:()=>{},errorHandler:()=>{}
   }).then(async w=>{
     initializing=false
     if(ticket!==ocrGeneration||expired){await w.terminate();throw Error('OCR_CANCELLED')}
     worker=w;ocrWorker=w;return w
   },e=>{initializing=false;throw e})
   const ready=await Promise.race([pending,deadline])
   ocrStatus.value='Recognizing text locally'
   if(retry)await Promise.race([ready.setParameters({tessedit_pageseg_mode:PSM.SINGLE_LINE,...(retry.field==='date'?{tessedit_char_whitelist:'0123456789০১২৩৪৫৬৭৮৯-'}:{})}),deadline])
   if(asrlmMode&&!retry)await Promise.race([ready.setParameters({tessedit_pageseg_mode:PSM.SPARSE_TEXT}),deadline])
   const result=await Promise.race([ready.recognize(blob,retry?{rectangle:retry.rectangle}:{},{text:true,tsv:!retry}),deadline])
   if(ticket!==ocrGeneration||expired)return
   if(typeof result.data.text!=='string'||result.data.text.length>100000)throw Error('OCR_RESULT_LIMIT')
   if(retry){
     if(ocrText.value!==retry.draft||ocrSource.value!==digest)throw Error('OCR_RETRY_STALE')
     const value=result.data.text.normalize('NFC').trim()
     if(!value||value.length>120||/[\u0000-\u001f\u007f]/.test(value))throw Error('OCR_RETRY_INVALID')
     const rows=retry.draft.split('\n').map(row=>row.split('\t'))
     retryRaw.value=value
     let candidate=value
     if(retry.field==='date'){try{candidate=formatIsoDateCandidate(value)}catch{/* keep invalid raw text for review; mapping rejects it */}}
     rows[retry.row]![retry.column]=candidate
     ocrText.value=rows.map(row=>row.join('\t')).join('\n');layoutDraft=ocrText.value
     ocrStatus.value='Cell recognition complete — review the changed value'
     return
   }
   ocrGeometry.value=typeof result.data.tsv==='string'&&result.data.tsv.length<=1000000?result.data.tsv:''
   rawOcr.value=result.data.text;ocrText.value=result.data.text;ocrSource.value=digest
   ocrStatus.value='Recognition complete — verify against the image'
   // Keep the completed page OCR intact, even if an optional cell pass fails.
   // Reuse the same local worker and the same 60-second recognition deadline.
   if(asrlmDraftItem&&asrlmMode&&!retry&&ocrGeometry.value){
     const item=asrlmDraftItem,epoch=uploadEpoch
     item.numericCandidates=[];item.numericStatus='';item.textCandidates=[];item.textStatus=''
     let projection:ReturnType<typeof projectAsrlmFullPage>|undefined
     try{
       projection=projectAsrlmFullPage(asrlm,ocrGeometry.value,previewWidth.value,previewHeight.value)
       if(projection.side){
         const targets=asrlmNumericTargets(asrlm,projection.side,projection.rows,previewWidth.value,previewHeight.value)
         if(targets.length){
           ocrStatus.value='Re-reading malformed numerical fields locally'
           await Promise.race([ready.setParameters({tessedit_pageseg_mode:PSM.SINGLE_LINE,tessedit_char_whitelist:'0123456789০১২৩৪৫৬৭৮৯/.,'}),deadline])
           for(const target of targets){
             if(ticket!==ocrGeneration||epoch!==uploadEpoch||expired)break
             item.numericAttempts++
             const cell=await Promise.race([ready.recognize(blob,{rectangle:target.rectangle},{text:true}),deadline])
             if(ticket!==ocrGeneration||epoch!==uploadEpoch||expired)break
             const candidate=asrlmNumericCandidate(asrlm,target,cell.data.text)
             if(candidate)item.numericCandidates.push(candidate)
           }
           if(ticket===ocrGeneration&&epoch===uploadEpoch)item.numericStatus='Targeted numeric reread complete. Compare any alternatives with the source.'
         }
       }
     }catch{
       if(ticket===ocrGeneration&&epoch===uploadEpoch)item.numericStatus='Targeted numeric reread stopped; original page transcription retained.'
     }
     // Same worker, same deadline. Clear the numeric whitelist before text
     // recognition. Existing mixed Assamese/English models remain in use.
     if(ticket===ocrGeneration&&epoch===uploadEpoch&&!expired){
       try{
         if(projection?.side){
           const targets=asrlmTextTargets(asrlm,projection.side,projection.rows,previewWidth.value,previewHeight.value)
           if(targets.length){
             ocrStatus.value='Re-reading suspicious particulars locally'
             await Promise.race([ready.setParameters({tessedit_pageseg_mode:PSM.SINGLE_LINE,tessedit_char_whitelist:''}),deadline])
             for(const target of targets){
               if(ticket!==ocrGeneration||epoch!==uploadEpoch||expired)break
               item.textAttempts++
               const cell=await Promise.race([ready.recognize(blob,{rectangle:target.rectangle},{text:true}),deadline])
               if(ticket!==ocrGeneration||epoch!==uploadEpoch||expired)break
               const candidate=asrlmTextCandidate(asrlm,projection.side,target,cell.data.text)
               if(candidate)item.textCandidates.push(candidate)
             }
             if(ticket===ocrGeneration&&epoch===uploadEpoch)item.textStatus='Particulars reread complete. Compare any alternatives with the source.'
           }
         }
       }catch{
         if(ticket===ocrGeneration&&epoch===uploadEpoch)item.textStatus='Particulars reread stopped; original page transcription retained.'
       }
     }
     if(ticket===ocrGeneration&&epoch===uploadEpoch)ocrStatus.value='Recognition complete — verify against the image'
   }
 }catch(e){
   if(ticket===ocrGeneration){ocrError.value=e instanceof Error&&['OCR_TIMEOUT','OCR_RESULT_LIMIT','OCR_RETRY_STALE','OCR_RETRY_INVALID'].includes(e.message)?e.message:'OCR_PROCESS_FAILED';ocrStatus.value=''}
 }finally{
   if(timer!==undefined)clearTimeout(timer)
   // createWorker has no public handle until initialization resolves. Late
   // handles terminate in the continuation; require reload if initialization hung.
   if(worker)await (worker as NonNullable<typeof ocrWorker>).terminate().catch(()=>{})
   ocrWorker=null;ocrCancel=null
   if(initializing){ocrStatus.value='OCR initialization did not settle. Reload to retry.'}
   else ocrBusy.value=false
 }
}
async function mapReviewedDraft(){
 if(mappingBusy.value||ocrBusy.value||imageBusy.value||!ocrReviewed.value||!sourceDigest.value||!ocrSource.value||ocrSource.value!==previewDigest.value||closed.value)return
 invalidateMapping()
 const ticket=mappingGeneration,text=ocrText.value,original=sourceDigest.value,preview=ocrSource.value
 mappingBusy.value=true
 try{
   const fields=mapOcrDraft(config,text,profile.value)
   parseRupees(fields.amount)
   if(fields.date<project.value.start||fields.date>project.value.end||fields.date<(project.value.entries.at(-1)?.date??project.value.start)||(fields.meetingDate&&fields.meetingDate>project.value.end))throw Error('INVALID_DATE')
   const draftHash=await sha256(new Blob([text],{type:'text/plain'}))
   if(ticket!==mappingGeneration||!ocrReviewed.value||closed.value)return
   date.value=fields.date;kind.value=fields.kind;amount.value=fields.amount;party.value=fields.party??'';reference.value=fields.reference
   meetingDate.value=fields.meetingDate??'';ledgerFolio.value=fields.ledgerFolio??''
   mappedEvidence.value=Object.freeze({originalSha256:original,previewSha256:preview,draftSha256:draftHash})
   verified.value=false
 }catch(e){if(ticket===mappingGeneration)mappingError.value=e instanceof Error?e.message:'OCR_MAPPING_FAILED'}
 finally{mappingBusy.value=false}
}
function extractImageTable(){
 geometryError.value='';geometryInfo.value=''
 if(!ocrGeometry.value||ocrBusy.value||imageBusy.value||ocrSource.value!==previewDigest.value)return
 try{
   const extracted=extractConfiguredTable(config,ocrGeometry.value,previewWidth.value,previewHeight.value)
   ocrReviewed.value=false;invalidateMapping();ocrText.value=extracted.text;tableLayout.value=extracted;layoutDraft=extracted.text;retryRow.value=1;retryRaw.value=''
   geometryInfo.value='Extracted '+extracted.rows+' candidate rows. Minimum OCR word confidence: '+extracted.minimumConfidence.toFixed(1)+' (not an accuracy guarantee). Review every cell.'
 }catch(e){geometryError.value=e instanceof Error?e.message:'OCR_GEOMETRY_FAILED'}
}
async function retryTableCell(){
 if(ocrBusy.value||imageBusy.value||mappingBusy.value||!tableLayout.value||ocrSource.value!==previewDigest.value)return
 geometryError.value=''
 try{
   const layout=tableLayout.value,rows=ocrText.value.split('\n').map(row=>row.split('\t')),header=layout.text.split('\n')[0]
   if(ocrText.value!==layoutDraft||rows.length!==layout.rows+1||rows[0]?.join('\t')!==header||rows.some(r=>r.length!==config.ocrMapping.tableColumns.length))throw Error('OCR_RETRY_LAYOUT')
   const column=config.ocrMapping.tableColumns.findIndex(c=>c.id===retryField.value)
   const rectangle=layout.regions[retryRow.value-1]?.[column]
   if(!Number.isInteger(retryRow.value)||!rectangle)throw Error('OCR_RETRY_LAYOUT')
   await recognizeImage({row:retryRow.value,column,field:retryField.value,draft:ocrText.value,rectangle})
 }catch(e){geometryError.value=e instanceof Error?e.message:'OCR_RETRY_FAILED'}
}
async function mapReviewedTable(){
 if(mappingBusy.value||ocrBusy.value||imageBusy.value||!ocrReviewed.value||!sourceDigest.value||ocrSource.value!==previewDigest.value||closed.value)return
 invalidateMapping()
 const ticket=mappingGeneration,base=project.value,original=sourceDigest.value,preview=ocrSource.value
 mappingBusy.value=true
 try{
   const fields=mapOcrTable(config,ocrText.value,base.profile)
   const inputs:Input[]=[]
   for(const row of fields){
     const a=parseRupees(row.amount)
     const hash=await sha256(new Blob([JSON.stringify({...row,amount:a})],{type:'application/json'}))
     if(ticket!==mappingGeneration)return
     inputs.push(Object.freeze({id:nextEntryId(inputs.length),date:row.date,kind:row.kind,amount:a,reference:row.reference,...(row.party?{party:row.party}:{}),...(row.meetingDate?{meetingDate:row.meetingDate}:{}),...(row.ledgerFolio?{ledgerFolio:row.ledgerFolio}:{}),verified:true,source:Object.freeze({originalSha256:original,previewSha256:preview,draftSha256:hash})}))
   }
   // Dry run only. A second explicit review is required to commit the whole batch.
   postBatch(base,inputs,true)
   if(ticket===mappingGeneration&&base===project.value&&ocrReviewed.value)batch.value=Object.freeze(inputs)
 }catch(e){if(ticket===mappingGeneration)batchError.value=e instanceof Error?e.message:'OCR_TABLE_FAILED'}
 finally{mappingBusy.value=false}
}
function submitBatch(){
 try{
   if(batchDuplicates.value.length&&!batchDuplicateReviewed.value)throw Error('DUPLICATE_REVIEW_REQUIRED')
   const next=postBatch(project.value,batch.value,batchVerified.value)
   project.value=next
   error.value='';verified.value=false
 }catch(e){batchVerified.value=false;batchError.value=e instanceof Error?e.message:'BATCH_FAILED'}
}
function reportExportData(){
   const p=project.value,r=views.value.annual,book=views.value.register,type=exportType.value
   let rows:CsvCell[][]
   if(type==='basic-receipt'||type==='basic-payment'){
     rows=basicCashBookExport(type==='basic-receipt'?'receipt':'payment')
   }else if(type==='receipt'||type==='payment'){
     const fields=config.register.columns
     rows=[fields.map(c=>c.id==='reference'?config.register.sides[type].reference[language.value]:c[language.value]),
       ...book[type].map(row=>fields.map(c=>c.id==='cash'||c.id==='bank'||c.id==='total'?row[c.id]:registerCell(row,c.id))),
       fields.map(c=>c.id==='cash'||c.id==='bank'||c.id==='total'?book.totals[type][c.id]:c.id==='particulars'?'Total':'')]
   }else if(type==='monthly'){
     rows=[['Month','Cash opening','Cash receipts','Cash payments','Cash closing','Bank opening','Bank receipts','Bank payments','Bank closing','Records'],
       ...r.months.map(m=>[m.month,m.openingCash,m.cashReceipts,m.cashPayments,m.closingCash,m.openingBank,m.bankReceipts,m.bankPayments,m.closingBank,String(m.entries)])]
   }else if(type==='bank-timing'){
     const x=timingResult.value
     if(!x||!timingReviewed.value)throw Error('BANK_TIMING_REVIEW_REQUIRED')
     rows=[['As-of date','Statement evidence','Item','Entry ID','Posting date','Voucher','Item evidence','INR','Original posting INR'],
       [x.asOf,timingReference.value,'Statement balance','','','','',x.statement,''],
       [x.asOf,timingReference.value,'Book balance','','','','',x.book,''],
       [x.asOf,timingReference.value,'Raw difference','','','','',x.rawDifference,''],
       ...x.deposits.map(e=>[x.asOf,timingReference.value,e.kind==='deposit'?'Deposit in transit':'Outstanding bank receipt',e.entryId,e.date,e.reference,e.evidence,e.amount,e.postedAmount]),
       ...x.payments.map(e=>[x.asOf,timingReference.value,'Outstanding payment',e.entryId,e.date,e.reference,e.evidence,e.amount,e.postedAmount]),
       [x.asOf,timingReference.value,'Total deposits in transit','','','','',x.depositsInTransit,''],
       [x.asOf,timingReference.value,'Total outstanding payments','','','','',x.outstandingPayments,''],
       [x.asOf,timingReference.value,'Adjusted statement balance','','','','',x.adjustedStatement,''],
       [x.asOf,timingReference.value,x.matched?'Remaining difference — matched':'Remaining difference — mismatch','','','','',x.difference,'']]
   }else if(type==='reconciliation'){
     const x=interimResult.value
     if(!x||!interimReviewed.value)throw Error('RECONCILIATION_REVIEW_REQUIRED')
     rows=[['As-of date','Evidence reference','Account','Book balance INR','Observed balance INR','Difference INR','Result','Posted records'],
       [x.asOf,interimEvidence.value,'Cash',x.cashExpected,x.cashObserved,x.cashDifference,x.cashDifference===0?'Matched':'Mismatch',String(x.entries)],
       [x.asOf,interimEvidence.value,'Bank',x.bankExpected,x.bankObserved,x.bankDifference,x.bankDifference===0?'Matched':'Mismatch',String(x.entries)]]
   }else if(type==='trial'){
     rows=[['Account','Debit INR','Credit INR'],...r.trialBalance.map(x=>[accountName(x.account),x.debit,x.credit]),['Total',r.debit,r.credit]]
   }else if(type==='movement'){
     const x=movement.value
     if(!x)throw Error('INVALID_REPORT_PERIOD')
     rows=[['From','Through','Section','Account / metric','Opening signed INR','Closing signed INR','Net movement INR'],
       [x.from,x.to,'Scope','Posted records: '+String(x.entries),'','',''],
       ...x.rows.map(a=>[x.from,x.to,'Account movement',accountName(a.account),a.opening,a.closing,a.movement]),
       [x.from,x.to,'Period results','Net income','','',x.income],
       [x.from,x.to,'Period results','Net expense','','',x.expense],
       [x.from,x.to,'Period results','Surplus / deficit','','',x.surplus]]
   }else if(type==='as-of'){
     const x=statement.value
     if(!x)throw Error('INVALID_REPORT_DATE')
     rows=[['As-of date','Section','Account / metric','Debit INR','Credit INR','Value INR'],
       [x.asOf,'Scope','Posted records: '+String(x.entries),'','',''],
       ...x.trialBalance.map(a=>[x.asOf,'Trial balance',accountName(a.account),a.debit,a.credit,'']),
       [x.asOf,'Trial balance','Total',x.debit,x.credit,''],
       [x.asOf,'Income and expenditure','Income','','',x.incomeExpenditure.income],
       [x.asOf,'Income and expenditure','Expense','','',x.incomeExpenditure.expense],
       [x.asOf,'Income and expenditure','Surplus / deficit','','',x.incomeExpenditure.surplus],
       ...Object.entries(x.position).map(([key,value])=>[x.asOf,'Financial position',key,'','',value] as CsvCell[])]
   }else if(type==='journal'){
     rows=[['Date','Entry ID','Line','Type','Voucher','Transaction party','Account','Account party','Debit INR','Credit INR','Reversal of','Correction reason'],
       ...journal.value.map(x=>[x.date,x.entryId,String(x.lineNumber),kindName(x.kind),x.reference,x.transactionParty,accountName(x.account),x.accountParty,x.debit,x.credit,x.reversalOf,x.reason])]
   }else if(type==='ledger'||type==='subsidiary'){
     const l=type==='ledger'?ledger.value:subsidiary.value
     if(!l)throw Error('SELECT_LEDGER_PARTY')
     const heading=accountName(l.account)+(type==='subsidiary'?' — '+subsidiaryParty.value:'')
     rows=[['Account','Date','Entry ID','Reference','Transaction party','Reversal of','Debit INR','Credit INR','Balance debit INR','Balance credit INR'],
       [heading,p.start,'','Opening balance','','',0,0,debitBalance(l.opening),creditBalance(l.opening)],
       ...l.rows.map(x=>[heading,x.date,x.entryId,x.reference,x.party,x.reversalOf,x.debit,x.credit,debitBalance(x.balance),creditBalance(x.balance)]),
       [heading,p.end,'','Period movement and closing balance','','',l.debits,l.credits,debitBalance(l.closing),creditBalance(l.closing)]]
   }else if(type==='parties'){
     rows=[['Party','Loan INR','Savings INR'],...r.partyBalances.map(x=>[x.party,x.loan,x.savings])]
   }else if(type==='income'){
     rows=[['Account','INR'],['Income',r.incomeExpenditure.income],['Expense',r.incomeExpenditure.expense],['Surplus / deficit',r.incomeExpenditure.surplus]]
   }else{
     rows=[['Account','INR'],...Object.entries(r.position).map(([key,value])=>[key,value] as CsvCell[])]
   }
   // Label every file as provisional and potentially incomplete; do not include raw source text.
   const note=['TRAINING — posted records only; completeness not established; '+p.profile+' '+(type==='movement'?movementFrom.value:p.start)+' to '+(type==='movement'?movementTo.value:type==='as-of'?statementDate.value:p.end),...Array.from({length:rows[0]!.length-1},()=>'')]
   return {rows:[note,...rows],filename:'training-'+p.profile+'-'+p.start+'-'+type+(type==='movement'?'-'+movementFrom.value+'-'+movementTo.value:type==='as-of'?'-'+statementDate.value:type==='ledger'?'-'+ledger.value.account:type==='subsidiary'?'-'+subsidiaryAccount.value+'-'+subsidiaryParty.value:''),type}
}
function downloadReport(blob:Blob,filename:string){
 const url=URL.createObjectURL(blob)
 const link=document.createElement('a');link.href=url;link.download=filename
 document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
function exportCsv(){
 exportError.value=''
 try{
   const data=reportExportData()
   downloadReport(new Blob([csvReport(data.rows)],{type:'text/csv;charset=utf-8'}),data.filename+'.csv')
 }catch(e){exportError.value=e instanceof Error?e.message:'EXPORT_FAILED'}
}
const backupDraft=shallowRef<ReturnType<typeof restoreBackup>|null>(null),backupReviewed=ref(false),backupError=ref(''),backupBusy=ref(false),backupStatus=ref('')
const yearEndPackage=shallowRef<ReturnType<typeof restoreYearEndPackage>|null>(null)
let backupGeneration=0
function clearBackupDraft(){backupGeneration++;yearEndPackage.value=null;backupDraft.value=null;backupReviewed.value=false;backupError.value='';backupStatus.value=''}
watch(project,clearBackupDraft,{flush:'sync'})
function downloadBackup(){
 backupError.value=''
 try{
   const data=serializeBackup(project.value)
   const url=URL.createObjectURL(new Blob([data],{type:'application/json'}))
   const link=document.createElement('a');link.href=url;link.download='training-'+project.value.profile+'-'+project.value.start+'-backup.json'
   document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)
 }catch(e){backupError.value=e instanceof Error?e.message:'BACKUP_FAILED'}
}
async function selectBackup(event:Event){
 const input=event.target as HTMLInputElement,file=input.files?.[0];input.value=''
 if(!file||backupBusy.value)return
 clearBackupDraft()
 const ticket=backupGeneration
 backupBusy.value=true
 try{
   if(file.size>2*1024*1024)throw Error('BACKUP_LIMIT')
   const decoded=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())
   if(ticket!==backupGeneration)return
   const restored=restoreBackup(decoded)
   if(ticket===backupGeneration)backupDraft.value=restored
 }catch(e){if(ticket===backupGeneration)backupError.value=e instanceof Error?e.message:'BACKUP_FAILED'}
 finally{backupBusy.value=false}
}
async function selectYearEndPackage(event:Event){
 const input=event.target as HTMLInputElement,file=input.files?.[0];input.value=''
 if(!file||backupBusy.value)return
 clearBackupDraft()
 const ticket=backupGeneration
 backupBusy.value=true
 try{
   if(file.size>YEAR_END_PACKAGE_BYTES)throw Error('YEAR_END_PACKAGE_LIMIT')
   const decoded=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())
   if(ticket!==backupGeneration)return
   const restored=restoreYearEndPackage(decoded)
   if(ticket===backupGeneration)yearEndPackage.value=restored
 }catch(e){if(ticket===backupGeneration)backupError.value=e instanceof Error?e.message:'BACKUP_FAILED'}
 finally{backupBusy.value=false}
}
function chooseYearEndProject(which:'closed'|'opening'){
 if(!yearEndPackage.value||backupBusy.value)return
 backupReviewed.value=false;backupError.value='';backupDraft.value=yearEndPackage.value[which]
}
function applyBackup(){
 if(!backupDraft.value||!backupReviewed.value||backupBusy.value)return
 const restored=backupDraft.value
 clearImage()
 project.value=restored;profile.value=restored.profile
 year.value=restored.start.slice(0,4);openingCash.value=String(restored.opening.cash/100);openingBank.value=String(restored.opening.bank/100);openingFund.value=String(restored.opening.fund/100)
 const parties=[...new Set([...Object.keys(restored.opening.loans),...Object.keys(restored.opening.savings)])].sort()
 openingRows.value=parties.map(p=>({key:nextOpeningKey++,party:p,loan:Object.hasOwn(restored.opening.loans,p)?String(restored.opening.loans[p]!/100):'',savings:Object.hasOwn(restored.opening.savings,p)?String(restored.opening.savings[p]!/100):''}))
 date.value=restored.entries.at(-1)?.date??restored.start;reversalDate.value=date.value
 kind.value='savings';party.value=restored.profile==='SHG'?'M01':'SHG01';amount.value='';reference.value='';meetingDate.value='';ledgerFolio.value='';verified.value=false;openingVerified.value=false
 reversalTarget.value='';reversalReference.value='';reversalReason.value='';replaceAfterReversal.value=false;replacementAmount.value='';replacementReference.value='';reversalError.value='';countCash.value='';countBank.value='';closingEvidence.value='';closingError.value='';error.value='';setupError.value=''
 backupStatus.value='Backup restored locally. Review the reports; original source verification is not independently established.'
}
// Explicit single-slot storage. No database access on mount or posting.
const storageConsent=ref(false),storageReady=ref(false),storageBusy=ref(false),storageReviewed=ref(false),storageError=ref(''),storageStatus=ref('')
const savedProject=shallowRef<ReturnType<typeof restoreBackup>|null>(null)
let expectedStorageJson:string|null=null
let storageGeneration=0,storageHandle:BrowserStorage|null=null
function forgetStorageView(){
 storageGeneration++;storageHandle?.close();storageHandle=null;storageReady.value=false;savedProject.value=null;expectedStorageJson=null;storageReviewed.value=false;storageError.value='';storageStatus.value=''
}
watch(storageConsent,()=>{forgetStorageView();clearBackupDraft()},{flush:'sync'})
watch(project,()=>{storageReviewed.value=false;storageStatus.value=''},{flush:'sync'})
onBeforeUnmount(forgetStorageView)
async function withStorage(action:'inspect'|'save'|'delete'){
 if(!storageConsent.value||storageBusy.value)return
 if(action!=='inspect'&&(!storageReady.value||!storageReviewed.value))return
 if(action==='delete'&&expectedStorageJson===null)return
 storageBusy.value=true;storageError.value='';storageStatus.value=''
 const ticket=++storageGeneration,expected=expectedStorageJson,snapshot=project.value
 storageReviewed.value=false
 let db:BrowserStorage|null=null
 try{
   db=await openBrowserStorage('accounting-platform')
   if(ticket!==storageGeneration||!storageConsent.value)return
   storageHandle=db
   if(action==='inspect'){
     const record=await db.get('current-project',1)
     const candidate=record?restoreBackup(record.json):null
     if(ticket!==storageGeneration)return
     expectedStorageJson=record?.json??null;savedProject.value=candidate;storageReady.value=true
     storageStatus.value=record?'Saved snapshot inspected.':'No saved project on this browser.'
   }else if(action==='save'){
     const text=serializeBackup(snapshot)
     await db.put('current-project',1,text,expected)
     if(ticket!==storageGeneration)return
     expectedStorageJson=text;savedProject.value=snapshot
     storageStatus.value=snapshot===project.value?'Current project saved on this browser.':'Earlier project snapshot saved; current changes are not saved.'
   }else if(expected!==null){
     await db.remove('current-project',expected)
     if(ticket!==storageGeneration)return
     expectedStorageJson=null;savedProject.value=null
     storageStatus.value='Saved project deleted from this browser.'
   }
 }catch(e){
   if(ticket===storageGeneration){
     storageReady.value=false;savedProject.value=null;expectedStorageJson=null
     storageError.value=e instanceof Error?e.message:'LOCAL_STORAGE_FAILED'
   }
 }finally{db?.close();if(storageHandle===db)storageHandle=null;storageBusy.value=false}
}
function previewSavedProject(){
 if(!storageConsent.value||!storageReady.value||!savedProject.value||storageBusy.value||backupBusy.value)return
 clearBackupDraft();backupDraft.value=savedProject.value
}
const offlineConsent=ref(false),offlineBusy=ref(false),offlineError=ref(''),offlineStatus=ref('')
const offlineWorkerPath='/accounting-offline-worker.js',offlineCachePrefix='accounting-static-v1-'
function offlineSupported(){return window.isSecureContext&&'serviceWorker' in navigator&&'caches' in window}
async function workerRegistration(){
 if(!offlineSupported())throw Error('OFFLINE_UNAVAILABLE')
 const reg=await navigator.serviceWorker.getRegistration('/')
 const expected=new URL(offlineWorkerPath,location.origin).href
 if(reg&&[reg.active,reg.waiting,reg.installing].some(w=>w&&w.scriptURL!==expected))throw Error('OFFLINE_FOREIGN_WORKER')
 if(reg&&reg.scope!==location.origin+'/')throw Error('OFFLINE_SCOPE')
 return reg
}
async function offlineReport(reg:ServiceWorkerRegistration){
 const worker=reg.active
 if(!worker||worker.state!=='activated')throw Error('OFFLINE_NOT_ACTIVE')
 const report=await new Promise<{complete:boolean;files:number;bytes:number}>((resolve,reject)=>{
   const channel=new MessageChannel()
   const timer=setTimeout(()=>{channel.port1.close();reject(Error('OFFLINE_STATUS_TIMEOUT'))},10000)
   channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();resolve(e.data)}
   worker.postMessage('ACCOUNTING_OFFLINE_STATUS',[channel.port2])
 })
 if(report.complete!==true||!Number.isSafeInteger(report.files)||report.files<1||!Number.isSafeInteger(report.bytes)||report.bytes<1)throw Error('OFFLINE_CACHE_INCOMPLETE')
 offlineStatus.value='Offline static assets prepared: '+report.files+' files · '+(report.bytes/1048576).toFixed(2)+' MiB of static asset bodies. No financial records cached.'
}
async function manageOffline(action:'install'|'inspect'|'clear'){
 if(!offlineConsent.value||offlineBusy.value)return
 offlineBusy.value=true;offlineStatus.value='';offlineError.value=''
 try{
   const existing=await workerRegistration()
   if(action==='clear'){
     if(existing)await existing.unregister()
     for(const name of await caches.keys())if(name.startsWith(offlineCachePrefix))await caches.delete(name)
     offlineStatus.value='Accounting offline cache removed. Reload online to release any old worker control.'
   }else if(action==='inspect'){
     if(!existing){offlineStatus.value='No accounting offline worker registered.';return}
     await offlineReport(existing)
   }else{
     const reg=existing??await navigator.serviceWorker.register(offlineWorkerPath,{scope:'/',updateViaCache:'none'})
     if(!reg.active){
       const worker=reg.installing??reg.waiting
       if(!worker)throw Error('OFFLINE_INSTALL_FAILED')
       await new Promise<void>((resolve,reject)=>{
         const finish=()=>{clearTimeout(timer);worker.removeEventListener('statechange',check)}
         const check=()=>{if(worker.state==='activated'){finish();resolve()}else if(worker.state==='redundant'){finish();reject(Error('OFFLINE_INSTALL_FAILED'))}}
         const timer=setTimeout(()=>{finish();reject(Error('OFFLINE_INSTALL_TIMEOUT'))},120000)
         worker.addEventListener('statechange',check);check()
       })
     }
     await offlineReport(reg)
     if(reg.waiting||reg.installing)offlineStatus.value+=' An update may be waiting; close other tabs before relying on it.'
   }
 }catch(e){offlineError.value=e instanceof Error?e.message:'OFFLINE_FAILED'}
 finally{offlineBusy.value=false}
}
const nextYearDraft=shallowRef<ReturnType<typeof carryForward>|null>(null),nextYearReviewed=ref(false),nextYearError=ref('')
watch(project,()=>{nextYearDraft.value=null;nextYearReviewed.value=false;nextYearError.value=''},{flush:'sync'})
function previewNextYear(){
 nextYearDraft.value=null;nextYearReviewed.value=false;nextYearError.value=''
 try{nextYearDraft.value=carryForward(project.value)}
 catch(e){nextYearError.value=e instanceof Error?e.message:'CARRY_FORWARD_FAILED'}
}
function exportNextYear(){
 nextYearError.value=''
 if(!nextYearDraft.value||!nextYearReviewed.value)return
 try{
   const next=nextYearDraft.value
   downloadReport(new Blob([serializeBackup(next)],{type:'application/json'}),'training-'+next.profile+'-'+next.start+'-opening.json')
 }catch(e){nextYearError.value=e instanceof Error?e.message:'CARRY_FORWARD_FAILED'}
}
function exportYearEndPackage(){
 nextYearError.value=''
 if(!nextYearDraft.value||!nextYearReviewed.value)return
 try{
   downloadReport(new Blob([serializeYearEndPackage(project.value)],{type:'application/json'}),'training-'+project.value.profile+'-'+project.value.start+'-year-end.json')
 }catch(e){nextYearError.value=e instanceof Error?e.message:'YEAR_END_PACKAGE_FAILED'}
}
function printReports(){window.print()}
onBeforeUnmount(clearImage)

function clearDraft(){year.value=project.value.start.slice(0,4);openingCash.value='0';openingBank.value='0';openingFund.value='0';openingRows.value=[];openingVerified.value=false;setupError.value=''}
function changeProfile(){
  if(locked.value||summary.value.assets!==0){profile.value=project.value.profile;setupError.value='Clear the training project before switching organisation type.';return}
  clearImage();project.value=initial(Number(project.value.start.slice(0,4)));party.value=profile.value==='SHG'?'M01':'SHG01';date.value=project.value.start;clearDraft();error.value=''
}
function addOpeningParty(){if(openingRows.value.length>=OPENING_PARTY_ROW_LIMIT){setupError.value='OPENING_PARTY_LIMIT';return}openingRows.value.push({key:nextOpeningKey++,party:'',loan:'',savings:''})}
function applyOpening(){
  setupError.value=''
  try{
    if(locked.value)throw Error('OPENING_LOCKED')
    if(!openingVerified.value)throw Error('OPENING_REVIEW_REQUIRED')
    if(!/^\d{4}$/.test(year.value))throw Error('INVALID_FINANCIAL_YEAR')
    const p=financialYear(Number(year.value)),maps=openingPartyMaps(profile.value,openingRows.value)
    project.value=createProject(profile.value,project.value.organisationId,p.start,p.end,{cash:parseRupees(openingCash.value,true),bank:parseRupees(openingBank.value,true),fund:parseRupees(openingFund.value,true),...maps})
    date.value=p.start;openingVerified.value=false;verified.value=false;error.value=''
  }catch(e){openingVerified.value=false;setupError.value=e instanceof Error?e.message:'INVALID_OPENING'}
}
function reset(){clearImage();meetingDate.value='';ledgerFolio.value='';project.value=initial(Number(project.value.start.slice(0,4)));date.value=project.value.start;clearDraft();verified.value=false;error.value='';amount.value='';reference.value='';reversalTarget.value='';reversalDate.value=project.value.start;reversalReference.value='';reversalReason.value='';replaceAfterReversal.value=false;replacementAmount.value='';replacementReference.value='';reversalError.value='';countCash.value='';countBank.value='';closingEvidence.value='';closingError.value=''}
function submitReversal(){
 reversalError.value=''
 try{
   const reversal={id:nextEntryId(),date:reversalDate.value,originalId:reversalTarget.value,reference:reversalReference.value,reason:reversalReason.value,verified:reversalVerified.value}
   const next=replaceAfterReversal.value?correctPosting(project.value,reversal,{id:nextEntryId(1),amount:parseRupees(replacementAmount.value),reference:replacementReference.value,verified:reversalVerified.value,duplicateReviewed:replacementDuplicateReviewed.value}):reverse(project.value,reversal)
   project.value=next;date.value=reversalDate.value;reversalTarget.value='';reversalReference.value='';reversalReason.value='';replaceAfterReversal.value=false;replacementAmount.value='';replacementReference.value=''
 }catch(e){reversalVerified.value=false;replacementDuplicateReviewed.value=false;reversalError.value=e instanceof Error?e.message:'INVALID_REVERSAL'}
}
function submitClose(){closingError.value='';try{project.value=closePeriod(project.value,{date:project.value.end,cash:parseRupees(countCash.value,true),bank:parseRupees(countBank.value,true),evidence:closingEvidence.value,verified:closingVerified.value,recordsReviewed:recordsReviewed.value,partiesReviewed:partiesReviewed.value})}catch(e){closingVerified.value=false;recordsReviewed.value=false;partiesReviewed.value=false;closingError.value=e instanceof Error?e.message:'INVALID_CLOSING'}}

function submit(){error.value='';try{if(manualDuplicates.value.length&&!duplicateReviewed.value)throw Error('DUPLICATE_REVIEW_REQUIRED');project.value=post(project.value,{id:nextEntryId(),date:date.value,kind:kind.value,amount:parseRupees(amount.value),...(needsParty.value?{party:party.value}:{}),reference:reference.value,verified:verified.value,...(meetingDate.value?{meetingDate:meetingDate.value}:{}),...(ledgerFolio.value?{ledgerFolio:ledgerFolio.value}:{}),...(mappedEvidence.value?{source:mappedEvidence.value}:{})});amount.value='';reference.value='';meetingDate.value='';ledgerFolio.value='';verified.value=false}catch(e){verified.value=false;error.value=e instanceof Error?e.message:'INVALID_TRANSACTION'}}
const accountName=(id:Account)=>config.labels.accounts[id][language.value]
const kindName=(id:Kind)=>config.labels.kinds[id][language.value]
function registerCell(row:RegisterRow,id:RegisterId):string {
 if(id==='particulars')return row.entry?(row.entry.reversalOf?'Reversal of '+row.entry.reversalOf+': ':'')+kindName(row.entry.kind)+' · '+row.actualDate+(row.entry.party?' · '+row.entry.party:'')+(row.entry.reason?' · '+row.entry.reason:''):row.particulars+' · '+row.actualDate
 if(id==='meetingDate'||id==='ledgerFolio'||id==='reference')return row[id]||'—'
 return money(row[id])
}
function cell(row:ReturnType<typeof balances>['rows'][number],id:FieldId):string {
  if(id==='date')return row.entry.date
  if(id==='particulars')return row.entry.reversalOf?'Reversal of '+row.entry.reversalOf+': '+kindName(row.entry.kind):kindName(row.entry.kind)
  if(id==='party')return row.entry.party??'—'
  if(id==='reference')return row.entry.reference+(row.entry.reason?' — '+row.entry.reason:'')+(row.entry.source?' · OCR source '+row.entry.source.originalSha256.slice(0,12):'')
  return money(row[id])
}
</script>
<template>
  <main :class="{'asrlm-source-print':asrlmPrint,'simple-asrlm':!advancedTools,'bank-draft-print':bankPrint}">
    <header><p>PRODUCT PLATFORM / DEVELOPMENT CANDIDATE</p><h1>Accounting Platform</h1><p>SHG and VO manual bookkeeping — training only. Local image preparation and experimental OCR; no server upload. Unsaved records are discarded on reload. Optional device storage is manual.</p><button type="button" :disabled="uploadBusy||imageBusy||ocrBusy||mappingBusy||imageExportBusy||practiceBusy" @click="togglePractice">{{practiceOpen?'Return to bookkeeping':'Open isolated practice generator'}}</button></header>
    <section v-if="practiceOpen" aria-label="Isolated practice generator" class="practice-workspace">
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
        <label>Practice preview month <select aria-label="Practice preview month" v-model="practiceMonth" :disabled="practiceBusy"><option v-for="m in practiceMonths" :key="m" :value="m">{{m}}</option></select></label>
        <div v-for="p in practicePages" :key="p.side+'-'+p.part" class="bank-register-preview">
          <p><strong>{{PRACTICE_NOTICE}}</strong> · {{p.month}} · {{p.side==='receipt'?'জমা / Receipts':'খৰচ / Payments'}} · {{p.part}}/{{p.parts}}</p>
          <div class="table-scroll"><table><caption>{{p.side==='receipt'?'Sample receipts':'Sample payments'}}</caption><thead><tr><th v-for="(h,i) in practiceResult.headings" :key="i">{{h}}</th></tr></thead><tbody><tr v-for="(row,i) in p.rows" :key="i"><td v-for="(v,j) in row" :key="j">{{v}}</td></tr></tbody></table></div>
          <button type="button" :disabled="practiceBusy" @click="preparePracticeImage(p,'png')">Prepare sample PNG</button><button type="button" :disabled="practiceBusy" @click="preparePracticeImage(p,'jpeg')">Prepare sample JPG</button>
        </div>
        <button type="button" :disabled="practiceBusy" @click="exportPracticePdf(false)">Download sample annual PDF</button><button type="button" :disabled="practiceBusy" @click="exportPracticePdf(true)">Download sample month PDF</button>
        <p v-if="practiceStatus" role="status">{{practiceStatus}}</p><button v-for="item in practiceImages" :key="item.name" type="button" :disabled="practiceBusy" @click="downloadReport(item.blob,item.name)">Download {{item.name}}</button>
        <button type="button" :disabled="practiceBusy" @click="clearPractice">Discard sample result</button>
      </template>
    </section>
    <template v-else>
    <section aria-label="Project settings" class="settings">
      <label>Organisation type <select v-model="profile" :disabled="uploadBusy" @change="changeProfile"><option v-for="p in config.profiles" :key="p.id" :value="p.id">{{p[language]}}</option></select></label>
      <label>Field language <select v-model="language"><option value="en">English</option><option value="as">অসমীয়া</option></select></label>
      <label class="check"><input type="checkbox" v-model="dataExportTools"> Show advanced data exports (CSV)</label>
      <label v-if="!advancedTools">Source document <select aria-label="Source document" v-model="sourceMode" :disabled="uploadBusy||imageBusy||ocrBusy||imageExportBusy"><option value="cashbook">Handwritten ASRLM cash book</option><option value="bank">Finacle bank statement</option></select></label>
      <label v-if="sourceMode==='cashbook'" class="check"><input type="checkbox" v-model="advancedTools" :disabled="uploadBusy||asrlmPipelineBusy||imageBusy||ocrBusy||mappingBusy"> Advanced tools</label>
      <button v-if="advancedTools" type="button" @click="reset">Clear training project</button>
    </section>
    <section aria-label="Opening balances"><h2>Financial year and opening balances</h2><p>Training opening assets must equal opening savings and own fund. Apply before posting; locked after the first transaction. Leave an absent loan or savings account blank; enter 0 only for an explicitly recorded zero. Maximum 1,000 keys per account and 2,000 distinct opening parties.</p>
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
            <label>Opening party {{i+1}} loan (₹) <input v-model="row.loan" inputmode="decimal" maxlength="15"></label>
            <label>Opening party {{i+1}} savings (₹) <input v-model="row.savings" inputmode="decimal" maxlength="15"></label>
            <button type="button" @click="openingRows=openingRows.filter(x=>x.key!==row.key)">Remove opening party {{i+1}}</button>
          </div>
          <div class="opening-actions"><button type="button" @click="addOpeningParty">Add opening party</button><label class="check"><input v-model="openingVerified" type="checkbox" required> I verified the opening balances</label><button type="submit">Apply opening balances</button></div>
        </fieldset>
      </form>
      <p v-if="locked">Opening balances locked for posted transactions.</p><p v-if="setupError" role="alert">{{setupError}}</p>
    </section>
    <h2 class="accounting-summary-heading">{{profileConfig[language]}} · FY {{activeYear}}</h2>
    <div class="summary"><div>Cash <strong>₹{{money(summary.cash)}}</strong></div><div>Bank <strong>₹{{money(summary.bank)}}</strong></div><div>Loans <strong>₹{{money(summary.loans)}}</strong></div><div>Assets <strong>₹{{money(summary.assets)}}</strong></div></div>
    <section v-if="sourceMode==='bank'" class="primary-asrlm bank-workspace" aria-label="Bank statement extraction">
      <h2>1. Upload Finacle bank statement pages</h2>
      <p>Training only. Select one bank PDF (up to six pages, at most 12 MiB) or one/two PNG/JPEG pages in original statement order. Supported positioned digital PDF text is tried first; uncertain or inconsistent text falls back to local OCR. Raster previews are retained for source review. Encrypted or unsupported complex PDFs may be rejected. The table boundaries are initial estimates; compare all lines against the source. No customer header information is needed.</p>
      <label>Upload bank statement PDF or images <input id="bank-upload-input" type="file" multiple accept="application/pdf,.pdf,image/png,image/jpeg" :disabled="uploadBusy||imageBusy||ocrBusy||imageExportBusy" @change="selectBankImages"></label>
      <p v-if="bankStatus" role="status">{{bankStatus}}</p>
      <div v-for="(page,index) in bankPages" :key="page.digest">
        <h3>Source page {{index+1}} — {{page.name}}</h3><p>Recognition: {{page.recognition==='pdf-text'?'PDF text layer (not OCR confidence)':'Local OCR'}}</p>
        <img :src="page.preview" :alt="'Bank statement source page '+(index+1)" class="document-preview">
        <details><summary>Adjust transaction-table boundaries</summary><p>Coordinates are thousandths of the normalized image. Adjust only after comparing the source. Applying replaces this page's editable fragments, without rerunning recognition.</p><p v-if="page.headerTop!==null">Candidate table header boundary: {{page.headerTop}} / 1000. Compare against the first transaction; this is not verified.</p><button type="button" :disabled="uploadBusy" @click="useScannedBankLayout(index,'first')">Use scanned first-page layout</button><button type="button" :disabled="uploadBusy" @click="useScannedBankLayout(index,'continuation')">Use scanned continuation layout</button>
          <label>Top <input v-model.number="page.top" type="number" min="0" max="1000" :disabled="uploadBusy"></label>
          <label>Bottom <input v-model.number="page.bottom" type="number" min="0" max="1000" :disabled="uploadBusy"></label>
          <label>Eight column edges <input v-model="page.edges" :disabled="uploadBusy"></label>
          <button type="button" :disabled="uploadBusy" @click="projectBankPage(index)">Reproject page {{index+1}}</button>
        </details>
        <p v-if="page.unplaced.length">Unplaced words: {{page.unplaced.join(' · ')}}. Compare and restore any missing source fields below.</p>
      </div>
      <template v-if="bankPages.length">
        <h2>2. Review bank statement lines</h2>
        <details v-if="bankPdfPages"><summary>Original PDF source evidence</summary><p data-testid="bank-pdf-parent">{{bankBatch}}</p><p v-for="p in bankPdfPages" :key="p.pageIndex" :data-testid="'bank-pdf-page-'+p.pageIndex">PDF page {{p.pageIndex}}/{{p.pageCount}} · {{p.pngSha256}} · {{p.width}} × {{p.height}}</p></details>
        <p>Keep date fragments on their original lines and page. Join wrapped dates only through the reconciliation step. Add or remove lines only after comparing the source.</p>
        <div role="region" aria-label="OCR balance suggestions">
          <p>Suggested header balances come from explicit recognized labels and adjacent amounts, including side-by-side header fields. They are not verified. Compare the source image before using one; conflicting candidates are shown separately. Manual entry is always available.</p>
          <p v-if="bankHeaderNotice">{{bankHeaderNotice}}</p>
          <p v-if="!bankHeaderCandidates.length">No labelled credit balance suggestions found.</p>
          <button v-for="(candidate,i) in bankHeaderCandidates" :key="i" type="button" :disabled="uploadBusy||imageExportBusy" @click="applyBankHeader(candidate)">Use suggested {{candidate.kind}} balance {{candidate.raw}} (page {{candidate.page}})</button>
        </div>
        <label>Opening bank balance (printed Cr amount) <input v-model="bankOpening" placeholder="100.00 Cr" :disabled="uploadBusy" @input="invalidateBankReview"></label>
        <label>Closing bank balance (printed Cr amount) <input v-model="bankClosing" placeholder="150.00 Cr" :disabled="uploadBusy" @input="invalidateBankReview"></label>
        <label>Statement row order <select v-model="bankOrder" :disabled="uploadBusy" @change="invalidateBankReview"><option value="newest-first">Newest first</option><option value="oldest-first">Oldest first</option></select></label>
        <div class="table-scroll"><table><thead><tr><th>Page · line</th><th v-for="column in bankColumns" :key="column">{{column}}</th><th>Action</th></tr></thead><tbody>
          <tr v-for="(line,index) in bankLines" :key="index"><td>{{line.page}} · {{index+1}}</td><td v-for="(column,j) in bankColumns" :key="column"><input :id="'bank-line-'+(index+1)+'-'+j" v-model="line.cells[j]" :aria-label="'Bank line '+(index+1)+' '+column" maxlength="500" :disabled="uploadBusy" @input="invalidateBankReview"></td><td><button type="button" :disabled="uploadBusy||bankLines.length>=8000" @click="insertBankLine(index)">Insert before line {{index+1}}</button><button type="button" :disabled="uploadBusy" @click="bankLines.splice(index,1);invalidateBankReview()">Remove line {{index+1}}</button></td></tr>
        </tbody></table></div>
        <button v-for="(_,index) in bankPages" :key="index" type="button" :disabled="uploadBusy" @click="addBankLine(index+1)">Add line to page {{index+1}}</button>
        <button type="button" :disabled="uploadBusy||!bankBatch" @click="checkBankStatement">Reconcile bank statement</button>
        <p v-if="bankErrorLine">Check source line {{bankErrorLine}} and neighboring fragments against the original page. No amount or date was inferred. <button type="button" @click="focusBankLine(bankErrorLine)">Go to source line {{bankErrorLine}}</button></p>
        <div v-if="bankProjection" role="region" aria-label="Reconciled bank statement">
          <p>Bank balances reconcile: {{bankProjection.transactionCount}} transactions · Opening ₹{{money(bankProjection.openingBankPaise)}} · Deposits ₹{{money(bankProjection.depositPaise)}} · Withdrawals ₹{{money(bankProjection.withdrawalPaise)}} · Closing ₹{{money(bankProjection.closingBankPaise)}}.</p>
          <div class="table-scroll"><table><thead><tr><th>Ledger date</th><th>Value date</th><th>Instrument</th><th>Narrative</th><th>Bank movement</th><th>Balance</th><th>Source pages</th><th>Source lines</th></tr></thead><tbody><template v-for="month in bankProjection.months" :key="month.month"><tr v-for="row in month.transactions" :key="row.sourceIndex"><td>{{row.ledgerDate}}</td><td>{{row.valueDate}}</td><td>{{row.instrument}}</td><td>{{row.narrative}}</td><td>{{row.side==='receipt'?'Cr':'Dr'}} {{money(row.bankPaise)}}</td><td>{{money(row.balancePaise)}}</td><td>{{row.sourcePageStart}}–{{row.sourcePageEnd}}</td><td><button v-if="bankReviewSpans[row.sourceIndex]" type="button" @click="focusBankLine(bankReviewSpans[row.sourceIndex]!.firstLine)">Lines {{bankReviewSpans[row.sourceIndex]!.firstLine}}–{{bankReviewSpans[row.sourceIndex]!.lastLine}}</button></td></tr></template></tbody></table></div>
          <div role="region" aria-label="Monthly bank reconciliation summary">
            <h3>Monthly bank reconciliation</h3>
            <p>Activity months only, using ledger dates. Months without rows are not certified zero activity. Opening and closing reflect the supplied statement's observed coverage, not necessarily the first/last calendar day.</p>
            <div class="table-scroll"><table><thead><tr><th>Month</th><th>Transactions</th><th>Opening bank</th><th>Deposits</th><th>Withdrawals</th><th>Closing bank</th></tr></thead><tbody>
              <tr v-for="m in bankProjection.months" :key="m.month"><td>{{m.month}}</td><td>{{m.transactions.length}}</td><td>{{money(m.openingBankPaise)}}</td><td>{{money(m.depositPaise)}}</td><td>{{money(m.withdrawalPaise)}}</td><td>{{money(m.closingBankPaise)}}</td></tr>
            </tbody></table></div>
          </div>
          <details open aria-label="Optional cash-book particulars">
            <summary>Optional: Assamese / English cash-book particulars</summary>
            <p>Choose a descriptive movement label or enter your own. The original bank narrative is always appended in every report; no income, expense, savings, loan or transfer classification is inferred. Labels apply only to this reviewed source and are cleared when source rows or balances change.</p>
            <div v-for="month in bankProjection.months" :key="month.month">
              <h4>{{month.month}}</h4>
              <div v-for="row in month.transactions" :key="row.sourceIndex" class="bank-particulars-row">
                <p>{{row.ledgerDate}} · {{row.side==='receipt'?'Cr':'Dr'}} {{money(row.bankPaise)}} · {{row.narrative}}</p>
                <label>Particulars for source transaction {{row.sourceIndex+1}} <input :value="bankParticulars[row.sourceIndex]??''" maxlength="120" :disabled="uploadBusy||imageExportBusy" @input="changeBankParticulars(row.sourceIndex,($event.target as HTMLInputElement).value)"></label>
                <button type="button" :disabled="uploadBusy||imageExportBusy" @click="changeBankParticulars(row.sourceIndex,finacleParticularsSuggestion(row,language))">Use {{finacleParticularsSuggestion(row,language)}}</button>
                <button type="button" :disabled="uploadBusy||imageExportBusy" @click="changeBankParticulars(row.sourceIndex,'')">Clear particulars</button>
              </div>
            </div>
            <p v-if="bankParticularsError" role="alert">{{bankParticularsError}}</p>
          </details>
          <label class="check"><input type="checkbox" v-model="bankReviewed" :disabled="uploadBusy||!!bankParticularsError"> I compared every transaction, page, date, balance and narrative with the source.</label>
          <p>Any chosen particulars must also be reviewed; they are descriptive labels, not accounting classifications.</p>
          <h2>3. Export monthly bank-only cash-book draft</h2>
          <p>Cash records, ledger folios and voucher numbers are unknown. No journal posting. The report is not a complete cash book.</p>
          <label>Activity month <select v-model="bankMonth" :disabled="!bankReviewed||imageExportBusy"><option v-for="month in bankProjection.months" :key="month.month" :value="month.month">{{month.month}}</option></select></label>
          <div v-if="bankReport" class="bank-register-preview" role="region" aria-label="Bank-only cash-book preview">
            <p>{{asrlmOrganisationLabel}} · {{asrlmBookLabel}} · {{bankReport.month}} · Bank-only training draft</p>
            <div v-for="side in ['receipt','payment'] as const" :key="side" class="table-scroll">
              <table class="asrlm-saved-table"><caption>{{asrlmSideLabel(side)}}</caption><thead><tr><th v-for="(heading,j) in bankReport.physical.headers" :key="j">{{heading}}</th></tr></thead>
                <tbody><tr v-for="(row,i) in side==='receipt'?bankReport.physical.receipts:bankReport.physical.payments" :key="i"><td v-for="(value,j) in row" :key="j">{{value}}</td></tr></tbody></table>
            </div>
            <p>Cash, folio and cash-book voucher cells remain blank because a bank statement does not establish those values. Original instruments and narratives remain in the reconciled statement.</p>
          </div>
          <button v-if="dataExportTools" type="button" :disabled="!bankReport||imageExportBusy" @click="exportBankReport('csv')">Download bank draft CSV</button>
          <button type="button" :disabled="!bankReport||imageExportBusy" @click="exportBankReport('pdf')">Print bank draft / PDF</button>
          <button v-if="bankProjection.months.length>1" type="button" :disabled="!bankReport||imageExportBusy||bankProjection.months.length>12" @click="exportBankReport('all-pdf')">Print all activity months / PDF</button>
          <p v-if="bankProjection.months.length>12">For statements with more than 12 activity months, print individual months.</p>
          <div v-for="side in sides" :key="side"><button type="button" :disabled="!bankReport||imageExportBusy" @click="prepareBankImages(side,'png')">Prepare bank {{asrlm.sides[side].english}} PNG</button><button type="button" :disabled="!bankReport||imageExportBusy" @click="prepareBankImages(side,'jpeg')">Prepare bank {{asrlm.sides[side].english}} JPG</button></div>
          <section class="bank-annual-workspace" aria-label="Annual bank-only cash-book draft">
            <h2>4. Annual cash-book draft · 12 months</h2>
            <p>Confirm the printed statement coverage dates, not just the first and last transaction dates. Cash, savings and loan records are not inferred. Weeks are date groups. Actual meetings may be supplied separately with evidence.</p>
            <label>Reporting year start (YYYY-01 or YYYY-04) <input v-model="bankAnnualStart" type="month" :disabled="!bankReviewed||imageExportBusy"></label>
            <label>Statement coverage start <input v-model="bankCoverageStart" type="date" :disabled="!bankReviewed||imageExportBusy"></label>
            <label>Statement coverage end <input v-model="bankCoverageEnd" type="date" :disabled="!bankReviewed||imageExportBusy"></label>
            <label class="check"><input v-model="bankCoverageConfirmed" type="checkbox" :disabled="!bankReviewed||!bankAnnualStart||!bankCoverageStart||!bankCoverageEnd||imageExportBusy"> I confirmed these dates against the complete supplied statement.</label>
            <details aria-label="Verified cash supplements">
              <summary>Optional: add verified cash records and confirmed contra transfers</summary>
              <label class="check"><input v-model="bankCashEnabled" type="checkbox" :disabled="!bankCoverageConfirmed||!bankReviewed||imageExportBusy"> Include verified cash records in annual draft</label>
              <p v-if="bankCashEnabled">Use only actual cash records for the entire selected reporting year, in chronological and same-day cash movement order. Do not re-enter bank movements as cash; link a confirmed transfer instead. Blank opening/closing balances are not zero. Nothing is posted to the journal.</p>
              <fieldset v-if="bankCashEnabled" :disabled="!bankCoverageConfirmed||!bankReviewed||imageExportBusy">
                <label>Verified opening cash (₹) <input v-model="bankCashOpening" inputmode="decimal"></label>
                <label>Opening cash evidence <input v-model="bankCashOpeningEvidence" maxlength="120"></label>
                <label>Verified closing cash (₹) <input v-model="bankCashClosing" inputmode="decimal"></label>
                <label>Closing cash evidence <input v-model="bankCashClosingEvidence" maxlength="120"></label>
                <details aria-label="Verified meeting records"><summary>Optional actual meeting dates and attendance</summary>
                  <p>Enter one evidenced meeting per date, chronologically. Attendance is reported, never multiplied by an assumed contribution. Link only recorded cash movements. Participant IDs identify members for SHG or groups for VO.</p>
                  <div v-for="(meeting,i) in bankMeetings" :key="meeting.id">
                    <label>Actual meeting date {{i+1}} <input v-model="meeting.date" type="date"></label>
                    <label>Meeting evidence {{i+1}} <input v-model="meeting.reference" maxlength="80"></label>
                    <label>Meeting attendance {{i+1}} <input v-model.number="meeting.attendance" type="number" min="1" max="10000"></label>
                    <button type="button" @click="bankMeetings.splice(i,1)">Remove meeting {{i+1}}</button>
                  </div>
                  <button type="button" :disabled="bankMeetings.length>=FINACLE_MEETING_LIMIT" @click="addBankMeeting">Add actual meeting</button>
                </details>
                <div v-for="(row,i) in bankCashRows" :key="row.id" class="cash-supplement-row">
                  <strong>{{i+1}}. {{row.kind==='contra'?'Confirmed contra':'Cash record'}}</strong>
                  <label :for="'cash-date-'+row.id">Cash date {{i+1}}</label><input :id="'cash-date-'+row.id" v-model="row.date" type="date">
                  <template v-if="row.kind==='cash'">
                    <label>Cash category {{i+1}} <select v-model="row.category" :aria-label="'Cash category '+(i+1)"><option v-for="[id,category] in cashCategories" :key="id" :value="id">{{category[language]}} ({{category.side}})</option></select></label>
                    <label>Cash amount {{i+1}} (₹) <input v-model="row.amount" inputmode="decimal"></label>
                    <label>Cash participant ID {{i+1}} <input v-model="row.participant" maxlength="64"></label>
                    <label>Cash meeting date {{i+1}} <select v-model="row.meetingDate" :aria-label="'Cash meeting date '+(i+1)"><option value="">Not linked / unknown</option><option v-for="m in bankMeetings" :key="m.id" :value="m.date">{{m.date}}</option></select></label>
                  </template>
                  <template v-else>
                    <label>Linked bank transaction {{i+1}} <select v-model="row.sourceIndex" :aria-label="'Linked bank transaction '+(i+1)" @change="chooseBankContra(row)"><option :value="-1">Select reviewed source row</option><option v-for="(bankRow,index) in bankStatement?.rows??[]" :key="index" :value="index">{{index+1}} · {{bankRow.ledgerDate}} · {{bankRow.narrative}} · ₹{{money(bankRow.depositPaise||bankRow.withdrawalPaise)}}</option></select></label>
                    <p>Cash amount and opposite side are derived only from the selected bank row. Both sides receive one C identity.</p>
                  </template>
                  <label>Cash evidence reference {{i+1}} <input v-model="row.reference" maxlength="80"></label>
                  <label>Ledger folio {{i+1}} <input v-model="row.ledgerFolio" maxlength="80"></label>
                  <label>Cash particulars {{i+1}} <input v-model="row.particulars" maxlength="120"></label>
                  <button type="button" @click="bankCashRows.splice(i,1)">Remove cash record {{i+1}}</button>
                </div>
                <button type="button" :disabled="bankCashRows.length>=FINACLE_CASH_RECORD_LIMIT" @click="addBankCashRecord('cash')">Add cash record</button>
                <button type="button" :disabled="bankCashRows.length>=FINACLE_CASH_RECORD_LIMIT" @click="addBankCashRecord('contra')">Add confirmed contra</button>
                <details aria-label="Optional reconciled participant ledger">
                  <summary>Optional: reconcile complete participant savings and loan balances</summary>
                  <label class="check"><input v-model="bankPartyEnabled" type="checkbox"> Include reviewed participant ledger</label>
                  <template v-if="bankPartyEnabled">
                    <p>Requires complete bank coverage for the reporting year and complete participant evidence. Every savings, refund, loan, principal or interest cash movement must identify a participant. Separate principal and interest amounts on their original evidence; unsplit instalments are rejected. Classify every in-year bank row once unless already linked as contra. Do not assume a deposit is savings.</p>
                    <div v-for="(p,i) in bankPartyRows" :key="p.id" class="cash-supplement-row">
                      <label>Ledger participant ID {{i+1}} <input v-model="p.participant" maxlength="64"></label>
                      <label>Opening participant savings {{i+1}} (₹) <input v-model="p.openingSavings" inputmode="decimal"></label>
                      <label>Opening participant loan {{i+1}} (₹) <input v-model="p.openingLoan" inputmode="decimal"></label>
                      <label>Closing participant savings {{i+1}} (₹) <input v-model="p.closingSavings" inputmode="decimal"></label>
                      <label>Closing participant loan {{i+1}} (₹) <input v-model="p.closingLoan" inputmode="decimal"></label>
                      <label>Participant opening evidence {{i+1}} <input v-model="p.openingEvidence" maxlength="120"></label>
                      <label>Participant closing evidence {{i+1}} <input v-model="p.closingEvidence" maxlength="120"></label>
                      <button type="button" @click="bankPartyRows.splice(i,1)">Remove participant balance {{i+1}}</button>
                    </div>
                    <button type="button" :disabled="bankPartyRows.length>=FINACLE_PARTY_LIMIT" @click="addPartyBalance">Add participant balance</button>
                    <div v-for="(row,i) in bankPartyBankRows" :key="row.id" class="cash-supplement-row">
                      <label>Ledger bank source {{i+1}} <select v-model="row.sourceIndex" :aria-label="'Ledger bank source '+(i+1)"><option :value="-1">Select source transaction</option><option v-for="(t,index) in bankStatement?.rows??[]" :key="index" :value="index">{{index+1}} · {{t.ledgerDate}} · {{t.narrative}} · ₹{{money(t.depositPaise||t.withdrawalPaise)}}</option></select></label>
                      <label>Ledger bank classification {{i+1}} <select v-model="row.kind" :aria-label="'Ledger bank classification '+(i+1)"><option value="">Unclassified</option><option value="non-party">Verified non-participant movement</option><option v-for="[id,k] in partyKinds" :key="id" :value="id">{{k[language]}} ({{k.side}})</option></select></label>
                      <label v-if="row.kind&&row.kind!=='non-party'">Ledger bank participant {{i+1}} <input v-model="row.participant" maxlength="64"></label>
                      <label>Ledger bank evidence {{i+1}} <input v-model="row.reference" maxlength="80"></label>
                      <button type="button" @click="bankPartyBankRows.splice(i,1)">Remove bank classification {{i+1}}</button>
                    </div>
                    <button type="button" :disabled="bankPartyBankRows.length>=(bankStatement?.rows.length??0)" @click="addPartyBankRow">Add bank classification</button>
                    <p>By reviewing this supplement, you also attest the participant roster, opening and closing evidence, full-year coverage, every bank classification and the complete participant cash movements. No journal posting or independent certification.</p>
                  </template>
                </details>
                <label class="check"><input v-model="bankCashReviewed" type="checkbox"> I verified the opening and closing cash, every cash record, transfer purpose and full-year cash coverage.</label>
              </fieldset>
              <p v-if="bankCashEnabled&&!bankCashReviewed">Annual export is withheld until supplementary records are reviewed. Disable the supplement to return explicitly to bank-only mode.</p>
            </details>
            <p v-if="bankAnnualResult.error" role="alert">{{bankAnnualResult.error}}</p>
            <template v-if="bankAnnualResult.report">
              <p>{{bankAnnualResult.report.pages.length}} register pages (12 months; continuation pages where required). Recorded bank credits ₹{{money(bankAnnualResult.report.draft.depositPaise)}} · recorded debits ₹{{money(bankAnnualResult.report.draft.withdrawalPaise)}}. Opening/closing balances are excluded from activity totals.</p>
              <p v-if="bankAnnualResult.report.cash">Cash-supplemented draft · opening ₹{{money(bankAnnualResult.report.cash.openingCashPaise)}} · recorded cash receipts ₹{{money(bankAnnualResult.report.cash.receiptPaise)}} · recorded cash payments ₹{{money(bankAnnualResult.report.cash.paymentPaise)}} · closing ₹{{money(bankAnnualResult.report.cash.closingCashPaise)}} · confirmed contra pairs {{bankAnnualResult.report.cash.contraCount}}. Register movement totals include contra; they are not income or expense totals. Bank coverage warnings remain.</p>
              <details v-if="bankAnnualResult.report.cash?.meetings.length" aria-label="Reviewed meeting activity"><summary>Reviewed meeting activity</summary><p>Only explicitly linked records are counted. An absent record does not establish zero collection.</p><div class="table-scroll"><table><thead><tr><th>Date</th><th>Evidence</th><th>Attendance</th><th>Linked records</th><th>Identified participants</th><th>Recorded savings (₹)</th></tr></thead><tbody><tr v-for="m in bankAnnualResult.report.cash.meetings" :key="m.date"><td>{{m.date}}</td><td>{{m.reference}}</td><td>{{m.attendance}}</td><td>{{m.linkedRecords}}</td><td>{{m.identifiedParticipants}}</td><td>{{m.recordedSavingsPaise===null?'Unknown / unrecorded':money(m.recordedSavingsPaise)}}</td></tr></tbody></table></div></details>
              <details v-if="bankAnnualResult.report.cash?.participantActivity.length" aria-label="Reviewed participant activity"><summary>Reviewed participant activity</summary><p>Recorded cash movements only; not outstanding balances or a complete member ledger. Unsplit instalments remain unallocated.</p><div class="table-scroll"><table><thead><tr><th>Participant ID</th><th>Savings</th><th>Refunds</th><th>Loans disbursed</th><th>Principal recovered</th><th>Interest</th></tr></thead><tbody><tr v-for="p in bankAnnualResult.report.cash.participantActivity" :key="p.participant"><td>{{p.participant}}</td><td>{{money(p.savingsPaise)}}</td><td>{{money(p.refundPaise)}}</td><td>{{money(p.loanDisbursedPaise)}}</td><td>{{money(p.principalRecoveredPaise)}}</td><td>{{money(p.interestPaise)}}</td></tr></tbody></table></div></details>
              <details v-if="bankAnnualResult.report.cash?.partyLedger" aria-label="Reconciled participant balances" open><summary>Reviewed participant balances — cash and bank</summary><p>Opening plus contributions minus refunds equals closing savings; opening plus loan disbursements minus principal equals outstanding loan. Interest is separate. End-of-day balances only; user-reviewed, not independently audited.</p><div class="table-scroll"><table><thead><tr><th>ID</th><th>Opening savings</th><th>Contributions</th><th>Refunds</th><th>Closing savings</th><th>Opening loan</th><th>Disbursements</th><th>Principal recovered</th><th>Closing loan</th><th>Interest</th><th>Opening evidence</th><th>Closing evidence</th></tr></thead><tbody><tr v-for="p in bankAnnualResult.report.cash.partyLedger.parties" :key="p.participant"><td>{{p.participant}}</td><td>{{money(p.openingSavingsPaise)}}</td><td>{{money(p.contributionsPaise)}}</td><td>{{money(p.refundsPaise)}}</td><td>{{money(p.closingSavingsPaise)}}</td><td>{{money(p.openingLoanPaise)}}</td><td>{{money(p.disbursementsPaise)}}</td><td>{{money(p.principalRecoveredPaise)}}</td><td>{{money(p.closingLoanPaise)}}</td><td>{{money(p.interestPaise)}}</td><td>{{p.openingEvidence}}</td><td>{{p.closingEvidence}}</td></tr></tbody></table></div>
                <label>Participant report <select v-model="partyReportId" :disabled="imageExportBusy"><option value="">Select participant</option><option v-for="p in bankAnnualResult.report.cash.partyLedger.parties" :key="p.participant" :value="p.participant">{{p.participant}}</option></select></label>
                <button type="button" :disabled="!partyReportId||imageExportBusy||uploadBusy" @click="downloadPartyReport">Download participant ledger PDF</button>
                <button type="button" :disabled="!partyReportId||imageExportBusy||uploadBusy" @click="preparePartySummary('png')">Prepare participant summary PNG</button>
                <button type="button" :disabled="!partyReportId||imageExportBusy||uploadBusy" @click="preparePartySummary('jpeg')">Prepare participant summary JPG</button>
                <p v-if="partyReportStatus" role="status">{{partyReportStatus}}</p>
                <p>PDF includes the selected participant's summary and movement references; images contain the summary only.</p>
              </details>
              <label>Annual preview month <select v-model="bankAnnualMonth" aria-label="Annual preview month" :disabled="imageExportBusy"><option v-for="m in bankAnnualResult.report.draft.months" :key="m.month" :value="m.month">{{m.month}} — {{m.coverage}}</option></select></label>
              <div v-for="page in bankAnnualPreview" :key="page.side+'-'+page.part" class="bank-register-preview">
                <p>{{page.month}} · {{asrlmSideLabel(page.side)}} · Part {{page.part}}/{{page.parts}} · {{annualCoverageLabel(page)}}</p>
                <div class="table-scroll"><table class="asrlm-saved-table"><caption>{{asrlmSideLabel(page.side)}}</caption><thead><tr><th v-for="(h,j) in page.headings" :key="j">{{h}}</th></tr></thead><tbody><tr v-for="(row,i) in page.rows" :key="i"><td v-for="(cell,j) in row" :key="j">{{cell}}</td></tr></tbody></table></div>
                <button type="button" :disabled="imageExportBusy||uploadBusy" @click="prepareBankAnnualImage(page,'png')">Prepare annual page PNG</button>
                <button type="button" :disabled="imageExportBusy||uploadBusy" @click="prepareBankAnnualImage(page,'jpeg')">Prepare annual page JPG</button>
              </div>
              <button type="button" :disabled="imageExportBusy||uploadBusy" @click="downloadBankAnnualPdf(false)">Download annual draft PDF</button>
              <button type="button" :disabled="imageExportBusy||uploadBusy" @click="downloadBankAnnualPdf(true)">Download selected month PDF</button>
              <p v-if="bankAnnualExportStatus" role="status">{{bankAnnualExportStatus}}</p>
              <button type="button" :disabled="imageExportBusy||uploadBusy" @click="printBankAnnual">Print annual draft / Save as PDF</button>
              <p>Direct PDF contains locally rendered page images; text is not selectable. Long entries may require additional pages. Physical print acceptance is separate.</p>
            </template>
          </section>
        </div>
        <button type="button" :disabled="uploadBusy||imageExportBusy" @click="clearBankDraft">Remove bank draft</button>
      </template>
      <p v-if="bankError" role="alert">{{bankError}}</p>
      <div v-if="bankAnnualPrint&&bankAnnualResult.report" class="bank-print-content">
        <div v-for="page in bankAnnualResult.report.pages" :key="page.month+'-'+page.side+'-'+page.part" class="bank-print-page annual-bank-page">
          <h2>{{asrlmOrganisationLabel}} · {{asrlmBookLabel}}</h2>
          <h3>{{page.month}} · {{asrlmSideLabel(page.side)}} · Part {{page.part}}/{{page.parts}}</h3>
          <p>{{bankAnnualResult.report.cash?'Cash-supplemented draft — not posted or certified.':'Bank-statement-derived draft — not a complete cash book.'}} {{annualCoverageLabel(page)}}. {{bankAnnualResult.report.cash?'Cash from user-reviewed records; unclassified bank movements retained.':'Cash, folio and voucher unknown.'}}</p>
          <p class="bank-source-lineage">Source SHA-256: {{bankBatch}}</p>
          <template v-if="bankPdfPages"><p v-for="p in bankPdfPages" :key="p.pageIndex" class="bank-source-lineage">PDF page {{p.pageIndex}}/{{p.pageCount}} · Raster PNG SHA-256: {{p.pngSha256}}</p></template>
          <table><colgroup><col v-for="col in physicalColumns" :key="col.id" :style="{width:col.width/10+'%'}"></colgroup><thead><tr><th v-for="(h,j) in page.headings" :key="j">{{h}}</th></tr></thead><tbody><tr v-for="(row,i) in page.rows" :key="i"><td v-for="(cell,j) in row" :key="j">{{cell}}</td></tr></tbody></table>
        </div>
      </div>
      <div v-if="bankPrintReports.length" class="bank-print-content">
        <template v-for="report in bankPrintReports" :key="report.month">
          <div v-for="side in ['receipt','payment'] as const" :key="side" class="bank-print-page">
            <h2>{{asrlmOrganisationLabel}} · {{asrlmBookLabel}}</h2><p>Bank-statement-derived training draft — {{report.month}}. Bank-only amounts; cash, folio and voucher fields unknown. Coverage limited to statement activity. Not posted.</p>
            <h3>{{asrlmSideLabel(side)}}</h3>
            <template v-if="bankPdfPages"><p class="bank-source-lineage">Parent PDF SHA-256: {{bankBatch}}</p><p v-for="p in bankPdfPages" :key="p.pageIndex" class="bank-source-lineage">PDF page {{p.pageIndex}}/{{p.pageCount}} · Raster PNG SHA-256: {{p.pngSha256}} · {{p.width}} × {{p.height}}</p></template>
            <p v-else class="bank-source-lineage">Source SHA-256: {{bankBatch}}</p>
            <table><colgroup><col v-for="col in physicalColumns" :key="col.id" :style="{width:col.width/10+'%'}"></colgroup><thead><tr><th v-for="(heading,j) in report.physical.headers" :key="j">{{heading}}</th></tr></thead><tbody><tr v-for="(row,index) in side==='receipt'?report.physical.receipts:report.physical.payments" :key="index"><td v-for="(value,j) in row" :key="j">{{value}}</td></tr></tbody></table>
          </div>
        </template>
      </div>
    </section>
    <section v-if="sourceMode==='cashbook'" class="primary-asrlm" aria-label="Image preparation"><h2>{{advancedTools?'Prepare a cash book image':'1. Upload your cash book'}}</h2><p v-if="advancedTools">One PNG or JPEG, at most 12 MiB, 8 million pixels and 4096 pixels per side. Image stays in memory. OCR is experimental and may misread handwriting or numbers. Preparation runs in a dedicated worker with a 15-second processing timeout. Crop coordinates use the normalized source, before rotation.</p>
      <div class="asrlm-direct-upload" role="region" aria-label="Direct ASRLM image extraction">
        <p v-if="!advancedTools"><strong>Bank PDF → Assamese cash book?</strong> Use the bank statement workflow, not this handwritten-page extractor. <button type="button" :disabled="uploadBusy||imageBusy||ocrBusy||imageExportBusy" @click="sourceMode='bank'">Open bank-to-cash-book workflow</button></p>
        <p>{{advancedTools?'Manual preparation mode. Use the same file picker; automatic ASRLM extraction can be started below.':'Select one PDF containing one or two upright cash-book pages (12 MiB maximum), one or two PNG/JPEG images, or a single image containing two equal-size upright pages side by side or stacked. PDF pages are rendered locally in original order. The app splits supported composite layouts at the midpoint and identifies the headings locally. Check the crop and source before reviewing; unclear headings require confirmation.'}}</p>
        <label v-if="advancedTools" for="asrlm-upload-side">ASRLM upload page type</label><select v-if="advancedTools" id="asrlm-upload-side" v-model="asrlmDraftSide" :disabled="asrlmPipelineBusy||ocrBusy||imageBusy"><option v-for="side in sides" :key="side" :value="side">{{asrlmSideLabel(side)}}</option></select>
        <label>{{advancedTools?'Select document image':'Upload ASRLM page and extract'}} <input type="file" :accept="advancedTools?'image/png,image/jpeg':'application/pdf,.pdf,image/png,image/jpeg'" :multiple="!advancedTools" :disabled="uploadBusy||asrlmPipelineBusy||ocrBusy||imageBusy||mappingBusy" @change="selectAsrlmImage"></label>
        <button v-if="previewUrl&&advancedTools" type="button" :disabled="asrlmPipelineBusy||ocrBusy||imageBusy||mappingBusy" @click="runAsrlmExtraction(true)">Extract ASRLM fields from full page</button>
        <p v-if="advancedTools&&asrlmPipelineStatus" role="status">{{asrlmPipelineStatus}}</p><p v-if="!advancedTools&&uploadStatus" role="status">{{uploadStatus}}</p>
      </div>
      <p v-if="imageBusy" role="status">Preparing image…</p>
      <div v-if="!advancedTools&&uploadDrafts.length" class="paired-upload" aria-label="Extracted cash-book pages" role="region">
        <h2>2. Review extracted pages</h2>
        <div v-for="item in uploadDrafts" :key="item.id" class="upload-page" role="region" :aria-label="item.side?'Extracted '+item.side+' page':'Unidentified page '+item.id">
          <h3>{{item.side?asrlmSideLabel(item.side):'Page type not confirmed'}}</h3>
          <p>{{item.file.name}} · <span data-testid="asrlm-ocr-runs">OCR runs: {{item.ocrRuns}}</span></p>
          <details v-if="item.pdf"><summary>Original PDF source — page {{item.pdf.pageIndex}}/{{item.pdf.pageCount}}</summary><p>Parent PDF SHA-256: <code data-testid="asrlm-pdf-parent">{{item.pdf.parentSha256}}</code></p><p>Raster PNG SHA-256: <code data-testid="asrlm-pdf-raster">{{item.pdf.pngSha256}}</code></p></details>
          <details v-if="item.split"><summary>Combined image source — region {{item.split.index+1}} of 2</summary><p>Layout: {{item.split.layout}} · midpoint split, not free-form page detection. Compare the whole composite and crop.</p><img :src="item.parentPreview" alt="Normalized combined source image" class="document-preview"><p>Parent SHA-256: <code data-testid="asrlm-composite-parent">{{item.split.parentSha256}}</code></p></details>
          <p v-if="item.preprocessStatus" role="status" data-testid="asrlm-grid-preprocessing">{{item.preprocessStatus}}</p>
          <p v-if="item.numericAttempts" data-testid="asrlm-numeric-attempts">Targeted numeric rereads: {{item.numericAttempts}}</p>
          <p v-if="item.numericStatus" role="status">{{item.numericStatus}}</p>
          <p v-if="item.textAttempts" data-testid="asrlm-text-attempts">Targeted particulars rereads: {{item.textAttempts}}</p>
          <p v-if="item.textStatus" role="status">{{item.textStatus}}</p>
          <details v-if="item.ocrPreview"><summary>Compare OCR-only grid-suppressed image</summary><p>Experimental recognition input only. Verify against the unchanged source image; some handwriting touching grid lines may be affected.</p><img :src="item.ocrPreview" alt="Grid-suppressed recognition input" class="document-preview"><p>OCR input SHA-256: <code data-testid="asrlm-ocr-input-digest">{{item.ocrDigest}}</code></p></details>
          <p v-if="item.error" role="alert">{{item.error}} <span v-if="item.error.includes('ASRLM_AMOUNT')">— Compare the indicated row’s rupees and paise with the source image. Do not guess a missing amount.</span></p>
          <div v-if="item.bankMismatch&&!uploadBusy"><p>The bank workflow generates Assamese জমা / খৰচ pages after reconciliation. Upload the original bank PDF or images again there.</p><button type="button" @click="switchBankMismatch(item)">Use Finacle bank statement instead</button></div>
          <template v-if="!item.rows.length&&!uploadBusy&&!item.bankMismatch">
            <details v-if="item.preview"><summary>View original page heading</summary><img :src="item.preview" alt="Source page for heading confirmation" class="document-preview"></details>
            <p v-if="item.preparationDiagnostic" role="status">{{item.preparationDiagnostic}}</p>
            <template v-if="item.recognitionCached"><button v-for="side in sides" :key="side" type="button" @click="chooseUploadSide(item,side)">Use {{asrlmSideLabel(side)}}</button></template>
            <button type="button" :disabled="imageBusy||ocrBusy" @click="retryUploadExtraction(item)">Retry local extraction</button>
            <details v-if="item.aiEligible"><summary>Manual entry if recognition is unavailable</summary><p>Starts an empty grid using the already prepared image. No OCR, AI or journal posting.</p><button v-for="side in sides" :key="side" type="button" @click="startUploadManualFallback(item,side)">Enter {{asrlmSideLabel(side)}} manually</button></details>
          </template>
          <details v-if="item.aiEligible&&!uploadBusy" class="asrlm-ai-import" :aria-label="'Optional AI transcription for page '+item.id">
             <summary>Optional: paste ChatGPT / Gemini transcription</summary>
             <p>For synthetic or dummy documents only. This app makes no AI requests. Copy the prompt, attach the same image yourself in your chosen chat, then paste its raw JSON. Free chat limits vary. AI can misread or invent values; compare every cell with the image.</p>
             <label v-if="!item.side">Confirm source page type <select v-model="item.aiSide" @change="item.aiReplace=false;item.aiText='';item.aiError=''"><option value="">Choose page type</option><option v-for="side in sides" :key="side" :value="side">{{asrlmSideLabel(side)}}</option></select></label>
             <template v-if="item.side||item.aiSide">
               <label>Prompt to copy <textarea readonly :value="asrlmAiPrompt(asrlm,(item.side||item.aiSide) as AsrlmSide,item.original)" rows="6"></textarea></label>
               <label>Paste AI JSON <textarea v-model="item.aiText" :maxlength="ASRLM_AI_DRAFT_LIMIT" rows="5" @input="item.aiReplace=false;item.aiError=''"></textarea></label>
               <label class="check"><input type="checkbox" v-model="item.aiReplace"> I matched this dummy source image and want to replace its editable draft</label>
               <button type="button" :disabled="!item.aiReplace||!item.aiText.trim()" @click="applyAiTranscription(item)">Import into review table</button>
             </template>
             <p v-if="item.aiError" role="alert">{{item.aiError}} — existing cells were not replaced.</p>
           </details>
           <p v-if="item.manualFallback" role="status">Manual draft opened without rerunning OCR. Enter values from the source image and verify before downloading.</p>
           <p v-if="item.aiImported" role="status">AI-assisted draft imported locally. Review every cell, resolve [unclear] markers and check totals again. No journal posting.</p>
           <template v-if="item.rows.length">
            <details><summary>Compare source image</summary><img :src="item.preview" alt="Prepared full source page for review" class="document-preview"></details>
            <div class="asrlm-page-heading"><p>{{asrlm.notice}}</p><h3>{{asrlmOrganisationLabel}}</h3><h3>{{asrlmBookLabel}}</h3></div>
            <div class="asrlm-draft"><div class="table-scroll"><table><caption>{{item.side?asrlmSideLabel(item.side):''}}</caption>
              <colgroup><col v-for="col in physicalColumns" :key="col.id" :style="{width:col.width/10+'%'}"></colgroup>
              <thead><tr><th v-for="col in asrlm.columns" :key="col.id" :colspan="col.split===undefined?1:2">{{asrlmColumnLabel(col)}}</th></tr></thead>
              <tbody><tr v-for="(row,i) in item.rows" :key="i"><td v-for="(col,j) in physicalColumns" :key="col.id"><input :id="'source-cell-'+item.id+'-'+i+'-'+j" v-model="row[j]" :disabled="uploadBusy" :aria-invalid="draftIssues(item).some(issue=>issue.row===i&&issue.column===j)||undefined" :aria-label="'ASRLM source row '+(i+1)+' '+col.label" maxlength="120" @input="editUploadDraft(item)"></td></tr></tbody>
            </table></div></div>
            <p v-if="item.unplaced.length" role="alert">Unplaced OCR words: {{item.unplaced.join(' · ')}}. Compare with the source and correct the cells.</p>
            <div v-if="activeNumericCandidates(item).length" class="asrlm-correction-panel" role="region" aria-label="Targeted numeric OCR alternatives">
              <h4>Targeted numeric OCR alternatives</h4>
              <p>These values were re-read locally from individual cells, not calculated from totals. Compare with the original image before accepting. The original transcription is unchanged until you confirm.</p>
              <ol><li v-for="candidate in activeNumericCandidates(item)" :key="candidate.row+'-'+candidate.column">
                Row {{candidate.row+1}} · {{physicalColumns[candidate.column]?.label}}: {{candidate.previous}} → {{candidate.value}}
                <button type="button" :disabled="uploadBusy" @click="focusSourceCell(item,candidate.row,candidate.column)">Go to numeric cell</button>
                <button type="button" :disabled="uploadBusy" @click="applyNumericCandidate(item,candidate)">Confirm {{candidate.value}} from image</button>
              </li></ol>
            </div>
            <div v-if="activeTextCandidates(item).length" class="asrlm-correction-panel" role="region" aria-label="Targeted particulars OCR alternatives">
              <h4>Targeted particulars OCR alternatives</h4>
              <p>Local OCR reread the source cell. Compare it with the original image before accepting; no label is inferred or translated.</p>
              <ol><li v-for="candidate in activeTextCandidates(item)" :key="candidate.row">
                Row {{candidate.row+1}}: {{candidate.previous}} → {{candidate.value}}
                <button type="button" :disabled="uploadBusy" @click="focusSourceCell(item,candidate.row,candidate.column)">Go to particulars cell</button>
                <button type="button" :disabled="uploadBusy" @click="applyTextCandidate(item,candidate)">Confirm {{candidate.value}} from source image</button>
              </li></ol>
            </div>
            <div v-if="item.side&&summaryProgress(item)?.missing.length" class="asrlm-correction-panel" role="region" aria-label="Required summary sequence">
              <h4>Required summary sequence</h4>
              <p>Compare the printed summary labels with your source. A later summary can fail when an earlier label is missing or misread. Do not change a correct later row to fix a missing earlier one.</p>
              <ol><li v-for="role in asrlm.sides[item.side].summary" :key="role">
                <strong>{{asrlm.roles[role]}}</strong> — {{asrlmEnglishRoles[role]}}
                <span v-if="summaryProgress(item)?.matched.some(entry=>entry.role===role)"> · matched in order</span>
                <span v-else> · not yet matched in order</span>
              </li></ol>
              <div v-for="entry in summaryProgress(item)?.outOfOrder" :key="entry.row">
                <p>Row {{entry.row+1}}: {{asrlm.roles[entry.role]}} appears {{entry.expected?'before required '+asrlm.roles[entry.expected]:'after the final expected summary'}}. Inspect earlier rows and the source image.</p>
                <button type="button" @click="focusSourceCell(item,entry.row,1)">Go to summary row {{entry.row+1}}</button>
              </div>
            </div>
            <div v-if="draftIssues(item).length" class="asrlm-correction-panel" role="region" aria-label="OCR correction checklist">
              <h4>Review possible OCR errors ({{draftIssues(item).length}})</h4>
              <p>Compare with the original image first. Suggestions do not change any digits and are never applied automatically. No suggestion proves that the source is correct.</p>
              <details><summary>View source while correcting</summary><img :src="item.preview" alt="Source page for checking corrections" class="document-preview"></details>
              <ol><li v-for="(issue,k) in draftIssues(item)" :key="k">
                <strong>Row {{issue.row+1}} · {{physicalColumns[issue.column]?.label}}</strong>: {{issue.message}}
                <button type="button" :disabled="uploadBusy" @click="focusSourceCell(item,issue.row,issue.column)">Go to row {{issue.row+1}} field {{issue.column+1}}</button>
                <button v-if="issue.suggestion" type="button" :disabled="uploadBusy" @click="applyReviewSuggestion(item,issue)">Confirm {{issue.suggestion}} from source</button>
                <label v-if="issue.column===1&&issue.message.startsWith('Check whether')&&item.side">Printed summary label <select :disabled="uploadBusy" aria-label="Printed summary label" value="" @change="applySummaryLabel(item,issue.row,$event)"><option value="">Choose only after comparing</option><option v-for="role in asrlm.sides[item.side].summary" :key="role" :value="asrlm.roles[role]">{{asrlm.roles[role]}}</option></select></label>
              </li></ol>
            </div>
            <details v-if="item.baselineRows&&item.side" aria-label="Independent OCR reference benchmark">
              <summary>Optional: independent dummy-page OCR benchmark</summary>
              <p>For dummy documents only. Prepare the reference from the same source independently, without copying OCR. Use the exact page type and digest, 19 physical rows and nine cells per row. Leave genuinely blank cells empty; resolve unreadable values before measuring. This compares the original projected OCR, not your edited draft, and does not verify totals or authorize export. No reference is uploaded or saved.</p>
              <label>Blank reference JSON template <textarea :value="referenceTemplate(item)" readonly rows="3"></textarea></label>
              <label>Paste independent reference JSON <textarea v-model="item.referenceJson" @input="resetIndependentReference(item)" :disabled="uploadBusy" :maxlength="ASRLM_AI_DRAFT_LIMIT" rows="4"></textarea></label>
              <label class="check"><input type="checkbox" v-model="item.referenceConfirmed" :disabled="uploadBusy||!item.referenceJson.trim()"> I independently transcribed this exact dummy page</label>
              <button type="button" :disabled="uploadBusy||!item.referenceConfirmed||!item.referenceJson.trim()" @click="measureIndependentReference(item)">Measure independent OCR reference</button>
              <button type="button" :disabled="uploadBusy" @click="item.referenceJson='';resetIndependentReference(item)">Clear independent benchmark</button>
              <p v-if="item.referenceError" role="alert">{{item.referenceError}}</p>
              <div v-if="item.independentMetrics" role="region" aria-label="Independent reference results">
                <p data-testid="independent-reference-cells">Exact occupied cells: {{item.independentMetrics.cells.exact}} / {{item.independentMetrics.cells.compared}}</p>
                <p>Numeric/date cells: {{item.independentMetrics.numeric.exact}} / {{item.independentMetrics.numeric.compared}} · Particulars: {{item.independentMetrics.particulars.exact}} / {{item.independentMetrics.particulars.compared}}</p>
                <p>Missing: {{item.independentMetrics.cells.missing}} · Unexpected: {{item.independentMetrics.cells.unexpected}} · Different: {{item.independentMetrics.cells.different}}</p>
                <p>Reference text cleared after measurement; only aggregate counts remain in memory. Reference independence is user-attested, not externally verified.</p>
              </div>
            </details>
            <button type="button" :disabled="uploadBusy" @click="checkUploadDraft(item)">Check source totals</button>
            <p v-if="item.error" role="status">Downloads locked: {{item.error}}. {{item.error.includes('ASRLM_SUMMARY_ORDER')?'Check the required summary sequence and preceding rows against the source.':'Correct the indicated issue and check totals again.'}}</p>
            <button v-if="validationRow(item)>=0" type="button" :disabled="uploadBusy" @click="focusSourceCell(item,validationRow(item),1)">Go to validation row {{validationRow(item)+1}}</button>
            <p v-if="item.checked" role="status">Arithmetic matched. Confirm every cell against the source.</p>
            <label class="check"><input type="checkbox" v-model="item.reviewed" :disabled="!item.checked||uploadBusy"> I checked every source cell against the image</label>
            <div v-if="reviewedOcrMetrics(item)" role="region" aria-label="Reviewed OCR accuracy">
              <h4>OCR accuracy against your reviewed transcription</h4>
              <p>Mutually blank cells are excluded. This is a comparison against your own reviewed values, not independent proof of accuracy.</p>
              <p>Active page extraction: {{item.timing.activePageMs}} ms · Shared layout inspection: {{item.timing.layoutMs}} ms · OCR: {{item.timing.recognitionMs}} ms. These are local elapsed measurements, not device benchmarks.</p>
              <p data-testid="asrlm-reviewed-accuracy">Exact occupied cells: {{reviewedOcrMetrics(item)?.cells.exact}} / {{reviewedOcrMetrics(item)?.cells.compared}}</p>
              <p>Numeric/date cells: {{reviewedOcrMetrics(item)?.numeric.exact}} / {{reviewedOcrMetrics(item)?.numeric.compared}} · Particulars: {{reviewedOcrMetrics(item)?.particulars.exact}} / {{reviewedOcrMetrics(item)?.particulars.compared}}</p>
              <p>Missing: {{reviewedOcrMetrics(item)?.cells.missing}} · Unexpected: {{reviewedOcrMetrics(item)?.cells.unexpected}} · Different: {{reviewedOcrMetrics(item)?.cells.different}}</p>
              <button type="button" :disabled="uploadBusy" @click="downloadOcrMetrics(item)">Download OCR metrics JSON</button>
            </div>
            <button type="button" :disabled="!item.checked||!item.reviewed||uploadBusy" @click="retainUploadDraft(item)">Retain reviewed ASRLM source page</button>
            <div class="opening-actions" role="group" aria-label="Reviewed page downloads">
               <button v-if="dataExportTools" type="button" :disabled="!item.checked||!item.reviewed||uploadBusy||imageExportBusy" @click="saveAndExportUploadDraft(item,'csv')">Save &amp; download CSV</button>
               <button type="button" :disabled="!item.checked||!item.reviewed||uploadBusy||imageExportBusy" @click="saveAndExportUploadDraft(item,'pdf')">Save &amp; print / PDF</button>
               <button type="button" :disabled="!item.checked||!item.reviewed||uploadBusy||imageExportBusy" @click="saveAndExportUploadDraft(item,'png')">Save &amp; prepare PNG</button><button type="button" :disabled="!item.checked||!item.reviewed||uploadBusy||imageExportBusy" @click="saveAndExportUploadDraft(item,'jpeg')">Save &amp; prepare JPG</button>
             </div>
             <p>Check totals and confirm every source cell to enable downloads. Saving retains this page below; the other formats remain available there. Source exports preserve the original Assamese labels and transcription.</p>
          </template>
          <button type="button" :disabled="uploadBusy" @click="removeUploadDraft(item)">Remove draft</button>
        </div>
      </div>
      <p v-if="advancedTools&&imageError" role="alert">{{imageError}}</p>
      <p v-if="advancedTools&&imageWorkerDiagnostic" role="status" data-testid="image-worker-diagnostic">{{imageWorkerDiagnostic}}</p>
      <div v-if="previewUrl" v-show="advancedTools" class="image-workspace">
        <img :src="previewUrl" alt="Prepared document preview" class="document-preview">
        <p v-show="advancedTools">Source: {{imageWidth}} × {{imageHeight}} pixels · Preview: {{previewWidth}} × {{previewHeight}} pixels</p><dl v-show="advancedTools" class="image-digests"><dt>Original SHA-256</dt><dd data-testid="source-digest">{{sourceDigest}}</dd><dt>Preview SHA-256</dt><dd data-testid="preview-digest">{{previewDigest}}</dd></dl>
        <form v-show="advancedTools" @submit.prevent="applyImage"><fieldset :disabled="imageBusy||ocrBusy||mappingBusy"><legend>Crop, rotate and improve legibility</legend><div class="opening-grid">
          <label>Crop X <input v-model.number="cropX" type="number" min="0" step="1" required></label>
          <label>Crop Y <input v-model.number="cropY" type="number" min="0" step="1" required></label>
          <label>Crop width <input v-model.number="cropWidth" type="number" min="1" step="1" required></label>
          <label>Crop height <input v-model.number="cropHeight" type="number" min="1" step="1" required></label>
          <label>Rotation <select v-model.number="rotation"><option :value="0">0°</option><option :value="90">90°</option><option :value="180">180°</option><option :value="270">270°</option></select></label>
          <label>Manual deskew (degrees clockwise) <input v-model.number="deskew" type="number" min="-15" max="15" step="0.5" required></label>
          <label>Contrast (%) <input v-model.number="contrast" type="number" min="50" max="200" step="1" required></label>
          <label class="check"><input v-model="grayscale" type="checkbox"> Convert to grayscale</label>
          <label>Black and white threshold (0 disables) <input v-model.number="threshold" type="number" min="0" max="255" step="1" required></label>
          <p>Adjust manually and compare with the source. Deskew expands the canvas with white margins; crop from the normalized source, not a previously enhanced preview. High contrast or threshold may erase faint writing. Grid suggestions are advisory; no automatic deskew or accuracy guarantee.</p>
          <button type="button" :disabled="deskewBusy" @click="adviseDeskew">Suggest deskew from grid</button><p v-if="deskewAdvice" role="status">{{deskewAdvice}}</p>
          <button type="submit" :disabled="deskewBusy">Apply image preparation</button><button type="button" :disabled="deskewBusy" @click="resetImagePreparation">Reset image preparation</button>
        </div></fieldset></form>
      </div><button v-if="advancedTools&&(previewUrl||imageBusy||imageError)" type="button" @click="clearImage();asrlmPipelineStatus=''">Clear document image</button>
      <div v-if="previewUrl" v-show="advancedTools" class="ocr-panel">
        <div v-show="advancedTools"><h3>Recognize document text</h3>
        <p>Experimental printed-text recognition. Check every extracted character and amount. This draft cannot post transactions.</p>
        <label>OCR language <select v-model="ocrLanguage" :disabled="ocrBusy"><option value="eng">English</option><option value="asm">Assamese</option><option value="both">English and Assamese (English first)</option><option value="asm-first">Assamese and English (Assamese first)</option></select></label>
        <button type="button" :disabled="ocrBusy||imageBusy||mappingBusy" @click="recognizeIntoFields">Extract image into accounting fields</button>
        <button type="button" :disabled="ocrBusy||imageBusy" @click="recognizeImage()">Recognize text locally</button>
        <p>For a supported printed table, extract the rows directly into editable fields below. Choose SHG or VO in project settings first. Review all cells before mapping and posting; unsupported layouts require manual review.</p>
        </div><button v-if="ocrBusy" type="button" @click="clearRecognition">Discard recognition</button>
        <p v-if="ocrStatus" role="status">{{ocrStatus}}</p><p v-if="ocrError" role="alert">{{ocrError}}</p>
        <details class="asrlm-review" :open="asrlmReviewOpen||!advancedTools" @toggle="asrlmReviewOpen=($event.target as HTMLDetailsElement).open"><summary>{{advancedTools?'ASRLM cash-book source review (cropped body)':'2. Review extracted fields'}}</summary>
            <div v-show="advancedTools"><p>Crop precisely to the 19 body rows, excluding headings and page margins, then recognize text locally. Select the source side yourself. This configured geometry produces a draft, not a verified transaction; blank or incorrect OCR cells must be reviewed.</p>
            <label for="asrlm-source-side">ASRLM source side</label><select id="asrlm-source-side" v-model="asrlmDraftSide" :disabled="asrlmPipelineBusy||ocrBusy||imageBusy" aria-label="ASRLM source side"><option v-for="side in sides" :key="side" :value="side">{{asrlmSideLabel(side)}}</option></select>
            <button type="button" :disabled="asrlmPipelineBusy||ocrBusy||imageBusy||mappingBusy||!previewDigest" @click="runAsrlmExtraction(false)">Recognize and extract current cropped body</button>
            <button type="button" :disabled="!ocrGeometry||ocrBusy||imageBusy||mappingBusy||asrlmPipelineBusy" @click="extractAsrlmDraft">Extract ASRLM body fields</button>
            </div><button v-if="advancedTools||(!asrlmDraft.length&&!asrlmPipelineBusy&&!ocrBusy)" type="button" :disabled="ocrBusy||imageBusy||mappingBusy||asrlmPipelineBusy||!previewDigest" @click="startAsrlmManualDraft">Start blank ASRLM source draft</button>
            <p v-if="advancedTools">Manual fallback: compare every entry with the selected source image. Starting a new draft discards the current unretained draft.</p>
            <div v-if="asrlmDraft.length" class="asrlm-draft" role="region" aria-label="ASRLM unposted source draft" tabindex="0">
              <div class="asrlm-page-heading"><p>{{asrlm.notice}}</p><h3>{{asrlmOrganisationLabel}}</h3><h3>{{asrlmBookLabel}}</h3></div>
              <div class="table-scroll"><table><caption>{{asrlmSideLabel(asrlmDraftSide)}}</caption>
                <colgroup><col v-for="col in physicalColumns" :key="col.id" :style="{width:col.width/10+'%'}"></colgroup>
                <thead><tr><th v-for="col in asrlm.columns" :key="col.id" :colspan="col.split===undefined?1:2">{{asrlmColumnLabel(col)}}</th></tr></thead>
                <tbody><tr v-for="(row,i) in asrlmDraft" :key="i"><td v-for="(col,j) in physicalColumns" :key="col.id"><input v-model="row[j]" :disabled="asrlmPipelineBusy||ocrBusy||imageBusy" :aria-label="'ASRLM source row '+(i+1)+' '+col.label" maxlength="120"></td></tr></tbody>
              </table></div>
              <p v-if="asrlmUnplaced.length" role="alert">{{asrlmUnplaced.length}} OCR word(s) crossed a configured cell boundary and were not placed. Compare with the source: {{asrlmUnplaced.join(" · ")}}. No missing value was inferred.</p>
              <button type="button" @click="checkAsrlmDraft">Check source totals</button>
              <p v-if="asrlmDraftResult" role="status">Arithmetic matched · {{asrlmDraftResult.transactions}} transaction rows · ₹{{money(asrlmDraftResult.overall.total)}}. Not posted. Classification, party IDs and opening/closing scope need separate review.</p>
              <label class="check"><input type="checkbox" v-model="asrlmSourceReviewed" :disabled="!asrlmDraftResult||ocrBusy||imageBusy"> I checked every source cell, including blanks, against the image</label>
              <button type="button" :disabled="!asrlmDraftResult||!asrlmSourceReviewed||ocrBusy||imageBusy||mappingBusy" @click="retainAsrlmPage">Retain reviewed ASRLM source page</button>
            </div>
            <p v-if="asrlmDraftError" role="alert">{{asrlmDraftError}} <span v-if="asrlmDraftError.includes('ASRLM_AMOUNT')">— Check the indicated row's cash/bank rupees and paise. Remove stray OCR marks only after checking the image.</span></p>
          </details>
        <div v-if="ocrSource" v-show="advancedTools"><p>Unposted text draft · image SHA-256: <span class="ocr-hash">{{ocrSource}}</span></p>
          <p>For a cropped, regular printed table matching the configured column widths, extract candidate cells from OCR word coordinates. This is not general handwriting or arbitrary table detection. The first row must have matching field headers.</p>
          <button type="button" :disabled="!ocrGeometry||ocrBusy||imageBusy||mappingBusy" @click="extractImageTable">Extract configured table from image</button>
          <p v-if="geometryInfo" role="status">{{geometryInfo}}</p>
          
          <div v-if="fieldGrid" class="ocr-field-workspace" aria-label="Extracted accounting fields" role="region">
            <div><h3>Source image</h3><img :src="previewUrl" alt="Source for accounting field review" class="document-preview"></div>
            <div><h3>Extracted accounting fields — unposted</h3>
              <p>Correct any field directly; an empty or uncertain value is not zero. Changes revoke previous verification. Check the source before selecting the existing review and mapping controls below.</p>
              <div class="table-scroll"><table><thead><tr><th scope="col">Row</th><th v-for="col in config.ocrMapping.tableColumns" :key="col.id" scope="col">{{gridFieldLabels[col.id]}}</th></tr></thead><tbody>
              <tr v-for="(row,i) in fieldGrid" :key="i"><th scope="row">{{i+1}}</th><td v-for="(col,j) in config.ocrMapping.tableColumns" :key="col.id"><input :aria-label="'Extracted row '+(i+1)+' '+gridFieldLabels[col.id]" :value="row[j]" maxlength="120" :disabled="ocrBusy||imageBusy||mappingBusy" @input="editGridCell(i,j,$event)"></td></tr>
              </tbody></table></div>
            </div>
          </div>
          <div v-if="tableLayout"><p>Optional cell retry: Assamese date or Latin reference. Dates use declared YYYY-MM-DD order and may format missing separators only when all eight digits form a valid date. Raw recognition is shown below; verify every value. No automatic posting.</p>
          <label>Retry table row <select v-model.number="retryRow" :disabled="ocrBusy"><option v-for="n in tableLayout.rows" :key="n" :value="n">{{n}}</option></select></label>
          <label>Retry table field <select v-model="retryField" :disabled="ocrBusy"><option value="date">Assamese date</option><option value="reference">Latin reference</option></select></label>
          <button type="button" :disabled="ocrBusy||imageBusy||mappingBusy" @click="retryTableCell">Recognize selected cell locally</button><p v-if="retryRaw">Last raw cell OCR: {{retryRaw}}</p></div><p v-if="geometryError" role="alert">{{geometryError}}</p>
          <details v-if="rawOcr!==null"><summary>Local OCR quality measurement</summary><p>Optional: independently transcribe the same source image, then compare with the original whole-image OCR output, not edited text or cell retries. No content is saved, exported or uploaded by this measurement. Character error rate compares Unicode codepoints; word error rate uses whitespace-separated tokens. Numeral matching compares ordered digit runs after Assamese digit normalization, not the correctness of an accounting amount. Small or self-checked samples do not establish general accuracy.</p>
          <label>Independent reference transcription <textarea v-model="qualityReference" rows="4" maxlength="4000" :disabled="ocrBusy||imageBusy"></textarea></label>
          <button type="button" :disabled="!qualityReference.trim()||ocrBusy||imageBusy" @click="evaluateRawOcr">Measure raw OCR quality</button>
          <p v-if="qualityError" role="alert">{{qualityError}}</p><dl v-if="qualityResult" aria-label="OCR quality measurements">
            <dt>Character error rate</dt><dd>{{(qualityResult.characterErrorRate*100).toFixed(2)}}% ({{qualityResult.characterEdits}} edits / {{qualityResult.referenceCharacters}} reference characters)</dd>
            <dt>Word error rate</dt><dd>{{(qualityResult.wordErrorRate*100).toFixed(2)}}% ({{qualityResult.wordEdits}} edits / {{qualityResult.referenceWords}} reference words)</dd>
            <dt>Ordered digit runs</dt><dd>{{qualityResult.numericExact?(qualityResult.referenceDigitRuns===0?'No digit runs in either text':'Exact match'):'Mismatch'}} (reference {{qualityResult.referenceDigitRuns}}, recognized {{qualityResult.recognizedDigitRuns}})</dd>
          </dl></details>
          <label>Recognized text draft <textarea v-model="ocrText" rows="8" maxlength="100000"></textarea></label>
          <label class="check"><input v-model="ocrReviewed" type="checkbox"> I checked this text against the source image</label>
          <p v-if="ocrReviewed">Text reviewed only. Enter and verify financial transactions separately.</p>
          <p>For a single transaction, use explicit labels and values, one per line (for example Date: 2025-04-05, Type: Savings, Amount: 1000, Member ID: M01, Receipt: R1). Do not invent missing values. Assamese aliases are configured.</p>
          <button type="button" :disabled="!ocrReviewed||mappingBusy||ocrBusy||imageBusy||closed" @click="mapReviewedDraft">Map reviewed text to transaction</button>
          <p v-if="mappingError" role="alert">{{mappingError}}</p>
          <p>For multiple transactions, enter a tab-separated table with explicit headers and one complete record per line (maximum 50). Unknown fields, missing amounts and uncertain columns are not inferred.</p>
          <button type="button" :disabled="!ocrReviewed||mappingBusy||ocrBusy||imageBusy||closed" @click="mapReviewedTable">Map reviewed table</button>
          <div v-if="batch.length" class="table-scroll" role="region" aria-label="Batch transaction preview" tabindex="0">
            <table><caption>Unposted batch — {{batch.length}} records</caption><thead><tr><th>Date</th><th>Type</th><th>Party</th><th>Reference</th><th>Amount (₹)</th><th>Meeting date</th><th>Ledger folio</th></tr></thead>
            <tbody><tr v-for="item in batch" :key="item.id"><td>{{item.date}}</td><td>{{kindName(item.kind)}}</td><td>{{item.party??'—'}}</td><td>{{item.reference}}</td><td>{{money(item.amount)}}</td><td>{{item.meetingDate??'—'}}</td><td>{{item.ledgerFolio??'—'}}</td></tr></tbody></table>
            <label class="check"><input v-model="batchVerified" type="checkbox"> I verified every mapped transaction against the source</label>
            <div v-if="batchDuplicates.length"><p role="status">Possible duplicate batch transactions. Compare source records before posting.</p><p v-for="item in batchDuplicates" :key="item.row">Row {{item.row}} matches {{item.matches.join(', ')}}</p><label class="check"><input v-model="batchDuplicateReviewed" type="checkbox"> I checked possible batch duplicates and confirm these are distinct transactions</label></div>
            <button type="button" :disabled="!batchVerified||(batchDuplicates.length>0&&!batchDuplicateReviewed)||closed||mappingBusy||imageBusy||ocrBusy" @click="submitBatch">Post reviewed batch</button>
          </div><p v-if="batchError" role="alert">{{batchError}}</p>
        </div>
      </div>
    </section>
    <section><h2>Record verified transaction</h2><p v-if="closed">Period closed; posting disabled.</p><form @submit.prevent="submit"><fieldset :disabled="closed"><legend>Posting details</legend><p v-if="mappedEvidence" role="status">Source-linked transaction draft — review the fields and confirm posting separately.</p><div class="opening-grid">
      <label>{{text('date')}} <input v-model="date" type="date" :min="project.start" :max="project.end" required></label>
      <label>{{text('particulars')}} <select v-model="kind"><option v-for="k in kinds" :key="k" :value="k">{{kindName(k)}}</option></select></label>
      <label v-if="needsParty">{{profileConfig.partyLabel}} <input v-model="party" required maxlength="64"></label>
      <label>{{text('reference')}} <input v-model="reference" required maxlength="120"></label>
      <label>{{config.register.columns.find(c=>c.id==='meetingDate')![language]}} <input v-model="meetingDate" type="date" :min="date" :max="project.end"></label>
      <label>{{config.register.columns.find(c=>c.id==='ledgerFolio')![language]}} <input v-model="ledgerFolio" maxlength="120"></label>
      <label>Amount (₹) <input v-model="amount" inputmode="decimal" required maxlength="15"></label>
      <label class="check"><input v-model="verified" type="checkbox" required> I verified the source and amount</label>
      <div v-if="manualDuplicates.length"><p role="status">Possible duplicate transaction: {{manualDuplicates[0]?.matches.join(', ')}}. Compare the original source.</p><label class="check"><input v-model="duplicateReviewed" type="checkbox" required> I checked the possible duplicate and confirm this is a distinct transaction</label></div>
      <button type="submit" :disabled="manualDuplicates.length>0&&!duplicateReviewed">Post transaction</button></div></fieldset>
    </form><p v-if="error" role="alert">{{error}}</p></section>
    <section class="print-report"><h2>Cash and bank book</h2><div class="table-scroll" tabindex="0" role="region" aria-label="Cash and bank book table"><table><thead><tr><th v-for="c in columns" :key="c.id" scope="col">{{c[language]}}</th></tr></thead><tbody><tr v-for="row in summary.rows" :key="row.entry.id"><td v-for="c in columns" :key="c.id">{{cell(row,c.id)}}</td></tr></tbody></table></div><p v-if="!summary.rows.length">No posted transactions.</p></section>
    <section class="print-report" aria-label="Two-sided register"><h2>Two-sided cash and bank register</h2><p>Provisional training layout; official VO format and local labels are not validated. A dash means a missing source reference, not an inferred value. Opening and closing lines balance the register; they are not transactions.</p>
      <div v-for="side in sides" :key="side" class="table-scroll" tabindex="0" role="region" :aria-label="side==='receipt'?'Receipt register':'Payment register'">
        <table><caption>{{config.register.sides[side][language]}}</caption><thead><tr><th v-for="c in config.register.columns" :key="c.id" scope="col">{{c.id==='reference'?config.register.sides[side].reference[language]:c[language]}}</th></tr></thead>
        <tbody><tr v-for="row in register[side]" :key="row.type+row.id"><td v-for="c in config.register.columns" :key="c.id">{{registerCell(row,c.id)}}</td></tr></tbody>
        <tfoot><tr><td v-for="c in config.register.columns" :key="c.id">{{c.id==='cash'||c.id==='bank'||c.id==='total'?money(register.totals[side][c.id]):c.id==='particulars'?'Total':''}}</td></tr></tfoot></table>
      </div>
    </section>
    <section v-if="sourceMode==='cashbook'" class="asrlm-reviewed-source" aria-label="Reviewed ASRLM source pages">
      <h2>{{advancedTools?'Reviewed ASRLM source pages':'3. Saved receipt and payment pages'}}</h2>
      <p>Pages are retained in memory only, not posted to the journal. Download or print before reloading. To replace a page, remove it first.</p>
      <div v-for="side in sides" :key="side">
        <p>{{asrlmSideLabel(side)}} — {{asrlmPages[side]?'Source copy retained':'No retained source page'}}</p>
        <button v-if="dataExportTools||advancedTools" type="button" :disabled="!asrlmPages[side]" @click="exportAsrlmSource(side)">Download {{asrlm.sides[side].english}} source CSV</button>
          <button type="button" :disabled="!asrlmPages[side]" @click="printAsrlmSource(side)">Print {{asrlm.sides[side].english}} source page / Save as PDF</button>
          <button type="button" :disabled="!asrlmPages[side]||imageExportBusy" @click="prepareAsrlmImages(side,'png')">Prepare {{asrlm.sides[side].english}} PNG</button><button type="button" :disabled="!asrlmPages[side]||imageExportBusy" @click="prepareAsrlmImages(side,'jpeg')">Prepare {{asrlm.sides[side].english}} JPG</button>
         <template v-if="asrlmPages[side]">
          <p v-if="asrlmPages[side]?.pdf" data-testid="asrlm-retained-pdf">PDF page {{asrlmPages[side]?.pdf?.pageIndex}}/{{asrlmPages[side]?.pdf?.pageCount}} · Parent SHA-256 {{asrlmPages[side]?.pdf?.parentSha256}}</p>
          <p v-if="asrlmPages[side]?.split" data-testid="asrlm-retained-composite">Combined source region {{(asrlmPages[side]?.split?.index??0)+1}} of 2 · {{asrlmPages[side]?.split?.layout}}</p>
          <button type="button" @click="removeAsrlmPage(side)">Remove {{asrlm.sides[side].english}} source page</button>
          <details><summary>View saved {{asrlm.sides[side].english}} page</summary><div class="asrlm-page-heading"><p>{{asrlm.notice}}</p><h3>{{asrlmOrganisationLabel}}</h3><h3>{{asrlmBookLabel}}</h3></div>
            <div class="table-scroll"><table class="asrlm-saved-table"><caption>{{asrlmSideLabel(side)}}</caption><thead><tr><th v-for="col in asrlm.columns" :key="col.id" :colspan="col.split===undefined?1:2">{{asrlmColumnLabel(col)}}</th></tr></thead><tbody><tr v-for="(row,i) in asrlmPages[side]?.rows" :key="i"><td v-for="(value,j) in row" :key="j">{{value}}</td></tr></tbody></table></div></details>
        </template>
      </div>
      <p v-if="asrlmPair?.error" role="alert">{{asrlmPair.error}} — source pages do not reconcile; compare against the original documents.</p>
      <div v-if="asrlmPair?.report" role="status">
        Paired source arithmetic matched · {{asrlmPair.report.from}} to {{asrlmPair.report.to}} · {{asrlmPair.report.transactions}} transaction rows · closing cash ₹{{money(asrlmPair.report.closing.cash)}} · bank ₹{{money(asrlmPair.report.closing.bank)}}. No journal postings.
       </div>
       <p v-else>Combined downloads require both reviewed pages to be saved and reconciled.</p>
       <div class="opening-actions"><button type="button" :disabled="!asrlmPair?.report" @click="printAsrlmSource('both')">Print both reviewed source pages / Save as PDF</button>
        <button v-if="dataExportTools||advancedTools" type="button" :disabled="!asrlmPair?.report" @click="exportAsrlmPairCsv">Download both pages CSV</button></div>
      <p v-if="asrlmPairError" role="alert">{{asrlmPairError}}</p>
      <div v-if="asrlmPrint" class="asrlm-print-content">
        <div v-for="page in asrlmPrintPages" :key="page.side" class="asrlm-print-sheet">
          <div class="asrlm-page-heading"><p>{{asrlm.notice}}</p><h3>{{asrlm.organisationTitle}}</h3><h3>{{asrlm.bookTitle}}</h3></div>
          <table><caption>{{asrlm.sides[page.side].title}}</caption>
            <colgroup><col v-for="col in physicalColumns" :key="col.id" :style="{width:col.width/10+'%'}"></colgroup>
            <thead><tr><th v-for="col in asrlm.columns" :key="col.id" :colspan="col.split===undefined?1:2">{{col.label}}</th></tr></thead>
            <tbody><tr v-for="(row,i) in page.rows" :key="i"><td v-for="(value,j) in row" :key="j">{{value}}</td></tr></tbody>
          </table>
          <p>Reviewed source transcription — not an actual account record or journal posting.</p><p v-if="page.split">Composite {{page.split.layout}} region {{page.split.index+1}}/2 · Parent SHA-256 {{page.split.parentSha256}} · Crop SHA-256 {{page.originalSha256}}</p><p v-if="page.pdf">PDF page {{page.pdf.pageIndex}}/{{page.pdf.pageCount}} · Parent PDF SHA-256 {{page.pdf.parentSha256}} · Raster PNG SHA-256 {{page.pdf.pngSha256}}</p>
        </div>
      </div>
    </section>
    <section v-if="imageExportBusy||documentImages.length" class="primary-asrlm" aria-label="Prepared document images"><h2>Download prepared document images</h2><p v-if="imageExportBusy" role="status">Preparing document images locally…</p><p>Each image is A4-proportioned (2480 × 3508 pixels). Choose each file to download; the browser may not preserve 300 DPI print metadata.</p><button v-for="(item,index) in documentImages" :key="item.name" type="button" @click="downloadPreparedDocumentImage(index)">Download {{item.name}}</button><button v-if="documentImages.length" type="button" @click="clearDocumentImages">Clear prepared images</button></section>
    <section class="basic-cashbook" aria-label="Basic Assamese cash book">
      <h2>{{language==='en'?'Basic cash book':'কেচ বহী'}}</h2>
      <p>Owner-sample training format. Reviewed postings flow into the matching page. The filled samples indicate rupees and paise; this version renders those subdivisions. Original scans are not reproduced and official approval is not claimed.</p>
      <button type="button" @click="basicShow=!basicShow">{{basicShow?'Hide basic cash book':'Open basic cash book'}}</button>
      <div v-if="basicShow">
        <div class="opening-actions">
          <button type="button" :aria-pressed="basicSide==='receipt'" @click="basicSide='receipt'">{{asrlmSideLabel('receipt')}}</button>
          <button type="button" :aria-pressed="basicSide==='payment'" @click="basicSide='payment'">{{asrlmSideLabel('payment')}}</button>
        </div>
        <p>Transaction date, not meeting date. Opening and closing balancing lines are not posted transactions. Blank reference fields remain blank. Ledger and transaction classifications use the existing reviewed journal.</p>
        <div v-for="(page,i) in basicPages" :key="basicSide+i" class="basic-cashbook-page table-scroll" role="region" :aria-label="'Basic '+basicSide+' page '+(i+1)" tabindex="0">
          <div class="asrlm-page-heading"><p>{{asrlm.notice}}</p><h3>{{asrlmOrganisationLabel}}</h3><h3>{{asrlmBookLabel}}</h3></div>
          <table>
            <caption>{{asrlmSideLabel(basicSide)}}</caption>
            <colgroup><col v-for="col in physicalColumns" :key="col.id" :style="{width:col.width/10+'%'}"></colgroup>
            <thead><tr><th v-for="col in asrlm.columns" :key="col.id" :colspan="col.split===undefined?1:2" scope="col">{{asrlmColumnLabel(col)}}</th></tr></thead>
            <tbody><tr v-for="(row,j) in page" :key="j">
              <template v-if="row"><td v-for="(value,k) in basicPhysicalRow(row)" :key="k">{{value}}</td></template>
              <template v-else><td v-for="k in physicalColumns.length" :key="k"></td></template>
            </tr></tbody>
          </table>
          <p>Page {{i+1}} / {{basicPages.length}} · Training sample format</p>
        </div>
        <button type="button" @click="exportType=basicSide==='receipt'?'basic-receipt':'basic-payment';exportCsv()">Download selected basic register CSV</button>
      </div>
    </section>
    <section aria-label="Corrections"><h2>Correct posted transaction</h2><p>Append a full reversing entry. Original journal records remain unchanged. If later transactions depend on the original, correction can be rejected; do not invent balances.</p>
      <form @submit.prevent="submitReversal"><fieldset :disabled="closed||!reversible.length"><legend>Reversal details</legend><div class="opening-grid">
        <label>Original posting <select v-model="reversalTarget" required><option value="" disabled>Select posting</option><option v-for="e in reversible" :key="e.id" :value="e.id">{{e.id}} — {{e.reference}} — {{kindName(e.kind)}}</option></select></label>
        <label>Reversal date <input v-model="reversalDate" type="date" :min="project.entries.at(-1)?.date??project.start" :max="project.end" required></label>
        <label>Correction voucher <input v-model="reversalReference" maxlength="120" required></label>
        <label>Correction reason <input v-model="reversalReason" maxlength="120" required></label>
        <label class="check"><input v-model="replaceAfterReversal" type="checkbox"> Reverse and replace amount / voucher</label>
        <template v-if="replaceAfterReversal">
          <p>Both postings must succeed or neither is recorded. The replacement keeps the original transaction type and party, uses the reversal date and a separately reviewed amount and voucher. Original source evidence stays with the original; no OCR evidence or old meeting date / folio is copied. Two free journal slots are required.</p>
          <p v-if="replacementOriginal">Original: {{replacementOriginal.id}} · {{replacementOriginal.reference}} · ₹{{money(replacementOriginal.amount)}}</p>
          <label>Replacement amount (₹) <input v-model="replacementAmount" inputmode="decimal" maxlength="15" required></label>
          <label>Replacement voucher <input v-model="replacementReference" maxlength="120" required></label>
          <div v-if="replacementMatches.length"><p role="status">Possible duplicate replacement: {{replacementMatches.join(', ')}}</p><label class="check"><input v-model="replacementDuplicateReviewed" type="checkbox" required> I checked other posted transactions and confirm the replacement is distinct</label></div>
        </template>
        <label class="check"><input v-model="reversalVerified" type="checkbox" required> I reviewed the correction</label><button type="submit" :disabled="replaceAfterReversal&&(project.entries.length+2>JOURNAL_ENTRY_LIMIT||(replacementMatches.length>0&&!replacementDuplicateReviewed))">{{replaceAfterReversal?'Post reversal and replacement':'Post reversal'}}</button>
      </div></fieldset></form><p v-if="reversalError" role="alert">{{reversalError}}</p>
    </section>
    <section aria-label="Interim reconciliation"><h2>Interim cash and bank reconciliation</h2><p>Compare independently observed balances at a selected date with the journal through that date, inclusive. Differences are observed minus book balance. This worksheet does not post adjustments, establish completeness or approve financial-year closing.</p>
      <form @submit.prevent="calculateInterim"><fieldset><legend>Observed balances and evidence</legend><div class="opening-grid">
      <label>Reconciliation date <input v-model="interimDate" type="date" :min="project.start" :max="project.end" required></label>
      <label>Observed cash (₹) <input v-model="interimCash" inputmode="decimal" maxlength="15" required></label>
      <label>Observed bank (₹) <input v-model="interimBank" inputmode="decimal" maxlength="15" required></label>
      <label>Reconciliation evidence reference <input v-model="interimEvidence" maxlength="120" required></label></div>
      <button type="submit">Calculate reconciliation</button></fieldset></form>
      <p v-if="interimError" role="alert">{{interimError}}</p>
      <div v-if="interimResult"><p role="status">{{interimResult.asOf}} · {{interimResult.entries}} posted records · {{interimResult.matched?'Matched':'Mismatch'}}</p>
      <div class="table-scroll"><table aria-label="Interim reconciliation worksheet"><thead><tr><th scope="col">Account</th><th scope="col">Book (₹)</th><th scope="col">Observed (₹)</th><th scope="col">Difference (₹)</th></tr></thead><tbody>
      <tr><th scope="row">Cash</th><td>{{money(interimResult.cashExpected)}}</td><td>{{money(interimResult.cashObserved)}}</td><td>{{money(interimResult.cashDifference)}}</td></tr>
      <tr><th scope="row">Bank</th><td>{{money(interimResult.bankExpected)}}</td><td>{{money(interimResult.bankObserved)}}</td><td>{{money(interimResult.bankDifference)}}</td></tr></tbody></table></div>
      <label class="check"><input v-model="interimReviewed" type="checkbox"> I reviewed the observed balances and differences for worksheet export</label></div>
    </section>
    <section aria-label="Bank timing reconciliation"><h2>Bank timing reconciliation</h2><p>Compare a statement balance with the book through an inclusive cutoff. Add only active posted deposits, bank-to-cash withdrawals, bank-paid expenses or explicit bank-channel savings and loan transactions independently evidenced as wholly or partly uncleared. Add deposits and subtract outstanding payments from the statement. This worksheet does not support opening timing items, unposted bank charges or automatic adjustments. It does not authorize closing.</p>
      <fieldset><legend>Statement and timing evidence</legend><div class="opening-grid">
      <label>Bank timing date <input v-model="timingDate" type="date" :min="project.start" :max="project.end"></label>
      <label>Bank timing statement balance (₹) <input v-model="timingStatement" inputmode="decimal" maxlength="15"></label>
      <label>Bank statement evidence reference <input v-model="timingReference" maxlength="120"></label>
      <label>Uncleared bank posting <select v-model="timingSelected"><option value="">Select posted bank movement</option><option v-for="e in timingCandidates.filter(x=>!timingItems.some(i=>i.entryId===x.entryId))" :key="e.entryId" :value="e.entryId">{{e.entryId}} · {{e.date}} · {{kindName(e.kind)}} · {{e.reference}} · ₹{{money(e.amount)}}</option></select></label>
      <label>Timing evidence <input v-model="timingEvidence" maxlength="120"></label>
      <label>Outstanding amount (₹), blank for full posting <input v-model="timingOutstanding" inputmode="decimal" maxlength="15"></label></div>
      <button type="button" @click="addTimingItem">Add timing item</button>
      <ul v-if="timingItems.length"><li v-for="e in timingItems" :key="e.entryId">{{e.entryId}} · ₹{{money(e.outstanding)}} · {{e.evidence}} <button type="button" :aria-label="'Remove timing item '+e.entryId" @click="timingItems=timingItems.filter(x=>x.entryId!==e.entryId)">Remove</button></li></ul>
      <p>{{timingItems.length}} / {{BANK_TIMING_ITEM_LIMIT}} timing items</p><button type="button" @click="calculateTiming">Calculate bank timing reconciliation</button></fieldset>
      <p v-if="timingError" role="alert">{{timingError}}</p>
      <div v-if="timingResult"><p role="status">{{timingResult.asOf}} · {{timingResult.matched?'Adjusted balance matched':'Adjusted balance mismatch'}}</p>
      <table aria-label="Bank timing worksheet"><tbody>
      <tr><th scope="row">Book balance</th><td>{{money(timingResult.book)}}</td></tr><tr><th scope="row">Statement balance</th><td>{{money(timingResult.statement)}}</td></tr>
      <tr><th scope="row">Raw difference</th><td>{{money(timingResult.rawDifference)}}</td></tr><tr><th scope="row">Deposits in transit</th><td>{{money(timingResult.depositsInTransit)}}</td></tr>
      <tr><th scope="row">Outstanding payments</th><td>{{money(timingResult.outstandingPayments)}}</td></tr><tr><th scope="row">Adjusted statement balance</th><td>{{money(timingResult.adjustedStatement)}}</td></tr><tr><th scope="row">Remaining difference</th><td>{{money(timingResult.difference)}}</td></tr></tbody></table>
      <label class="check"><input v-model="timingReviewed" type="checkbox"> I reviewed the statement and each outstanding amount for worksheet export</label></div>
    </section>
    <section aria-label="Reconciliation and closing"><h2>Reconciliation and period closing</h2><p>Enter independently observed end-of-period balances. Closure is a local training control, not an audit or official approval.</p>
      <p v-if="project.closure" role="status">Period closed on {{project.closure.date}} — {{project.closure.entries}} postings. Evidence: {{project.closure.evidence}}</p>
      <form v-else @submit.prevent="submitClose"><fieldset><legend>Independent balances and review</legend><div class="opening-grid">
        <label>Physical cash (₹) <input v-model="countCash" inputmode="decimal" maxlength="15" required></label>
        <label>Statement bank balance (₹) <input v-model="countBank" inputmode="decimal" maxlength="15" required></label>
        <label>Closing evidence reference <input v-model="closingEvidence" maxlength="120" required></label>
      </div><p v-if="reconciliation">Cash difference: ₹{{money(reconciliation.cashDifference)}} · Bank difference: ₹{{money(reconciliation.bankDifference)}} · {{reconciliation.matched?'Matched':'Not matched'}}</p>
      <label class="check"><input v-model="recordsReviewed" type="checkbox" required> I reviewed all period source records</label>
      <label class="check"><input v-model="partiesReviewed" type="checkbox" required> I reconciled member / SHG ledgers</label>
      <label class="check"><input v-model="closingVerified" type="checkbox" required> I confirm independent closing balances</label>
      <button type="submit">Close training period</button></fieldset></form><p v-if="closingError" role="alert">{{closingError}}</p>
    </section>
    <section v-if="closed" aria-label="Financial year carry-forward"><h2>Next financial year opening balances</h2>
      <p>Training policy: carry forward cash, bank, outstanding loans and savings; retain the closed year's surplus or deficit in own fund. A negative resulting own fund is not supported. Review this policy against actual governing rules before real use.</p>
      <button type="button" @click="previewNextYear">Preview next financial year</button>
      <div v-if="nextYearDraft"><p>{{nextYearDraft.start}} to {{nextYearDraft.end}} · No new-year postings</p><dl><dt>Opening cash</dt><dd>₹{{money(nextYearDraft.opening.cash)}}</dd><dt>Opening bank</dt><dd>₹{{money(nextYearDraft.opening.bank)}}</dd><dt>Opening own fund</dt><dd>₹{{money(nextYearDraft.opening.fund)}}</dd></dl>
      <table aria-label="Next-year party opening balances"><thead><tr><th scope="col">Party</th><th scope="col">Loan (₹)</th><th scope="col">Savings (₹)</th></tr></thead><tbody><tr v-for="p in balances(nextYearDraft).partyBalances" :key="p.party"><th scope="row">{{p.party}}</th><td>{{money(p.loan)}}</td><td>{{money(p.savings)}}</td></tr></tbody></table>
      <p>Keep a separate backup of the closed year. Downloading the opening file does not replace the current project. To start the new year, restore this file using the reviewed backup workflow.</p>
      <label class="check"><input v-model="nextYearReviewed" type="checkbox"> I reviewed the next-year opening balances</label><button type="button" :disabled="!nextYearReviewed" @click="exportNextYear">Download next-year opening backup</button>
      <button type="button" :disabled="!nextYearReviewed" @click="exportYearEndPackage">Download year-end recovery package</button><p>The unencrypted package includes both the closed journal and its matching opening backup. Keep it private and retain separate backups. It does not replace the current project.</p></div>
      <p v-if="nextYearError" role="alert">{{nextYearError}}</p>
    </section>
    <section class="print-report" aria-label="Annual reports"><h2>Monthly cash and bank summary</h2><p>Posted records only; {{closed?'locally reviewed at closure; independent audit not established.':'completeness is not established.'}} “No records” does not mean verified zero activity. Internal bank deposits and bank-to-cash withdrawals are excluded from external totals.</p>
      <div class="table-scroll" tabindex="0" role="region" aria-label="Monthly summary"><table><thead><tr><th scope="col">Month</th><th scope="col">Cash opening</th><th scope="col">Cash receipts</th><th scope="col">Cash payments</th><th scope="col">Cash closing</th><th scope="col">Bank opening</th><th scope="col">Bank receipts</th><th scope="col">Bank payments</th><th scope="col">Bank closing</th><th scope="col">Records</th></tr></thead><tbody><tr v-for="m in annual.months" :key="m.month"><th scope="row">{{m.month}}</th><td>{{money(m.openingCash)}}</td><td>{{money(m.cashReceipts)}}</td><td>{{money(m.cashPayments)}}</td><td>{{money(m.closingCash)}}</td><td>{{money(m.openingBank)}}</td><td>{{money(m.bankReceipts)}}</td><td>{{money(m.bankPayments)}}</td><td>{{money(m.closingBank)}}</td><td>{{m.entries||'No records'}}</td></tr></tbody></table></div>
      <p>External receipts: ₹{{money(annual.totals.externalReceipts)}} · External payments: ₹{{money(annual.totals.externalPayments)}}</p>
      <h2>Trial balance</h2><div class="table-scroll"><table aria-label="Trial balance"><thead><tr><th scope="col">Account</th><th scope="col">Debit (₹)</th><th scope="col">Credit (₹)</th></tr></thead><tbody><tr v-for="r in annual.trialBalance" :key="r.account"><th scope="row">{{accountName(r.account)}}</th><td>{{money(r.debit)}}</td><td>{{money(r.credit)}}</td></tr></tbody><tfoot><tr><th scope="row">Total</th><td>{{money(annual.debit)}}</td><td>{{money(annual.credit)}}</td></tr></tfoot></table></div>
      <h2>General journal</h2><p>One row per posted debit or credit line, including reversals. Opening balances are not journal postings. Transaction party and account party are separate. No source image or OCR text is included.</p>
      <div class="table-scroll" tabindex="0" role="region" aria-label="General journal"><table><caption>Posted journal lines — {{journal.length}}</caption><thead><tr><th scope="col">Date</th><th scope="col">Entry ID</th><th scope="col">Line</th><th scope="col">Type</th><th scope="col">Voucher</th><th scope="col">Transaction party</th><th scope="col">Account</th><th scope="col">Account party</th><th scope="col">Debit (₹)</th><th scope="col">Credit (₹)</th><th scope="col">Reversal of</th><th scope="col">Correction reason</th></tr></thead><tbody>
      <tr v-for="r in journal" :key="r.entryId+'-'+r.lineNumber"><td>{{r.date}}</td><th scope="row">{{r.entryId}}</th><td>{{r.lineNumber}}</td><td>{{kindName(r.kind)}}</td><td>{{r.reference}}</td><td>{{r.transactionParty||'—'}}</td><td>{{accountName(r.account)}}</td><td>{{r.accountParty||'—'}}</td><td>{{money(r.debit)}}</td><td>{{money(r.credit)}}</td><td>{{r.reversalOf||'—'}}</td><td>{{r.reason||'—'}}</td></tr>
      </tbody></table></div>
      <h2>General ledger</h2><p>Account-level posted movements, including reversals and internal transfers. Opening balance is separate from period totals. Transaction party is contextual, not a separate ledger account. This is a provisional training report.</p>
      <label>Ledger account <select v-model="ledgerAccount"><option v-for="a in ledgerAccounts" :key="a" :value="a">{{accountName(a)}}</option></select></label>
      <div class="table-scroll" tabindex="0" role="region" aria-label="General ledger"><table><caption>{{accountName(ledger.account)}}</caption><thead><tr><th scope="col">Date</th><th scope="col">Entry ID</th><th scope="col">Reference</th><th scope="col">Transaction party</th><th scope="col">Reversal of</th><th scope="col">Debit (₹)</th><th scope="col">Credit (₹)</th><th scope="col">Balance debit (₹)</th><th scope="col">Balance credit (₹)</th></tr></thead>
      <tbody><tr><td>{{project.start}}</td><td>—</td><th scope="row">Opening balance</th><td>—</td><td>—</td><td>—</td><td>—</td><td>{{money(debitBalance(ledger.opening))}}</td><td>{{money(creditBalance(ledger.opening))}}</td></tr>
      <tr v-for="r in ledger.rows" :key="r.entryId"><td>{{r.date}}</td><th scope="row">{{r.entryId}}</th><td>{{r.reference}}</td><td>{{r.party||'—'}}</td><td>{{r.reversalOf||'—'}}</td><td>{{money(r.debit)}}</td><td>{{money(r.credit)}}</td><td>{{money(debitBalance(r.balance))}}</td><td>{{money(creditBalance(r.balance))}}</td></tr></tbody>
      <tfoot><tr><td>{{project.end}}</td><td>—</td><th scope="row">Period movement and closing balance</th><td>—</td><td>—</td><td>{{money(ledger.debits)}}</td><td>{{money(ledger.credits)}}</td><td>{{money(debitBalance(ledger.closing))}}</td><td>{{money(creditBalance(ledger.closing))}}</td></tr></tfoot></table></div>
      <h2>Party balances</h2><table aria-label="Party balances"><thead><tr><th scope="col">{{profileConfig.partyLabel}}</th><th scope="col">Loan receivable (₹)</th><th scope="col">Savings (₹)</th></tr></thead><tbody><tr v-for="p in annual.partyBalances" :key="p.party"><th scope="row">{{p.party}}</th><td>{{money(p.loan)}}</td><td>{{money(p.savings)}}</td></tr></tbody></table>
      <h2>Member / SHG subsidiary ledger</h2><p>Choose a party from posted or opening balances. Loan principal and savings are separate; interest does not reduce principal.</p>
      <label>Subsidiary party <select v-model="subsidiaryParty"><option value="">Select member / SHG</option><option v-for="p in annual.partyBalances" :key="p.party" :value="p.party">{{p.party}}</option></select></label>
      <label>Subsidiary account <select v-model="subsidiaryAccount"><option value="loan">Loan receivable</option><option value="savings">Savings</option></select></label>
      <div v-if="subsidiary" class="table-scroll" tabindex="0" role="region" aria-label="Subsidiary ledger"><table><caption>{{subsidiary.party}} — {{accountName(subsidiary.account)}}</caption><thead><tr><th scope="col">Date</th><th scope="col">Entry ID</th><th scope="col">Reference</th><th scope="col">Reversal of</th><th scope="col">Debit (₹)</th><th scope="col">Credit (₹)</th><th scope="col">Balance debit (₹)</th><th scope="col">Balance credit (₹)</th></tr></thead>
      <tbody><tr><td>{{project.start}}</td><td>—</td><th scope="row">Opening balance</th><td>—</td><td>—</td><td>—</td><td>{{money(debitBalance(subsidiary.opening))}}</td><td>{{money(creditBalance(subsidiary.opening))}}</td></tr>
      <tr v-for="r in subsidiary.rows" :key="r.entryId"><td>{{r.date}}</td><th scope="row">{{r.entryId}}</th><td>{{r.reference}}</td><td>{{r.reversalOf||'—'}}</td><td>{{money(r.debit)}}</td><td>{{money(r.credit)}}</td><td>{{money(debitBalance(r.balance))}}</td><td>{{money(creditBalance(r.balance))}}</td></tr></tbody>
      <tfoot><tr><td>{{project.end}}</td><td>—</td><th scope="row">Period movement and closing balance</th><td>—</td><td>{{money(subsidiary.debits)}}</td><td>{{money(subsidiary.credits)}}</td><td>{{money(debitBalance(subsidiary.closing))}}</td><td>{{money(creditBalance(subsidiary.closing))}}</td></tr></tfoot></table></div>
      <h2>Income and expenditure</h2><dl><dt>Interest income</dt><dd>₹{{money(annual.incomeExpenditure.income)}}</dd><dt>Expenditure</dt><dd>₹{{money(annual.incomeExpenditure.expense)}}</dd><dt>Surplus / deficit</dt><dd>₹{{money(annual.incomeExpenditure.surplus)}}</dd></dl>
      <h2>Financial position</h2><dl><dt>Total assets</dt><dd>₹{{money(annual.position.assets)}}</dd><dt>Member / SHG savings</dt><dd>₹{{money(annual.position.savings)}}</dd><dt>Opening own fund</dt><dd>₹{{money(annual.position.fund)}}</dd><dt>Current surplus / deficit</dt><dd>₹{{money(annual.position.surplus)}}</dd><dt>Total liabilities and funds</dt><dd>₹{{money(annual.position.liabilitiesAndFunds)}}</dd></dl>
    </section>
    <section class="print-report" aria-label="Financial statements as of date">
      <h2>Financial statements as of date</h2><p>Inclusive cutoff within this financial year; opening balances and posted records only. No closure, reconciliation approval or completeness claim.</p>
      <label>Financial statement date <input v-model="statementDate" type="date" :min="project.start" :max="project.end"></label>
      <p v-if="!statement" role="alert">Choose a valid date within the financial year.</p>
      <div v-else><p>As of {{statement.asOf}} · {{statement.entries}} posted records</p>
      <div class="table-scroll" tabindex="0" role="region" aria-label="Cutoff trial balance"><table><caption>Trial balance as of {{statement.asOf}}</caption><thead><tr><th scope="col">Account</th><th scope="col">Debit (₹)</th><th scope="col">Credit (₹)</th></tr></thead><tbody><tr v-for="r in statement.trialBalance" :key="r.account"><th scope="row">{{accountName(r.account)}}</th><td>{{money(r.debit)}}</td><td>{{money(r.credit)}}</td></tr></tbody><tfoot><tr><th scope="row">Total</th><td>{{money(statement.debit)}}</td><td>{{money(statement.credit)}}</td></tr></tfoot></table></div>
      <h3>Income and expenditure through cutoff</h3><dl><dt>Income</dt><dd>₹{{money(statement.incomeExpenditure.income)}}</dd><dt>Expense</dt><dd>₹{{money(statement.incomeExpenditure.expense)}}</dd><dt>Surplus / deficit</dt><dd>₹{{money(statement.incomeExpenditure.surplus)}}</dd></dl>
      <h3>Financial position at cutoff</h3><dl><template v-for="(v,k) in statement.position" :key="k"><dt>{{k}}</dt><dd>₹{{money(v)}}</dd></template></dl></div>
    </section>
    <section class="print-report" aria-label="Period movement report">
      <h2>Period movement report</h2><p>Opening immediately before the start date; closing through the end date. Signed balances use debit positive and credit negative. Net income and expense include corrections posted within the interval and may be negative. This is not a new financial year or a gross receipts and payments report.</p>
      <label>Movement start date <input v-model="movementFrom" type="date" :min="project.start" :max="project.end"></label>
      <label>Movement end date <input v-model="movementTo" type="date" :min="project.start" :max="project.end"></label>
      <p v-if="!movement" role="alert">Choose an ordered date range within the financial year.</p>
      <div v-else><p>{{movement.from}} through {{movement.to}} · {{movement.entries}} posted records</p>
      <div class="table-scroll" tabindex="0" role="region" aria-label="Account movement table"><table><caption>Signed account movements</caption><thead><tr><th scope="col">Account</th><th scope="col">Opening (₹)</th><th scope="col">Closing (₹)</th><th scope="col">Net movement (₹)</th></tr></thead><tbody><tr v-for="r in movement.rows" :key="r.account"><th scope="row">{{accountName(r.account)}}</th><td>{{money(r.opening)}}</td><td>{{money(r.closing)}}</td><td>{{money(r.movement)}}</td></tr></tbody></table></div>
      <dl><dt>Net period income</dt><dd>₹{{money(movement.income)}}</dd><dt>Net period expense</dt><dd>₹{{money(movement.expense)}}</dd><dt>Period surplus / deficit</dt><dd>₹{{money(movement.surplus)}}</dd></dl></div>
    </section>
    <section aria-label="Report exports"><h2>Export and print reports</h2><p>Export posted records only as UTF-8 CSV or native Excel XLSX, or print reports using the browser (Save as PDF where supported). These are training reports, not official books or a recoverable backup.</p>
      <label>Report to export <select v-model="exportType"><option value="basic-receipt">Basic Assamese cash book — জমা</option><option value="basic-payment">Basic Assamese cash book — খৰচ</option><option value="receipt">Receipt register</option><option value="payment">Payment register</option><option value="monthly">Monthly summary</option><option value="trial">Trial balance</option><option value="reconciliation">Reviewed interim reconciliation</option><option value="bank-timing">Reviewed bank timing worksheet</option><option value="journal">General journal — posted lines</option><option value="ledger">General ledger — selected account</option><option value="subsidiary">Subsidiary ledger — selected party/account</option><option value="parties">Party balances</option><option value="income">Income and expenditure</option><option value="position">Financial position</option><option value="as-of">Financial statements as of date</option><option value="movement">Period movement report</option></select></label>
      <button type="button" @click="exportCsv">Download report CSV</button> <button type="button" @click="printReports">Print reports / Save as PDF</button><p v-if="exportError" role="alert">{{exportError}}</p>
    </section>
    <section aria-label="Project backup"><h2>Local project backup and restore</h2><p>Download an unencrypted JSON backup of posted records and opening/closing facts. It contains financial data and source fingerprints, not images or raw OCR text. Keep it private. Reload discards unsaved changes. Save a portable backup or explicitly save a local snapshot.</p>
      <button type="button" @click="downloadBackup">Download project backup</button>
      <label>Select project backup <input type="file" accept=".json,application/json" :disabled="backupBusy" @change="selectBackup"></label>
      <label>Select year-end recovery package <input type="file" accept=".json,application/json" :disabled="backupBusy" @change="selectYearEndPackage"></label>
      <div v-if="yearEndPackage"><h3>Validated year-end package</h3><p>Closed {{yearEndPackage.closed.start}} to {{yearEndPackage.closed.end}} · Opening {{yearEndPackage.opening.start}} to {{yearEndPackage.opening.end}}. Choose one project to preview; nothing is restored automatically.</p>
      <button type="button" @click="chooseYearEndProject('closed')">Preview closed year</button><button type="button" @click="chooseYearEndProject('opening')">Preview next-year opening</button><button type="button" @click="clearBackupDraft">Discard year-end package</button></div>
      <p v-if="backupBusy" role="status">Validating backup…</p><p v-if="backupError" role="alert">{{backupError}}</p>
      <p>Journal capacity: {{project.entries.length}} / {{JOURNAL_ENTRY_LIMIT}} postings (including reversals). {{JOURNAL_ENTRY_LIMIT-project.entries.length}} slots remaining. A reversal needs one slot; reversing and replacing a posting needs two. At the limit, new postings and reversals are refused; keep correction headroom and export regular backups.</p>
      <div v-if="backupDraft"><h3>Validated backup preview</h3><p>{{backupDraft.profile}} · {{backupDraft.organisationId}} · {{backupDraft.start}} to {{backupDraft.end}} · {{backupDraft.entries.length}} postings · {{backupDraft.closure?'Closed':'Open'}}</p><p>Cash ₹{{money(balances(backupDraft).cash)}} · Bank ₹{{money(balances(backupDraft).bank)}}</p>
      <p>This will replace your entire current project, including unsaved data. Validation does not authenticate the original source records.</p>
      <label class="check"><input v-model="backupReviewed" type="checkbox"> I reviewed the backup and agree to replace this project</label><button type="button" :disabled="!backupReviewed||backupBusy" @click="applyBackup">Restore reviewed backup</button> <button type="button" @click="clearBackupDraft">Discard backup preview</button></div>
      <p v-if="backupStatus" role="status">{{backupStatus}}</p>
    </section>
    <section aria-label="Browser local storage"><h2>Optional device storage</h2>
      <p>Disabled by default. One unencrypted snapshot, up to 2 MiB, in this browser's IndexedDB. Anyone with access to this browser profile or same-origin scripts may access it. Do not use a shared device. Browser data can be evicted; keep a separate backup.</p>
      <label class="check"><input v-model="storageConsent" type="checkbox" :disabled="storageBusy"> Allow access to accounting storage on this browser</label>
      <button type="button" :disabled="!storageConsent||storageBusy" @click="withStorage('inspect')">Inspect saved project</button>
      <p v-if="storageBusy" role="status">Local storage operation in progress…</p>
      <p v-if="storageStatus" role="status">{{storageStatus}}</p><p v-if="storageError" role="alert">{{storageError}} — inspect again before retrying.</p>
      <div v-if="storageReady">
        <p v-if="savedProject">Saved snapshot: {{savedProject.profile}} · {{savedProject.start}} to {{savedProject.end}} · {{savedProject.entries.length}} postings · {{savedProject.closure?'Closed':'Open'}} · Cash ₹{{money(balances(savedProject).cash)}}</p>
        <p v-else>No saved snapshot.</p>
        <p>Saving replaces the inspected snapshot. Deleting removes the saved snapshot, not the current in-memory project. Clearing the training project does not delete a saved snapshot. Turning off access does not delete data.</p>
        <label class="check"><input v-model="storageReviewed" type="checkbox" :disabled="storageBusy"> I reviewed the current and saved project and approve the selected save or delete action</label>
        <button type="button" :disabled="!storageReviewed||storageBusy" @click="withStorage('save')">Save current project locally</button>
        <button type="button" :disabled="!savedProject||!storageReviewed||storageBusy" @click="withStorage('delete')">Delete saved project</button>
        <button type="button" :disabled="!savedProject||storageBusy||backupBusy" @click="previewSavedProject">Preview saved project for restore</button>
      </div>
    </section>
    <section aria-label="Offline static assets"><h2>Optional offline application assets</h2><p>On a dedicated accounting origin only. Normal online use loads OCR and PDF assets when needed. Optional offline preparation downloads the complete application, local OCR models and other static files; this is a larger one-time asset download. No images, OCR drafts or accounting records are cached by this worker. Browser eviction and software updates may interrupt offline access; maintain independent backups. First install online. Offline mode is not automatic financial storage.</p>
      <label class="check"><input v-model="offlineConsent" type="checkbox" :disabled="offlineBusy"> Allow accounting offline asset management on this browser</label>
      <button type="button" :disabled="!offlineConsent||offlineBusy" @click="manageOffline('install')">Prepare offline assets</button>
      <button type="button" :disabled="!offlineConsent||offlineBusy" @click="manageOffline('inspect')">Inspect offline assets</button>
      <button type="button" :disabled="!offlineConsent||offlineBusy" @click="manageOffline('clear')">Remove offline assets</button>
      <p v-if="offlineBusy" role="status">Offline asset operation in progress…</p><p v-if="offlineStatus" role="status">{{offlineStatus}}</p><p v-if="offlineError" role="alert">{{offlineError}}</p>
    </section>
    <section aria-label="Candidate notices">
      <h2>Training use, privacy and support</h2>
      <p>Development candidate — use synthetic practice records only. These notices describe the current candidate, not approved terms for a public production service.</p>
      <details><summary>Training use and limitations</summary>
        <p>Accounting Platform is an experimental browser-local tool for practising SHG and VO bookkeeping. It is not an official register, certified accounting service, independent audit or substitute for applicable reporting requirements. Check all entries, balances, source documents and OCR results. OCR can misread printed text, handwriting, dates and amounts. Do not rely on its outputs for actual financial decisions or official submissions.</p>
        <p>Keep independent copies of practice records you want to retain. Browser storage, device failures, software changes and cache removal can cause loss. The training journal is bounded; accuracy, capacity and availability are not guaranteed.</p>
      </details>
      <details><summary>Candidate privacy notice</summary>
        <p>Selected images and OCR text are processed on this device. The application does not intentionally send document contents or journal records to a server or external OCR service. The hosting provider receives ordinary website requests and may process connection information, such as IP address and request metadata, under its own policies. This is not a promise of anonymous or unlogged hosting.</p>
        <p>Unsaved project records are held in memory and lost on reload. Optional local project storage requires explicit action and can be inspected, restored or deleted using project storage controls. Local browser storage is not encrypted by this application or protected by an application login. Anyone with access to the browser profile may be able to access it. Offline preparation caches static application assets and recognition models, not selected images or journal data.</p>
        <p>Downloaded JSON backups and reports remain on your device; they may contain financial details and source fingerprints. They are not encrypted by this application. Clearing a project or deleting its device snapshot does not delete exported files, browser downloads or copies elsewhere. Clear the selected image and project, delete any saved snapshot, and use offline removal controls as appropriate on shared devices. Do not enter real member or organisation information in this candidate.</p>
      </details>
      <details><summary>OCR software and language-data notices</summary>
        <p>This candidate uses Tesseract.js and locally staged English and Assamese language data. The upstream language-data license and exact artifact provenance are available below. These documents are evidence for redistribution review, not a declaration that every third-party or source-rights requirement is cleared.</p>
        <p><a href="/ocr/tessdata-upstream-LICENSE.txt" download>Upstream tessdata Apache-2.0 license</a> · <a href="/ocr/manifest.json" download>OCR asset and provenance manifest</a></p>
      </details>
      <details><summary>Support and reporting issues</summary>
        <p>During development, report reproducible problems through the <a href="https://github.com/Rofikali/product-platform/issues" target="_blank" rel="noopener noreferrer">Product Platform public issue tracker</a>. Use synthetic examples only; do not include financial records, names, IDs, document images, backups, credentials or private contact information. Do not publish security exploit details in a public issue. A verified private support and security contact and operator details must be established before public release.</p>
      </details>
      <details><summary>অসমীয়া — প্ৰশিক্ষণ আৰু গোপনীয়তা</summary>
        <p>এইটো কেৱল অনুশীলনৰ বাবে পৰীক্ষামূলক সঁজুলি। প্ৰকৃত সদস্যৰ তথ্য, বিত্তীয় নথি বা ব্যক্তিগত ছবি ব্যৱহাৰ নকৰিব। ই কোনো চৰকাৰী হিচাপ বহী বা নিৰীক্ষণৰ প্ৰমাণপত্ৰ নহয়। ছবিৰ পৰা পঢ়া আখৰ আৰু সংখ্যাবোৰ নিজে পৰীক্ষা কৰক।</p>
        <p>ছবি আৰু হিচাপৰ তথ্য এই ডিভাইচতে প্ৰক্ৰিয়া কৰা হয়। সংৰক্ষণ নকৰা তথ্য পৃষ্ঠা পুনৰ লোড কৰিলে হেৰাব পাৰে। স্থানীয় সংৰক্ষণ আৰু ডাউনলোড কৰা ফাইল এই সঁজুলিয়ে এনক্ৰিপ্ট নকৰে। ৰাজহুৱা সমস্যা প্ৰতিবেদনত ব্যক্তিগত তথ্য নিদিব। অসমীয়া শব্দ আৰু জাননী স্থানীয় পৰ্যালোচনাৰ অপেক্ষাত আছে।</p>
      </details>
    </section>
    <footer>Provisional training format. Real financial records and official register validation are outside this candidate.</footer>
    </template>
  </main>
</template>
<style>
*{box-sizing:border-box}body{margin:0;background:#f5f7f8;color:#172a33;font:16px system-ui,sans-serif}main{max-width:1120px;margin:auto;padding:24px}header{border-bottom:1px solid #ccd8de;margin-bottom:20px}header p:first-child{font-size:12px;letter-spacing:1px;font-weight:700}h1{font-size:32px;margin:8px 0}h2{font-size:20px}section{background:white;border:1px solid #ccd8de;border-radius:8px;padding:16px;margin:16px 0}.settings,form{display:flex;flex-wrap:wrap;align-items:end;gap:14px}label{display:grid;gap:6px}input,select,button{font:inherit;padding:9px;border:1px solid #7c929c;border-radius:5px;background:white;color:inherit;max-width:100%}button{background:#164c58;color:white;cursor:pointer}button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #167a86;outline-offset:2px}.check{display:flex;align-items:center}.summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px}.summary div{padding:14px;background:white;border:1px solid #ccd8de;border-radius:8px}.summary strong{display:block;font-size:22px;margin-top:5px}.table-scroll{overflow:auto}table{border-collapse:collapse;width:100%;white-space:nowrap}td,th{border:1px solid #ccd8de;padding:10px;text-align:left}th{background:#eef4f5}p[role=alert]{color:#a02020}footer{font-size:14px;color:#455c65}
fieldset{border:1px solid #ccd8de;border-radius:6px;padding:12px;min-width:0;width:100%}.opening-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:12px;align-items:end}.opening-party{margin-top:12px}.opening-actions{display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin-top:16px}fieldset:disabled button{opacity:.55;cursor:not-allowed}dl{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px}dd{margin:0;font-variant-numeric:tabular-nums}
.document-preview{display:block;max-width:100%;max-height:520px;object-fit:contain;margin:12px auto;background:#fff;border:1px solid #ccd8de}.image-workspace{margin:12px 0}caption{text-align:left;font-weight:700;padding:10px 0}tfoot{font-weight:700}
.image-digests{grid-template-columns:1fr}.image-digests dd{overflow-wrap:anywhere;font-family:monospace;font-size:12px}
.ocr-field-workspace{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:16px;margin:16px 0}.ocr-field-workspace>div{min-width:0}.ocr-field-workspace input{min-width:110px;width:100%}.basic-cashbook-page{margin:16px 0}.basic-cashbook-page table{table-layout:fixed;min-width:760px;white-space:normal}.basic-cashbook-page th,.basic-cashbook-page td{border:1px solid #7c929c;overflow-wrap:anywhere;height:36px}.basic-cashbook-page th{background:#fff}.basic-cashbook-page td:nth-child(n+5){text-align:right}.basic-cashbook-page caption{text-align:center;font-size:18px}.asrlm-page-heading{text-align:center}.asrlm-page-heading h3{margin:3px 0}.asrlm-page-heading p{font-weight:700;color:#a02020}.basic-cashbook [aria-pressed="true"]{outline:2px solid #167a86;outline-offset:2px}.ocr-panel{margin-top:20px}.ocr-panel textarea{width:100%;font:inherit;resize:vertical}.ocr-hash{overflow-wrap:anywhere;font-family:monospace;font-size:12px}
@media screen{main.simple-asrlm{max-width:1440px}main.simple-asrlm>section:not(.settings):not(.primary-asrlm):not(.asrlm-reviewed-source):not([aria-label="Candidate notices"]),main.simple-asrlm>.summary,main.simple-asrlm>.accounting-summary-heading{display:none}.simple-asrlm .document-preview{max-height:300px}.asrlm-direct-upload{display:grid;gap:10px;max-width:760px}.asrlm-direct-upload>select{width:max-content}.asrlm-draft .table-scroll{margin:12px 0}.asrlm-draft table{min-width:950px;table-layout:fixed;white-space:normal}.asrlm-draft th{overflow-wrap:anywhere}.asrlm-draft td{padding:3px}.asrlm-draft input{width:100%;min-width:0;padding:7px 4px;font-size:14px}.asrlm-draft caption,.asrlm-saved-table caption{text-align:center;font-size:18px}.asrlm-review>summary{font-size:20px;font-weight:700;cursor:pointer}.asrlm-reviewed-source button,.asrlm-draft button{margin:4px}.asrlm-saved-table{white-space:normal;min-width:760px}.asrlm-saved-table td{height:30px}button:disabled{opacity:.55;cursor:not-allowed}}
@media screen{.upload-page{border-top:1px solid #ccd8de;margin-top:20px;padding-top:12px}.upload-page .check{justify-content:flex-start;gap:8px}.upload-page button{margin:5px 4px 5px 0}.upload-page .document-preview{max-height:650px}.upload-page .asrlm-draft table{min-width:950px}}
@page asrlmSource{size:A4 portrait;margin:12mm}
.cash-supplement-row{border:1px solid #aaa;padding:0.75rem;margin:0.5rem 0}.bank-workspace .bank-print-content{display:none}.simple-asrlm .bank-workspace .document-preview{max-height:740px}.bank-register-preview table{min-width:850px;table-layout:fixed}.bank-register-preview th,.bank-register-preview td{overflow-wrap:anywhere;white-space:normal}.bank-workspace td input{min-width:100px;width:100%}.bank-workspace .table-scroll{margin:10px 0}
@page bankRegister{size:A4 portrait;margin:12mm}
@media print{
 body:has(main.bank-draft-print){page:bankRegister;margin:0;padding:0;background:white}
 main.bank-draft-print{page:bankRegister;display:block;margin:0;padding:0;max-width:none}
 main.bank-draft-print>:not(.bank-workspace){display:none!important}
 main.bank-draft-print>.bank-workspace{display:block!important;border:0;border-radius:0;padding:0;margin:0}
 main.bank-draft-print>.bank-workspace>:not(.bank-print-content){display:none!important}
 main.bank-draft-print .bank-print-content{display:block!important}
 main.bank-draft-print .bank-print-page{break-after:page}
 main.bank-draft-print .bank-print-page:last-child{break-after:auto}
 main.bank-draft-print .bank-print-page h2{font-size:13pt;margin:0 0 3mm}
 main.bank-draft-print .bank-print-page h3{font-size:11pt;margin:2mm 0}
 main.bank-draft-print .bank-print-page p{font-size:8pt;margin:1mm 0;overflow-wrap:anywhere}
 main.bank-draft-print table{width:100%;min-width:0;white-space:normal;table-layout:fixed;font-size:8pt}
 main.bank-draft-print td,main.bank-draft-print th{overflow-wrap:anywhere;border:1px solid #333;padding:1.5mm}
 main.bank-draft-print th{font-size:7pt}
 main.bank-draft-print .annual-bank-page td{color:#153a83;min-height:5mm;height:5mm;padding:0.7mm}
 main.bank-draft-print .annual-bank-page th{padding:0.7mm}
}
@media print{main.asrlm-source-print>header,main.asrlm-source-print>section:not(.asrlm-reviewed-source),main.asrlm-source-print>.summary,main.asrlm-source-print>footer{display:none!important}main.asrlm-source-print>section.asrlm-reviewed-source{display:block!important;border:0;padding:0;margin:0}main.asrlm-source-print>.asrlm-reviewed-source>:not(.asrlm-print-content){display:none!important}.asrlm-print-sheet{page:asrlmSource;break-after:page}.asrlm-print-sheet:last-child{break-after:auto}.asrlm-print-sheet table{width:100%;min-width:0;table-layout:fixed;font-size:8pt;white-space:normal}.asrlm-print-sheet td,.asrlm-print-sheet th{border:1px solid #222;overflow-wrap:anywhere;padding:2mm;height:8mm}.asrlm-print-sheet caption{font-weight:700;font-size:12pt;text-align:center}.asrlm-print-sheet .asrlm-page-heading h3{font-size:12pt}.asrlm-print-sheet .asrlm-page-heading p{font-size:8pt}.asrlm-print-sheet>p{font-size:8pt;overflow-wrap:anywhere}}
@media print{@page{size:A4 landscape;margin:10mm}body{background:white;color:black;font-size:10pt}main{max-width:none;padding:0}main>section:not(.print-report){display:none!important}main>.summary{display:none}main>.print-report{border:0;padding:0;margin:10mm 0;break-before:page}.table-scroll{overflow:visible}table{white-space:normal;width:100%;font-size:8pt;table-layout:auto}th,td{padding:4px;overflow-wrap:anywhere}thead{display:table-header-group}tr{break-inside:avoid}h2{break-after:avoid}button,input,select,textarea{display:none!important}}
@media screen{.asrlm-draft input[aria-invalid="true"]{outline:2px solid #b45309;outline-offset:-2px;background:#fff7ed;color:#17212b}.asrlm-correction-panel{border:1px solid #b45309;padding:12px;margin:12px 0}.asrlm-correction-panel li{margin:8px 0}.asrlm-correction-panel select{max-width:100%}}
</style>
