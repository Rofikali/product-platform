import {printedReportingYear,annualSheetRange,bankActivity,bankFieldView,bankFieldAlternative,originalBankRegion,estimateBankTilt,bankEditSummary,reviewWindow,sourceMatches,findBankMovements,balanceSheets,checkFinacleSource,statementHints,annualScopeLabel,checkStatementControls,finaclePurpose,sampleAccountingPdfRaster,PDF_RASTER_SAMPLE_STRIP_ROWS,compileFinacleAdapter,FINACLE_ADAPTER,finacleInitialScannedLayout,compareFinacleCandidates,describeFinacleComparison,finaclePreprocessPixels,suggestFinacleColumnLayout,finacleNumericRegion,finacleNumericAlternative} from '../src/config.ts'
import {finacleParticipantReport} from '../src/config.ts'
import {type FinaclePartyBankInput,type FinaclePartyLedgerInput} from '../src/config.ts'
import {matchedBankDraft,finacleDigitalBatch} from '../src/config.ts'
import {generatePracticeBook,PRACTICE_NOTICE,type PracticeSettings} from '../src/core.ts'
import test from 'node:test'
import {plannedMeeting,bankReviewTargets,bankObservations,registerMonthLabel,registerRows,registerHeadings,selectAnnualSheets,finacleAnnualDraft,finacleAnnualPages,projectFinacleCashSupplement,type FinacleCashSupplement} from '../src/config.ts'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {openingPartyMaps,OPENING_PARTY_ROW_LIMIT,BANK_TIMING_ITEM_LIMIT,bankTimingReconciliation,bankTimingCandidates,depositTimingCandidates,JOURNAL_ENTRY_LIMIT,OPENING_PARTY_MAP_LIMIT,YEAR_END_PACKAGE_BYTES,balances,carryForward,closePeriod,correctPosting,createProject,csvReport,financialYear,financialSnapshotAsOf,generalLedger,journalLines,ledgerAccounts,parseRupees,partyLedger,periodMovement,post,postBatch,possibleDuplicates,projectViews,reconcile,reconcileAsOf,registerBook,reports,restoreBackup,restoreYearEndPackage,reverse,serializeBackup,serializeYearEndPackage,spreadsheetCells,type Input,type Project} from '../src/core.ts'
import {validateAccountingPdfPage,validateAccountingPdfBatch,type AccountingPdfPage,looksLikeFinacleStatement,extractFinacleHeaderCandidates,extractFinacleSpatialHeaderCandidates,finacleScannedLayout,suggestFinacleHeaderTop,extractFinaclePageLines,assembleFinacleLines,assembleFinacleLineReview,finacleCreditAmount,finacleMonthlyReport,finacleParticularsSuggestion,validateFinacleParticulars,projectFinacleBankDraft,type FinacleBankStatement,planAsrlmSplit,asrlmSourceConflicts,type AsrlmSplitSource,measureAsrlmCellAccuracy,measureAsrlmReferenceJson,asrlmTextTargets,asrlmTextCandidate,ASRLM_TEXT_RETRY_LIMIT,asrlmNumericTargets,asrlmNumericCandidate,ASRLM_NUMERIC_RETRY_LIMIT,suppressAsrlmGridLines,suggestGridDeskew,asrlmSummaryProgress,asrlmReviewIssues,ASRLM_AI_DRAFT_LIMIT,asrlmAiPrompt,parseAsrlmAiDraft,asrlmAiHasUnclear,captureAsrlmPage,reconcileAsrlmSourcePair,asrlmSourceCsvRows,compileAsrlmFormat,asrlmPhysicalColumns,asrlmPageCrop,asrlmTitleCrop,detectAsrlmSide,projectAsrlmFullPage,asrlmDisplayDate,extractAsrlmBody,reviewAsrlmBody,compileBookConfig,extractConfiguredTable,formatIsoDateCandidate,mapOcrDraft,mapOcrTable,measureOcrQuality,type ProfileId} from '../src/config.ts'
const read=(p:string)=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'))
for(const filename of ['shg-fy-2025-26.json','vo-fy-2025-26.json'])test(filename+' journal projections',()=>{
 const f=read('../../../fixtures/accounting/'+filename)
 let p=createProject(f.kind,'TRAINING',f.period.start,f.period.end,f.opening)
 for(const t of f.transactions)p=post(p,{...t,reference:t.id,verified:true})
 const b=balances(p),e=f.expected
 for(const k of ['cash','bank','loans','savings','interest','expenses','fund','assets'] as const)assert.equal(b[k],e[k],k)
 assert.equal(b.rows.reduce((n,r)=>n+r.receipt,0),e.cashReceipts)
 assert.equal(b.rows.reduce((n,r)=>n+r.payment,0),e.cashPayments)
 for(const entry of p.entries)assert.equal(entry.lines.reduce((n,l)=>n+l.debit-l.credit,0),0)
})
const fresh=(profile:ProfileId='SHG')=>createProject(profile,'TRAINING','2025-04-01','2026-03-31',{cash:100000,bank:0,loans:{},savings:{},fund:100000})
const sample:Input={id:'T1',date:'2025-04-05',kind:'loan',amount:10000,party:'M01',reference:'R1',verified:true}
test('posting immutable and rejects invalid review, amounts, dates, party and duplicates',()=>{
 const p=fresh(),q=post(p,sample)
 assert.equal(p.entries.length,0);assert.equal(balances(q).cash,90000);assert.equal(balances(q).loans,10000)
 for(const t of [{...sample,verified:false},{...sample,amount:1.5},{...sample,amount:Infinity},{...sample,date:'2025-02-30'},{...sample,date:'2027-04-01'},{...sample,party:'SHG01'},{...sample,amount:100001},{...sample,kind:'principal' as const}])assert.throws(()=>post(p,t))
 assert.throws(()=>post(q,sample));assert.throws(()=>post(fresh('VO'),sample))
 assert.equal(p.entries.length,0)
})
test('contra transfer has no income or expense',()=>{
 const p=post(fresh(),{...sample,kind:'deposit',party:undefined})
 const b=balances(p);assert.equal(b.cash,90000);assert.equal(b.bank,10000);assert.equal(b.surplus,0);assert.equal(b.assets,100000)
})
test('exact Assamese and ASCII decimals',()=>{
 assert.equal(parseRupees('১২৩.৪৫'),12345);assert.equal(parseRupees('0.01'),1)
 for(const x of ['0','1.001','1e3','-1','1,000','NaN',''])assert.throws(()=>parseRupees(x))
})
test('strict configuration, labels and order',()=>{
 const f=read('../config/cash-book.json'),c=compileBookConfig(f)
 assert.equal(c.profiles.length,2);assert.ok(Object.isFrozen(c.columns))
 f.fields[0].en='New date';f.columns.reverse()
 const changed=compileBookConfig(f);assert.equal(changed.fields[0].en,'New date');assert.equal(changed.columns[0],'bankBalance')
 for(const bad of [{...f,version:3},{...f,extra:true},{...f,columns:f.columns.map(()=> 'date')},{...f,fields:f.fields.map((x:object)=>({...x,formula:'eval'}))}])assert.throws(()=>compileBookConfig(bad))
})

for(const filename of ['shg-fy-2025-26.json','vo-fy-2025-26.json'])test(filename+' derived annual reports',()=>{
 const f=read('../../../fixtures/accounting/'+filename)
 let p=createProject(f.kind,'TRAINING',f.period.start,f.period.end,f.opening)
 for(const t of f.transactions)p=post(p,{...t,reference:t.id,verified:true})
 const b=reports(p),e=f.expected
 assert.equal(b.months.length,12)
 assert.deepEqual(b.months.map(m=>m.closingCash),e.monthlyCash)
 assert.equal(b.totals.cashReceipts,e.cashReceipts);assert.equal(b.totals.cashPayments,e.cashPayments)
 assert.equal(b.totals.externalPayments,e.cashPayments-b.totals.bankReceipts)
 assert.equal(b.debit,b.credit)
 assert.equal(b.position.assets,e.assets);assert.equal(b.position.liabilitiesAndFunds,e.assets)
 assert.equal(b.partyBalances.reduce((s,x)=>s+x.loan,0),e.loans)
 assert.equal(b.partyBalances.reduce((s,x)=>s+x.savings,0),e.savings)
})
test('financial year, opening funds and missing month reporting',()=>{
 assert.deepEqual(financialYear(2026),{start:'2026-04-01',end:'2027-03-31'})
 for(const y of [0,2026.5,9999,NaN])assert.throws(()=>financialYear(y))
 assert.equal(parseRupees('০',true),0);assert.throws(()=>parseRupees('0'))
 const period=financialYear(2026)
 const p=createProject('VO','TRAINING',period.start,period.end,{cash:1000,bank:2000,loans:{SHG01:4000},savings:{SHG01:5000},fund:2000})
 const r=reports(p);assert.equal(r.position.assets,7000);assert.equal(r.position.liabilitiesAndFunds,7000)
 assert.equal(r.months.length,12);assert.ok(r.months.every(m=>m.entries===0&&m.closingCash===1000&&m.closingBank===2000))
 assert.throws(()=>createProject('VO','TRAINING',period.start,period.end,{cash:1000,bank:2000,loans:{SHG01:4000},savings:{SHG01:5000},fund:0}))
})

test('append-only correction preserves original and restores account values',()=>{
 const p=post(fresh(),sample)
 const input={id:'T2',date:'2025-04-06',originalId:'T1',reference:'V2',reason:'Duplicate training record',verified:true}
 const q=reverse(p,input)
 assert.equal(p.entries.length,1);assert.equal(q.entries.length,2)
 assert.equal(q.entries[0],p.entries[0]);assert.equal(q.entries[1]?.reversalOf,'T1')
 assert.equal(q.entries[1]?.reason,input.reason)
 assert.equal(balances(q).cash,100000);assert.equal(balances(q).loans,0)
 assert.equal(reports(q).totals.externalPayments,10000);assert.equal(reports(q).totals.externalReceipts,10000)
 for(const bad of [{...input,verified:false},{...input,reason:''},{...input,originalId:'unknown'},{...input,date:'2025-04-01'}])assert.throws(()=>reverse(p,bad))
 assert.throws(()=>reverse(q,{...input,id:'T3'}),/INVALID_REVERSAL_TARGET/)
 assert.throws(()=>reverse(q,{...input,id:'T3',originalId:'T2'}),/INVALID_REVERSAL_TARGET/)
})
test('contra reversal is not external movement and consumed funds cannot be reversed blindly',()=>{
 const p=post(fresh(),{...sample,kind:'deposit',party:undefined})
 const q=reverse(p,{id:'T2',date:'2025-04-06',originalId:'T1',reference:'V2',reason:'Bank correction',verified:true})
 const b=reports(q);assert.equal(b.totals.externalPayments,0);assert.equal(b.totals.externalReceipts,0)
 assert.equal(b.position.cash,100000);assert.equal(b.position.bank,0)
 const loan=post(fresh(),sample)
 const recovered=post(loan,{...sample,id:'T2',kind:'principal',date:'2025-04-06'})
 assert.throws(()=>reverse(recovered,{id:'T3',date:'2025-04-07',originalId:'T1',reference:'V3',reason:'Invalid order',verified:true}),/INSUFFICIENT_BALANCE/)
})
test('period closure requires evidence, independent matching balances and explicit review',()=>{
 const p=post(fresh(),sample)
 const input={date:p.end,cash:90000,bank:0,evidence:'Training cash count and bank statement',verified:true,recordsReviewed:true,partiesReviewed:true}
 assert.equal(reconcile(p,89999,0).cashDifference,-1);assert.equal(reconcile(p,90000,0).matched,true)
 for(const x of [{...input,cash:89999},{...input,bank:1},{...input,verified:false},{...input,recordsReviewed:false},{...input,partiesReviewed:false},{...input,date:p.start},{...input,evidence:''}])assert.throws(()=>closePeriod(p,x))
 const q=closePeriod(p,input);assert.equal(p.closure,undefined);assert.equal(q.closure?.entries,1)
 assert.ok(Object.isFrozen(q.closure));assert.equal(reports(q).closure?.verified,true)
 assert.throws(()=>post(q,{...sample,id:'T2'}),/PERIOD_CLOSED/)
 assert.throws(()=>reverse(q,{id:'T2',date:p.end,originalId:'T1',reason:'Correction',reference:'V2',verified:true}),/PERIOD_CLOSED/)
 assert.throws(()=>closePeriod(q,input),/PERIOD_CLOSED/)
})

test('two-sided register balances cash and bank and preserves source fields',()=>{
 const p=post(fresh(),{...sample,meetingDate:'2025-04-07',ledgerFolio:'L3'})
 const q=post(p,{...sample,id:'T2',date:'2025-04-08',kind:'deposit',party:undefined})
 const r=registerBook(q)
 assert.deepEqual(r.totals.receipt,r.totals.payment)
 assert.deepEqual(r.totals.receipt,{cash:100000,bank:10000,total:110000})
 assert.equal(r.payment.find(x=>x.id==='T1')?.meetingDate,'2025-04-07')
 assert.equal(r.payment.find(x=>x.id==='T1')?.ledgerFolio,'L3')
 assert.equal(r.receipt.find(x=>x.id==='T2')?.meetingDate,'')
 assert.equal(r.payment.at(-1)?.type,'closing')
 assert.equal(reports(q).totals.externalPayments,10000)
 const z=reverse(q,{id:'T3',date:'2025-04-09',originalId:'T1',reason:'Correction',reference:'V3',verified:true})
 assert.equal(registerBook(z).receipt.find(x=>x.id==='T3')?.ledgerFolio,'')
 for(const t of [{...sample,meetingDate:'2025-04-04'},{...sample,meetingDate:'2026-04-01'},{...sample,ledgerFolio:''}])assert.throws(()=>post(fresh(),t))
})
test('register configuration rejects unknown fields and official claims',()=>{
 const f=read('../config/cash-book.json'),c=compileBookConfig(f)
 assert.equal(c.register.columns.length,7);assert.ok(Object.isFrozen(c.register.columns))
 f.register.columns.reverse();assert.equal(compileBookConfig(f).register.columns[0]?.id,'total')
 assert.throws(()=>compileBookConfig({...f,register:{...f.register,status:'official'}}))
 assert.throws(()=>compileBookConfig({...f,register:{...f.register,columns:f.register.columns.map((x:object)=>({...x,id:'cash'}))}}))
})

test('configuration-driven single transaction mapping, explicit Assamese numerals and aliases',()=>{
 const c=compileBookConfig(read('../config/cash-book.json'))
 const t=mapOcrDraft(c,'Date: 2025-04-05\nType: Savings\nAmount: 1000\nMember ID: M01\nReceipt: R1','SHG')
 assert.deepEqual(t,{date:'2025-04-05',kind:'savings',amount:'1000',party:'M01',reference:'R1'})
 const a=mapOcrDraft(c,'তাৰিখ: ২০২৫-০৪-০৫\nলেনদেনৰ প্ৰকাৰ: সঞ্চয়\nটকা: ১২৩.৪৫\nগোট নম্বৰ: SHG০১\nৰচিদ নম্বৰ: R2','VO')
 assert.equal(a.amount,'123.45');assert.equal(a.party,'SHG01');assert.equal(parseRupees(a.amount),12345)
 const f=read('../config/cash-book.json');f.ocrMapping.fields.date.push('Dated')
 assert.equal(mapOcrDraft(compileBookConfig(f),'Dated: 2025-04-05\nType: Expense\nAmount: 1\nVoucher: V1','SHG').kind,'expense')
 f.ocrMapping.fields.amount.push('Date');assert.throws(()=>compileBookConfig(f))
})
test('mapping rejects missing, ambiguous, unlabelled and invalid values',()=>{
 const c=compileBookConfig(read('../config/cash-book.json'))
 const t='Date: 2025-04-05\nType: Savings\nAmount: 1000\nMember ID: M01\nReceipt: R1'
 for(const x of ['SAVINGS 1000',t.replace('Amount: 1000\n',''),t+'\nAmount: 2',t.replace('Type: Savings','Type: Unknown'),t.replace('1000','1,000'),t.replace('1000','1?00'),t.replace('1000','0'),t.replace('2025-04-05','2025-02-30'),t.replace('M01','SHG01'),t+'\nUnknown: x',t+'\nMeeting date: 2025-04-04'])assert.throws(()=>mapOcrDraft(c,x,'SHG'))
})
test('source evidence requires reviewed posting, is immutable, and rejects exact repeated draft',()=>{
 const p=fresh(),source={originalSha256:'a'.repeat(64),previewSha256:'b'.repeat(64),draftSha256:'c'.repeat(64)}
 assert.throws(()=>post(p,{...sample,source,verified:false}),/REVIEW_REQUIRED/)
 assert.throws(()=>post(p,{...sample,source:{...source,draftSha256:'invalid'}}),/INVALID_SOURCE_EVIDENCE/)
 const q=post(p,{...sample,source});assert.ok(Object.isFrozen(q.entries[0]?.source))
 source.previewSha256='d'.repeat(64);assert.equal(q.entries[0]?.source?.previewSha256,'b'.repeat(64))
 assert.throws(()=>post(q,{...sample,id:'T2',source}),/DUPLICATE_SOURCE_DRAFT/)
 assert.equal(p.entries.length,0);assert.equal(q.entries.length,1)
})

test('explicit tabular mapping respects column order, optional blanks and Assamese aliases',()=>{
 const c=compileBookConfig(read('../config/cash-book.json'))
 const t='Date\tType\tAmount\tMember ID\tReceipt\tLedger folio\n2025-04-05\tSavings\t1000\tM01\tR1\tL1\n2025-04-06\tExpense\t20\t\tV2\t'
 const rows=mapOcrTable(c,t,'SHG')
 assert.equal(rows.length,2);assert.equal(rows[0]?.ledgerFolio,'L1');assert.equal(rows[1]?.party,undefined)
 assert.equal(rows[1]?.ledgerFolio,undefined);assert.equal(rows[1]?.kind,'expense')
 const a=mapOcrTable(c,'তাৰিখ\tলেনদেনৰ প্ৰকাৰ\tটকা\tগোট নম্বৰ\tৰচিদ নম্বৰ\n২০২৫-০৪-০৫\tসঞ্চয়\t১০০\tSHG০১\tR1','VO')
 assert.equal(a[0]?.amount,'100');assert.equal(a[0]?.party,'SHG01')
 for(const bad of [t.replace('Member ID','Amount'),t.replace('Date','Unknown'),t.replace('1000',''),t.replace('V2\t','V2'),t.replace('2025-04-06','2025-02-30'),t.replaceAll('\t',' '),t+'\ninvalid'])assert.throws(()=>mapOcrTable(c,bad,'SHG'))
})
test('batch posting is atomic and rejects unreviewed or invalid later entries',()=>{
 const p=fresh(),a={...sample,kind:'savings' as const},b={...sample,id:'T2',date:'2025-04-06'}
 const q=postBatch(p,[a,b],true)
 assert.equal(q.entries.length,2);assert.equal(balances(q).cash,100000)
 assert.throws(()=>postBatch(p,[a,b],false),/BATCH_REVIEW_REQUIRED/)
 assert.throws(()=>postBatch(p,[a,{...b,amount:9999999}],true),/INSUFFICIENT_BALANCE/)
 assert.throws(()=>postBatch(p,[a,{...b,id:a.id}],true),/DUPLICATE_OR_INVALID_ID/)
 assert.throws(()=>postBatch(p,[],true),/BATCH_LIMIT/)
 assert.equal(p.entries.length,0);assert.equal(balances(p).cash,100000)
})
test('CSV uses exact decimal amounts, quotes text and neutralizes formula prefixes',()=>{
 assert.equal(csvReport([['Label','INR'],['সঞ্চয়',12345],['-negative',-1],[' =SUM(1,2)',0],['a"b',100]]),
 '\uFEFF"Label","INR"\r\n"সঞ্চয়",123.45\r\n"\'-negative",-0.01\r\n"\' =SUM(1,2)",0.00\r\n"a""b",1.00\r\n')
 for(const t of ['=1','+1','-1','@x','\tA','＝1'])assert.ok(csvReport([[t]]).startsWith('\uFEFF"\''))
 assert.throws(()=>csvReport([['a'],['b','c']]),/CSV_COLUMN_MISMATCH/)
 assert.throws(()=>csvReport([[0.1]]),/MONEY_LIMIT/)
})

test('configured OCR word geometry maps explicit header and rows, rejects ambiguous layout',()=>{
 const c=compileBookConfig(read('../config/cash-book.json'))
 const h='level\tpage_num\tblock_num\tpar_num\tline_num\tword_num\tleft\ttop\twidth\theight\tconf\ttext'
 const word=(x:number,y:number,w:number,value:string)=>[5,1,1,1,1,1,x,y,w,20,92,value].join('\t')
 const header=[word(10,10,40,'Date'),word(230,10,40,'Type'),word(450,10,70,'Amount'),word(620,10,50,'Party'),word(810,10,70,'Receipt')]
 const row=[word(10,50,100,'2025-04-05'),word(230,50,80,'Savings'),word(450,50,40,'1000'),word(620,50,40,'M01'),word(810,50,30,'R1')]
 const t=[h,...header,...row].join('\n'),result=extractConfiguredTable(c,t,1000,100)
 assert.equal(result.rows,1);assert.equal(result.minimumConfidence,92)
 assert.deepEqual(result.regions[0]?.[0],{left:0,top:40,width:220,height:60});assert.ok(Object.isFrozen(result.regions[0]?.[0]))
 assert.deepEqual(extractConfiguredTable(c,[['1','1','0','0','0','0','0','0','1000','100','-1',''].join('\t'),...header,...row].join('\n')+'\n',1000,100),result)
 assert.throws(()=>extractConfiguredTable(c,t.replace(h,'unexpected header'),1000,100),/OCR_GEOMETRY_FORMAT/)
 assert.deepEqual(mapOcrTable(c,result.text,'SHG')[0],{date:'2025-04-05',kind:'savings',amount:'1000',party:'M01',reference:'R1'})
 for(const bad of [t.replace('Date','Unknown'),t.replace(word(450,50,40,'1000'),word(430,50,40,'1000')),t.replace(word(10,50,100,'2025-04-05'),word(10,95,100,'2025-04-05')),t.replace(word(620,50,40,'M01'),word(620,24,40,'M01'))])assert.throws(()=>extractConfiguredTable(c,bad,1000,100))
 const f=read('../config/cash-book.json');f.ocrMapping.tableColumns[0].end=0;assert.throws(()=>compileBookConfig(f))
})

test('versioned backup replays original source, reversal and closure without trusted derived lines',()=>{
 const p=post(fresh(),{...sample,source:{originalSha256:'a'.repeat(64),previewSha256:'b'.repeat(64),draftSha256:'c'.repeat(64)},meetingDate:'2025-04-06',ledgerFolio:'L1'})
 const q=reverse(p,{id:'T2',date:'2025-04-07',originalId:'T1',reference:'V2',reason:'Training correction',verified:true})
 const closed=closePeriod(q,{date:q.end,cash:100000,bank:0,evidence:'Training evidence',verified:true,recordsReviewed:true,partiesReviewed:true})
 const text=serializeBackup(closed),restored=restoreBackup(text)
 assert.deepEqual(restored,closed);assert.deepEqual(reports(restored),reports(closed))
 assert.ok(Object.isFrozen(restored.entries[0]?.source));assert.ok(Object.isFrozen(restored.closure))
 assert.ok(!text.includes('"lines"'));assert.ok(!text.includes('"verified"'))
 assert.throws(()=>post(restored,{...sample,id:'T3'}),/PERIOD_CLOSED/)
})
test('backup rejects unsupported schema, tampered amounts, dates, reversals, closure and limits',()=>{
 const p=post(fresh(),sample),text=serializeBackup(p)
 const modify=(fn:(x:any)=>void)=>{const x=JSON.parse(text);fn(x);return JSON.stringify(x)}
 for(const bad of ['{', '[]',modify(x=>x.version=2),modify(x=>x.entries[0].lines=[]),modify(x=>x.entries[0].amount=-1),modify(x=>x.entries[0].amount='100'),modify(x=>x.entries[0].date='2027-01-01'),modify(x=>x.entries.push(x.entries[0])),modify(x=>x.entries.push({id:'T2',date:'2025-04-06',reference:'V2',reversalOf:'unknown',reason:'Correction'})),modify(x=>x.opening.cash=1),modify(x=>x.closure={date:p.end,cash:0,bank:0,evidence:'False count'}),modify(x=>x.entries=Array(1001).fill(x.entries[0])),modify(x=>x.opening.loans=JSON.parse('{"__proto__":1}')),'x'.repeat(2*1024*1024+1)])assert.throws(()=>restoreBackup(bad))
 assert.deepEqual(restoreBackup(text),p)
})

test('XLSX cell conversion preserves numeric rupees and literal text without formulas',()=>{
 const cells=spreadsheetCells([['Label','INR'],['সঞ্চয়',12345],['=SUM(1,2)',-1],['001',0]])
 assert.deepEqual(cells[1]?.[1],{value:123.45,type:Number,format:'0.00'})
 assert.deepEqual(cells[2]?.[0],{value:'=SUM(1,2)',type:String,format:'@'})
 assert.deepEqual(cells[2]?.[1],{value:-0.01,type:Number,format:'0.00'})
 assert.deepEqual(cells[3]?.[0],{value:'001',type:String,format:'@'})
 for(const rows of [[],[['a'],['b','c']],[[0.1]],[['a\u0000b']],[['x'.repeat(4097)]],Array.from({length:3003},()=>['a'])])assert.throws(()=>spreadsheetCells(rows))
})

test('short Assamese table headers map exact financial facts with no inferred fields',()=>{
 const c=compileBookConfig(read('../config/cash-book.json'))
 const text='তাৰিখ\tপ্ৰকাৰ\tটকা\tসদস্য\tৰচিদ\n২০২৫-০৪-০৫\tসঞ্চয়\t১০০০\tM01\tR101\n২০২৫-০৪-০৬\tখৰচ\t২৫০\t\tV102'
 const mapped=mapOcrTable(c,text,'SHG')
 assert.deepEqual(mapped,[{date:'2025-04-05',kind:'savings',amount:'1000',party:'M01',reference:'R101'},{date:'2025-04-06',kind:'expense',amount:'250',reference:'V102'}])
 const p=createProject('SHG','TRAINING','2025-04-01','2026-03-31',{cash:0,bank:0,loans:{},savings:{},fund:0})
 const result=postBatch(p,mapped.map((row,i)=>({...row,id:'T'+(i+1),amount:parseRupees(row.amount),verified:true})),true)
 assert.equal(balances(result).cash,75000);assert.equal(reports(result).debit,reports(result).credit)
 assert.equal(p.entries.length,0)
 for(const bad of [text.replace('১০০০','১০০?'),text.replace('M01','M০I'),text.replace('২০২৫-০৪-০৫','২০২৫-০২-৩০'),text.replace('প্ৰকাৰ','বিৱৰণ')])assert.throws(()=>mapOcrTable(c,bad,'SHG'))
})

test('ISO date retry formats separators only, never guesses missing or invalid digits',()=>{
 assert.equal(formatIsoDateCandidate('২০২৫০৪-০৬'),'2025-04-06')
 assert.equal(formatIsoDateCandidate('20250406'),'2025-04-06')
 assert.equal(formatIsoDateCandidate('2025-0406'),'2025-04-06')
 for(const value of ['202¢-08-0Y','2025-02-30','2025-4-6','06-04-2025','2025/04/06','2025040','2025--04-06'])assert.throws(()=>formatIsoDateCandidate(value),/OCR_MAPPING_DATE/)
})

test('carry forward closed reconciled year without copying income, expenditure or entries',()=>{
 const p=postBatch(fresh(),[
  {...sample,kind:'savings',amount:50000},
  {...sample,id:'T2',kind:'loan',date:'2025-04-06',amount:20000},
  {...sample,id:'T3',kind:'interest',date:'2025-04-07',amount:3000},
  {...sample,id:'T4',kind:'deposit',party:undefined,date:'2025-04-08',amount:10000},
  {...sample,id:'T5',kind:'expense',party:undefined,date:'2025-04-09',amount:1000}
 ],true)
 assert.throws(()=>carryForward(p),/CARRY_FORWARD_REQUIRES_CLOSE/)
 const b=balances(p),closed=closePeriod(p,{date:p.end,cash:b.cash,bank:b.bank,evidence:'Training count and statement',verified:true,recordsReviewed:true,partiesReviewed:true})
 const next=carryForward(closed)
 assert.equal(next.start,'2026-04-01');assert.equal(next.end,'2027-03-31')
 assert.deepEqual(next.opening,{cash:122000,bank:10000,loans:{M01:20000},savings:{M01:50000},fund:102000})
 assert.equal(next.entries.length,0);assert.equal(next.closure,undefined);assert.equal(balances(next).surplus,0)
 assert.equal(closed.entries.length,5);assert.ok(closed.closure)
 assert.deepEqual(restoreBackup(serializeBackup(next)),next)
 const bad=post(createProject('SHG','TRAINING','2025-04-01','2026-03-31',{cash:1000,bank:0,fund:0,loans:{},savings:{M01:1000}}),{...sample,kind:'expense',party:undefined,amount:500})
 const c=closePeriod(bad,{date:bad.end,cash:500,bank:0,evidence:'Training',verified:true,recordsReviewed:true,partiesReviewed:true})
 assert.throws(()=>carryForward(c),/CARRY_FORWARD_NEGATIVE_FUND/)
})

test('local OCR quality measures original text, whitespace and script-normalized digit runs',()=>{
 const q=measureOcrQuality('SAVINGS 1000','SAVINGS 1001');
 assert.equal(q.characterEdits,1);assert.equal(q.referenceCharacters,12);assert.equal(q.wordEdits,1);assert.equal(q.referenceWords,2);assert.equal(q.numericExact,false);
 assert.equal(measureOcrQuality('জমা ০০১','জমা 001').numericExact,true);
 assert.equal(measureOcrQuality('জমা ০০১','জমা 1').numericExact,false);
 assert.equal(measureOcrQuality('A  B\nC','A B C').characterEdits,0);
 assert.equal(measureOcrQuality('abc','').characterErrorRate,1);
 assert.equal(measureOcrQuality('abc','abc 001').numericExact,false);
 assert.equal(measureOcrQuality('abc 001','abc').numericExact,false);
 assert.equal(measureOcrQuality('abc','abc').numericExact,true);
 assert.equal(measureOcrQuality('a','aaaa').characterErrorRate,3);
 for(const [a,b] of [['','a'],['x'.repeat(2001),'x'],['x','x'.repeat(4001)],['a '.repeat(401),'a']])assert.throws(()=>measureOcrQuality(a,b),/OCR_QUALITY_LIMIT/);
});


test('journal entry ceiling preserves backup count compatibility and atomic batch rejection',()=>{
 let p=fresh();
 for(let i=1;i<JOURNAL_ENTRY_LIMIT;i++)p=post(p,{...sample,id:'CAP'+i,kind:'savings',amount:1,reference:'CAP'+i});
 assert.equal(p.entries.length,JOURNAL_ENTRY_LIMIT-1);
 const last={...sample,id:'LAST',kind:'savings' as const,amount:1,reference:'LAST'};
 assert.throws(()=>postBatch(p,[last,{...last,id:'EXTRA'}],true),/JOURNAL_ENTRY_LIMIT/);
 assert.equal(p.entries.length,JOURNAL_ENTRY_LIMIT-1);
 const full=post(p,last);
 assert.throws(()=>correctPosting(p,{id:'REV',date:sample.date,originalId:'CAP1',reference:'REV',reason:'Training correction',verified:true},{id:'NEW',amount:2,reference:'NEW',verified:true,duplicateReviewed:false}),/JOURNAL_ENTRY_LIMIT/);
 assert.throws(()=>post(full,{...last,id:'EXTRA'}),/JOURNAL_ENTRY_LIMIT/);
 assert.throws(()=>reverse(full,{id:'REV',date:sample.date,originalId:'CAP1',reference:'REV',reason:'Training correction',verified:true}),/JOURNAL_ENTRY_LIMIT/);
 assert.equal(restoreBackup(serializeBackup(full)).entries.length,JOURNAL_ENTRY_LIMIT);
 assert.deepEqual(balances(restoreBackup(serializeBackup(full))),balances(full));
 const corrected=reverse(p,{id:'REV',date:sample.date,originalId:'CAP1',reference:'REV',reason:'Training correction',verified:true});
 assert.equal(corrected.entries.length,JOURNAL_ENTRY_LIMIT);
 assert.equal(restoreBackup(serializeBackup(corrected)).entries.length,JOURNAL_ENTRY_LIMIT);
});


test('opening maps and carry-forward stay within backup party capacity',()=>{
 const parties=Object.fromEntries(Array.from({length:OPENING_PARTY_MAP_LIMIT},(_,i)=>['M'+(i+1),1]));
 const opening={cash:OPENING_PARTY_MAP_LIMIT,bank:0,fund:0,loans:{},savings:parties};
 const p=createProject('SHG','TRAINING','2025-04-01','2026-03-31',opening);
 assert.deepEqual(restoreBackup(serializeBackup(p)).opening,p.opening);
 const over={...parties,M1001:1};
 assert.throws(()=>createProject('SHG','TRAINING',p.start,p.end,{...opening,cash:1001,savings:over}),/OPENING_PARTY_LIMIT/);
 assert.throws(()=>createProject('SHG','TRAINING',p.start,p.end,{cash:0,bank:0,fund:1001,loans:over,savings:{}}),/OPENING_PARTY_LIMIT/);
 const close=(q:typeof p)=>closePeriod(q,{date:q.end,cash:balances(q).cash,bank:0,evidence:'Training count',verified:true,recordsReviewed:true,partiesReviewed:true});
 const next=carryForward(close(p));
 assert.deepEqual(restoreBackup(serializeBackup(next)).opening,p.opening);
 const expanded=close(post(p,{...sample,kind:'savings',party:'M1001',amount:1}));
 assert.throws(()=>carryForward(expanded),/OPENING_PARTY_LIMIT/);
 assert.equal(expanded.closure?.verified,true);assert.equal(balances(expanded).savings,1001);
 assert.equal(restoreBackup(serializeBackup(expanded)).entries.length,1);
 const raw=JSON.parse(serializeBackup(p));raw.opening.savings=over;raw.opening.cash=1001;
 assert.throws(()=>restoreBackup(JSON.stringify(raw)),/BACKUP_LIMIT/);
});

test('backup export rejects non-financial-year project that restore cannot accept',()=>{
 const p=createProject('SHG','TRAINING','2025-04-01','2025-06-30',{cash:100,bank:0,fund:100,loans:{},savings:{}});
 assert.equal(reports(p).months.length,3);
 assert.throws(()=>serializeBackup(p),/BACKUP_PERIOD/);
});

test('duplicate review is advisory, recognizes normalized reference, reversed originals and batch rows',()=>{
 const p=post(fresh(),{...sample,reference:'Cafe\u0301'});
 const same={...sample,id:'T2',reference:' Café '};
 assert.deepEqual(possibleDuplicates(p,[same]),[{row:1,matches:['T1']}]);
 assert.deepEqual(possibleDuplicates(p,[{...same,amount:10001},{...same,reference:'CAFÉ'},{...same,party:'M02'}]),[]);
 assert.deepEqual(possibleDuplicates(fresh(),[same,{...same,id:'T3'}]),[{row:2,matches:['Batch row 1']}]);
 const q=reverse(p,{id:'T3',date:sample.date,originalId:'T1',reference:'V3',reason:'Training correction',verified:true});
 assert.deepEqual(possibleDuplicates(q,[same]),[]);
 const repeated=post(p,same);
 assert.equal(restoreBackup(serializeBackup(repeated)).entries.length,2);
});

test('shared journal projection agrees with independent report and register APIs',()=>{
 for(const filename of ['shg-fy-2025-26.json','vo-fy-2025-26.json']){
   const f=read('../../../fixtures/accounting/'+filename);
   let p=createProject(f.kind,'TRAINING',f.period.start,f.period.end,f.opening);
   for(const t of f.transactions)p=post(p,{...t,reference:t.id,verified:true});
   const v=projectViews(p);
   assert.deepEqual(v.summary,balances(p));assert.deepEqual(v.annual,reports(p));assert.deepEqual(v.register,registerBook(p));
   assert.notEqual(projectViews(p).summary,v.summary);
 }
});

test('year-end package validates both independently recoverable backups and their exact transition',()=>{
 const p=post(fresh(),sample);
 assert.throws(()=>serializeYearEndPackage(p),/CARRY_FORWARD_REQUIRES_CLOSE/);
 const closed=closePeriod(p,{date:p.end,cash:90000,bank:0,evidence:'Training count',verified:true,recordsReviewed:true,partiesReviewed:true});
 const data=serializeYearEndPackage(closed),restored=restoreYearEndPackage(data);
 assert.deepEqual(restored.closed,closed);assert.deepEqual(restored.opening,carryForward(closed));
 assert.equal(restored.opening.entries.length,0);assert.equal(restored.opening.closure,undefined);
 const raw=JSON.parse(data);
 assert.deepEqual(restoreBackup(raw.closedBackup),closed);
 assert.deepEqual(restoreBackup(raw.openingBackup),restored.opening);
 const mutate=(fn:(x:any)=>void)=>{const x=JSON.parse(data);fn(x);return JSON.stringify(x)};
 const wrong=(fn:(x:any)=>void)=>mutate(x=>{const o=JSON.parse(x.openingBackup);fn(o);x.openingBackup=JSON.stringify(o)});
 assert.throws(()=>restoreYearEndPackage(wrong(o=>{o.opening.cash++;o.opening.fund++})),/YEAR_END_OPENING_MISMATCH/);
 assert.throws(()=>restoreYearEndPackage(wrong(o=>{o.organisationId='OTHER'})),/YEAR_END_OPENING_MISMATCH/);
 assert.throws(()=>restoreYearEndPackage(wrong(o=>{o.start='2027-04-01';o.end='2028-03-31'})),/YEAR_END_OPENING_MISMATCH/);
 assert.throws(()=>restoreYearEndPackage(mutate(x=>{x.openingBackup=serializeBackup(post(restored.opening,{...sample,id:'NEW',date:restored.opening.start,kind:'savings',amount:1}))})),/YEAR_END_OPENING_MISMATCH/);
 assert.throws(()=>restoreYearEndPackage(mutate(x=>{x.closedBackup=serializeBackup(p)})),/CARRY_FORWARD_REQUIRES_CLOSE/);
 assert.throws(()=>restoreYearEndPackage(mutate(x=>{x.version=2})),/YEAR_END_PACKAGE_VERSION/);
 assert.throws(()=>restoreYearEndPackage(mutate(x=>{x.extra=true})),/BACKUP_SCHEMA/);
 assert.throws(()=>restoreYearEndPackage('x'.repeat(YEAR_END_PACKAGE_BYTES+1)),/YEAR_END_PACKAGE_LIMIT/);
});

test('atomic correction preserves original and rejects a failed replacement without committing reversal',()=>{
 const p=post(fresh(),sample),original=p.entries[0];
 const reversal={id:'T2',date:'2025-04-06',originalId:'T1',reference:'V2',reason:'Training amount correction',verified:true};
 const replacement={id:'T3',amount:12000,reference:'R3',verified:true,duplicateReviewed:false};
 const q=correctPosting(p,reversal,replacement);
 assert.equal(p.entries.length,1);assert.equal(q.entries.length,3);assert.equal(q.entries[0],original);
 assert.equal(q.entries[1]?.reversalOf,'T1');assert.equal(q.entries[2]?.kind,'loan');assert.equal(q.entries[2]?.party,'M01');assert.equal(q.entries[2]?.date,reversal.date);
 assert.equal(balances(q).cash,88000);assert.equal(balances(q).loans,12000);
 assert.deepEqual(restoreBackup(serializeBackup(q)),q);
 for(const bad of [{...replacement,amount:100001},{...replacement,amount:0},{...replacement,reference:''},{...replacement,id:'T2'},{...replacement,verified:false}])assert.throws(()=>correctPosting(p,reversal,bad));
 assert.equal(p.entries.length,1);assert.equal(balances(p).cash,90000);
 const duplicate=post(p,{...sample,id:'OTHER',date:reversal.date,amount:12000,reference:'R3'});
 assert.throws(()=>correctPosting(duplicate,reversal,replacement),/DUPLICATE_REVIEW_REQUIRED/);
 assert.equal(duplicate.entries.length,2);
 assert.equal(correctPosting(duplicate,reversal,{...replacement,duplicateReviewed:true}).entries.length,4);
 const closed=closePeriod(p,{date:p.end,cash:90000,bank:0,evidence:'Training count',verified:true,recordsReviewed:true,partiesReviewed:true});
 assert.throws(()=>correctPosting(closed,reversal,replacement),/PERIOD_CLOSED/);
});

test('general ledger reconciles every account to trial balance including reversals and internal transfers',()=>{
 let p=createProject('SHG','TRAINING','2025-04-01','2026-03-31',{cash:100000,bank:20000,loans:{M01:30000},savings:{M01:50000},fund:100000});
 p=post(p,{...sample,id:'S',kind:'savings',amount:10000,reference:'S'});
 p=post(p,{...sample,id:'D',kind:'deposit',party:undefined,amount:20000,reference:'D'});
 p=reverse(p,{id:'RD',date:sample.date,originalId:'D',reference:'RD',reason:'Training reversal',verified:true});
 p=post(p,{...sample,id:'I',kind:'interest',amount:500,reference:'I'});
 p=post(p,{...sample,id:'E',kind:'expense',party:undefined,amount:250,reference:'E'});
 const cash=generalLedger(p,'cash'),bank=generalLedger(p,'bank'),savings=generalLedger(p,'savings');
 assert.equal(cash.opening,100000);assert.equal(cash.debits,30500);assert.equal(cash.credits,20250);assert.equal(cash.closing,110250);
 assert.deepEqual(bank.rows.map(r=>[r.entryId,r.debit,r.credit,r.balance,r.reversalOf]),[['D',20000,0,40000,''],['RD',0,20000,20000,'D']]);
 assert.equal(savings.opening,-50000);assert.equal(savings.closing,-60000);assert.equal(savings.rows[0]?.party,'M01');
 assert.equal(generalLedger(p,'fund').rows.length,0);
 for(const a of ledgerAccounts){const l=generalLedger(p,a),t=reports(p).trialBalance.find(x=>x.account===a)!;assert.equal(l.closing,t.debit-t.credit);assert.equal(l.opening+l.debits-l.credits,l.closing);assert.deepEqual(generalLedger(restoreBackup(serializeBackup(p)),a),l)}
 assert.throws(()=>generalLedger(p,'unknown' as never),/INVALID_LEDGER_ACCOUNT/);
});

test('member and SHG subsidiary ledgers isolate balances, exclude interest and reconcile to control accounts',()=>{
 for(const filename of ['shg-fy-2025-26.json','vo-fy-2025-26.json']){
   const f=read('../../../fixtures/accounting/'+filename);
   let p=createProject(f.kind,'TRAINING',f.period.start,f.period.end,f.opening);
   for(const t of f.transactions)p=post(p,{...t,reference:t.id,verified:true});
   const b=balances(p);
   for(const account of ['loan','savings'] as const){
     const ledgers=b.partyBalances.map(x=>partyLedger(p,x.party,account));
     const gl=generalLedger(p,account);
     for(const k of ['opening','debits','credits','closing'] as const)assert.equal(ledgers.reduce((n,l)=>n+l[k],0),gl[k]);
     for(const l of ledgers){assert.ok(l.rows.every(r=>r.party===l.party));assert.deepEqual(partyLedger(restoreBackup(serializeBackup(p)),l.party,account),l)}
   }
 }
 let p=post(fresh(),sample);
 p=post(p,{...sample,id:'I',kind:'interest',amount:500,reference:'I'});
 p=post(p,{...sample,id:'L2',party:'M02',amount:1000,reference:'L2'});
 p=reverse(p,{id:'REV',date:sample.date,originalId:'T1',reference:'REV',reason:'Training reversal',verified:true});
 assert.deepEqual(partyLedger(p,'M01','loan').rows.map(x=>[x.entryId,x.balance]),[['T1',10000],['REV',0]]);
 assert.equal(partyLedger(p,'M02','loan').closing,1000);
 assert.throws(()=>partyLedger(p,'M03','loan'),/UNKNOWN_LEDGER_PARTY/);
 assert.throws(()=>partyLedger(p,'SHG01','loan'),/INVALID_PARTY/);
});

test('interim reconciliation uses inclusive cutoff and never mutates the journal or closes a period',()=>{
 let p=post(fresh(),sample)
 p=post(p,{...sample,id:'D',date:'2025-04-06',kind:'deposit',party:undefined,amount:20000,reference:'D'})
 p=reverse(p,{id:'RD',date:'2025-04-07',originalId:'D',reference:'RD',reason:'Training correction',verified:true})
 const a=reconcileAsOf(p,p.start,100000,0)
 assert.equal(a.entries,0);assert.equal(a.matched,true)
 const b=reconcileAsOf(p,'2025-04-06',69999,20000)
 assert.equal(b.entries,2);assert.equal(b.cashExpected,70000);assert.equal(b.cashDifference,-1);assert.equal(b.bankDifference,0);assert.equal(b.matched,false)
 const c=reconcileAsOf(p,'2025-04-07',90000,0)
 assert.equal(c.matched,true);assert.equal(c.entries,3);assert.equal(p.closure,undefined);assert.equal(p.entries.length,3)
 assert.throws(()=>reconcileAsOf(p,'2025-02-30',0,0),/INVALID_RECONCILIATION_DATE/)
 assert.throws(()=>reconcileAsOf(p,'2026-04-01',0,0),/INVALID_RECONCILIATION_DATE/)
 assert.throws(()=>reconcileAsOf(p,p.end,-1,0),/INVALID_AMOUNT/)
});
test('party report export row limit covers both opening maps plus journal additions and CSV byte ceiling',()=>{
 const rows=Array.from({length:3002},(_,i)=>['M'+i,0,0])
 assert.equal(spreadsheetCells(rows).length,3002)
 assert.throws(()=>spreadsheetCells([...rows,['extra',0,0]]),/XLSX_ROW_LIMIT/)
 assert.throws(()=>csvReport(Array.from({length:1000},()=>['অ'.repeat(3000)])),/CSV_SIZE_LIMIT/)
});

test('bank timing worksheet derives active deposits at cutoff and rejects invalid or duplicate evidence',()=>{
 let p=post(fresh(),{...sample,id:'D1',kind:'deposit',party:undefined,amount:20000,reference:'D1'})
 p=post(p,{...sample,id:'D2',date:'2025-04-06',kind:'deposit',party:undefined,amount:10000,reference:'D2'})
 p=reverse(p,{id:'R2',date:'2025-04-07',originalId:'D2',reference:'R2',reason:'Training reversal',verified:true})
 const item={entryId:'D1',evidence:'Deposit slip and statement cutoff'}
 assert.deepEqual(depositTimingCandidates(p,'2025-04-05').map(e=>e.entryId),['D1'])
 assert.deepEqual(depositTimingCandidates(p,'2025-04-06').map(e=>e.entryId),['D1','D2'])
 assert.deepEqual(depositTimingCandidates(p,'2025-04-07').map(e=>e.entryId),['D1'])
 const x=bankTimingReconciliation(p,'2025-04-06',10000,[item])
 assert.equal(x.book,30000);assert.equal(x.statement,10000);assert.equal(x.rawDifference,-20000);assert.equal(x.depositsInTransit,20000);assert.equal(x.adjustedStatement,30000);assert.equal(x.difference,0);assert.equal(x.matched,true)
 assert.equal(bankTimingReconciliation(p,'2025-04-06',9999,[item]).difference,-1)
 assert.equal(bankTimingReconciliation(p,'2025-04-06',10000,[]).matched,false)
 assert.throws(()=>bankTimingReconciliation(p,'2025-04-06',10000,[item,item]),/DUPLICATE_TIMING_ITEM/)
 assert.throws(()=>bankTimingReconciliation(p,'2025-04-05',0,[{entryId:'D2',evidence:'future'}]),/INVALID_TIMING_ITEM/)
 assert.throws(()=>bankTimingReconciliation(p,'2025-04-07',0,[{entryId:'D2',evidence:'reversed'}]),/INVALID_TIMING_ITEM/)
 assert.throws(()=>bankTimingReconciliation(p,'2025-04-07',0,[{entryId:'R2',evidence:'reversal'}]),/INVALID_TIMING_ITEM/)
 assert.throws(()=>bankTimingReconciliation(p,'2025-04-07',0,[{...item,evidence:' '}]),/INVALID_TIMING_EVIDENCE/)
 assert.throws(()=>bankTimingReconciliation(p,'2025-04-07',0,Array.from({length:BANK_TIMING_ITEM_LIMIT+1},()=>item)),/BANK_TIMING_LIMIT/)
 assert.equal(p.entries.length,3);assert.equal(p.closure,undefined);assert.equal(balances(p).bank,20000)
 assert.throws(()=>closePeriod(p,{date:p.end,cash:80000,bank:0,evidence:'Statement',verified:true,recordsReviewed:true,partiesReviewed:true}),/RECONCILIATION_MISMATCH/)
});

// Reference implementation frozen from parent commit 413e1ef; used only for
// side-by-side synthetic equivalence and diagnostic timing, never production.
function benchmarkChecked(n:number){if(!Number.isSafeInteger(n)||Math.abs(n)>1_000_000_000_000)throw Error('MONEY_LIMIT');return n}
function benchmarkSum(v:Iterable<number>){let n=0;for(const a of v)n=benchmarkChecked(n+a);return n}
function reject(reason:string):never{throw Error(reason)}
function fullScanBalances(project:Project){
  const o=project.opening,loans=new Map(Object.entries(o.loans)),savings=new Map(Object.entries(o.savings))
  let cash=o.cash,bank=o.bank,interest=0,expenses=0
  const rows=[] as {entry:Entry;receipt:number;payment:number;balance:number;bankReceipt:number;bankPayment:number;bankBalance:number}[]
  for(const entry of project.entries){
    let receipt=0,payment=0,bankReceipt=0,bankPayment=0
    if(benchmarkSum(entry.lines.map(l=>l.debit))!==benchmarkSum(entry.lines.map(l=>l.credit)))reject('UNBALANCED_ENTRY')
    for(const l of entry.lines){
      const movement=benchmarkChecked(l.debit-l.credit)
      switch(l.account){
        case 'cash': cash=benchmarkChecked(cash+movement);receipt=l.debit;payment=l.credit;break
        case 'bank': bank=benchmarkChecked(bank+movement);bankReceipt=l.debit;bankPayment=l.credit;break
        case 'loan': loans.set(l.party!,benchmarkChecked((loans.get(l.party!)??0)+movement));break
        case 'savings': savings.set(l.party!,benchmarkChecked((savings.get(l.party!)??0)-movement));break
        case 'interest': interest=benchmarkChecked(interest-movement);break
        case 'expense': expenses=benchmarkChecked(expenses+movement);break
        default: reject('UNSUPPORTED_ACCOUNT')
      }
    }
    if(cash<0||bank<0||[...loans.values(),...savings.values()].some(n=>n<0))reject('INSUFFICIENT_BALANCE')
    rows.push({entry,receipt,payment,balance:cash,bankReceipt,bankPayment,bankBalance:bank})
  }
  const loanTotal=benchmarkSum(loans.values()),savingsTotal=benchmarkSum(savings.values()),assets=benchmarkSum([cash,bank,loanTotal]),surplus=benchmarkChecked(interest-expenses)
  if(assets!==benchmarkSum([o.fund,savingsTotal,surplus]))reject('ACCOUNTING_EQUATION')
  const partyBalances=[...new Set([...loans.keys(),...savings.keys()])].sort().map(p=>({party:p,loan:loans.get(p)??0,savings:savings.get(p)??0}))
  return {cash,bank,loans:loanTotal,savings:savingsTotal,interest,expenses,assets,surplus,fund:o.fund,rows,partyBalances}
}

test('sparse opening rows preserve explicit zero and disjoint maximum maps',()=>{
 const rows=[...Array.from({length:1000},(_,i)=>({party:'M'+(i+1),loan:'0.01',savings:''})),...Array.from({length:1000},(_,i)=>({party:'M'+(i+1001),loan:'',savings:'0.01'}))]
 const maps=openingPartyMaps('SHG',rows)
 assert.equal(rows.length,OPENING_PARTY_ROW_LIMIT);assert.equal(Object.keys(maps.loans).length,1000);assert.equal(Object.keys(maps.savings).length,1000)
 assert.deepEqual(openingPartyMaps('SHG',[{party:'M1',loan:'0',savings:''}]),{loans:{M1:0},savings:{}})
 assert.throws(()=>openingPartyMaps('SHG',[{party:'M1',loan:'',savings:''}]),/EMPTY_OPENING_PARTY/)
 assert.throws(()=>openingPartyMaps('SHG',[rows[0]!,rows[0]!]),/DUPLICATE_OPENING_PARTY/)
 assert.throws(()=>openingPartyMaps('SHG',[...rows.slice(0,1000),{party:'M3001',loan:'0',savings:''}]),/OPENING_PARTY_LIMIT/)
 assert.throws(()=>openingPartyMaps('SHG',[{party:'SHG1',loan:'0',savings:''}]),/INVALID_PARTY/)
 const p=createProject('SHG','TRAINING',sample.date,'2026-03-31',{cash:100000,bank:0,fund:100000,...maps})
 assert.equal(balances(p).partyBalances.length,2000)
});
test('bounded replay matches legacy scan at maximum supported party and journal capacity',()=>{
 const loans=Object.fromEntries(Array.from({length:1000},(_,i)=>['M'+(i+1),1]))
 const savings=Object.fromEntries(Array.from({length:1000},(_,i)=>['M'+(i+1001),1]))
 let p=createProject('SHG','TRAINING','2025-04-01','2026-03-31',{cash:100000,bank:0,fund:100000,loans,savings})
 for(let i=0;i<JOURNAL_ENTRY_LIMIT;i++)p=post(p,{...sample,id:'MAX'+i,kind:'savings',party:'M'+(2001+i),amount:1,reference:'MAX'+i})
 const actual=balances(p);assert.deepEqual(actual,fullScanBalances(p))
 assert.equal(actual.partyBalances.length,3000);assert.equal(actual.cash,101000);assert.equal(actual.savings,2000)
 const rows=[['TRAINING','',''],['Party','Loan INR','Savings INR'],...actual.partyBalances.map(x=>[x.party,x.loan,x.savings])]
 assert.equal(spreadsheetCells(rows).length,3002);assert.ok(csvReport(rows).includes('"M3000",0.00,0.01'))
 assert.deepEqual(balances(restoreBackup(serializeBackup(p))),actual)
 // Warm both paths, then alternate identical workloads. No flaky timing gate.
 for(let i=0;i<3;i++){fullScanBalances(p);balances(p)}
 const legacyMs:number[]=[],optimizedMs:number[]=[]
 for(let i=0;i<7;i++){
   const run=(fn:(p:Project)=>unknown,out:number[])=>{const start=performance.now();fn(p);out.push(performance.now()-start)}
   if(i%2===0){run(fullScanBalances,legacyMs);run(balances,optimizedMs)}else{run(balances,optimizedMs);run(fullScanBalances,legacyMs)}
 }
 const median=(a:number[])=>[...a].sort((x,y)=>x-y)[3]
 console.log('ACCOUNTING_REPLAY_BENCHMARK '+JSON.stringify({entries:p.entries.length,parties:actual.partyBalances.length,samples:7,legacyMs,optimizedMs,legacyMedianMs:median(legacyMs),optimizedMedianMs:median(optimizedMs),scope:'same synthetic project, same process, no speed threshold'}))
 const q=post(fresh(),{...sample,kind:'savings',amount:1})
 const invalid={...q,opening:{...q.opening,savings:{M01:-1}}}
 assert.throws(()=>balances(invalid),/INSUFFICIENT_BALANCE/)
 assert.throws(()=>post(fresh(),{...sample,kind:'principal',amount:1}),/INSUFFICIENT_BALANCE/)
});

test('bounded batch matches sequential posting and preserves invalid-prefix rejection',()=>{
 const base=post(fresh(),sample)
 const entries:Input[]=[
   {...sample,id:'S2',kind:'savings',amount:500,reference:'S2'},
   {...sample,id:'P2',kind:'principal',amount:2000,reference:'P2'},
   {...sample,id:'D2',kind:'deposit',party:undefined,amount:500,reference:'D2'},
   {...sample,id:'E2',kind:'expense',party:undefined,amount:250,reference:'E2'}
 ]
 const sequential=(p:Project,items:readonly Input[])=>items.reduce((q,e)=>post(q,e),p)
 assert.deepEqual(postBatch(base,entries,true),sequential(base,entries))
 assert.deepEqual(restoreBackup(serializeBackup(postBatch(base,entries,true))),sequential(base,entries))
 const bad=[{...sample,id:'BAD',kind:'principal' as const,amount:10001},{...sample,id:'FIX',kind:'loan' as const,amount:10001}]
 assert.throws(()=>postBatch(base,bad,true),/INSUFFICIENT_BALANCE/)
 assert.equal(base.entries.length,1)
 const source={originalSha256:'a'.repeat(64),previewSha256:'b'.repeat(64),draftSha256:'c'.repeat(64)}
 assert.throws(()=>postBatch(base,[{...entries[0]!,source},{...entries[1]!,source}],true),/DUPLICATE_SOURCE_DRAFT/)
 assert.throws(()=>postBatch(base,[entries[0]!,{...entries[1]!,id:entries[0]!.id}],true),/DUPLICATE_OR_INVALID_ID/)
 assert.throws(()=>postBatch(base,[{...entries[0]!,date:'2025-04-06'},entries[1]!],true),/INVALID_DATE/)
 assert.throws(()=>postBatch(base,[entries[0]!,{...entries[1]!,verified:false}],true),/REVIEW_REQUIRED/)
 const large=createProject('SHG','TRAINING','2025-04-01','2026-03-31',{cash:900_000_000_000,bank:0,loans:{},savings:{},fund:900_000_000_000})
 const largeInputs=[{...sample,id:'D',kind:'deposit' as const,party:undefined,amount:1000},{...sample,id:'E',kind:'expense' as const,party:undefined,amount:1000}]
 assert.deepEqual(postBatch(large,largeInputs,true),sequential(large,largeInputs))
 assert.throws(()=>postBatch(large,[{...sample,id:'X',kind:'savings',amount:200_000_000_000},largeInputs[1]!],true),/MONEY_LIMIT/)
 const corrected=reverse(postBatch(base,entries,true),{id:'RD',date:sample.date,originalId:'D2',reference:'RD',reason:'Synthetic reversal',verified:true})
 const mixed=postBatch(corrected,[{...sample,id:'A',kind:'savings',amount:1},{...sample,id:'B',kind:'savings',amount:2}],true)
 assert.deepEqual(restoreBackup(serializeBackup(mixed)),mixed)
 const b=balances(mixed),closed=closePeriod(mixed,{date:mixed.end,cash:b.cash,bank:b.bank,evidence:'Synthetic closure',verified:true,recordsReviewed:true,partiesReviewed:true})
 assert.deepEqual(restoreBackup(serializeBackup(closed)),closed)
});
test('batch replay diagnostic compares identical 50-entry additions to a 950-entry base',()=>{
 const inputs:Input[]=Array.from({length:1000},(_,i)=>({...sample,id:'B'+i,kind:'savings',party:'M'+(i+1),amount:1,reference:'B'+i}))
 let base=fresh()
 for(let i=0;i<950;i+=50)base=postBatch(base,inputs.slice(i,i+50),true)
 const tail=inputs.slice(950)
 const sequential=()=>tail.reduce((p,e)=>post(p,e),base),batched=()=>postBatch(base,tail,true)
 const expected=sequential();assert.deepEqual(batched(),expected)
 assert.deepEqual(restoreBackup(serializeBackup(expected)),expected)
 for(let i=0;i<3;i++){sequential();batched()}
 const sequentialMs:number[]=[],batchedMs:number[]=[]
 const run=(fn:()=>Project,out:number[])=>{const start=performance.now();fn();out.push(performance.now()-start)}
 for(let i=0;i<7;i++){if(i%2===0){run(sequential,sequentialMs);run(batched,batchedMs)}else{run(batched,batchedMs);run(sequential,sequentialMs)}}
 const median=(a:number[])=>[...a].sort((x,y)=>x-y)[3]
 console.log('ACCOUNTING_BATCH_BENCHMARK '+JSON.stringify({baseEntries:950,batchEntries:50,samples:7,sequentialMs,batchedMs,sequentialMedianMs:median(sequentialMs),batchedMedianMs:median(batchedMs),scope:'same synthetic project, same process, no timing threshold'}))
});

test('bank-to-cash withdrawal is contra, bank expense is external, both preserve replay and exact ledgers',()=>{
 for(const profile of ['SHG','VO'] as const){
  const initial=fresh(profile);
  const deposit:Input={...sample,id:'BD',kind:'deposit',party:undefined,amount:20000,reference:'BD'};
  const withdrawal:Input={...deposit,id:'BW',kind:'withdrawal',amount:5000,reference:'BW'};
  const expense:Input={...deposit,id:'BE',kind:'bank-expense',amount:2000,reference:'BE'};
  assert.throws(()=>post(initial,withdrawal),/INSUFFICIENT_BALANCE/);
  assert.throws(()=>post(initial,expense),/INSUFFICIENT_BALANCE/);
  const deposited=post(initial,deposit);
  assert.throws(()=>post(deposited,{...withdrawal,party:profile==='SHG'?'M01':'SHG01'}),/INVALID_PARTY/);
  assert.throws(()=>post(deposited,{...expense,amount:20001}),/INSUFFICIENT_BALANCE/);
  const p=postBatch(deposited,[withdrawal,expense],true),b=balances(p),r=reports(p);
  assert.equal(b.cash,85000);assert.equal(b.bank,13000);assert.equal(b.expenses,2000);assert.equal(b.assets,98000);assert.equal(b.surplus,-2000);
  assert.deepEqual(p.entries[1]!.lines,[{account:'cash',debit:5000,credit:0},{account:'bank',debit:0,credit:5000}]);
  assert.deepEqual(p.entries[2]!.lines,[{account:'expense',debit:2000,credit:0},{account:'bank',debit:0,credit:2000}]);
  assert.equal(r.totals.externalReceipts,0);assert.equal(r.totals.externalPayments,2000);
  assert.equal(r.totals.cashReceipts,5000);assert.equal(r.totals.bankPayments,7000);
  assert.equal(generalLedger(p,'cash').closing,85000);assert.equal(generalLedger(p,'bank').closing,13000);assert.equal(generalLedger(p,'expense').closing,2000);
  assert.equal(reconcileAsOf(p,sample.date,85000,13000).matched,true);
  assert.deepEqual(depositTimingCandidates(p,sample.date).map(x=>x.entryId),['BD']);
  assert.deepEqual(restoreBackup(serializeBackup(p)),p);
  const rev=(id:string,originalId:string)=>({id,date:sample.date,originalId,reference:id,reason:'Synthetic correction',verified:true});
  const q=reverse(reverse(p,rev('RE','BE')),rev('RW','BW'));
  assert.equal(balances(q).cash,80000);assert.equal(balances(q).bank,20000);assert.equal(balances(q).expenses,0);
  assert.equal(reports(q).totals.externalReceipts,2000);assert.equal(reports(q).totals.externalPayments,2000);
  assert.deepEqual(restoreBackup(serializeBackup(q)),q);
  const closed=closePeriod(p,{date:p.end,cash:85000,bank:13000,evidence:'Synthetic statement',verified:true,recordsReviewed:true,partiesReviewed:true});
  assert.deepEqual(restoreBackup(serializeBackup(closed)),closed);
 }
});
test('only explicit reviewed bank classifications can be mapped from labelled transcription',()=>{
 const config=compileBookConfig(read('../config/cash-book.json'));
 const draft=(kind:string)=>'Date: 2025-04-05\nType: '+kind+'\nAmount: 20\nVoucher: V1';
 assert.equal(mapOcrDraft(config,draft('Cash withdrawn from bank'),'SHG').kind,'withdrawal');
 assert.equal(mapOcrDraft(config,draft('Bank charge'),'VO').kind,'bank-expense');
 assert.equal(mapOcrDraft(config,draft('Bank-paid expense'),'SHG').kind,'bank-expense');
 assert.throws(()=>mapOcrDraft(config,draft('Withdrawal'),'SHG'),/OCR_MAPPING_KIND/);
 assert.throws(()=>mapOcrDraft(config,draft('Bank charge')+'\nSHG ID: SHG01','VO'),/OCR_MAPPING_PARTY/);
});

test('bank timing includes independently evidenced partial credits and outstanding payments without posting',()=>{
 for(const profile of ['SHG','VO'] as const){
  const fact={...sample,party:undefined,reference:'Training'};
  let p=post(fresh(profile),{...fact,id:'D',kind:'deposit',amount:20000});
  p=post(p,{...fact,id:'W',kind:'withdrawal',amount:5000,date:'2025-04-06'});
  p=post(p,{...fact,id:'E',kind:'bank-expense',amount:2000,date:'2025-04-07'});
  const snapshot=serializeBackup(p);
  assert.deepEqual(bankTimingCandidates(p,'2025-04-05').map(e=>e.entryId),['D']);
  assert.deepEqual(bankTimingCandidates(p,'2025-04-07').map(e=>[e.entryId,e.direction]),[['D','deposit'],['W','payment'],['E','payment']]);
  const items=[{entryId:'D',evidence:'Partial bank credit',outstanding:4000},{entryId:'W',evidence:'Withdrawal not debited',outstanding:5000},{entryId:'E',evidence:'Partial payment',outstanding:1000}];
  const r=bankTimingReconciliation(p,'2025-04-07',15000,items);
  assert.equal(r.book,13000);assert.equal(r.rawDifference,2000);assert.equal(r.depositsInTransit,4000);assert.equal(r.outstandingPayments,6000);assert.equal(r.adjustedStatement,13000);assert.equal(r.matched,true);
  assert.equal(r.deposits[0]!.postedAmount,20000);assert.equal(r.deposits[0]!.amount,4000);
  assert.equal(r.payments[1]!.postedAmount,2000);assert.equal(r.payments[1]!.amount,1000);
  assert.equal(bankTimingReconciliation(p,'2025-04-07',14999,items).difference,-1);
  assert.throws(()=>bankTimingReconciliation(p,'2025-04-07',15000,[{...items[0]!,outstanding:20001}]),/INVALID_TIMING_AMOUNT/);
  for(const outstanding of [0,-1,0.1,Infinity])assert.throws(()=>bankTimingReconciliation(p,'2025-04-07',15000,[{...items[0]!,outstanding}]));
  assert.throws(()=>bankTimingReconciliation(p,'2025-04-07',15000,[items[1]!,items[1]!]),/DUPLICATE_TIMING_ITEM/);
  assert.throws(()=>bankTimingReconciliation(p,'2025-04-05',15000,[items[1]!]),/INVALID_TIMING_ITEM/);
  assert.throws(()=>closePeriod(p,{date:p.end,cash:85000,bank:15000,evidence:'Statement',verified:true,recordsReviewed:true,partiesReviewed:true}),/RECONCILIATION_MISMATCH/);
  assert.equal(serializeBackup(p),snapshot);
  const q=reverse(p,{id:'RE',date:'2025-04-08',originalId:'E',reference:'RE',reason:'Training correction',verified:true});
  assert.deepEqual(bankTimingCandidates(q,'2025-04-08').map(e=>e.entryId),['D','W']);
  assert.throws(()=>bankTimingReconciliation(q,'2025-04-08',15000,[items[2]!]),/INVALID_TIMING_ITEM/);
  assert.throws(()=>bankTimingReconciliation(q,'2025-04-08',15000,[{entryId:'RE',evidence:'Reversal'}]),/INVALID_TIMING_ITEM/);
  assert.deepEqual(restoreBackup(serializeBackup(p)),p);
 }
});

test('cash and bank savings repayments reduce liabilities, not income or expense, with exact party isolation',()=>{
 for(const profile of ['SHG','VO'] as const){
  const party=profile==='SHG'?'M01':'SHG01',other=profile==='SHG'?'M02':'SHG02';
  const base=fresh(profile),fact={...sample,party,reference:'Synthetic'};
  const cashRefund:Input={...fact,id:'SC',kind:'savings-refund',amount:2000};
  const bankRefund:Input={...fact,id:'SB',kind:'bank-savings-refund',amount:3000};
  assert.throws(()=>post(base,cashRefund),/INSUFFICIENT_BALANCE/);
  let p=post(base,{...fact,id:'S1',kind:'savings',amount:10000});
  p=post(p,{...fact,id:'S2',kind:'savings',party:other,amount:4000});
  assert.throws(()=>post(p,bankRefund),/INSUFFICIENT_BALANCE/);
  p=post(p,{...fact,id:'D',kind:'deposit',party:undefined,amount:20000});
  assert.throws(()=>post(p,{...cashRefund,amount:10001}),/INSUFFICIENT_BALANCE/);
  assert.throws(()=>post(p,{...bankRefund,party:other,amount:4001}),/INSUFFICIENT_BALANCE/);
  assert.throws(()=>post(p,{...cashRefund,party:undefined}),/INVALID_PARTY/);
  assert.throws(()=>post(p,{...cashRefund,verified:false}),/REVIEW_REQUIRED/);
  const q=postBatch(p,[cashRefund,bankRefund],true),b=balances(q),r=reports(q);
  assert.equal(b.cash,92000);assert.equal(b.bank,17000);assert.equal(b.savings,9000);assert.equal(b.assets,109000);assert.equal(b.expenses,0);assert.equal(b.surplus,0);
  assert.equal(r.totals.externalReceipts,14000);assert.equal(r.totals.externalPayments,5000);
  assert.equal(generalLedger(q,'savings').closing,-9000);
  assert.equal(partyLedger(q,party,'savings').closing,-5000);assert.equal(partyLedger(q,other,'savings').closing,-4000);
  assert.deepEqual(q.entries.at(-2)!.lines,[{account:'savings',debit:2000,credit:0,party},{account:'cash',debit:0,credit:2000}]);
  assert.deepEqual(q.entries.at(-1)!.lines,[{account:'savings',debit:3000,credit:0,party},{account:'bank',debit:0,credit:3000}]);
  const timing=bankTimingReconciliation(q,sample.date,20000,[{entryId:'SB',evidence:'Payment not debited'}]);
  assert.equal(timing.outstandingPayments,3000);assert.equal(timing.matched,true);
  const restored=restoreBackup(serializeBackup(q));assert.deepEqual(restored,q);
  const rev=reverse(q,{id:'RS',date:sample.date,originalId:'SB',reference:'RS',reason:'Training correction',verified:true});
  assert.equal(balances(rev).savings,12000);assert.equal(balances(rev).bank,20000);assert.equal(balances(rev).expenses,0);
  assert.deepEqual(bankTimingCandidates(rev,sample.date).map(e=>e.entryId),['D']);
  assert.deepEqual(restoreBackup(serializeBackup(rev)),rev);
  const closed=closePeriod(q,{date:q.end,cash:92000,bank:17000,evidence:'Training evidence',verified:true,recordsReviewed:true,partiesReviewed:true});
  assert.equal(carryForward(closed).opening.savings[party],5000);
 }
});
test('savings repayment OCR classification requires explicit channel and party',()=>{
 const config=compileBookConfig(read('../config/cash-book.json'));
 const draft=(kind:string)=>'Date: 2025-04-05\nType: '+kind+'\nAmount: 20\nVoucher: V1';
 assert.equal(mapOcrDraft(config,draft('Savings repaid in cash')+'\nMember ID: M01','SHG').kind,'savings-refund');
 assert.equal(mapOcrDraft(config,draft('Savings repaid through bank')+'\nSHG ID: SHG01','VO').kind,'bank-savings-refund');
 assert.throws(()=>mapOcrDraft(config,draft('Savings repaid through bank'),'VO'),/OCR_MAPPING_PARTY/);
 assert.throws(()=>mapOcrDraft(config,draft('Savings refund')+'\nMember ID: M01','SHG'),/OCR_MAPPING_KIND/);
});

test('bank party channels preserve savings liabilities, loan principal and interest separately',()=>{
 for(const profile of ['SHG','VO'] as const){
  const party=profile==='SHG'?'M01':'SHG01',other=profile==='SHG'?'M02':'SHG02';
  const fact={...sample,party,reference:'Synthetic bank channel'};
  const savings:Input={...fact,id:'BS',kind:'bank-savings',amount:20000};
  const loan:Input={...fact,id:'BL',kind:'bank-loan',amount:10000};
  const principal:Input={...fact,id:'BP',kind:'bank-principal',amount:4000};
  const interest:Input={...fact,id:'BI',kind:'bank-interest',amount:1000};
  const base=fresh(profile);
  assert.throws(()=>post(base,loan),/INSUFFICIENT_BALANCE/);
  assert.throws(()=>post(base,principal),/INSUFFICIENT_BALANCE/);
  const funded=post(base,savings),lent=post(funded,loan);
  assert.throws(()=>post(lent,{...principal,amount:10001}),/INSUFFICIENT_BALANCE/);
  assert.throws(()=>post(lent,{...principal,party:other}),/INSUFFICIENT_BALANCE/);
  assert.throws(()=>post(lent,{...interest,party:undefined}),/INVALID_PARTY/);
  assert.throws(()=>post(lent,{...interest,verified:false}),/REVIEW_REQUIRED/);
  const p=postBatch(lent,[principal,interest],true),b=balances(p),r=reports(p);
  assert.equal(b.cash,100000);assert.equal(b.bank,15000);assert.equal(b.loans,6000);assert.equal(b.savings,20000);assert.equal(b.interest,1000);assert.equal(b.expenses,0);assert.equal(b.assets,121000);assert.equal(b.surplus,1000);
  assert.equal(r.totals.externalReceipts,25000);assert.equal(r.totals.externalPayments,10000);
  assert.equal(partyLedger(p,party,'loan').closing,6000);assert.equal(partyLedger(p,party,'savings').closing,-20000);
  assert.deepEqual(p.entries.map(e=>e.lines),[
   [{account:'bank',debit:20000,credit:0},{account:'savings',debit:0,credit:20000,party}],
   [{account:'loan',debit:10000,credit:0,party},{account:'bank',debit:0,credit:10000}],
   [{account:'bank',debit:4000,credit:0},{account:'loan',debit:0,credit:4000,party}],
   [{account:'bank',debit:1000,credit:0},{account:'interest',debit:0,credit:1000}]
  ]);
  assert.deepEqual(depositTimingCandidates(p,sample.date),[]);
  assert.deepEqual(bankTimingCandidates(p,sample.date).map(e=>[e.entryId,e.direction]),[['BS','deposit'],['BL','payment'],['BP','deposit'],['BI','deposit']]);
  const timing=bankTimingReconciliation(p,sample.date,10000,[{entryId:'BS',evidence:'Partial credit',outstanding:8000},{entryId:'BL',evidence:'Partial debit',outstanding:3000}]);
  assert.equal(timing.adjustedStatement,15000);assert.equal(timing.matched,true);
  assert.deepEqual(restoreBackup(serializeBackup(p)),p);
  const q=reverse(p,{id:'RI',date:sample.date,originalId:'BI',reference:'RI',reason:'Training correction',verified:true});
  assert.equal(balances(q).interest,0);assert.equal(balances(q).loans,6000);assert.equal(balances(q).bank,14000);
  const closed=closePeriod(p,{date:p.end,cash:100000,bank:15000,evidence:'Synthetic statement',verified:true,recordsReviewed:true,partiesReviewed:true});
  assert.equal(carryForward(closed).opening.loans[party],6000);
  assert.equal(carryForward(closed).opening.savings[party],20000);
 }
});
test('bank party OCR kinds are explicit and require a valid party',()=>{
 const config=compileBookConfig(read('../config/cash-book.json'));
 for(const [label,kind] of [['Savings received through bank','bank-savings'],['Loan principal recovered through bank','bank-principal'],['Interest received through bank','bank-interest'],['Loan disbursed through bank','bank-loan']]){
  const draft='Date: 2025-04-05\nType: '+label+'\nAmount: 20\nVoucher: V1';
  assert.equal(mapOcrDraft(config,draft+'\nMember ID: M01','SHG').kind,kind);
  assert.throws(()=>mapOcrDraft(config,draft,'SHG'),/OCR_MAPPING_PARTY/);
 }
});

test('backup JSON rejects duplicate decoded keys before replay, including nested entries and packages',()=>{
 const p=post(fresh(),sample)
 const valid=serializeBackup(p)
 assert.deepEqual(restoreBackup(valid),p)
 for(const bad of [
   valid.replace('"version": 1','"version": 1, "version": 1'),
   valid.replace('"cash": 100000','"cash": 0, "\\u0063ash": 100000'),
   valid.replace('"amount": 10000','"amount": 1, "amount": 10000'),
   valid.replace('"loans": {}','"loans": {"M01": 0, "M01": 0}'),
 ]) {
   assert.notEqual(bad,valid)
   assert.throws(()=>restoreBackup(bad),/BACKUP_DUPLICATE_KEY/)
 }
 const withNotes=post(fresh(),{...sample,reference:'quoted "amount": 1, braces { } and brackets [ ]'})
 assert.deepEqual(restoreBackup(serializeBackup(withNotes)),withNotes)
 const closed=closePeriod(p,{date:p.end,cash:90000,bank:0,evidence:'Training count',verified:true,recordsReviewed:true,partiesReviewed:true})
 const pkg=serializeYearEndPackage(closed)
 assert.deepEqual(restoreYearEndPackage(pkg).closed,closed)
 const parsed=JSON.parse(pkg)
 const innerBad=JSON.stringify({...parsed,closedBackup:parsed.closedBackup.replace('"amount": 10000','"amount": 1, "amount": 10000')})
 assert.throws(()=>restoreYearEndPackage(innerBad),/BACKUP_DUPLICATE_KEY/)
 assert.throws(()=>restoreYearEndPackage(pkg.replace('"version":1','"version":1,"version":1')),/BACKUP_DUPLICATE_KEY/)
 assert.throws(()=>restoreBackup('['.repeat(17)+'0'+']'.repeat(17)),/BACKUP_JSON_DEPTH/)
 assert.throws(()=>restoreBackup('{'),/BACKUP_JSON/)
})

test('backup numeric tokens must represent exact unsigned integer paise before replay',()=>{
 const p=post(fresh(),sample),valid=serializeBackup(p)
 assert.deepEqual(restoreBackup(valid),p)
 for(const token of ['10000.00000000000001','9999.9999999999999999','1e4','10000.0','1e-999','-0','9007199254740993','1000000000001']){
   const bad=valid.replace('"amount": 10000','"amount": '+token)
   assert.notEqual(bad,valid)
   assert.throws(()=>restoreBackup(bad),/BACKUP_NUMBER_TOKEN/)
 }
 assert.throws(()=>restoreBackup(valid.replace('"bank": 0','"bank": 1e-999')),/BACKUP_NUMBER_TOKEN/)
 assert.throws(()=>restoreBackup(valid.replace('"version": 1','"version": 1.00000000000000001')),/BACKUP_NUMBER_TOKEN/)
 const notes=post(fresh(),{...sample,reference:'literal 1e4, -0 and 10000.00000000000001'})
 assert.deepEqual(restoreBackup(serializeBackup(notes)),notes)
 const closed=closePeriod(p,{date:p.end,cash:90000,bank:0,evidence:'Training count',verified:true,recordsReviewed:true,partiesReviewed:true})
 const pkg=serializeYearEndPackage(closed),parsed=JSON.parse(pkg)
 assert.throws(()=>restoreYearEndPackage(pkg.replace('"version":1','"version":1e0')),/BACKUP_NUMBER_TOKEN/)
 assert.throws(()=>restoreYearEndPackage(JSON.stringify({...parsed,openingBackup:parsed.openingBackup.replace('"cash": 90000','"cash": 90000.00000000000001')})),/BACKUP_NUMBER_TOKEN/)
 assert.deepEqual(restoreYearEndPackage(pkg).closed,closed)
})

test('general journal preserves line direction, account party and reversal linkage without opening entries',()=>{
 for(const profile of ['SHG','VO'] as const){
   const p=fresh(profile),party=profile==='SHG'?'M01':'SHG01'
   const a=post(p,{...sample,party})
   const b=reverse(a,{id:'T2',date:'2025-04-06',originalId:'T1',reference:'REV1',reason:'Training correction',verified:true})
   assert.deepEqual(journalLines(p),[])
   const rows=journalLines(b)
   assert.equal(rows.length,4)
   assert.deepEqual(rows.map(r=>[r.entryId,r.lineNumber,r.account,r.accountParty,r.debit,r.credit,r.reversalOf]),[
     ['T1',1,'loan',party,10000,0,''],['T1',2,'cash','',0,10000,''],
     ['T2',1,'loan',party,0,10000,'T1'],['T2',2,'cash','',10000,0,'T1']
   ])
   assert.ok(rows.every(r=>r.transactionParty===party))
   assert.equal(rows[2]?.reason,'Training correction')
   assert.ok(Object.isFrozen(rows)&&rows.every(Object.isFrozen))
   assert.deepEqual(journalLines(restoreBackup(serializeBackup(b))),rows)
 }
})

test('cutoff financial statements include only postings through the selected date, with no journal changes',()=>{
 for(const profile of ['SHG','VO'] as const){
   const party=profile==='SHG'?'M01':'SHG01',p=fresh(profile)
   const a=post(p,{...sample,party})
   const b=post(a,{...sample,id:'T2',kind:'interest',party,amount:500,date:'2025-04-06'})
   const q=reverse(b,{id:'T3',date:'2025-04-07',originalId:'T2',reference:'REV2',reason:'Training correction',verified:true})
   assert.equal(financialSnapshotAsOf(q,p.start).entries,0)
   const earlier=financialSnapshotAsOf(q,'2025-04-06')
   assert.equal(earlier.entries,2);assert.equal(earlier.position.loans,10000);assert.equal(earlier.position.cash,90500)
   assert.equal(earlier.incomeExpenditure.income,500);assert.equal(earlier.debit,earlier.credit)
   assert.equal(financialSnapshotAsOf(q,'2025-04-07').incomeExpenditure.income,0)
   assert.deepEqual(financialSnapshotAsOf(q,q.end).position,reports(q).position)
   for(const d of ['','2025-02-30','2025-03-31','2026-04-01'])assert.throws(()=>financialSnapshotAsOf(q,d),/INVALID_REPORT_DATE/)
   assert.equal(q.entries.length,3);assert.equal(q.closure,undefined)
 }
})

test('configuration v1 migrates deterministically to v2; labels are strict and immutable',()=>{
 const current=read('../config/cash-book.json'),{labels,...rest}=current
 const legacy={...rest,version:1},snapshot=JSON.stringify(legacy)
 const v2=compileBookConfig(current),migrated=compileBookConfig(legacy)
 assert.deepEqual(migrated,v2);assert.equal(migrated.version,2);assert.equal(JSON.stringify(legacy),snapshot)
 assert.ok(Object.isFrozen(migrated.labels.accounts.cash)&&Object.isFrozen(migrated.labels.kinds))
 current.labels.accounts.cash.en='Custom cash';assert.equal(compileBookConfig(current).labels.accounts.cash.en,'Custom cash')
 assert.equal(migrated.labels.accounts.cash.en,'Cash')
 const invalid=[{...legacy,labels},{...rest,version:2},{...current,version:3},{...current,labels:{...labels,accounts:{...labels.accounts,unknown:{en:'X',as:'Y'}}}},{...current,labels:{...labels,kinds:{...labels.kinds,loan:{en:'',as:'X'}}}},{...current,labels:{...labels,accounts:{...labels.accounts,cash:{en:'Cash',as:'Cash',formula:'x'}}}}]
 for(const x of invalid)assert.throws(()=>compileBookConfig(x),/INVALID_BOOK_CONFIG/)
 let invoked=false
 const getter={...legacy};Object.defineProperty(getter,'version',{get(){invoked=true;return 1}})
 assert.throws(()=>compileBookConfig(getter),/INVALID_BOOK_CONFIG/);assert.equal(invoked,false)
 const collision={...legacy};delete collision.columns;delete collision.fields;collision['columns,fields']=[];collision[Symbol('extra')]=true
 assert.throws(()=>compileBookConfig(collision),/INVALID_BOOK_CONFIG/)
})

test('inclusive movement separates prior balances and interval reversals from later postings',()=>{
 for(const profile of ['SHG','VO'] as const){
   const party=profile==='SHG'?'M01':'SHG01',p=fresh(profile)
   const a=post(p,{...sample,party})
   const b=post(a,{...sample,id:'T2',kind:'interest',party,amount:500,date:'2025-04-06'})
   const q=reverse(b,{id:'T3',date:'2025-04-07',originalId:'T2',reference:'REV2',reason:'Training correction',verified:true})
   const report=periodMovement(q,'2025-04-06','2025-04-06')
   assert.equal(report.entries,1);assert.equal(report.income,500);assert.equal(report.surplus,500)
   assert.deepEqual(report.rows.find(r=>r.account==='cash'),{account:'cash',opening:90000,closing:90500,movement:500})
   assert.deepEqual(report.rows.find(r=>r.account==='interest'),{account:'interest',opening:0,closing:-500,movement:-500})
   const undo=periodMovement(q,'2025-04-07','2025-04-07')
   assert.equal(undo.income,-500);assert.equal(undo.surplus,-500)
   assert.equal(undo.rows.find(r=>r.account==='cash')?.movement,-500)
   const full=periodMovement(q,q.start,q.end)
   assert.equal(full.entries,3);assert.equal(full.income,0);assert.equal(full.rows.find(r=>r.account==='cash')?.closing,90000)
   assert.equal(periodMovement(q,q.start,q.start).entries,0)
   for(const [from,to] of [['','2025-04-06'],['2025-03-31','2025-04-06'],['2025-04-07','2025-04-06'],['2025-04-06','2026-04-01']])assert.throws(()=>periodMovement(q,from!,to!),/INVALID_REPORT_PERIOD/)
   assert.ok(Object.isFrozen(report.rows)&&report.rows.every(Object.isFrozen));assert.equal(q.entries.length,3)
 }
})


test('ASRLM exact owner-sample configuration, physical subdivisions and fail-closed validation',()=>{
 const raw=read('../config/asrlm-basic.json'),f=compileAsrlmFormat(raw)
 assert.equal(f.organisationTitle,'অসম ৰাজ্যিক গ্ৰামীণ জীৱিকা অভিযান (ASRLM)')
 assert.equal(f.bookTitle,'কেচ বহী');assert.equal(f.notice,'SAMPLE / DUMMY DATA - NOT AN ACTUAL ACCOUNT RECORD')
 assert.deepEqual(f.columns.map(c=>c.label),['তাৰিখ','বিৱৰণ','সাধাৰণ খতিয়ান পৃষ্ঠা নং','ৰচিদ নং','নগদ','বেংক','মুঠ'])
 assert.equal(asrlmPhysicalColumns(f).length,9);assert.equal(asrlmPhysicalColumns(f).reduce((n,c)=>n+c.width,0),1000)
 assert.equal(asrlmDisplayDate('2026-12-01'),'01/12/26')
 assert.equal(detectAsrlmSide(f,'জমা'),'receipt');assert.equal(detectAsrlmSide(f,'খৰচ'),'payment')
 assert.equal(detectAsrlmSide(f,'Payments'),'payment');assert.equal(detectAsrlmSide(f,'মুঠ খৰচ'),null)
 assert.equal(detectAsrlmSide(f,'জমা\nখৰচ'),null);assert.equal(detectAsrlmSide(f,'unclear'),null)
 assert.ok(asrlmTitleCrop(f,1443,2048).height>0)
 assert.deepEqual(asrlmPageCrop(f,'payment',1443,2048),{x:160,y:508,width:1114,height:1352})
 assert.throws(()=>asrlmPageCrop(f,'receipt',1000,950),/ASPECT/)
 assert.throws(()=>compileAsrlmFormat({...raw,ocr:{...raw.ocr,pageCrop:{...raw.ocr.pageCrop,payment:{left:900,top:248,right:883,bottom:908}}}}))
 assert.ok(Object.isFrozen(f.columns)&&Object.isFrozen(f.roles)&&Object.isFrozen(f.sides.payment.summary))
 for(const bad of [{...raw,version:2},{...raw,rowsPerPage:20},{...raw,unexpected:1},{...raw,columns:raw.columns.map((c:any,i:number)=>i===4?{...c,split:900}:c)}])assert.throws(()=>compileAsrlmFormat(bad))
})
test('ASRLM supplied dummy sample transcription reconciles without inventing journal postings',()=>{
 const f=compileAsrlmFormat(read('../config/asrlm-basic.json'))
 const fill=(r:string[][])=>{while(r.length<19)r.push(Array(9).fill(''));return r}
 const receipt=fill([
 ['01/12/26','আগৰ জমা','1','—','2,500','00','12,000','00','14,500'],
 ['02/12/26','সদস্যৰ সঞ্চয়','2','R01','2,000','00','','','2,000'],
 ['03/12/26','সদস্যৰ সঞ্চয়','2','R02','2,500','00','','','2,500'],
 ['04/12/26','অনুদান','3','R03','','','15,000','00','15,000'],
 ['05/12/26','ঋণ আদায়','4','R04','3,500','00','','','3,500'],
 ['06/12/26','সদস্যৰ সঞ্চয়','2','R05','1,800','00','','','1,800'],
 ['07/12/26','ঋণ আদায়','4','R06','','','5,000','00','5,000'],
 ['08/12/26','বেংকৰ সুত','5','R07','','','150','00','150'],
 ['09/12/26','দান','6','R08','500','00','','','500'],
 ['10/12/26','অন্যান্য জমা','7','R09','250','00','','','250'],
 ['','মুঠ জমা','','','13,050','00','32,150','00','45,200']])
 const payment=fill([
 ['02/12/26','লিখন সামগ্ৰী','8','V01','450','00','','','450'],
 ['03/12/26','যাতায়াত খৰচ','9','V02','600','00','','','600'],
 ['04/12/26','সভাৰ খৰচ','10','V03','350','00','','','350'],
 ['05/12/26','ঋণ বিতৰণ','4','V04','','','10,000','00','10,000'],
 ['06/12/26','ঋণ বিতৰণ','4','V05','4,000','00','','','4,000'],
 ['07/12/26','বেংকৰ মাচুল','11','V06','','','100','00','100'],
 ['08/12/26','প্ৰশিক্ষণ খৰচ','12','V07','1,200','00','','','1,200'],
 ['09/12/26','চাহৰ খৰচ','10','V08','400','00','','','400'],
 ['10/12/26','ঋণ বিতৰণ','4','V09','','','5,000','00','5,000'],
 ['10/12/26','ছপা খৰচ','8','V10','250','00','','','250'],
 ['','মুঠ খৰচ','','','7,250','00','15,100','00','22,350'],
 ['10/12/26','হাতত থকা জমা','','','5,800','00','17,050','00','22,850'],
 ['','সৰ্বমুঠ','','','13,050','00','32,150','00','45,200']])
 const r=reviewAsrlmBody(f,'receipt',receipt),p=reviewAsrlmBody(f,'payment',payment)
 assert.equal(r.transactions,9);assert.equal(p.transactions,10);assert.equal(r.opening.total,1450000)
 assert.deepEqual(r.overall,{cash:1305000,bank:3215000,total:4520000})
 assert.deepEqual(p.movement,{cash:725000,bank:1510000,total:2235000})
 assert.deepEqual(p.closing,{cash:580000,bank:1705000,total:2285000})
 assert.deepEqual(r.overall,p.overall);assert.equal(r.postingAuthorized,false);assert.equal(p.postingAuthorized,false)
 const rp=captureAsrlmPage(f,'receipt',receipt,'a'.repeat(64),'b'.repeat(64),true),pp=captureAsrlmPage(f,'payment',payment,'c'.repeat(64),'d'.repeat(64),true)
 const pair=reconcileAsrlmSourcePair(f,rp,pp);assert.equal(pair.transactions,19);assert.equal(pair.from,'2026-12-01');assert.equal(pair.to,'2026-12-10');assert.deepEqual(pair.closing,p.closing);assert.equal(pair.postingAuthorized,false)
 assert.ok(Object.isFrozen(rp.rows)&&Object.isFrozen(rp.rows[0]));assert.deepEqual(asrlmSourceCsvRows(f,rp).slice(6),receipt)
 assert.throws(()=>captureAsrlmPage(f,'receipt',receipt,'a'.repeat(64),'b'.repeat(64),false),/REVIEW_REQUIRED/)
 assert.throws(()=>reconcileAsrlmSourcePair(f,rp,{...pp,originalSha256:rp.originalSha256}),/PAIR_IDENTITY/)
 const dateMismatch=payment.map(row=>[...row]);dateMismatch[11]![0]='11/11/26';assert.throws(()=>captureAsrlmPage(f,'payment',dateMismatch,'c'.repeat(64),'d'.repeat(64),true),/DATE_ORDER/)
 const totalMismatch=payment.map(row=>[...row]);totalMismatch[11]![4]='5,801';totalMismatch[11]![8]='22,851';totalMismatch[12]![4]='13,051';totalMismatch[12]![8]='45,201';const changed=captureAsrlmPage(f,'payment',totalMismatch,'c'.repeat(64),'d'.repeat(64),true);assert.throws(()=>reconcileAsrlmSourcePair(f,rp,changed),/PAIR_TOTAL_MISMATCH/)
 const bad=receipt.map(row=>[...row]);bad[1]![5]='';assert.throws(()=>reviewAsrlmBody(f,'receipt',bad),/SUBDIVISION/)
 bad[1]![5]='00';bad[10]![8]='45,201';assert.throws(()=>reviewAsrlmBody(f,'receipt',bad),/ROW_TOTAL/)
 assert.throws(()=>reviewAsrlmBody(f,'payment',receipt),/OPENING_ORDER/)
 // Geometry test uses synthetic word boxes, not an OCR run on the supplied scans.
 const widths=asrlmPhysicalColumns(f);let x=0;const starts=widths.map(w=>{const left=x;x+=w.width;return left})
 const tsv=receipt.flatMap((row,i)=>row.flatMap((text,j)=>text?[['5','1','1','1','1','1',String(starts[j]!+2),String(i*100+10),'10','10','95',text].join('\t')]:[])).join('\n')
 assert.deepEqual(extractAsrlmBody(f,tsv,1000,1900),receipt)
 const crossing=['5','1','1','1','1','1','110','10','20','10','95','ambiguous'].join('\t')
 assert.throws(()=>extractAsrlmBody(f,tsv+'\n'+crossing,1000,1900),/BOUNDARY/)
 const unplaced:string[]=[];assert.deepEqual(extractAsrlmBody(f,tsv+'\n'+crossing,1000,1900,w=>unplaced.push(w)),receipt);assert.deepEqual(unplaced,['ambiguous'])
})


test('ASRLM full-page geometry reuses one recognition for side and body',()=>{
 const f=compileAsrlmFormat(read('../config/asrlm-basic.json')),w=1443,h=2048
 const title=asrlmTitleCrop(f,w,h),body=asrlmPageCrop(f,'receipt',w,h)
 const word=(text:string,x:number,y:number,ww=30,hh=15,line=1)=>['5','1','1','1',String(line),'1',String(x),String(y),String(ww),String(hh),'95',text].join('\t')
 const heading=word('Receipts',title.x+20,title.y+10,80,20)
 const amount=word('450',body.x+Math.floor(body.width*.58),body.y+10,30,15,2)
 const outside=word('Payments',10,10,70,15,3)
 const boundary=word('unclear',body.x-10,body.y+10,20,15,4)
 const result=projectAsrlmFullPage(f,[heading,amount,outside,boundary].join('\n'),w,h)
 assert.equal(result.side,'receipt');assert.equal(result.rows.length,19);assert.equal(result.rows[0]![4],'450');assert.deepEqual(result.unplaced,['unclear'])
 const unclear=[word('Unknown',title.x+20,title.y+10,80,20),amount].join('\n')
 assert.equal(projectAsrlmFullPage(f,unclear,w,h).side,null)
 assert.equal(projectAsrlmFullPage(f,unclear,w,h,'receipt').rows[0]![4],'450')
 const conflicting=[heading,word('Payments',title.x+20,title.y+40,80,20,5),amount].join('\n')
 assert.equal(projectAsrlmFullPage(f,conflicting,w,h).side,null)
 assert.throws(()=>projectAsrlmFullPage(f,heading+'\n'+word('bad',w-1,10),w,h),/ASRLM_GEOMETRY_WORD/)
 assert.throws(()=>projectAsrlmFullPage(f,heading,w,h),/ASRLM_GEOMETRY_EMPTY/)
})


test('ASRLM AI paste is bounded, source-bound and editable only',()=>{
 const f=compileAsrlmFormat(read('../config/asrlm-basic.json')),digest='a'.repeat(64)
 const rows=Array.from({length:19},()=>Array<string>(9).fill(''))
 rows[0]=['01/12/26','আগৰ জমা','','','100','00','','','100']
 rows[1]=['','মুঠ জমা','','','100','00','','','100']
 const encode=(v:unknown=rows,side='receipt',hash=digest)=>JSON.stringify(['asrlm-draft-v1',side,hash,v])
 const prompt=asrlmAiPrompt(f,'receipt',digest)
 assert.ok(prompt.includes(digest)&&prompt.includes('জমা')&&prompt.includes('[unclear]'))
 const imported=parseAsrlmAiDraft(f,encode(),'receipt',digest)
 assert.deepEqual(imported,rows);assert.notEqual(imported,rows);assert.notEqual(imported[0],rows[0])
 assert.equal(asrlmAiHasUnclear(imported),false)
 assert.equal(reviewAsrlmBody(f,'receipt',imported).overall.total,10000)
 assert.throws(()=>captureAsrlmPage(f,'receipt',imported,digest,'b'.repeat(64),false),/REVIEW_REQUIRED/)
 imported[0]![1]='[unclear]';assert.equal(asrlmAiHasUnclear(imported),true)
 assert.equal(rows[0]![1],'আগৰ জমা')
 for(const raw of [encode(rows,'payment'),encode(rows,'receipt','c'.repeat(64)),JSON.stringify({rows}),JSON.stringify(['asrlm-draft-v1','receipt',digest,rows,true])])assert.throws(()=>parseAsrlmAiDraft(f,raw,'receipt',digest),/IDENTITY/)
 for(const bad of [rows.slice(0,18),[...rows,rows[0]]])assert.throws(()=>parseAsrlmAiDraft(f,encode(bad),'receipt',digest),/ROWS/)
 for(const bad of [null,100,'x'.repeat(121),'bad\nvalue',{},['not text']]){
   const copy:unknown[][]=rows.map(r=>[...r]);copy[0]![1]=bad
   assert.throws(()=>parseAsrlmAiDraft(f,encode(copy),'receipt',digest),/CELL/)
 }
 const wrongWidth=rows.map(r=>[...r]);wrongWidth[0]!.pop()
 assert.throws(()=>parseAsrlmAiDraft(f,encode(wrongWidth),'receipt',digest),/CELL/)
 assert.throws(()=>parseAsrlmAiDraft(f,encode(Array.from({length:19},()=>Array(9).fill(''))),'receipt',digest),/EMPTY/)
 assert.throws(()=>parseAsrlmAiDraft(f,'not json','receipt',digest),/JSON/)
 assert.throws(()=>parseAsrlmAiDraft(f,' '.repeat(ASRLM_AI_DRAFT_LIMIT+1),'receipt',digest),/LIMIT/)
})


test('ASRLM OCR review diagnostics never modify cells or invent amounts',()=>{
 const f=compileAsrlmFormat(read('../config/asrlm-basic.json'))
 const rows=Array.from({length:19},()=>Array<string>(9).fill(''))
 rows[0]=['02/12/26','লিখন সামগ্ৰী','8','V01','450','00','','','450']
 rows[1]=['','I খৰচ','','','450','00','','','450']
 rows[2]=['10/12/26','হাতত থকা জমা','','','5,800','00','17.050','00','22.850']
 rows[3]=['','সৰ্বমুঠ','','','6,250','00','17,050','00','23,300']
 const before=JSON.stringify(rows)
 const issues=asrlmReviewIssues(f,'payment',rows)
 assert.equal(JSON.stringify(rows),before)
 assert.ok(issues.some(i=>i.row===1&&i.column===1&&i.message.includes('summary')))
 assert.deepEqual(issues.filter(i=>i.suggestion).map(i=>[i.row,i.column,i.suggestion]),[[2,6,'17,050'],[2,8,'22,850']])
 assert.throws(()=>reviewAsrlmBody(f,'payment',rows))
 rows[1]![1]='মুঠ খৰচ';rows[2]![6]='17,050';rows[2]![8]='22,850'
 assert.deepEqual(asrlmReviewIssues(f,'payment',rows),[])
 assert.equal(reviewAsrlmBody(f,'payment',rows).overall.total,2330000)
 rows[0]![5]='';rows[0]![8]='450.01'
 assert.ok(asrlmReviewIssues(f,'payment',rows).some(i=>i.row===0&&i.column===5))
 assert.ok(!asrlmReviewIssues(f,'payment',rows).some(i=>i.suggestion))
})


test('ASRLM missing earlier summary explains later recognized row without rewriting it',()=>{
 const f=compileAsrlmFormat(read('../config/asrlm-basic.json'))
 const rows=Array.from({length:19},()=>Array<string>(9).fill(''))
 rows[0]=['02/12/26','Expense','8','V01','450','00','','','450']
 rows[10]=['','I খৰচ','','','450','00','','','450']
 rows[11]=['10/12/26','হাতত থকা জমা','','','100','00','','','100']
 rows[12]=['','সৰ্বমুঠ','','','550','00','','','550']
 const snapshot=JSON.stringify(rows)
 const progress=asrlmSummaryProgress(f,'payment',rows)
 assert.deepEqual(progress.missing,['paymentTotal','closing','overall'])
 assert.deepEqual(progress.outOfOrder[0],{role:'closing',row:11,expected:'paymentTotal'})
 assert.ok(asrlmReviewIssues(f,'payment',rows).some(i=>i.row===11&&i.column===1&&i.message.includes('মুঠ খৰচ')))
 assert.equal(JSON.stringify(rows),snapshot)
 // Correct only the earlier source label after comparison, never the valid closing label.
 rows[10]![1]='মুঠ খৰচ'
 assert.deepEqual(asrlmSummaryProgress(f,'payment',rows),{matched:[{role:'paymentTotal',row:10},{role:'closing',row:11},{role:'overall',row:12}],outOfOrder:[],missing:[]})
 assert.equal(reviewAsrlmBody(f,'payment',rows).overall.total,55000)
 rows[10]!.fill('')
 assert.throws(()=>reviewAsrlmBody(f,'payment',rows),/Row 12: ASRLM_SUMMARY_ORDER/)
 assert.equal(asrlmSummaryProgress(f,'payment',rows).outOfOrder[0]?.row,11)
})


test('ASRLM grid suppression requires both axes, preserves nearby writing and never changes source',()=>{
 const f=compileAsrlmFormat(read('../config/asrlm-basic.json')),width=1000,height=1400
 const source=new Uint8ClampedArray(width*height*4).fill(255)
 const blank=suppressAsrlmGridLines(f,source,width,height)
 assert.equal(blank.pixels,source);assert.equal(blank.removedPixels,0)
 const crop=asrlmPageCrop(f,'receipt',width,height)
 const black=(x:number,y:number)=>{const i=(y*width+x)*4;source[i]=source[i+1]=source[i+2]=0}
 const value=(pixels:Uint8ClampedArray,x:number,y:number)=>pixels[(y*width+x)*4]
 const horizontal=Array.from({length:19},(_,i)=>crop.y+Math.round(crop.height*i/19))
 for(const y of horizontal)for(let x=crop.x;x<crop.x+crop.width;x++)black(x,y)
 const horizontalOnly=suppressAsrlmGridLines(f,source,width,height)
 assert.equal(horizontalOnly.pixels,source);assert.equal(horizontalOnly.removedPixels,0)
 let sum=0
 const vertical=asrlmPhysicalColumns(f).slice(0,-1).map(c=>{sum+=c.width;return crop.x+Math.round(crop.width*sum/1000)})
 for(const x of vertical)for(let y=crop.y;y<crop.y+crop.height;y++)black(x,y)
 const y=horizontal[3]!,x=crop.x+20
 // A small handwritten stroke crosses a grid line, another sits away from it.
 for(let dy=-8;dy<=8;dy++)black(x,y+dy)
 black(x+20,y+12);black(10,10)
 const result=suppressAsrlmGridLines(f,source,width,height)
 assert.ok(result.horizontalLines>=4&&result.verticalLines>=3&&result.removedPixels>1000)
 assert.notEqual(result.pixels,source)
 assert.equal(value(source,x+30,y),0)
 assert.equal(value(result.pixels,x+30,y),255)
 assert.equal(value(result.pixels,x,y),0)
 assert.equal(value(result.pixels,x,y+5),0)
 assert.equal(value(result.pixels,x+20,y+12),0)
 assert.equal(value(result.pixels,10,10),0)
 assert.equal(result.pixels.length,source.length)
 assert.throws(()=>suppressAsrlmGridLines(f,source,100,100),/GRID_PIXELS/)
})


test('ASRLM targeted numeric recognition is bounded, cell-local and never fills blanks or edits source',()=>{
 const f=compileAsrlmFormat(read('../config/asrlm-basic.json')),width=1443,height=2048
 const rows=Array.from({length:19},()=>Array<string>(9).fill(''))
 rows[0]=['32/12/26','Expense','1','V01','45x','0','','','22.350']
 rows[1]=['10/12/26','Expense','2','V02','450','00','17.050','00','450.00']
 const snapshot=JSON.stringify(rows)
 const targets=asrlmNumericTargets(f,'payment',rows,width,height)
 assert.equal(targets.length,ASRLM_NUMERIC_RETRY_LIMIT)
 assert.deepEqual(targets.map(t=>[t.row,t.column]),[[0,8],[0,4],[1,6],[0,5]])
 for(const t of targets){
   const c=asrlmPageCrop(f,'payment',width,height)
   assert.ok(t.rectangle.left>=c.x&&t.rectangle.top>=c.y&&t.rectangle.left+t.rectangle.width<=c.x+c.width&&t.rectangle.top+t.rectangle.height<=c.y+c.height)
 }
 const target=targets[0]!
 assert.deepEqual(asrlmNumericCandidate(f,target,'22,350\n'),{row:0,column:8,previous:'22.350',value:'22,350'})
 for(const bad of ['22.350','', '22x350','22\n350','[unclear]','9'.repeat(121)])assert.equal(asrlmNumericCandidate(f,target,bad),null)
 assert.equal(asrlmNumericCandidate(f,targets[3]!,'0'),null)
 assert.equal(JSON.stringify(rows),snapshot)
 const onlyDate=Array.from({length:19},()=>Array<string>(9).fill(''));onlyDate[2]![0]='32/12/26'
 const date=asrlmNumericTargets(f,'receipt',onlyDate,width,height)[0]!
 assert.equal(date.column,0);assert.equal(asrlmNumericCandidate(f,date,'31/12/26')?.value,'31/12/26')
 assert.equal(asrlmNumericCandidate(f,date,'31/02/26'),null)
 assert.deepEqual(asrlmNumericTargets(f,'receipt',Array.from({length:19},()=>Array(9).fill('')),width,height),[])
})


test('ASRLM particulars rereads prioritize suspicious summaries without inferring labels',()=>{
 const f=compileAsrlmFormat(read('../config/asrlm-basic.json'))
 const rows=Array.from({length:19},()=>Array<string>(9).fill(''))
 rows[0]=['01/12/26','IBTR খৰচ','1','V01','400','00','','','400']
 rows[1]=['02/12/26','সাধাৰণ খৰচ','2','V02','100','00','','','100']
 rows[10]=['','I খৰচ','','','500','00','','','500']
 rows[11]=['10/12/26','হাতত থকা জমা','','','100','00','','','100']
 rows[12]=['','সৰ্বমুঠ','','','600','00','','','600']
 rows[13]![1]='[unclear]'
 rows[14]![1]='| খৰচ'
 const before=JSON.stringify(rows)
 const targets=asrlmTextTargets(f,'payment',rows,1443,2048)
 assert.equal(targets.length,ASRLM_TEXT_RETRY_LIMIT)
 assert.deepEqual(targets.map(t=>[t.row,t.column,t.summaryLike]),[[10,1,true],[0,1,false],[13,1,false]])
 const first=targets[0]!
 assert.deepEqual(asrlmTextCandidate(f,'payment',first,'মুঠ খৰচ\n'),{row:10,column:1,previous:'I খৰচ',value:'মুঠ খৰচ'})
 for(const bad of ['I খৰচ','Total payments','মুঠ জমা','মুঠ\nখৰচ','| মুঠ খৰচ',''])assert.equal(asrlmTextCandidate(f,'payment',first,bad),null)
 assert.equal(asrlmTextCandidate(f,'payment',targets[1]!,'IBTR ব্যয়')?.value,'IBTR ব্যয়')
 assert.equal(JSON.stringify(rows),before)
 const empty=Array.from({length:19},()=>Array<string>(9).fill(''))
 assert.deepEqual(asrlmTextTargets(f,'payment',empty,1443,2048),[])
 assert.throws(()=>asrlmTextTargets(f,'payment',[],1443,2048),/TEXT_ROWS/)
})


test('ASRLM occupied-cell accuracy excludes mutual blanks and measures omissions and insertions',()=>{
 const f=compileAsrlmFormat(read('../config/asrlm-basic.json'))
 const expected=Array.from({length:19},()=>Array<string>(9).fill(''))
 expected[0]=['01/12/26','মুঠ খৰচ','','','450','00','','','450']
 const observed=expected.map(r=>[...r])
 observed[0]![1]='I খৰচ';observed[0]![4]='';observed[0]![8]='450.00';observed[1]![3]='V01'
 const snapshot=JSON.stringify([observed,expected])
 const m=measureAsrlmCellAccuracy(f,observed,expected)
 assert.deepEqual(m.cells,{compared:6,exact:2,missing:1,unexpected:1,different:2,accuracy:2/6})
 assert.deepEqual(m.numeric,{compared:4,exact:2,missing:1,unexpected:0,different:1,accuracy:.5})
 assert.deepEqual(m.particulars,{compared:1,exact:0,missing:0,unexpected:0,different:1,accuracy:0})
 assert.equal(JSON.stringify([observed,expected]),snapshot)
 assert.equal(measureAsrlmCellAccuracy(f,expected,expected).cells.accuracy,1)
 const empty=Array.from({length:19},()=>Array<string>(9).fill(''))
 assert.equal(measureAsrlmCellAccuracy(f,empty,empty).cells.accuracy,null)
 assert.equal(measureAsrlmCellAccuracy(f,empty,expected).cells.accuracy,0)
 assert.throws(()=>measureAsrlmCellAccuracy(f,[],expected),/BENCHMARK_REFERENCE/)
 expected[0]![1]='[unclear]'
 assert.throws(()=>measureAsrlmCellAccuracy(f,observed,expected),/BENCHMARK_REFERENCE/)
})


test('ASRLM composite layout is bounded and same-parent regions remain distinct sources',()=>{
 const f=compileAsrlmFormat(read('../config/asrlm-basic.json'))
 assert.equal(planAsrlmSplit(1443,2048),null)
 assert.deepEqual(planAsrlmSplit(2887,2048),{layout:'horizontal',regions:[{x:0,y:0,width:1443,height:2048},{x:1443,y:0,width:1444,height:2048}]})
 assert.deepEqual(planAsrlmSplit(1443,4096),{layout:'vertical',regions:[{x:0,y:0,width:1443,height:2048},{x:0,y:2048,width:1443,height:2048}]})
 assert.throws(()=>planAsrlmSplit(1000,1000),/SPLIT_LAYOUT/)
 assert.throws(()=>planAsrlmSplit(4096,4096),/SPLIT_DIMENSIONS/)
 const left:AsrlmSplitSource={parentSha256:'a'.repeat(64),layout:'horizontal',index:0,width:2886,height:2048}
 const right:AsrlmSplitSource={...left,index:1}
 const receipt=Array.from({length:19},()=>Array<string>(9).fill('')),payment=receipt.map(r=>[...r])
 receipt[0]=['01/12/26','আগৰ জমা','','','100','00','','','100']
 receipt[1]=['','মুঠ জমা','','','100','00','','','100']
 payment[0]=['','মুঠ খৰচ','','','0','00','','','0']
 payment[1]=['10/12/26','হাতত থকা জমা','','','100','00','','','100']
 payment[2]=['','সৰ্বমুঠ','','','100','00','','','100']
 const r=captureAsrlmPage(f,'receipt',receipt,'b'.repeat(64),'c'.repeat(64),true,left)
 const p=captureAsrlmPage(f,'payment',payment,'d'.repeat(64),'e'.repeat(64),true,right)
 assert.deepEqual(r.split,left);assert.ok(Object.isFrozen(r.split))
 assert.equal(asrlmSourceConflicts(r,p),false)
 assert.equal(reconcileAsrlmSourcePair(f,r,p).overall.total,10000)
 assert.ok(asrlmSourceCsvRows(f,r)[4]![0]!.includes(left.parentSha256))
 assert.equal(asrlmSourceConflicts(r,{originalSha256:left.parentSha256}),true)
 assert.equal(asrlmSourceConflicts(r,{originalSha256:'f'.repeat(64),split:left}),true)
 assert.equal(asrlmSourceConflicts(r,{originalSha256:'f'.repeat(64),split:{...right,width:2888}}),true)
 assert.throws(()=>reconcileAsrlmSourcePair(f,r,{...p,split:left}),/PAIR_IDENTITY/)
 assert.throws(()=>reconcileAsrlmSourcePair(f,r,{...p,originalSha256:r.originalSha256}),/PAIR_IDENTITY/)
 assert.throws(()=>captureAsrlmPage(f,'receipt',receipt,'b'.repeat(64),'c'.repeat(64),true,{...left,layout:'vertical'}),/SPLIT_IDENTITY/)
 assert.throws(()=>captureAsrlmPage(f,'receipt',receipt,left.parentSha256,'c'.repeat(64),true,left),/SPLIT_IDENTITY/)
})


test('Finacle bank draft preserves reverse-order source lineage, value dates and unknown cash',()=>{
 // Independent synthetic values and invented generic narratives; no owner source data.
 const statement:FinacleBankStatement={sourceSha256:'a'.repeat(64),pageCount:2,order:'newest-first',openingBankPaise:125000,closingBankPaise:142500,rows:[
   {ledgerDate:'2024-04-02',valueDate:'2024-03-31',instrument:null,narrative:'TRAINING interest',withdrawalPaise:0,depositPaise:2500,balancePaise:142500,sourcePageStart:1,sourcePageEnd:1},
   {ledgerDate:'2024-03-20',valueDate:'2024-03-20',instrument:'000007',narrative:'TRAINING cheque',withdrawalPaise:20000,depositPaise:0,balancePaise:140000,sourcePageStart:1,sourcePageEnd:2},
   {ledgerDate:'2024-03-03',valueDate:'2024-03-03',instrument:null,narrative:'TRAINING transfer',withdrawalPaise:0,depositPaise:35000,balancePaise:160000,sourcePageStart:2,sourcePageEnd:2}
 ]}
 const before=JSON.stringify(statement),draft=projectFinacleBankDraft(statement)
 assert.deepEqual(draft.pagesWithoutRows,[])
 assert.deepEqual(projectFinacleBankDraft({...statement,pageCount:3}).pagesWithoutRows,[3])
 assert.deepEqual(projectFinacleBankDraft({...statement,pageCount:4,rows:statement.rows.map(r=>({...r,sourcePageStart:r.sourcePageStart+1,sourcePageEnd:r.sourcePageEnd+1}))}).pagesWithoutRows,[1,4])
 assert.equal(draft.depositPaise,37500);assert.equal(draft.withdrawalPaise,20000);assert.equal(draft.closingBankPaise,142500)
 assert.equal(draft.transactionCount,3)
 assert.deepEqual(draft.months.map(m=>[m.month,m.openingBankPaise,m.depositPaise,m.withdrawalPaise,m.closingBankPaise]),[['2024-03',125000,35000,20000,140000],['2024-04',140000,2500,0,142500]])
 assert.deepEqual(draft.months[0]!.transactions.map(r=>r.sourceIndex),[2,1])
 const cheque=draft.months[0]!.transactions[1]!
 assert.equal(cheque.instrument,'000007');assert.equal(cheque.side,'payment');assert.equal(cheque.bankPaise,20000)
 assert.deepEqual([cheque.sourcePageStart,cheque.sourcePageEnd],[1,2])
 assert.equal(cheque.cashPaise,null);assert.equal(cheque.voucherReference,null);assert.equal(cheque.ledgerFolio,null);assert.equal(cheque.classification,null)
 assert.equal(draft.months[1]!.transactions[0]!.valueDate,'2024-03-31')
 assert.equal(draft.cashOpeningPaise,null);assert.equal(draft.cashClosingPaise,null)
 assert.equal(draft.completeCashBook,false);assert.equal(draft.sourceReviewed,false);assert.equal(draft.postingAuthorized,false)
 assert.equal(JSON.stringify(statement),before)
 assert.throws(()=>projectFinacleBankDraft({...statement,closingBankPaise:142501}),/FINACLE_CLOSING_BALANCE/)
 assert.throws(()=>projectFinacleBankDraft({...statement,rows:statement.rows.slice(0,2)}),/FINACLE_RUNNING_BALANCE/)
 assert.throws(()=>projectFinacleBankDraft({...statement,rows:statement.rows.map((r,i)=>i===1?{...r,depositPaise:1}:r)}),/FINACLE_ROW_AMOUNT_2/)
 assert.throws(()=>projectFinacleBankDraft({...statement,rows:statement.rows.map((r,i)=>i===1?{...r,sourcePageEnd:3}:r)}),/FINACLE_ROW_SOURCE_2/)
 assert.throws(()=>projectFinacleBankDraft({...statement,rows:statement.rows.map((r,i)=>i===1?{...r,ledgerDate:'2024-02-30'}:r)}),/FINACLE_ROW_FIELDS_2/)
 assert.throws(()=>projectFinacleBankDraft({...statement,order:'oldest-first'}),/FINACLE_RUNNING_BALANCE|FINACLE_DATE_ORDER/)
 const one=projectFinacleBankDraft({...statement,pageCount:1,order:'oldest-first',rows:[...statement.rows].reverse().map(r=>({...r,sourcePageStart:1,sourcePageEnd:1}))})
 assert.equal(one.closingBankPaise,draft.closingBankPaise)
})


test('Finacle wrapped dates and cross-page transaction assembly preserve seven columns and audit dates',()=>{
 const line=(page:number,...cells:string[])=>({page,cells})
 const lines=[
   line(1,'02-04-','31-','','','25.00 Cr','1,425.00 Cr','TRAINING interest'),
   line(1,'2024','03-','','','','',''),
   line(1,'','2024','','','','','quarter'),
   line(1,'20-03-','20-03-','','','','',''),
   line(2,'2024','2024','000007','200.00 Dr','','1,400.00 Cr','TRAINING cheque'),
   line(2,'03-03-','03-03-','','','350.00 Cr','1,600.00 Cr','TRAINING transfer'),
   line(2,'2024','2024','','','','','')
 ]
 const before=JSON.stringify(lines)
 const rows=assembleFinacleLines(lines,2)
 assert.equal(rows.length,3)
 assert.equal(rows[0]!.valueDate,'2024-03-31')
 assert.equal(rows[0]!.narrative,'TRAINING interest quarter')
 assert.deepEqual([rows[1]!.sourcePageStart,rows[1]!.sourcePageEnd],[1,2])
 assert.equal(rows[1]!.instrument,'000007')
 assert.equal(JSON.stringify(lines),before)
 const statement:FinacleBankStatement={sourceSha256:'a'.repeat(64),pageCount:2,order:'newest-first',openingBankPaise:125000,closingBankPaise:142500,rows}
 assert.equal(projectFinacleBankDraft(statement).closingBankPaise,142500)
 const f=compileAsrlmFormat(read('../config/asrlm-basic.json'))
 assert.throws(()=>finacleMonthlyReport(f,statement,'2024-03',false),/FINACLE_REVIEW_REQUIRED/)
 const report=finacleMonthlyReport(f,statement,'2024-03',true)
 assert.equal(report.headers[6],'Bank-only total')
 assert.deepEqual(report.receipts.map(r=>r[5]),[125000,35000,160000])
 assert.deepEqual(report.payments.map(r=>r[5]),[20000,20000,140000,160000])
 assert.ok(report.receipts.every(r=>r[4]===''&&r[3]===''))
 assert.ok(report.rows.some(r=>r[2]==='000007'&&r[4]==='1–2'))
 assert.equal(report.completeCashBook,false);assert.equal(report.postingAuthorized,false)
 assert.throws(()=>assembleFinacleLines(lines.slice(1),2),/FINACLE_ORPHAN/)
 assert.throws(()=>assembleFinacleLines(lines.map((x,i)=>i===4?line(2,'2024','2024','000007','200.00 Cr','','1,400.00 Cr','TRAINING cheque'):x),2),/FINACLE_AMOUNT/)
 assert.throws(()=>assembleFinacleLines([line(1,'20-03-2024','20-03-2024','','','25.00 Cr','100.00 Cr','TRAINING'),line(1,'','','','', '30.00 Cr','','')],1),/FINACLE_CONFLICTING/)
 assert.throws(()=>finacleCreditAmount('1,000.0 Cr','Cr'),/FINACLE_AMOUNT/)
 assert.equal(finacleCreditAmount('1,23,456.78 Cr','Cr'),12345678)
})

test('Finacle page geometry separates line fragments and reports crossing words',()=>{
 const layout={top:100,bottom:900,edges:[0,150,300,400,500,650,800,1000]}
 const word=(x:number,y:number,w:number,text:string)=>['5','1','1','1','1','1',x,y,w,20,95,text].join('\t')
 const tsv=[word(20,50,70,'HEADER'),word(20,200,100,'20-03-'),word(160,201,100,'20-03-'),word(410,200,80,'20.00 Dr'),word(660,200,100,'80.00 Cr'),word(810,200,100,'TRAINING'),word(20,235,60,'2024'),word(160,235,60,'2024'),word(145,280,20,'cross')].join('\n')
 const result=extractFinaclePageLines(tsv,1000,1000,1,layout)
 assert.equal(result.fragments.length,2)
 assert.deepEqual(result.unplaced,['cross'])
 assert.equal(assembleFinacleLines(result.fragments,1)[0]!.withdrawalPaise,2000)
 assert.throws(()=>extractFinaclePageLines(tsv,1000,1000,1,{...layout,edges:[0,200]}),/FINACLE_LAYOUT/)
})


test('bank observations keep minimum word scores attached only to observed OCR cells',()=>{
 const layout={top:100,bottom:900,edges:[0,150,300,400,500,650,800,1000]}
 const word=(x:number,text:string,confidence:string)=>[5,1,1,1,1,1,x,200,25,20,confidence,text].join('\t')
 const tsv=[word(15,'০১','0'),word(410,'12.00','97.5'),word(440,'Dr','63.125'),word(810,'Synthetic','100')].join('\n')
 const projection=extractFinaclePageLines(tsv,1000,1000,2,layout)
 assert.deepEqual(projection.minimumScores,[[0,null,null,63.125,null,null,100]])
 const frozen=bankObservations(projection.fragments,projection.minimumScores)
 assert.ok(Object.isFrozen(frozen)&&Object.isFrozen(frozen[0])&&Object.isFrozen(frozen[0]!.cells)&&Object.isFrozen(frozen[0]!.scores))
 assert.equal(frozen[0]!.page,2);assert.equal(frozen[0]!.line,1)
 assert.equal(frozen[0]!.cells[3],'12.00 Dr')
 const edit=[...frozen[0]!.cells];edit[3]='10.00 Dr'
 assert.equal(frozen[0]!.cells[3],'12.00 Dr')
 const line={page:2,cells:frozen[0]!.cells,observed:frozen[0]!}
 assert.deepEqual(bankReviewTargets([line]),[{line:1,column:0,score:0},{line:1,column:3,score:63.125}])
 assert.deepEqual(bankReviewTargets([{...line,cells:edit}]),[{line:1,column:0,score:0}])
 assert.deepEqual(bankReviewTargets([{...line,page:1},{page:2,cells:edit}]),[])
 assert.deepEqual(bankReviewTargets(Array(8).fill(line)).map(t=>t.line),[1,2,3,4,5])
 assert.equal(bankObservations(projection.fragments,null)[0]!.scores,null)
 for(const scores of [[],[[0]],[[0,80,null,63,null,null,100]],[[0,null,null,NaN,null,null,100]]])assert.throws(()=>bankObservations(projection.fragments,scores),/FINACLE_SCORE_SHAPE/)
 for(const bad of ['','-1','101','NaN','1e1'])assert.throws(()=>extractFinaclePageLines(word(410,'Dr',bad),1000,1000,1,layout),/GEOMETRY_WORD/)
})

test('Finacle header suggestions require explicit labelled Cr balances and retain conflicts',()=>{
 const text='TRAINING BANK STATEMENT\nOpening Balance: 100.00 Cr\nClosing Bank Balance\n115.00 Cr\nOpening Balance: 100.00 Cr\nOpening Balance: 120.00 Cr\nClosing Balance: 90.00 Dr\nDeposit 20.00 Cr\nNarrative Opening Balance 999.00 Cr\nClosing Balance: 30.0 Cr'
 const result=extractFinacleHeaderCandidates(text,1)
 assert.deepEqual(result.map(c=>[c.kind,c.page,c.raw,c.paise]),[['opening',1,'100.00 Cr',10000],['closing',1,'115.00 Cr',11500],['opening',1,'120.00 Cr',12000]])
 assert.ok(Object.isFrozen(result)&&Object.isFrozen(result[0]))
 assert.deepEqual(extractFinacleHeaderCandidates('Closing Balance: 20.00 Cr extra\n100.00 Cr\nOpening Balance: 100.00',2),[])
 assert.equal(extractFinacleHeaderCandidates('Opening Balance: 1,23,456.78 Cr',2)[0]!.paise,12345678)
 assert.throws(()=>extractFinacleHeaderCandidates('x',0),/FINACLE_HEADER_LIMIT/)
 assert.throws(()=>extractFinacleHeaderCandidates(Array.from({length:9},(_,i)=>'Opening Balance: '+i+'.00 Cr').join('\n'),1),/FINACLE_HEADER_LIMIT/)
})


test('PDF raster provenance validates parent, exact page ordering, dimensions and duplicate page guards',()=>{
 const one:AccountingPdfPage={parentSha256:'a'.repeat(64),pageCount:2,pageIndex:1,pngSha256:'b'.repeat(64),width:1443,height:2048}
 const two:AccountingPdfPage={...one,pageIndex:2,pngSha256:'c'.repeat(64)}
 const batch=validateAccountingPdfBatch(one.parentSha256,[one,two])
 assert.deepEqual(batch,[one,two]);assert.ok(Object.isFrozen(batch)&&Object.isFrozen(batch[0]))
 for(const page of [{...one,width:4096,height:4096},{...one,pageIndex:0},{...one,pageCount:1,pageIndex:2},{...one,pngSha256:one.parentSha256},{...one,parentSha256:'bad'}])assert.throws(()=>validateAccountingPdfPage(page as AccountingPdfPage),/PDF_PAGE_IDENTITY/)
 for(const pages of [[two,one],[one],[one,{...two,pngSha256:one.pngSha256}],[one,{...two,parentSha256:'d'.repeat(64)}]])assert.throws(()=>validateAccountingPdfBatch(one.parentSha256,pages),/PDF_BATCH_IDENTITY/)
 const f=compileAsrlmFormat(read('../config/asrlm-basic.json'))
 const receipt=Array.from({length:19},()=>Array<string>(9).fill('')),payment=receipt.map(r=>[...r])
 receipt[0]=['01/12/26','আগৰ জমা','','','100','00','','','100']
 receipt[1]=['','মুঠ জমা','','','100','00','','','100']
 payment[0]=['','মুঠ খৰচ','','','0','00','','','0']
 payment[1]=['10/12/26','হাতত থকা জমা','','','100','00','','','100']
 payment[2]=['','সৰ্বমুঠ','','','100','00','','','100']
 const r=captureAsrlmPage(f,'receipt',receipt,one.pngSha256,'d'.repeat(64),true,undefined,one)
 const p=captureAsrlmPage(f,'payment',payment,two.pngSha256,'e'.repeat(64),true,undefined,two)
 assert.deepEqual(r.pdf,one);assert.equal(asrlmSourceConflicts(r,p),false)
 assert.equal(reconcileAsrlmSourcePair(f,r,p).overall.total,10000)
 assert.match(asrlmSourceCsvRows(f,r)[4]![0]!,/PDF page 1\/2/)
 assert.ok(asrlmSourceCsvRows(f,r)[4]![0]!.includes(one.parentSha256))
 assert.throws(()=>captureAsrlmPage(f,'receipt',receipt,two.pngSha256,'d'.repeat(64),true,undefined,one),/ASRLM_PDF_IDENTITY/)
 assert.throws(()=>captureAsrlmPage(f,'receipt',receipt,one.pngSha256,'d'.repeat(64),true,{parentSha256:'f'.repeat(64),layout:'horizontal',index:0,width:2886,height:2048},one),/ASRLM_PDF_IDENTITY/)
 assert.equal(asrlmSourceConflicts(r,{originalSha256:one.parentSha256}),true)
 assert.equal(asrlmSourceConflicts(r,{originalSha256:'f'.repeat(64),pdf:{...one,pngSha256:'f'.repeat(64)}}),true)
 assert.throws(()=>reconcileAsrlmSourcePair(f,r,{...p,pdf:{...two,pageIndex:1}}),/ASRLM_PAIR_IDENTITY/)
 const statement:FinacleBankStatement={sourceSha256:one.parentSha256,pageCount:2,pdfPages:batch,order:'oldest-first',openingBankPaise:10000,closingBankPaise:11000,rows:[{ledgerDate:'2024-03-02',valueDate:'2024-03-02',instrument:null,narrative:'TRAINING',withdrawalPaise:0,depositPaise:1000,balancePaise:11000,sourcePageStart:1,sourcePageEnd:2}]}
 assert.deepEqual(projectFinacleBankDraft(statement).pdfPages,batch)
 const report=finacleMonthlyReport(f,statement,'2024-03',true)
 assert.ok(report.rows.some(row=>String(row[0]).includes('Parent PDF SHA-256: '+one.parentSha256)))
 assert.ok(report.rows.some(row=>String(row[0]).includes('PDF page 2/2 | Raster PNG SHA-256: '+two.pngSha256)))
 assert.equal(report.postingAuthorized,false)
 assert.throws(()=>projectFinacleBankDraft({...statement,pageCount:1}),/FINACLE_PDF_PAGE_COUNT/)
 assert.throws(()=>projectFinacleBankDraft({...statement,sourceSha256:'e'.repeat(64)}),/PDF_BATCH_IDENTITY/)
})

test('advisory grid deskew is bounded, signed, conservative and nonmutating',()=>{
 const width=800,height=1000
 const draw=(angle:number,thickness=1,count=7)=>{
   const pixels=new Uint8ClampedArray(width*height*4).fill(255)
   for(let x=80;x<720;x++)for(let n=0;n<count;n++){
     const y=Math.round(200+n*100+(x-(width-1)/2)*Math.tan(angle*Math.PI/180))
     for(let d=-thickness;d<=thickness;d++){
       const i=((y+d)*width+x)*4;pixels[i]=pixels[i+1]=pixels[i+2]=0
     }
   }
   return pixels
 }
 for(const [angle,expected] of [[0,0],[6,-6],[-5,5]] as const){
   const source=draw(angle),before=source.slice()
   assert.deepEqual(suggestGridDeskew(source,width,height),{correctionDegrees:expected,lineGroups:7})
   assert.deepEqual(source,before)
 }
 for(const source of [draw(0,1,0),draw(6,1,2),draw(0,8),draw(12),draw(15)])assert.equal(suggestGridDeskew(source,width,height),null)
 assert.throws(()=>suggestGridDeskew(new Uint8ClampedArray(4),800,1000),/GRID_DESKEW_PIXELS/)
})

test('independent ASRLM reference is source-bound, strict and aggregate-only',()=>{
 const f=compileAsrlmFormat(read('../config/asrlm-basic.json')),digest='a'.repeat(64)
 const rows=Array.from({length:19},()=>Array<string>(9).fill(''))
 rows[0]![3]='R101';rows[0]![4]='100'
 const observed=rows.map(row=>[...row]);observed[0]![4]='101'
 const before=JSON.stringify(observed),raw=JSON.stringify(['asrlm-reference-v1','receipt',digest,rows])
 const m=measureAsrlmReferenceJson(f,'receipt',digest,observed,raw)
 assert.equal(m.cells.exact,1);assert.equal(m.cells.different,1);assert.equal(m.numeric.exact,0)
 assert.equal(JSON.stringify(observed),before);assert.ok(!JSON.stringify(m).includes('R101'))
 for(const bad of ['invalid',JSON.stringify(['asrlm-reference-v1','payment',digest,rows]),JSON.stringify(['asrlm-reference-v1','receipt','b'.repeat(64),rows]),JSON.stringify(['asrlm-draft-v1','receipt',digest,rows]),JSON.stringify(['asrlm-reference-v1','receipt',digest,[null]]),JSON.stringify(['asrlm-reference-v1','receipt',digest,Array.from({length:19},()=>Array(9).fill(''))])])assert.throws(()=>measureAsrlmReferenceJson(f,'receipt',digest,observed,bad),/ASRLM_REFERENCE_/)
 rows[0]![4]='[unclear]';assert.throws(()=>measureAsrlmReferenceJson(f,'receipt',digest,observed,JSON.stringify(['asrlm-reference-v1','receipt',digest,rows])),/ASRLM_REFERENCE_UNRESOLVED/)
})

test('Finacle scanned layout and conservative header boundary suggestion',()=>{
 const line=(text:string,x:number,y:number)=>['5','1','1','1','1','1',x,y,50,20,'90',text].join('\t')
 const source=[line('Balance',400,100),line('Withdrawal',300,400),line('Deposit',450,405),line('Balance',600,410),line('Narrative',720,415)].join('\n')
 assert.equal(suggestFinacleHeaderTop(source,1000,1000),435)
 assert.equal(suggestFinacleHeaderTop(source.replace('Narrative','Other'),1000,1000),null)
 assert.equal(suggestFinacleHeaderTop(source+'\n'+line('Narrative',730,416),1000,1000),null)
 assert.equal(finacleScannedLayout('first').top,428);assert.equal(finacleScannedLayout('continuation').bottom,475)
 const continuation=['2024','03-','000001','10.00','25.00','125.00','TRAINING'].map((value,i)=>['5','1','1','1','1','1',[180,235,280,365,450,550,665][i],120,30,15,'90',value].join('\t')).join('\n')
 const projected=extractFinaclePageLines(continuation,1000,1000,2,finacleScannedLayout('continuation'))
 assert.deepEqual(projected.fragments[0]?.cells,['2024','03-','000001','10.00','25.00','125.00','TRAINING'])
})
test('bank physical cash-book columns preserve paise and unknown fields',()=>{
 const f=compileAsrlmFormat(read('../config/asrlm-basic.json'))
 const statement:FinacleBankStatement={sourceSha256:'c'.repeat(64),pageCount:1,order:'oldest-first',openingBankPaise:10000,closingBankPaise:12505,rows:[{ledgerDate:'2024-03-02',valueDate:'2024-03-02',instrument:null,narrative:'TRAINING',withdrawalPaise:0,depositPaise:2505,balancePaise:12505,sourcePageStart:1,sourcePageEnd:1}]}
 const report=finacleMonthlyReport(f,statement,'2024-03',true)
 assert.equal(report.physical.headers.length,9)
 assert.deepEqual(report.physical.receipts[1],['02/03/24','TRAINING','','','','','25','05','25.05'])
 assert.deepEqual(report.physical.payments.at(-2)?.slice(4),['','','125','05','125.05'])
 assert.equal(report.postingAuthorized,false);assert.equal(report.completeCashBook,false)
})

test('Finacle line review preserves split ledger dates and exact source line ranges',()=>{
 const line=(page:number,...cells:string[])=>({page,cells})
 const lines=[line(1,'31-','31-','','','','',''),line(1,'03-','03-','','','','',''),line(2,'2024','2024','','','25.05 Cr','125.05 Cr','TRAINING deposit'),line(2,'02-03-2024','02-03-2024','','','10.00 Cr','100.00 Cr','TRAINING earlier')]
 const before=JSON.stringify(lines),result=assembleFinacleLineReview(lines,2)
 assert.equal(result.rows[0]!.ledgerDate,'2024-03-31');assert.equal(result.rows[0]!.valueDate,'2024-03-31')
 assert.deepEqual(result.spans,[{firstLine:1,lastLine:3},{firstLine:4,lastLine:4}])
 assert.deepEqual([result.rows[0]!.sourcePageStart,result.rows[0]!.sourcePageEnd],[1,2]);assert.equal(JSON.stringify(lines),before)
 assert.ok(Object.isFrozen(result.spans)&&Object.isFrozen(result.spans[0]))
 assert.throws(()=>assembleFinacleLineReview(lines.map((x,i)=>i===2?line(2,'2024','2024','','','25.05 Cr','125.05 Cr',''):x),2),/lines 1–3.*FINACLE_ROW_FIELDS/)
 assert.throws(()=>assembleFinacleLineReview([line(1,'31-','31-','','','','',''),line(2,'2024','2024','','','25.05 Cr','125.05 Cr','TRAINING')],2),/FINACLE_CONFLICTING/)
})

test('Finacle spatial balance suggestions bind two columns without crossing labels or baselines',()=>{
 const word=(text:string,x:number,y:number,w=45,h=16,confidence=95)=>['5','1','1','1','1','1',x,y,w,h,confidence,text].join('\t')
 const source=[word('Opening',70,180,70),word('Balance',145,180,70),word('100.05',270,180,65),word('Cr',340,180,20),word('Closing',530,181,65),word('Balance:',600,181,75),word('125.05',730,181,65),word('Cr',800,181,20),word('Opening',70,600,70),word('Balance',145,600,70),word('999.00',270,600,65),word('Cr',340,600,20)].reverse().join('\n')
 const values=extractFinacleSpatialHeaderCandidates(source,1000,1000,1,428)
 assert.deepEqual(values.map(x=>[x.kind,x.paise]).sort(),[['closing',12505],['opening',10005]])
 assert.equal(extractFinacleSpatialHeaderCandidates(source.replace('100.05','BAD'),1000,1000,1,428).some(x=>x.kind==='opening'),false)
 const missing=[word('Opening',70,180,70),word('Balance',145,180,70),word('Closing',245,181,65),word('Balance',315,181,70),word('125.05',430,181,65),word('Cr',500,181,20)].join('\n')
 assert.deepEqual(extractFinacleSpatialHeaderCandidates(missing,1000,1000,1,428).map(x=>x.kind),['closing'])
 const wrongLine=[word('Opening',70,180,70),word('Balance',145,180,70),word('100.05',270,205,65),word('Cr',340,205,20)].join('\n')
 assert.deepEqual(extractFinacleSpatialHeaderCandidates(wrongLine,1000,1000,1,428),[])
 assert.deepEqual(extractFinacleSpatialHeaderCandidates(source.replace('100.05','100.0'),1000,1000,1,428).map(x=>x.kind),['closing'])
})

test('Finacle reviewed particulars retain source narrative and exact bank-only money',()=>{
 const f=compileAsrlmFormat(read('../config/asrlm-basic.json'))
 const row={ledgerDate:'2024-03-02',valueDate:'2024-03-02',instrument:null,narrative:'TRAINING interest',withdrawalPaise:0,depositPaise:2505,balancePaise:12505,sourcePageStart:1,sourcePageEnd:1}
 const statement:FinacleBankStatement={sourceSha256:'c'.repeat(64),pageCount:1,order:'oldest-first',openingBankPaise:10000,closingBankPaise:12505,rows:[row]}
 assert.equal(finacleParticularsSuggestion({...row,narrative:'Bank interest'},'as'),'বেংকৰ সুত (বিৱৰণ অনুসৰি)')
 assert.equal(finacleParticularsSuggestion(row,'as'),'বেংকত জমা')
 const debit={...row,depositPaise:0,withdrawalPaise:2505}
 for(const [text,category] of [['bank interest','bank-interest'],['loan  interest collection','interest'],['ঋণৰ সুদ আদায়','interest'],['WEEKLY SAVINGS','savings'],['member savings','member-savings'],['grant received','grant'],['loan principal recovery','principal'],['loan installment recovery','instalment']] as const){
   assert.equal(finaclePurpose({...row,narrative:text}),category)
   assert.equal(finaclePurpose({...debit,narrative:text}),null)
 }
 for(const [text,category] of [['sms charges','bank-charges'],['বেংকৰ মাচুল','bank-charges'],['loan disbursed','loan'],['general expenses','expense'],['savings refund','savings-refund'],['loan repayment','loan-repayment']] as const){
   assert.equal(finaclePurpose({...debit,narrative:text}),category)
   assert.equal(finaclePurpose({...row,narrative:text}),null)
 }
 for(const narrative of ['interest','LOAN INTEREST REVERSAL','not bank interest','bank interest / grant receipt','CASH','UPI','withdrawal','transfer','constructor','__proto__','savings refund cancelled']){
   assert.equal(finaclePurpose({...row,narrative}),null)
   assert.equal(finaclePurpose({...debit,narrative}),null)
 }
 assert.equal(finacleParticularsSuggestion({...row,narrative:'Loan interest collection'},'as'),'ঋণৰ সুদ আদায়')
 for(const invalid of [{depositPaise:0},{withdrawalPaise:1},{depositPaise:0.01},{depositPaise:Infinity}])assert.throws(()=>finaclePurpose({...row,...invalid}),/ROW_AMOUNT/)
 assert.equal(finacleParticularsSuggestion({...row,narrative:'TRANSFER'},'en'),'Bank deposit')
 assert.equal(finacleParticularsSuggestion({...row,depositPaise:0,withdrawalPaise:2505},'en'),'Bank withdrawal')
 assert.equal(validateFinacleParticulars('  বেংকত জমা  '),'বেংকত জমা')
 const report=finacleMonthlyReport(f,statement,'2024-03',true,'as',{0:'বেংকত জমা'})
 assert.deepEqual(report.physical.receipts[1],['02/03/24','বেংকত জমা — TRAINING interest','','','','','25','05','25.05'])
 assert.ok(report.rows.some(r=>r[3]==='TRAINING interest'));assert.equal(row.narrative,'TRAINING interest')
 assert.equal(projectFinacleBankDraft(statement).closingBankPaise,12505)
 assert.throws(()=>finacleMonthlyReport(f,statement,'2024-03',false,'as',{0:'x'}),/FINACLE_REVIEW_REQUIRED/)
 for(const bad of [{1:'x'},{0:''},{0:' x'},{0:'x'.repeat(121)},{0:'x\n'}])assert.throws(()=>finacleMonthlyReport(f,statement,'2024-03',true,'as',bad),/FINACLE_PARTICULARS/)
})

test('bank source warning requires explicit bank document markers, not ordinary cash-book words',()=>{
 const tsv=(text:string)=>text.split(' ').map(word=>['5','1','1','1','1','1','1','1','1','1','95',word].join('\t')).join('\n')
 assert.equal(looksLikeFinacleStatement(tsv('TRAINING BANK STATEMENT')),true)
 assert.equal(looksLikeFinacleStatement(tsv('Date Ledger Date Value Withdrawal Deposit Balance Narrative')),true)
 assert.equal(looksLikeFinacleStatement(tsv('Opening Balance 100 Closing Balance 150')),true)
 assert.equal(looksLikeFinacleStatement(tsv('Receipts Cash Bank Total Deposit')),false)
 assert.equal(looksLikeFinacleStatement(tsv('জমা খৰচ বেংক মুঠ')),false)
})


test('annual visual labels and numerals preserve source identifiers, blanks and evidence',()=>{
 const source=read('../config/asrlm-basic.json'),format=compileAsrlmFormat(source)
 const book=compileBookConfig(read('../config/cash-book.json'))
 const headers=Array(9).fill('Synthetic')
 assert.equal(registerHeadings(book,headers,'receipt','as')[3],'ৰচিদ নম্বৰ')
 assert.equal(registerHeadings(book,headers,'payment','as')[3],'ভাউচাৰ নম্বৰ')
 assert.equal(registerHeadings(book,headers,'payment','en')[3],'Voucher number')
 assert.equal(headers[3],'Synthetic')
 assert.equal(registerMonthLabel(format,'2026-04','as'),'এপ্ৰিল · 2026-04')
 assert.equal(registerMonthLabel(format,'2027-03','en'),'March · 2027-03')
 assert.throws(()=>registerMonthLabel(format,'2027-13','as'),/ANNUAL_PERIOD/)
 const rows=[['09/04/26','Ref 10 — ঋণ ৯','F12','R05','','','1,23,456','01','1,23,456.01']]
 assert.deepEqual(registerRows(rows,'as'),[['০৯/০৪/২৬','Ref 10 — ঋণ ৯','F12','R05','','','১,২৩,৪৫৬','০১','১,২৩,৪৫৬.০১']])
 assert.equal(registerRows(rows,'latin'),rows);assert.equal(rows[0]![0],'09/04/26')
 assert.throws(()=>registerRows([['1']],'as'),/REGISTER_COLUMNS/)
 source.annual.monthNames.en[1]='January'
 assert.throws(()=>compileAsrlmFormat(source),/INVALID_BOOK_CONFIG/)
 source.annual.monthNames.en.pop()
 assert.throws(()=>compileAsrlmFormat(source),/INVALID_BOOK_CONFIG/)
 delete source.annual.monthNames
 assert.equal(registerMonthLabel(compileAsrlmFormat(source),'2026-01','as'),'2026-01')
})

test('planned weekdays never imply a fifth meeting',()=>{
 const day=(n:number)=>plannedMeeting('2024-02-29','2024-02-29',n)
 assert.equal(plannedMeeting('2024-02-01','2024-02-07',null),null)
 assert.equal(plannedMeeting('2024-02-01','2024-02-07',0),'2024-02-04')
 assert.equal(day(4),'2024-02-29');assert.equal(day(5),null)
 assert.equal(plannedMeeting('2025-12-29','2025-12-31',4),null)
 for(const n of [-1,7,1.5,NaN])assert.throws(()=>day(n),/MEETING_WEEKDAY/)
 assert.throws(()=>plannedMeeting('2024-02-01','2024-02-08',0),/MEETING_RANGE/)
 assert.throws(()=>plannedMeeting('2024-02-29','2024-03-01',0),/MEETING_RANGE/)
 assert.throws(()=>plannedMeeting('2025-02-29','2025-02-29',1),/ANNUAL_DATE/)
})

test('annual bank draft retains coverage, weekly groups, exact movements and unknown cash',()=>{
 const statement:FinacleBankStatement={sourceSha256:'a'.repeat(64),pageCount:1,order:'oldest-first',openingBankPaise:10000,closingBankPaise:10200,rows:[
  {ledgerDate:'2024-02-29',valueDate:'2024-02-29',instrument:null,narrative:'SYNTHETIC leap',withdrawalPaise:0,depositPaise:500,balancePaise:10500,sourcePageStart:1,sourcePageEnd:1},
  {ledgerDate:'2024-04-08',valueDate:'2024-04-08',instrument:'001',narrative:'SYNTHETIC debit',withdrawalPaise:300,depositPaise:0,balancePaise:10200,sourcePageStart:1,sourcePageEnd:1}
 ]}
 const period={startMonth:'2024-01',coverageStart:'2024-02-15',coverageEnd:'2024-04-15',coverageConfirmed:true}
 const before=JSON.stringify(statement),f=compileAsrlmFormat(read('../config/asrlm-basic.json'))
 const result=finacleAnnualPages(f,statement,period,true,'as',{0:'পৰীক্ষা'})
 const {draft,pages}=result
 assert.equal(draft.months.length,12);assert.equal(pages.length,24)
 assert.equal(draft.months[0]!.coverage,'uncovered');assert.equal(draft.months[0]!.depositPaise,null)
 const feb=draft.months[1]!,march=draft.months[2]!,april=draft.months[3]!
 assert.equal(feb.coverage,'partial');assert.equal(feb.openingBankPaise,null);assert.equal(feb.closingBankPaise,10500)
 assert.deepEqual(feb.weeks.map(w=>[w.from,w.to]),[[1,7],[8,14],[15,21],[22,28],[29,29]])
 assert.deepEqual(feb.weeks.map(w=>[w.coverage,w.openingBankPaise,w.depositPaise,w.closingBankPaise]),[
  ['uncovered',null,null,null],['uncovered',null,null,null],['covered',10000,0,10000],['covered',10000,0,10000],['covered',10000,500,10500]
 ])
 assert.equal(april.weeks[2]!.coverage,'partial');assert.equal(april.weeks[2]!.openingBankPaise,10200)
 assert.equal(april.weeks[2]!.closingBankPaise,null);assert.equal(april.weeks[3]!.withdrawalPaise,null)
 const short=finacleAnnualDraft(statement,{...period,coverageStart:'2024-02-17'},true)
 assert.equal(short.months[1]!.weeks[2]!.openingBankPaise,null)
 assert.equal(short.months[1]!.weeks[2]!.closingBankPaise,10000)
 assert.ok(result.weeklyReview.every(m=>m.weeks.every(w=>w.openingCashPaise===null&&w.receiptCashPaise===null&&w.meetings.length===0)))
 assert.equal(feb.weeks[4]!.transactions[0]!.sourceIndex,0)
 assert.equal(march.coverage,'covered');assert.equal(march.depositPaise,0);assert.equal(march.openingBankPaise,10500);assert.equal(march.closingBankPaise,10500)
 assert.equal(april.coverage,'partial');assert.equal(april.closingBankPaise,null);assert.equal(april.lastObservedBankPaise,10200)
 assert.equal(draft.transactionCount,2);assert.equal(draft.depositPaise,500);assert.equal(draft.withdrawalPaise,300)
 assert.equal(draft.completeCashBook,false);assert.equal(draft.postingAuthorized,false)
 assert.ok(draft.months.every(m=>m.cashOpeningPaise===null&&m.cashClosingPaise===null))
 assert.ok(pages.every(p=>p.rows.length===19&&p.rows.every(r=>r.length===9&&r[4]===''&&r[5]==='')))
 assert.equal(pages.flatMap(p=>p.rows).filter(r=>r[1]!.includes('SYNTHETIC leap')).length,1)
 assert.ok(pages.flatMap(p=>p.rows).some(r=>r[1]==='পৰীক্ষা — SYNTHETIC leap'))
 assert.equal(JSON.stringify(statement),before)
 assert.throws(()=>finacleAnnualDraft(statement,period,false),/ANNUAL_REVIEW/)
 assert.throws(()=>finacleAnnualDraft(statement,{...period,coverageConfirmed:false},true),/ANNUAL_REVIEW/)
 assert.throws(()=>finacleAnnualDraft(statement,{...period,coverageEnd:'2024-03-31'},true),/ANNUAL_COVERAGE_ROWS/)
 assert.throws(()=>finacleAnnualDraft(statement,{...period,coverageStart:'2024-02-30'},true),/ANNUAL_DATE/)
 assert.throws(()=>finacleAnnualDraft(statement,{...period,startMonth:'2024-02'},true),/ANNUAL_PERIOD/)
 const fy=finacleAnnualDraft(statement,{...period,startMonth:'2024-04'},true)
 assert.equal(fy.months[11]!.month,'2025-03');assert.equal(fy.transactionCount,1)
 assert.deepEqual(fy.coverage,{covered:0,partial:1,uncovered:11,excludedCount:1,excludedDeposits:500,excludedWithdrawals:0})
 assert.match(annualScopeLabel(fy,'en','latin'),/Transactions outside this year 1 \(Cr ₹5.00, Dr ₹0.00\)/)
 assert.match(annualScopeLabel(fy,'as','as'),/২০২৪-০৪-০১ – ২০২৫-০৩-৩১/)
 const prior=finacleAnnualDraft(statement,{...period,startMonth:'2023-04'},true)
 assert.deepEqual(prior.coverage,{covered:1,partial:1,uncovered:10,excludedCount:1,excludedDeposits:0,excludedWithdrawals:300})
 assert.deepEqual(draft.coverage,{covered:1,partial:2,uncovered:9,excludedCount:0,excludedDeposits:0,excludedWithdrawals:0})
 assert.doesNotMatch(annualScopeLabel(draft,'en','latin'),/outside this year/)
 for(const startMonth of ['2023-01','2025-04'])assert.throws(()=>finacleAnnualPages(f,statement,{...period,startMonth},true),/overlaps the statement/)
 const yearEnd=finacleAnnualPages(f,statement,{...period,startMonth:'2023-01',coverageStart:'2023-12-31'},true)
 assert.equal(yearEnd.draft.coverage.partial,1)
 assert.equal(yearEnd.draft.coverage.excludedCount,2)
 assert.equal(yearEnd.pages.length,24)
 assert.equal(fy.months[10]!.weeks.length,4)
 const reversed={...statement,order:'newest-first' as const,rows:[...statement.rows].reverse()}
 assert.equal(finacleAnnualDraft(reversed,period,true).months[1]!.closingBankPaise,10500)
})

test('complete annual period and continuation pages preserve every movement without duplicating totals',()=>{
 const f=compileAsrlmFormat(read('../config/asrlm-basic.json'))
 const rows=Array.from({length:35},(_,i)=>({ledgerDate:'2025-01-01',valueDate:'2025-01-01',instrument:null,narrative:'SYNTHETIC row '+i,withdrawalPaise:0,depositPaise:1,balancePaise:100+i+1,sourcePageStart:1,sourcePageEnd:1}))
 const statement:FinacleBankStatement={sourceSha256:'b'.repeat(64),pageCount:1,order:'oldest-first',openingBankPaise:100,closingBankPaise:135,rows}
 const period={startMonth:'2025-01',coverageStart:'2025-01-01',coverageEnd:'2025-12-31',coverageConfirmed:true}
 const {draft,pages}=finacleAnnualPages(f,statement,period,true)
 assert.equal(draft.months.length,12);assert.ok(draft.months.every(m=>m.coverage==='covered'))
 assert.equal(draft.months[1]!.weeks.length,4);assert.equal(draft.months[11]!.closingBankPaise,135)
 assert.equal(draft.transactionCount,35);assert.equal(draft.depositPaise,35)
 assert.ok(pages.length>24)
 const receipt=pages.filter(p=>p.month==='2025-01'&&p.side==='receipt')
 assert.deepEqual(receipt.map(p=>p.part),receipt.map((_,i)=>i+1));assert.ok(receipt.every(p=>p.parts===receipt.length))
 assert.deepEqual(selectAnnualSheets(pages,'2025-01','receipt'),receipt)
 assert.deepEqual(selectAnnualSheets(pages,null,'both'),pages)
 assert.equal(selectAnnualSheets(pages,null,'payment').length,12)
 assert.equal(selectAnnualSheets(pages,null,'receipt').length,11+receipt.length)
 assert.equal(selectAnnualSheets(pages,'2025-01','both').length,receipt.length+1)
 assert.equal(annualSheetRange(pages,'2025-01','both','en','latin'),'2025-01 · Annual PDF · register sheets 1–'+(receipt.length+1)+' / '+pages.length)
 assert.equal(annualSheetRange(pages,'2025-02','receipt','en','latin'),'2025-02 · Annual PDF · register sheets '+(receipt.length+1)+' / '+(receipt.length+11))
 assert.match(annualSheetRange(pages,'2025-12','payment','as','as'),/১২ \/ ১২$/)
 assert.throws(()=>selectAnnualSheets(pages,'2026-01','receipt'),/EXPORT_SELECTION/)
 const body=receipt.flatMap(p=>p.rows)
 assert.equal(body.filter(r=>r[1]!.startsWith('SYNTHETIC row')).length,35)
 assert.equal(new Set(body.filter(r=>r[1]!.startsWith('SYNTHETIC row')).map(r=>r[1])).size,35)
 assert.equal(body.filter(r=>r[1]==='Total bank available').length,1)
})


test('reviewed cash supplement links contra once, preserves bank facts and reconciles cash independently',()=>{
 const statement:FinacleBankStatement={sourceSha256:'c'.repeat(64),pageCount:1,order:'oldest-first',openingBankPaise:10000,closingBankPaise:9000,rows:[
   {ledgerDate:'2025-01-05',valueDate:'2025-01-05',instrument:null,narrative:'SYNTHETIC bank withdrawal',depositPaise:0,withdrawalPaise:2000,balancePaise:8000,sourcePageStart:1,sourcePageEnd:1},
   {ledgerDate:'2025-01-12',valueDate:'2025-01-12',instrument:null,narrative:'SYNTHETIC cash deposit',depositPaise:1000,withdrawalPaise:0,balancePaise:9000,sourcePageStart:1,sourcePageEnd:1}
 ]}
 const period={startMonth:'2025-01',coverageStart:'2025-01-01',coverageEnd:'2025-12-31',coverageConfirmed:true}
 const record=(id:string,date:string)=>({id,date,reference:'SYN-'+id,ledgerFolio:'1',particulars:'training',verified:true as const})
 const supplement:FinacleCashSupplement={mode:'verified-cash',sourceSha256:statement.sourceSha256,periodStart:period.startMonth,openingCashPaise:1000,closingCashPaise:2200,openingEvidence:'Synthetic opening',closingEvidence:'Synthetic closing',reviewed:true,records:[
   {...record('S1','2025-01-02'),kind:'cash',category:'savings',amountPaise:500},
   {...record('T1','2025-01-05'),kind:'contra',sourceIndex:0},
   {...record('T2','2025-01-12'),kind:'contra',sourceIndex:1},
   {...record('E1','2025-01-13'),kind:'cash',category:'expense',amountPaise:300}
 ]}
 const before=JSON.stringify([statement,supplement]),f=compileAsrlmFormat(read('../config/asrlm-basic.json'))
 const c=projectFinacleCashSupplement(statement,period,true,supplement)
 assert.deepEqual([c.openingCashPaise,c.receiptPaise,c.paymentPaise,c.closingCashPaise,c.contraCount],[1000,2500,1300,2200,2])
 assert.equal(c.months[1]!.openingCashPaise,2200);assert.equal(c.months[11]!.closingCashPaise,2200)
 assert.equal(c.postingAuthorized,false);assert.equal(c.completeCashBook,false)
 const {pages,draft,cash,weeklyReview}=finacleAnnualPages(f,statement,period,true,'as',{},supplement)
 assert.equal(pages.length,24);assert.equal(draft.depositPaise,1000);assert.equal(draft.withdrawalPaise,2000)
 const weeks=weeklyReview[0]!.weeks
 assert.deepEqual(weeks.slice(0,2).map(w=>[w.openingCashPaise,w.receiptCashPaise,w.paymentCashPaise,w.closingCashPaise,w.closingBankPaise]),[[1000,2500,0,3500,8000],[3500,0,1300,2200,9000]])
 assert.equal(weeks.at(-1)!.closingCashPaise,weeklyReview[1]!.weeks[0]!.openingCashPaise)
 assert.ok(cash);assert.equal(cash.contraCount,2)
 const receipt=pages.filter(p=>p.month==='2025-01'&&p.side==='receipt').flatMap(p=>p.rows)
 const payment=pages.filter(p=>p.month==='2025-01'&&p.side==='payment').flatMap(p=>p.rows)
 assert.deepEqual(receipt.find(r=>r[1]!.includes('C [T1]'))?.slice(2),['1','SYN-T1','20','00','','','20.00'])
 assert.deepEqual(payment.find(r=>r[1]!.includes('C [T1]'))?.slice(2),['1','SYN-T1','','','20','00','20.00'])
 assert.deepEqual(receipt.find(r=>r[1]!.includes('C [T2]'))?.slice(2),['1','SYN-T2','','','10','00','10.00'])
 assert.deepEqual(payment.find(r=>r[1]!.includes('C [T2]'))?.slice(2),['1','SYN-T2','10','00','','','10.00'])
 assert.ok(payment.some(r=>r[1]!.includes('SYNTHETIC bank withdrawal')))
 assert.ok(receipt.some(r=>r[1]!.includes('সাপ্তাহিক জমা — training')))
 assert.equal(JSON.stringify([statement,supplement]),before)
 assert.throws(()=>projectFinacleCashSupplement(statement,period,true,{...supplement,sourceSha256:'d'.repeat(64)}),/CASH_REVIEW_REQUIRED/)
 assert.throws(()=>projectFinacleCashSupplement(statement,period,false,supplement),/ANNUAL_REVIEW_REQUIRED/)
 assert.throws(()=>projectFinacleCashSupplement(statement,period,true,{...supplement,closingCashPaise:2201}),/CASH_CLOSING_BALANCE/)
 assert.throws(()=>projectFinacleCashSupplement(statement,period,true,{...supplement,records:[...supplement.records,{...record('T3','2025-01-13'),kind:'contra',sourceIndex:1}]}),/CASH_CONTRA_LINK/)
 assert.throws(()=>projectFinacleCashSupplement(statement,period,true,{...supplement,records:[{...record('E2','2025-01-01'),kind:'cash',category:'expense',amountPaise:1001}]}),/CASH_INSUFFICIENT/)
 assert.throws(()=>projectFinacleCashSupplement(statement,period,true,{...supplement,records:[...supplement.records].reverse()}),/CASH_ORDER/)
 const meeting={date:'2025-01-02',reference:'SYN minutes 1',attendance:2,verified:true as const}
 const withMeetings:FinacleCashSupplement={...supplement,meetings:[meeting,{date:'2025-01-03',reference:'SYN minutes 2',attendance:3,verified:true}],records:supplement.records.map((t,i)=>i===0?{...record('S1','2025-01-02'),kind:'cash' as const,category:'savings' as const,amountPaise:500,participant:'M01',meetingDate:meeting.date}:t)}
 const linked=projectFinacleCashSupplement(statement,period,true,withMeetings)
 assert.deepEqual(linked.meetings.map(m=>[m.date,m.attendance,m.identifiedParticipants,m.linkedRecords,m.recordedSavingsPaise]),[['2025-01-02',2,1,1,500],['2025-01-03',3,0,0,null]])
 assert.deepEqual(linked.participantActivity,[{participant:'M01',savingsPaise:500,refundPaise:0,loanDisbursedPaise:0,principalRecoveredPaise:0,interestPaise:0}])
 assert.equal(linked.closingCashPaise,c.closingCashPaise)
 assert.deepEqual(finacleAnnualPages(f,statement,period,true,'as',{},withMeetings).weeklyReview[0]!.weeks[0]!.meetings,['2025-01-02','2025-01-03'])
 assert.ok(finacleAnnualPages(f,statement,period,true,'as',{},withMeetings).pages.some(p=>p.rows.some(r=>r[1]!.includes('M01 · সভা 02/01/25'))))
 assert.throws(()=>projectFinacleCashSupplement(statement,period,true,{...withMeetings,meetings:[]}),/CASH_MEETING_LINK/)
 assert.throws(()=>projectFinacleCashSupplement(statement,period,true,{...withMeetings,meetings:[meeting,meeting]}),/MEETING_FIELDS/)
 assert.throws(()=>projectFinacleCashSupplement(statement,period,true,{...withMeetings,meetings:[{...meeting,attendance:0}]}),/MEETING_FIELDS/)
 assert.throws(()=>projectFinacleCashSupplement(statement,period,true,{...withMeetings,records:withMeetings.records.map((t,i)=>i===0?{...t,participant:'bad participant'}:t) as FinacleCashSupplement['records']}),/CASH_PARTICIPANT/)
 const partial={...period,coverageEnd:'2025-01-31'}
 const incomplete=finacleAnnualPages(f,statement,partial,true,'en',{},supplement)
 const feb=incomplete.pages.find(p=>p.month==='2025-02'&&p.side==='receipt')!
 assert.deepEqual(feb.rows[0]!.slice(4),['22','00','','',''])
 const bankOnly=finacleAnnualPages(f,statement,period,true)
 assert.equal(bankOnly.cash,null);assert.ok(bankOnly.pages.every(p=>p.rows.every(r=>r[4]===''&&r[5]==='')))
 const combinedReport=finacleAnnualPages(f,statement,period,true,'en',{},supplement)
 const summary=balanceSheets(combinedReport,null,'en','latin','Test SHG 1')
 assert.equal(summary.length,3)
 assert.ok(summary.every(sheet=>sheet.rows.length===13&&sheet.title.includes('Test SHG 1')&&sheet.notes.some(n=>n.includes(statement.sourceSha256))))
 assert.deepEqual(summary[0]!.rows[0],['2025-01','Full','100.00','10.00','20.00','90.00'])
 assert.deepEqual(summary[1]!.rows[0],['2025-01','Full','10.00','25.00','13.00','22.00'])
 assert.deepEqual(summary[2]!.rows[0],['2025-01','Full','110.00','5.00','3.00','112.00'])
 assert.deepEqual(summary[2]!.rows.at(-1),['Period','Full','110.00','5.00','3.00','112.00'])
 assert.ok(summary[2]!.notes.some(n=>n.includes('Synthetic opening')))
 const weekly=balanceSheets(combinedReport,'2025-01','en','latin','')
 assert.deepEqual(weekly[2]!.rows[0],['1–7','Full','110.00','5.00','0.00','115.00'])
 assert.deepEqual(weekly[2]!.rows[1],['8–14','Full','115.00','0.00','3.00','112.00'])
 assert.deepEqual(weekly[2]!.rows.at(-1),summary[2]!.rows.at(-1))
 const incompleteSheets=balanceSheets(incomplete,null,'en','latin','')
 assert.deepEqual(incompleteSheets.map(sheet=>sheet.rows.length),[12,13,12])
 assert.deepEqual(incompleteSheets[2]!.rows[1],['2025-02','None','—','—','—','—'])
 const partialWeek=balanceSheets(finacleAnnualPages(f,statement,{...period,coverageStart:'2025-01-03'},true,'en',{},supplement),'2025-01','en','latin','')
 assert.deepEqual(partialWeek[0]!.rows[0],['1–7','Partial','—','0.00','20.00','80.00'])
 assert.deepEqual(partialWeek[2]!.rows[0],['1–7','Partial','—','—','—','—'])
 assert.deepEqual(partialWeek[2]!.rows[1],weekly[2]!.rows[1])
 const bankSheets=balanceSheets(bankOnly,'2025-02','as','as','Test SHG 1')
 assert.equal(bankSheets.length,1);assert.equal(bankSheets[0]!.rows.length,5)
 assert.equal(bankSheets[0]!.rows[0]![2],'৯০.০০')
 assert.ok(bankSheets[0]!.title.includes('Test SHG 1'))
 assert.throws(()=>balanceSheets(bankOnly,'2026-01','en','latin',''),/EXPORT_SELECTION/)
 assert.equal(JSON.stringify([statement,supplement]),before)
})


test('isolated practice year reconciles every participant, loan and contra without exposing a project',()=>{
 const format=compileAsrlmFormat(read('../config/asrlm-basic.json'))
 const settings:PracticeSettings={profile:'SHG',year:2025,startMonth:4,participants:12,meetingWeekday:1,weeklySavingsPaise:3000,openingCashPaise:500000,loanPaise:150000,monthlyInterestPaise:2000,monthlyExpensePaise:5000,monthlyDepositPaise:20000}
 const before=JSON.stringify(settings),a=generatePracticeBook(settings,format,'as')
 assert.equal(a.mode,'practice-only');assert.equal(a.notice,PRACTICE_NOTICE);assert.equal(a.postingAuthorized,false)
 assert.equal(a.start,'2025-04-01');assert.equal(a.end,'2026-03-31')
 assert.equal(a.meetings.length,52);assert.ok(a.meetings.every(d=>new Date(d+'T00:00:00Z').getUTCDay()===1))
 assert.equal(a.totals.savings,1872000);assert.equal(a.totals.cash,2084000);assert.equal(a.totals.bank,240000)
 assert.equal(a.totals.loans,0);assert.equal(a.totals.interest,12000);assert.equal(a.totals.expenses,60000)
 assert.equal(a.totals.assets,2324000);assert.equal(a.totals.entries,661)
 assert.equal(a.participantBalances.length,12);assert.ok(a.participantBalances.every(p=>p.savings===156000&&p.loan===0))
 assert.equal(a.pages.length,24);assert.equal(a.headings.length,9)
 for(const page of a.pages){
   const labels=page.side==='receipt'?['মুঠ জমা']:['মুঠ খৰচ','হাতত থকা জমা','সৰ্বমুঠ']
   assert.deepEqual(page.rows.slice(-labels.length).map(row=>row[1]),labels)
   assert.ok(page.rows.some(row=>row[1]!.startsWith('প্ৰথম '+format.annual.weekSuffix.as[page.side])))
 }
 assert.ok(a.pages.every(p=>p.rows.length===19&&p.rows.every(r=>r.length===9)))
 assert.equal(a.pages.flatMap(p=>p.rows).filter(r=>r[1]!.startsWith('সাপ্তাহিক জমা (')).length,52)
 const contra=a.pages.flatMap(p=>p.rows).filter(r=>r[1]!.startsWith('C —'))
 assert.equal(contra.length,24);assert.equal(new Set(contra.map(r=>r[3])).size,12)
 assert.ok(!Object.hasOwn(a,'project')&&!Object.hasOwn(a,'entries')&&!Object.hasOwn(a,'sourceSha256'))
 assert.deepEqual(generatePracticeBook(settings,format,'as'),a);assert.equal(JSON.stringify(settings),before)
 const calendar=generatePracticeBook({...settings,profile:'VO',year:2024,startMonth:1,participants:2,loanPaise:150001},format)
 assert.equal(calendar.meetings.length,53);assert.equal(calendar.end,'2024-12-31')
 assert.equal(calendar.totals.loans,0);assert.ok(calendar.participantBalances.every(p=>p.party.startsWith('SHG')))
 assert.throws(()=>generatePracticeBook({...settings,participants:17},format),/PRACTICE_SETTINGS/)
 assert.throws(()=>generatePracticeBook({...settings,weeklySavingsPaise:0},format),/PRACTICE_AMOUNT/)
 assert.throws(()=>generatePracticeBook({...settings,openingCashPaise:0,loanPaise:100000000},format),/INSUFFICIENT_BALANCE/)
 assert.throws(()=>generatePracticeBook({...settings,loanPaise:0},format),/PRACTICE_AMOUNT/)
 const noLoan=generatePracticeBook({...settings,loanPaise:0,monthlyInterestPaise:0},format)
 assert.equal(noLoan.totals.loans,0);assert.equal(noLoan.totals.interest,0)
})


test('digital Finacle text is accepted only for unique positioned headers and exact reconciled batches',()=>{
 const header=['Ledger date','Value date','Instrument','Withdrawal','Deposit','Balance','Narrative']
 const xs=[15,155,295,385,515,645,775]
 const row=(top:number,texts:readonly string[])=>texts.flatMap((text,i)=>text?[{left:xs[i]!,top,width:Math.max(12,text.length*6),height:12,text}]:[])
 const runs=[{left:15,top:30,width:150,height:12,text:'Opening balance: 100.00 Cr'},{left:15,top:60,width:150,height:12,text:'Closing balance: 125.00 Cr'},...row(180,header),...row(230,['01-02-2024','01-02-2024','SYN-1','','50.00 Cr','150.00 Cr','Synthetic receipt']),...row(260,['02-03-2024','02-03-2024','SYN-2','25.00 Dr','','125.00 Cr','Synthetic payment'])]
 const page={width:1000,height:1000,runs},source='a'.repeat(64)
 const a=finacleDigitalBatch([page],source)
 assert.ok(a);assert.equal(a.order,'oldest-first');assert.equal(a.transactionCount,2);assert.equal(a.opening.paise,10000);assert.equal(a.closing.paise,12500);assert.equal(a.reviewRequired,true)
 assert.deepEqual(a.pages[0]!.fragments.map(f=>f.cells[6]),['Synthetic receipt','Synthetic payment'])
 assert.equal(finacleDigitalBatch([null],source),null)
 assert.equal(finacleDigitalBatch([{...page,runs:runs.map(r=>r.text==='125.00 Cr'?{...r,text:'126.00 Cr'}:r)}],source),null)
 assert.equal(finacleDigitalBatch([{...page,runs:runs.filter(r=>r.top!==260)}],source),null)
 assert.equal(finacleDigitalBatch([{...page,runs:[...runs,{left:15,top:900,width:90,height:12,text:'Unknown footer'}]}],source),null)
 assert.equal(finacleDigitalBatch([{...page,runs:runs.map(r=>r.text==='SYN-1'?{...r,width:120}:r)}],source),null)
 assert.equal(finacleDigitalBatch([{...page,runs:[...runs,{left:15,top:100,width:150,height:12,text:'Closing balance: 126.00 Cr'}]}],source),null)
 assert.equal(finacleDigitalBatch([page,page],source),null)
 const reversed={...page,runs:runs.map(r=>r.top===230?{...r,top:260}:r.top===260?{...r,top:230}:r)}
 assert.equal(finacleDigitalBatch([reversed],source)?.order,'newest-first')
})


test('bank PDF evidence has separate eight-page bound, ordered unique hashes and aggregate pixel budget',()=>{
 const parent='a'.repeat(64)
 const pages:AccountingPdfPage[]=Array.from({length:6},(_,i)=>({parentSha256:parent,pageCount:6,pageIndex:i+1,pngSha256:(i+1).toString(16).repeat(64),width:1443,height:2048}))
 assert.equal(validateAccountingPdfBatch(parent,pages,'bank').length,6)
 assert.throws(()=>validateAccountingPdfBatch(parent,pages),/PDF_BATCH_IDENTITY/)
 assert.throws(()=>validateAccountingPdfPage(pages[0]!),/PDF_PAGE_IDENTITY/)
 assert.throws(()=>validateAccountingPdfBatch(parent,[...pages.slice(1),pages[0]!],'bank'),/PDF_BATCH_IDENTITY/)
 assert.throws(()=>validateAccountingPdfBatch(parent,pages.map((p,i)=>i===5?{...p,pngSha256:pages[0]!.pngSha256}:p),'bank'),/PDF_BATCH_IDENTITY/)
 assert.throws(()=>validateAccountingPdfBatch(parent,pages.map(p=>({...p,width:4096,height:1900})),'bank'),/PDF_BATCH_IDENTITY/)
 const eight=Array.from({length:8},(_,i)=>({...pages[0]!,pageCount:8,pageIndex:i+1,pngSha256:(i+1).toString(16).repeat(64)}))
 assert.equal(validateAccountingPdfBatch(parent,eight,'bank').length,8)
 assert.throws(()=>validateAccountingPdfBatch(parent,eight.map(p=>({...p,width:1707})),'bank'),/PDF_BATCH_IDENTITY/)
 assert.throws(()=>validateAccountingPdfBatch(parent,Array.from({length:9},(_,i)=>({...pages[0]!,pageCount:9,pageIndex:i+1,pngSha256:(i+1).toString(16).repeat(64)})),'bank'),/PDF_BATCH_IDENTITY/)
 const header=['Ledger date','Value date','Instrument','Withdrawal','Deposit','Balance','Narrative']
 const xs=[15,155,295,385,515,645,775]
 const row=(top:number,texts:readonly string[])=>texts.flatMap((text,i)=>text?[{left:xs[i]!,top,width:Math.max(12,text.length*6),height:12,text}]:[])
 const textPages=pages.map((_,i)=>({width:1000,height:1000,runs:[
   ...(i===0?[{left:15,top:30,width:150,height:12,text:'Opening balance: 100.00 Cr'},{left:15,top:60,width:150,height:12,text:'Closing balance: 160.00 Cr'}]:[]),
   ...row(180,header),...row(230,['01-0'+(i+1)+'-2024','01-0'+(i+1)+'-2024','SYN-'+(i+1),'','10.00 Cr',(110+i*10)+'.00 Cr','Synthetic receipt '+(i+1)])
 ]}))
 const candidate=finacleDigitalBatch(textPages,parent)
 assert.ok(candidate);assert.equal(candidate.transactionCount,6);assert.equal(candidate.order,'oldest-first')
 assert.equal(finacleDigitalBatch([...textPages,textPages[0]!],parent),null)
 assert.equal(finacleDigitalBatch(textPages.slice(0,5),parent),null)
 const rows=assembleFinacleLineReview(candidate.pages.flatMap(p=>p.fragments),6).rows
 const draft=projectFinacleBankDraft({sourceSha256:parent,pageCount:6,order:candidate.order,pdfPages:pages,openingBankPaise:10000,closingBankPaise:16000,rows})
 assert.equal(draft.closingBankPaise,16000);assert.equal(draft.pdfPages?.length,6)
})


test('full-year participant ledger reconciles cash and bank, requires evidence for every source row, and never posts',()=>{
 const statement:FinacleBankStatement={sourceSha256:'a'.repeat(64),pageCount:1,order:'oldest-first',openingBankPaise:10000,closingBankPaise:9000,rows:[
   ['2025-01-01',2000,0,8000],['2025-01-02',0,500,8500],['2025-01-03',0,1000,9500],
   ['2025-01-04',300,0,9200],['2025-01-05',0,100,9300],['2025-01-06',0,200,9500],['2025-01-07',500,0,9000]
 ].map(([d,w,c,b],i)=>({ledgerDate:String(d),valueDate:String(d),instrument:null,narrative:'Synthetic bank '+i,withdrawalPaise:Number(w),depositPaise:Number(c),balancePaise:Number(b),sourcePageStart:1,sourcePageEnd:1}))}
 const period={startMonth:'2025-01',coverageStart:'2025-01-01',coverageEnd:'2025-12-31',coverageConfirmed:true}
 const base=(i:number,date:string)=>({id:'P'+i,date,reference:'SYN-CASH-'+i,ledgerFolio:'1',particulars:'synthetic',verified:true as const})
 const records:FinacleCashSupplement['records']=[
   {...base(1,'2025-01-01'),kind:'cash',category:'savings',amountPaise:500,participant:'M01'},
   {...base(2,'2025-01-02'),kind:'cash',category:'loan',amountPaise:1000,participant:'M01'},
   {...base(3,'2025-01-03'),kind:'cash',category:'principal',amountPaise:200,participant:'M01'},
   {...base(4,'2025-01-04'),kind:'cash',category:'interest',amountPaise:100,participant:'M01'},
   {...base(5,'2025-01-05'),kind:'cash',category:'savings-refund',amountPaise:100,participant:'M01'},
   {...base(6,'2025-01-07'),kind:'contra',sourceIndex:6}]
 const bank:FinaclePartyBankInput[]=[
   ...(['loan','principal','savings','refund','interest'] as const).map((kind,sourceIndex)=>({sourceIndex,kind,participant:'M01',reference:'SYN-BANK-'+sourceIndex})),
   {sourceIndex:5,kind:'non-party',reference:'SYN-BANK-5'}]
 const party={participant:'M01',openingSavingsPaise:1000,closingSavingsPaise:2100,openingLoanPaise:3000,closingLoanPaise:5300,openingEvidence:'Synthetic opening ledger',closingEvidence:'Synthetic closing ledger'}
 const ledger:FinaclePartyLedgerInput={reviewed:true,parties:[party],bank}
 const supplement:FinacleCashSupplement={mode:'verified-cash',sourceSha256:statement.sourceSha256,periodStart:period.startMonth,openingCashPaise:2000,closingCashPaise:2200,openingEvidence:'SYN cash opening',closingEvidence:'SYN cash closing',records,partyLedger:ledger,reviewed:true}
 const before=JSON.stringify([statement,supplement]),c=projectFinacleCashSupplement(statement,period,true,supplement)
 assert.ok(c.partyLedger);assert.equal(c.partyLedger.postingAuthorized,false);assert.equal(c.partyLedger.independentlyAudited,false)
 assert.deepEqual(c.partyLedger.parties,[{...party,contributionsPaise:1500,refundsPaise:400,disbursementsPaise:3000,principalRecoveredPaise:700,interestPaise:200}])
 assert.equal(c.partyLedger.lines.length,10);assert.equal(c.contraCount,1);assert.equal(c.closingCashPaise,2200)
 const participantReport=finacleParticipantReport(statement,period,true,supplement,'M01','en')
 assert.equal(participantReport.summary.length,9);assert.equal(participantReport.lines.length,10)
 assert.deepEqual(participantReport.summary[3],['Closing savings','21.00'])
 assert.deepEqual(participantReport.summary[7],['Closing outstanding loan','53.00'])
 assert.ok(participantReport.lines.some(t=>t[2]==='Bank'&&t[4]==='SYN-BANK-0'&&t[5]==='1'))
 assert.ok(participantReport.notes.some(n=>n.includes(statement.sourceSha256)))
 assert.throws(()=>finacleParticipantReport(statement,period,false,supplement,'M01'),/ANNUAL_REVIEW_REQUIRED/)
 assert.throws(()=>finacleParticipantReport(statement,period,true,supplement,'M02'),/PARTY_REPORT_ID/)
 const configured=read('../config/asrlm-basic.json')
 configured.annual.weekNames.en[0]='Custom first'
 const custom=finacleAnnualPages(compileAsrlmFormat(configured),statement,period,true,'en',{},supplement)
 assert.ok(custom.pages.some(p=>p.rows.some(row=>row[1]!.startsWith('Custom first weekly'))))
 assert.equal(custom.cash?.closingCashPaise,2200)
 configured.annual.weekEnds[0]=6;assert.throws(()=>compileAsrlmFormat(configured),/INVALID_BOOK_CONFIG/)
 const legacy=read('../config/asrlm-basic.json');delete legacy.annual
 assert.equal(compileAsrlmFormat(legacy).annual.weekNames.en[0],'First')

 const format=compileAsrlmFormat(read('../config/asrlm-basic.json'))
 const result=finacleAnnualPages(format,statement,period,true,'en',{},supplement)
 assert.ok(result.pages.some(p=>p.rows.some(r=>r[1]!.includes('Loan disbursement · M01 — Synthetic bank 0')&&r[3]==='SYN-BANK-0')))
 assert.equal(JSON.stringify([statement,supplement]),before)
 const run=(change:Partial<FinaclePartyLedgerInput>)=>projectFinacleCashSupplement(statement,period,true,{...supplement,partyLedger:{...ledger,...change}})
 assert.throws(()=>run({bank:bank.slice(0,5)}),/PARTY_BANK_UNCLASSIFIED/)
 assert.throws(()=>run({bank:[...bank,bank[0]!]}),/PARTY_BANK_LINK/)
 assert.throws(()=>run({bank:[...bank,{sourceIndex:6,kind:'non-party',reference:'contra'}]}),/PARTY_BANK_LINK/)
 assert.throws(()=>run({bank:[{sourceIndex:0,kind:'savings',participant:'M01',reference:'SYN-BANK-0'},...bank.slice(1)]}),/PARTY_BANK_KIND/)
 assert.throws(()=>run({parties:[{...party,closingLoanPaise:5301}]}),/PARTY_CLOSING_MISMATCH/)
 assert.throws(()=>run({parties:[{...party,openingEvidence:''}]}),/CASH_EVIDENCE/)
 assert.throws(()=>projectFinacleCashSupplement(statement,{...period,coverageEnd:'2025-01-31'},true,supplement),/PARTY_FULL_COVERAGE/)
 assert.throws(()=>projectFinacleCashSupplement(statement,period,true,{...supplement,records:records.map((t,i)=>i===2?{...t,kind:'cash' as const,category:'instalment' as const,amountPaise:200}:t)}),/PARTY_UNSPLIT_INSTALMENT/)
 assert.throws(()=>run({parties:[{...party,participant:'M02'}]}),/PARTY_CASH_LINK/)
})


test('bank row tilt compensation preserves source words and column boundaries',()=>{
 const width=1000,height=1000,tilt=2
 const layout={top:100,bottom:900,edges:[0,140,280,420,560,700,840,1000]}
 const truth=[['01-02-2025','01-02-2025','SYN1','','10.00 Cr','110.00 Cr','Synthetic'],['02-02-2025','02-02-2025','SYN2','5.00 Dr','','105.00 Cr','Payment']]
 const lines=truth.flatMap((row,i)=>row.flatMap((value,column)=>{
   if(!value)return []
   const x=layout.edges[column]!+5,w=70,h=10
   const y=Math.round(250+i*130+Math.tan(tilt*Math.PI/180)*(x+w/2-width/2)-h/2)
   return [[5,1,1,1,i+1,column+1,x,y,w,h,90,value].join('\t')]
 }))
 const tsv=lines.join('\n')
 const baseline=extractFinaclePageLines(tsv,width,height,1,layout)
 assert.ok(baseline.fragments.length>2)
 const adjusted=extractFinaclePageLines(tsv,width,height,1,{...layout,rowTiltDegrees:tilt})
 assert.deepEqual(adjusted.fragments.map(f=>f.cells),truth)
 assert.deepEqual(adjusted.unplaced,[])
 assert.equal(assembleFinacleLines(adjusted.fragments,1).length,2)
 assert.deepEqual(extractFinaclePageLines(tsv,width,height,1,{...layout,rowTiltDegrees:0}),baseline)
 for(const bad of [NaN,Infinity,3.1,-3.1,0.05])assert.throws(()=>extractFinaclePageLines(tsv,width,height,1,{...layout,rowTiltDegrees:bad}),/FINACLE_ROW_TILT/)
 const crossing=[5,1,1,1,1,1,135,300,15,10,90,'Crosses'].join('\t')
 assert.deepEqual(extractFinaclePageLines(tsv+'\n'+crossing,width,height,1,{...layout,rowTiltDegrees:tilt}).unplaced,['Crosses'])
})


test('optional bank contrast and cross-median retain source pixels and bounded dimensions',()=>{
 const w=9,h=9,input=new Uint8ClampedArray(w*h*4)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,v=x<4?70:190;input[i]=input[i+1]=input[i+2]=v;input[i+3]=255}
 const impulse=(4*w+6)*4;input[impulse]=input[impulse+1]=input[impulse+2]=10
 const before=input.slice(),contrast=finaclePreprocessPixels(input,w,h,'contrast'),median=finaclePreprocessPixels(input,w,h,'median-contrast')
 assert.deepEqual(input,before);assert.equal(contrast.pixels.length,input.length);assert.equal(median.pixels.length,input.length)
 assert.equal(contrast.low,10);assert.equal(contrast.high,190);assert.equal(contrast.pixels[impulse],0)
 assert.equal(median.low,70);assert.equal(median.high,190);assert.equal(median.pixels[impulse],255)
 assert.ok(median.pixels.every((v,i)=>i%4!==3||v===255))
 assert.throws(()=>finaclePreprocessPixels(new Uint8ClampedArray(16),2,2,'contrast'),/PREPROCESS_LOW_RANGE/)
 assert.throws(()=>finaclePreprocessPixels(input,4097,9,'contrast'),/PREPROCESS_LIMIT/)
 assert.throws(()=>finaclePreprocessPixels(input,9,8,'contrast'),/PREPROCESS_LIMIT/)
})


test('shadow retry matches independent clipped neighborhoods, including corners and alpha',()=>{
 for(const [w,h] of [[37,29],[4,9],[1,61],[42,1]] as const){
  const input=new Uint8ClampedArray(w*h*4)
  for(let i=0;i<w*h;i++){
   const v=i%11===0?0:100+(i*17)%145
   input.set([v,v,v,i%13===0?0:255],i*4)
  }
  const before=input.slice(),{pixels}=finaclePreprocessPixels(input,w,h,'shadow')
  const gray=(x:number,y:number)=>{const i=(y*w+x)*4;return before[i+3]?before[i]!:255}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let total=0,n=0
   for(let j=Math.max(0,y-12);j<=Math.min(h-1,y+12);j++)
    for(let i=Math.max(0,x-12);i<=Math.min(w-1,x+12);i++){total+=gray(i,j);n++}
   const mean=total/n,expected=Math.max(0,Math.min(255,255-Math.round((mean-gray(x,y)-6)*320/Math.max(80,mean))))
   const offset=(y*w+x)*4
   assert.deepEqual([...pixels.slice(offset,offset+4)],[expected,expected,expected,255])
  }
  assert.deepEqual(input,before)
  assert.throws(()=>finaclePreprocessPixels(input,w,h,'shadow',1),/PREPROCESS_ANGLE/)
 }
})
test('shadow retry preserves dark decimal dots and declines a blank or bare gradient',()=>{
 const w=241,h=101,page=new Uint8ClampedArray(w*h*4)
 for(let i=0;i<w*h;i++){const v=90+Math.floor(i%w/2);page.set([v,v,v,255],4*i)}
 assert.throws(()=>finaclePreprocessPixels(page,w,h,'shadow'),/PREPROCESS_LOW_RANGE/)
 for(const x of [20,210])page.set([5,5,5,255],4*(50*w+x))
 const {pixels}=finaclePreprocessPixels(page,w,h,'shadow')
 for(const x of [20,210]){
  assert.equal(pixels[4*(50*w+x)],0)
  assert.equal(pixels[4*(50*w+x+1)],255)
 }
 assert.throws(()=>finaclePreprocessPixels(new Uint8ClampedArray(64),4,4,'shadow'),/PREPROCESS_LOW_RANGE/)
 assert.throws(()=>finaclePreprocessPixels(page,w,4097,'shadow'),/PREPROCESS_LIMIT/)
})

// ACC-53: a split week must retain its context and month-end summaries
// must never be scattered across register pages. All records are synthetic.
test('annual register continuations repeat nonfinancial week context and keep summaries together',()=>{
 const f=compileAsrlmFormat(read('../config/asrlm-basic.json'))
 const period={startMonth:'2025-01',coverageStart:'2025-01-01',coverageEnd:'2025-12-31',coverageConfirmed:true}
 for(const language of ['en','as'] as const)for(const direction of ['receipt','payment'] as const){
   for(const count of [11,12,13,17,18,19,35,36,53]){
     const credit=direction==='receipt',opening=10000
     const rows=Array.from({length:count},(_,i)=>({ledgerDate:'2025-01-02',valueDate:'2025-01-02',instrument:null,narrative:'SYNTHETIC ACC53 '+i,withdrawalPaise:credit?0:1,depositPaise:credit?1:0,balancePaise:opening+(credit?1:-1)*(i+1),sourcePageStart:1,sourcePageEnd:1}))
     const statement:FinacleBankStatement={sourceSha256:'d'.repeat(64),pageCount:1,order:'oldest-first',openingBankPaise:opening,closingBankPaise:opening+(credit?count:-count),rows}
     const original=JSON.stringify(statement)
     const {pages,draft}=finacleAnnualPages(f,statement,period,true,language)
     const month=pages.filter(p=>p.month==='2025-01'&&p.side===direction)
     assert.ok(month.every((p,i)=>p.part===i+1&&p.parts===month.length&&p.rows.length===19))
     const body=month.flatMap(p=>p.rows)
     const tx=body.filter(r=>r[1]!.startsWith('SYNTHETIC ACC53 '))
     assert.deepEqual(tx.map(r=>r[1]),rows.map(r=>r.narrative))
     assert.ok(tx.every(r=>r[8]==='0.01'))
     const marker=language==='as'?'(অব্যাহত)':'(continued)'
     const week=f.annual.weekNames[language][0]!
     for(const p of month.slice(1)){
       if(p.rows[1]?.[1]?.startsWith('SYNTHETIC ACC53 ')){
         assert.ok(p.rows[0]![1]!.startsWith(week))
         assert.ok(p.rows[0]![1]!.endsWith(marker))
         assert.equal(p.rows[0]![0],'')
         assert.ok(p.rows[0]!.slice(2).every(c=>c===''))
       }
       assert.ok(!p.rows[0]![1]!.startsWith('SYNTHETIC ACC53 '))
     }
     const summary=credit?(language==='as'?['নথিভুক্ত বেংক জমা','মুঠ বেংক জমা']:['Recorded bank receipts','Total bank available']):(language==='as'?['নথিভুক্ত বেংক খৰচ','শেষৰ বেংক বাকী','সৰ্বমুঠ বেংক']:['Recorded bank payments','Closing bank balance','Grand bank total'])
     assert.deepEqual(month.at(-1)!.rows.slice(-summary.length).map(row=>row[1]),summary)
     for(const label of summary){
       assert.equal(body.filter(r=>r[1]===label).length,1)
       assert.ok(month.at(-1)!.rows.some(r=>r[1]===label))
     }
     assert.equal(draft.transactionCount,count)
     assert.equal(JSON.stringify(statement),original)
   }
 }
})


test('reconciled repeated bank observations remain intact and expose original source indices for review',()=>{
 const row=(depositPaise:number,withdrawalPaise:number,balancePaise:number,narrative:string,page:number)=>({ledgerDate:'2025-01-02',valueDate:'2025-01-02',instrument:null,narrative,depositPaise,withdrawalPaise,balancePaise,sourcePageStart:page,sourcePageEnd:page})
 const rows=[row(100,0,1100,'SYNTHETIC credit',1),row(0,100,1000,'SYNTHETIC debit',1),row(100,0,1100,'SYNTHETIC credit',2),row(100,0,1200,'SYNTHETIC credit',2)]
 const statement:FinacleBankStatement={sourceSha256:'e'.repeat(64),pageCount:2,order:'oldest-first',openingBankPaise:1000,closingBankPaise:1200,rows}
 const before=JSON.stringify(statement),draft=projectFinacleBankDraft(statement)
 assert.deepEqual(draft.duplicateCandidates,[[0,2]])
 assert.equal(draft.transactionCount,4)
 assert.deepEqual([draft.depositPaise,draft.withdrawalPaise,draft.closingBankPaise],[300,100,1200])
 assert.ok(Object.isFrozen(draft.duplicateCandidates)&&Object.isFrozen(draft.duplicateCandidates[0]))
 assert.equal(JSON.stringify(statement),before)
 const reversed={...statement,order:'newest-first' as const,rows:[...rows].reverse().map(r=>({...r,sourcePageStart:3-r.sourcePageStart,sourcePageEnd:3-r.sourcePageEnd}))}
 const other=projectFinacleBankDraft(reversed)
 assert.deepEqual(other.duplicateCandidates,[[1,3]])
 assert.equal(other.transactionCount,4)
 assert.equal(other.closingBankPaise,1200)
 assert.deepEqual(projectFinacleBankDraft({...statement,rows:[rows[0]!],closingBankPaise:1100}).duplicateCandidates,[])
 assert.throws(()=>projectFinacleBankDraft({...statement,rows:[rows[0]!,rows[0]!],closingBankPaise:1100}),/FINACLE_RUNNING_BALANCE/)
})

test('fitted bank deskew corrects positive and negative slopes without changing source dimensions or bytes',()=>{
 const w=240,h=160,cx=(w-1)/2,cy=(h-1)/2
 for(const angle of [-3,1.5,3]){
   const image=new Uint8ClampedArray(w*h*4).fill(255)
   const slope=Math.tan(angle*Math.PI/180)
   for(let x=15;x<w-15;x++)for(let y=0;y<h;y++)if(Math.abs(y-cy-(x-cx)*slope)<=2){
     const i=(y*w+x)*4;image[i]=image[i+1]=image[i+2]=0
   }
   const before=image.slice(),output=finaclePreprocessPixels(image,w,h,'deskew-contrast',angle).pixels
   assert.deepEqual(image,before);assert.equal(output.length,image.length)
   let total=0,center=0
   for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(output[(y*w+x)*4]!<100){total++;if(Math.abs(y-cy)<=3)center++}
   assert.ok(total>500);assert.ok(center/total>.95)
   for(const i of [0,w-1,(h-1)*w,w*h-1])assert.equal(output[i*4],255)
   assert.ok(output.every((v,i)=>i%4!==3||v===255))
 }
 const image=new Uint8ClampedArray(w*h*4).fill(255)
 for(const a of [0,3.1,-3.1,NaN,Infinity])assert.throws(()=>finaclePreprocessPixels(image,w,h,'deskew-contrast',a),/PREPROCESS_ANGLE/)
 assert.throws(()=>finaclePreprocessPixels(image,w,h,'contrast',1),/PREPROCESS_ANGLE/)
})

test('advisory Finacle columns require a unique exact seven-label header and noncrossing recognized body',()=>{
 const line=(text:string,x:number,y:number,w=50,confidence=95)=>[5,1,1,1,1,1,x,y,w,18,confidence,text].join('\t')
 const header=[line('Ledger',20,300,40),line('date',65,300,30),line('Value date',160,300,65),line('Instrument',300,300,65),line('Withdrawal',440,300,75),line('Deposit',580,300),line('Balance',710,300),line('Narrative',840,300,65)]
 const body=[line('02-03-2024',20,400,80),line('02-03-2024',160,400,80),line('001',300,400,30),line('10.00 Dr',440,400,65),line('115.00 Cr',710,400,70),line('SYNTHETIC',840,400,80)]
 const source=[...header,...body].join('\n')
 const layout=suggestFinacleColumnLayout(source,1000,1000,900)
 assert.ok(layout);assert.equal(layout.top,318);assert.equal(layout.edges.length,8)
 assert.deepEqual(extractFinaclePageLines(source,1000,1000,1,layout).fragments[0]?.cells,['02-03-2024','02-03-2024','001','10.00 Dr','','115.00 Cr','SYNTHETIC'])
 assert.equal(suggestFinacleColumnLayout(source.replace('Withdrawal','Other'),1000,1000,900),null)
 assert.equal(suggestFinacleColumnLayout([...header,...header.map(s=>s.replace('\t300\t','\t340\t')),...body].join('\n'),1000,1000,900),null)
 assert.equal(suggestFinacleColumnLayout([...header,...body,line('crossing',125,420,70)].join('\n'),1000,1000,900),null)
 assert.equal(suggestFinacleColumnLayout(source,1000,1000,310),null)
 assert.equal(suggestFinacleColumnLayout(source,1000,1000,900,4),null)
})

// ACC-57: geometry is bound to the unchanged original transcription, and
// numerical alternatives must contain an actual recognized direction suffix.
test('targeted Finacle numeric regions and alternatives reject stale or invented money',()=>{
 const line=(text:string,x:number,y:number,w=45)=>[5,1,1,1,1,1,x,y,w,20,95,text].join('\t')
 const layout={top:100,bottom:900,edges:[0,150,280,400,530,660,800,1000]}
 const tsv=[line('02-03-2024',20,200,100),line('02-03-2024',160,200,100),line('10.OO',410,200),line('Dr',460,200,20),line('115.00 Cr',670,200,95),line('SYNTHETIC',820,200,100)].join('\n')
 const projection=extractFinaclePageLines(tsv,1000,1000,1,layout),before=JSON.stringify(projection.fragments)
 assert.deepEqual(finacleNumericRegion(tsv,1000,1000,1,layout,projection.fragments,0,3),{left:410,top:200,width:70,height:20})
 assert.equal(finacleNumericRegion(tsv,1000,1000,1,layout,projection.fragments,0,4),null)
 assert.equal(finacleNumericRegion(tsv,1000,1000,1,layout,projection.fragments,0,6),null)
 const edited=projection.fragments.map(f=>({...f,cells:f.cells.map((c,i)=>i===3?'10.00 Dr':c)}))
 assert.equal(finacleNumericRegion(tsv,1000,1000,1,layout,edited,0,3),null)
 assert.equal(JSON.stringify(projection.fragments),before)
 assert.equal(finacleNumericAlternative('10.OO Dr','10.00 Dr\n',3),'10.00 Dr')
 assert.equal(finacleNumericAlternative('10.00 Dr','11.00 Dr',3),'11.00 Dr')
 for(const v of ['10.00','10.00 Cr','10.00 Dr\n11.00 Dr','0.00 Dr','10.00 Dr','10.00 dr'])assert.equal(finacleNumericAlternative('10.00 Dr',v,3),null)
 assert.equal(finacleNumericAlternative('bad','0.00 Cr',5),'0.00 Cr')
})

test('Finacle candidate comparison is positional only with unique anchors and never claims accuracy',()=>{
 const row=(date:string,narrative:string,withdrawal:string,deposit:string,balance:string)=>({page:1,cells:[date,date,'',withdrawal,deposit,balance,narrative]})
 const a=[row('01-01-2025','SYNTHETIC first','10.OO Dr','','100.00 Cr'),row('02-01-2025','SYNTHETIC second','','5.00 Cr','105.00 Cr')]
 const b=[row('01-01-2025','SYNTHETIC first','10.00 Dr','','100.00 Cr'),row('02-01-2025','SYNTHETIC second','','6.00 Cr','106.00 Cr')]
 const before=JSON.stringify([a,b]),c=compareFinacleCandidates(a,b)
 assert.deepEqual(c.previous,{rows:2,occupied:4,valid:3});assert.deepEqual(c.candidate,{rows:2,occupied:4,valid:4})
 assert.equal(c.aligned,true);assert.equal(c.changed,3)
 assert.deepEqual(c.differences[0],{line:1,column:3,before:'10.OO Dr',after:'10.00 Dr'})
 assert.equal(compareFinacleCandidates(a,[...b].reverse()).changed,null)
 assert.equal(compareFinacleCandidates([a[0]!,a[0]!],[b[0]!,b[0]!]).aligned,false)
 assert.equal(compareFinacleCandidates(a,b.slice(0,1)).changed,null)
 assert.equal(compareFinacleCandidates([],[]).aligned,false)
 assert.match(describeFinacleComparison(a,b),/Syntax is not accuracy/)
 assert.equal(JSON.stringify([a,b]),before)
 assert.throws(()=>compareFinacleCandidates([{page:1,cells:['invalid']}],b),/CANDIDATE_LIMIT/)
})

test('configured Finacle adapter preserves semantic order, immutable presets and exact labels',()=>{
 const raw=read('../config/bank-adapter.json'),compiled=compileFinacleAdapter(raw)
 assert.deepEqual(compiled,FINACLE_ADAPTER)
 assert.ok(Object.isFrozen(compiled.purposes))
 const legacy=structuredClone(raw);delete legacy.particulars
 assert.deepEqual(Object.keys(compileFinacleAdapter(legacy).purposes),[])
 for(const labels of [{bad:['unknown']},{savings:['.*']},{loan:['']},{interest:['BANK INTEREST'],'bank-interest':['bank  interest']},{expense:Array(17).fill('charges')},{constructor:['bad']}]){
   assert.throws(()=>compileFinacleAdapter({...raw,particulars:{version:1,labels}}),/FINACLE_ADAPTER_CONFIG/)
 }
 assert.deepEqual(finacleInitialScannedLayout(0,1000,1000),finacleScannedLayout('first'))
 assert.deepEqual(finacleInitialScannedLayout(1,1200,1000),finacleScannedLayout('continuation'))
 assert.deepEqual(finacleInitialScannedLayout(1,1000,1200),{top:75,bottom:490,edges:[0,100,170,245,350,455,540,1000]})
 assert.ok(Object.isFrozen(compiled.columns)&&Object.isFrozen(compiled.columns[0]!.digitalLabels)&&Object.isFrozen(compiled.presets.first.edges))
 for(const mutate of [(x:any)=>x.version=2,(x:any)=>x.id='other',(x:any)=>x.columns.reverse(),(x:any)=>x.columns[3].digitalLabels.push('.*'),(x:any)=>x.columns[4].digitalLabels.push('withdrawal'),(x:any)=>x.scanned.first.edges[3]=0,(x:any)=>x.scanned.first.bottom=1200,(x:any)=>x.scanned.landscapeRatio=Infinity,(x:any)=>x.extra=true]){
   const invalid=structuredClone(raw);mutate(invalid);assert.throws(()=>compileFinacleAdapter(invalid),/FINACLE_ADAPTER_CONFIG/)
 }
 assert.throws(()=>finacleInitialScannedLayout(-1,1000,1000),/FINACLE_LAYOUT/)
 assert.throws(()=>finacleInitialScannedLayout(1,0,1000),/FINACLE_LAYOUT/)
 const changed=structuredClone(raw);changed.scanned.first.top=400
 assert.equal(compileFinacleAdapter(changed).presets.first.top,400)
 assert.equal(FINACLE_ADAPTER.presets.first.top,428)
})

test('bounded PDF raster readback exactly preserves original sparse-check decisions',()=>{
 for(const [width,height] of [[1,1],[17,63],[37,65],[135,259],[2048,1920],[4096,64]] as const){
   const rgba=new Uint8ClampedArray(width*height*4)
   for(let i=0;i<rgba.length;i+=4){const v=(Math.imul(i+31,2654435761)>>>16)&255;rgba[i]=v;rgba[i+1]=240;rgba[i+2]=240;rgba[i+3]=v%5===0?100:255}
   const bands=Array<number>(16).fill(0),end=Math.floor(height*.93)
   for(let y=0;y<end;y+=4)for(let x=0;x<width;x+=4){
     const offset=(y*width+x)*4
     if(rgba[offset+3]!>=200&&Math.min(rgba[offset]!,rgba[offset+1]!,rgba[offset+2]!)<180)bands[Math.floor(y*16/height)]!++
   }
   let cursor=0,peak=0
   const sampled=sampleAccountingPdfRaster(width,height,(top,rows)=>{
     assert.equal(top,cursor);assert.ok(rows<=PDF_RASTER_SAMPLE_STRIP_ROWS&&rows>0)
     cursor+=rows;const strip=rgba.slice(top*width*4,(top+rows)*width*4);peak=Math.max(peak,strip.length);return strip
   })
   assert.equal(cursor,end);assert.ok(peak<=1_048_576)
   assert.deepEqual(sampled.bands,bands)
   assert.equal(sampled.hasContent,bands.filter(n=>n>=8).length>=2&&bands.reduce((n,b)=>n+b,0)>=32)
   assert.ok(Object.isFrozen(sampled.bands))
 }
 assert.equal(sampleAccountingPdfRaster(64,128,(_top,rows)=>new Uint8ClampedArray(64*rows*4).fill(255)).hasContent,false)
 assert.throws(()=>sampleAccountingPdfRaster(64,128,()=>new Uint8ClampedArray(1)),/PDF_RASTER_SAMPLE/)
 assert.throws(()=>sampleAccountingPdfRaster(4096,4096,()=>new Uint8ClampedArray(0)),/PDF_RASTER_LIMIT/)
})

test('printed gross totals and counts expose offsetting omissions despite a reconciled closing balance',()=>{
 const movement=(depositPaise:number,withdrawalPaise:number,balancePaise:number)=>({
   ledgerDate:'2026-01-02',valueDate:'2026-01-02',sourcePageStart:1,sourcePageEnd:1,
   narrative:'Training',instrument:null,depositPaise,withdrawalPaise,balancePaise
 })
 const rows=[movement(12345678,0,12345678),movement(0,199,12345479),movement(199,0,12345678)]
 const statement:FinacleBankStatement={sourceSha256:'a'.repeat(64),order:'oldest-first',pageCount:1,openingBankPaise:0,closingBankPaise:12345678,rows}
 const controls={depositPaise:'১,২৩,৪৫৮.৭৭',withdrawalPaise:'1.99',depositCount:'২',withdrawalCount:'1',transactionCount:'৩'}
 for(const draft of [projectFinacleBankDraft(statement),projectFinacleBankDraft({...statement,order:'newest-first',rows:[...rows].reverse()})]){
   const valid=checkStatementControls(draft,controls)
   assert.equal(valid.matched,5)
   assert.equal(valid.blocked,false)
   assert.equal(checkStatementControls(draft,{depositPaise:'123,458.77'}).matched,1)
   assert.equal(checkStatementControls(draft,{depositCount:'1'}).fields[2]?.difference,1)
   assert.equal(checkStatementControls(draft,{withdrawalPaise:'1.98'}).fields[1]?.difference,1)
 }
 const short=projectFinacleBankDraft({...statement,rows:rows.slice(0,1)})
 const result=checkStatementControls(short,controls)
 assert.ok(result.blocked)
 assert.deepEqual(result.fields.map(f=>f.difference),[-199,-199,-1,-1,-2])
 assert.equal(short.closingBankPaise,statement.closingBankPaise)
 assert.equal(short.postingAuthorized,false)
})

test('blank controls are unknown, printed zero counts, malformed or unsafe values block review',()=>{
 const zero=projectFinacleBankDraft({sourceSha256:'a'.repeat(64),order:'oldest-first',pageCount:1,openingBankPaise:0,closingBankPaise:0,rows:[]})
 const empty=checkStatementControls(zero,{depositCount:' '})
 assert.ok(empty.fields.every(f=>f.status==='absent'&&f.difference===null))
 assert.equal(empty.blocked,false)
 assert.equal(empty.matched,0)
 assert.equal(checkStatementControls(zero,{transactionCount:'০',depositPaise:'0.00'}).matched,2)
 for(const depositPaise of ['-0.00','1,00.00','1,2,345.00','2e2','1.1','1','1.000','1.00 Dr','0.00\n','90071992547409.92','0'.repeat(25)+'.00']){
   const result=checkStatementControls(zero,{depositPaise})
   assert.equal(result.fields[0]?.status,'invalid',depositPaise)
   assert.ok(result.blocked)
 }
 for(const depositCount of ['1.0','-1','1e1','1,000','0x12','9007199254740992'])assert.equal(checkStatementControls(zero,{depositCount}).fields[2]?.status,'invalid')
 const max=checkStatementControls({...zero,depositPaise:Number.MAX_SAFE_INTEGER},{depositPaise:'90071992547409.91'})
 assert.equal(max.matched,1)
})

test('printed controls use exact versioned labels and original header geometry only',()=>{
 const raw=read('../config/bank-adapter.json'),legacy=structuredClone(raw)
 delete legacy.statementSummary
 assert.deepEqual(Object.keys(compileFinacleAdapter(legacy).summary),[])
 assert.ok(Object.isFrozen(FINACLE_ADAPTER.summary))
 for(const mutate of [(x:any)=>x.version=2,(x:any)=>x.labels.period=[],(x:any)=>x.labels.transactionCount=['total DEPOSITS'],(x:any)=>x.labels.credit=['unknown'],(x:any)=>x.labels.withdrawalCount=['x.*']]){
   const bad=structuredClone(raw);mutate(bad.statementSummary)
   assert.throws(()=>compileFinacleAdapter(bad),/FINACLE_ADAPTER_CONFIG/)
 }
 const token=(x:number,y:number,text:string,score=95)=>[5,1,1,1,1,1,x,y,85,12,score,text].join('\t')
 const tsv=[
   token(10,10,'Total'),token(100,10,'deposits:'),token(200,10,'১,২০,০০০.০০'),token(300,10,'Cr'),
   token(10,30,'TOTAL  DEBITS = 0.00 Dr'),token(10,50,'Credit count: ১'),token(10,70,'উলিওৱাৰ সংখ্যা: ০'),
   token(10,90,'Total transactions: ১'),token(10,110,'Statement period: ০১/০২/২০২৪ to ২৯/০২/২০২৪'),
   token(10,140,'Total deposits: 250.00',49),token(10,160,'Total deposits: 400.00'),token(20,160,'Hidden'),
   token(10,180,'Page total deposits: 600.00'),token(10,210,'Total credits: 900.00')
 ].join('\n')
 const page={recognition:'ocr' as const,width:1000,height:1000,headerTop:200,originalTsv:tsv,tsv:token(10,10,'Total credits: 30.00')}
 const a=statementHints([page])
 assert.equal(a.incomplete,false)
 assert.deepEqual(a.figures.map(f=>[f.key,f.value]),[['depositPaise',12000000],['withdrawalPaise',0],['depositCount',1],['withdrawalCount',0],['transactionCount',1]])
 assert.deepEqual(a.periods,[{start:'2024-02-01',end:'2024-02-29',page:1}])
 assert.equal(statementHints([{...page,headerTop:null}]).figures.length,0)
 assert.equal(statementHints([{...page,recognition:'pdf-text'}]).figures[0]?.value,3000)
 assert.equal(statementHints([{...page,headerTop:15}]).figures.length,0)
 const b=statementHints([page,page,{...page,recognition:'pdf-text'}])
 assert.equal(b.figures.length,6)
 assert.equal(b.figures.at(-1)?.page,3)
 assert.equal(b.periods.length,1)
 assert.ok(Object.isFrozen(b.figures)&&Object.isFrozen(b.periods[0]))
 for(const bad of ['Total deposits: 25.00 Dr','Total withdrawals: 4.00 Cr','Transaction count: 1.5','Total credits: 1,00.00','Statement period: 01-01-2024 to 29-02-2023','Statement period: 03-01-2024 to 01-01-2024']){
   const c=statementHints([{...page,originalTsv:token(10,10,bad)}])
   assert.ok(c.incomplete,bad);assert.equal(c.figures.length+c.periods.length,0)
 }
 const large=Array.from({length:21},(_,i)=>token(10,10+i*20,'Total credits: '+i+'.00')).join('\n')
 assert.deepEqual(statementHints([{...page,originalTsv:large,headerTop:600}]),{figures:[],periods:[],incomplete:true})
 assert.equal(statementHints([{...page,originalTsv:'x'.repeat(1000001)}]).incomplete,true)
})

test('opposite row order is proposed only after every balance and date validate',()=>{
 const a={page:1,cells:['01-02-2024','01-02-2024','','','50.00 Cr','150.00 Cr','Synthetic credit']}
 const b={page:1,cells:['02-02-2024','02-02-2024','','25.00 Dr','','125.00 Cr','Synthetic debit']}
 const input={sourceSha256:'a'.repeat(64),pageCount:1,order:'newest-first' as const,opening:'100.00 Cr',closing:'125.00 Cr',lines:[a,b]}
 const before=JSON.stringify(input)
 const wrong=checkFinacleSource(input)
 assert.ok(!wrong.ok);assert.equal(wrong.alternative,'oldest-first');assert.equal(wrong.target,2)
 const reverse=checkFinacleSource({...input,order:'oldest-first',lines:[b,a]})
 assert.ok(!reverse.ok);assert.equal(reverse.alternative,'newest-first')
 const fixed=checkFinacleSource({...input,order:'oldest-first'})
 assert.ok(fixed.ok);assert.equal(fixed.month,'2024-02');assert.equal(fixed.spans.length,2)
 assert.equal(JSON.stringify(input),before)
 for(const change of [{closing:'126.00 Cr'},{opening:'0.01 Cr'},{lines:[a]},{lines:[b]},{lines:[]},{sourceSha256:'bad'}]){
   const rejected=checkFinacleSource({...input,...change})
   assert.ok(!rejected.ok);assert.equal(rejected.alternative,null)
 }
})

test('bank change counts isolate manual lines and keep every edited field beyond the first window',()=>{
 const source=bankObservations(Array.from({length:8000},(_,i)=>({page:i<4000?1:2,cells:['01-03-2025','','','5.00 Dr','','100.00 Cr','PRIVATE NOTE']})),null)
 const rows=source.map(observed=>({page:observed.page,cells:[...observed.cells],observed}))
 assert.equal(bankEditSummary(rows).editedCells,0)
 rows[0]!.cells[1]='01-03-2025'
 rows[0]!.cells[3]=''
 rows[7999]!.cells[3]='৫.০০ Dr'
 rows[7999]!.cells[5]='105.00 Cr'
 rows[7999]!.cells[6]='NEW NOTE'
 const actual=bankEditSummary(rows)
 assert.deepEqual(actual,{positions:{date:[1],amount:[3,7999*7+3,7999*7+5],other:[7999*7+6],manual:[]},editedCells:5,editedLines:2})
 assert.equal(source[0]!.cells[3],'5.00 Dr')
 rows[0]!.cells=[...source[0]!.cells]
 assert.equal(bankEditSummary(rows).editedLines,1)
 const manual=[{page:1,cells:Array(7).fill('')},{page:2,cells:['','','','','','110.00 Cr','']}]
 assert.deepEqual(bankEditSummary(manual),{editedLines:0,editedCells:0,positions:{date:[],amount:[],other:[],manual:[0,12]}})
})

test('long review windows preserve source indices, partial final page and full ledger totals',()=>{
 const lines=Array.from({length:8000},(_,i)=>({page:1,cells:['01-02-2025','','','','','','ENTRY '+(i+1)]}))
 const tail=reviewWindow(lines,9999)
 assert.equal(tail.page,160)
 assert.equal(tail.items[49]?.index,7999)
 assert.equal(tail.items[49]?.line,lines[7999])
 assert.deepEqual(reviewWindow([],0),{page:1,count:1,offset:0,items:[]})
 assert.equal(reviewWindow(lines,NaN).offset,0)
 assert.deepEqual(reviewWindow(lines.slice(0,52),2).items.map(t=>t.index),[50,51])
 assert.deepEqual(sourceMatches(lines,'entry   ৮০০০',false),[{line:8000,column:6}])
 const originals=bankObservations(lines.slice(0,2),null)
 const working=originals.map(observed=>({page:1,cells:[...observed.cells],observed}))
 working[1]!.cells[3]='1,250.00 Dr'
 assert.deepEqual(sourceMatches(working,'',true),[{line:2,column:3}])
 assert.deepEqual(sourceMatches(working,'entry',true),[])
 const rows=Array.from({length:2000},(_,i)=>({
   ledgerDate:'2025-01-01',valueDate:'2025-01-02',instrument:'ID-'+i,narrative:'সঞ্চয় '+i,
   withdrawalPaise:i%2?100:0,depositPaise:i%2?0:125,balancePaise:Math.floor(i/2)*25+(i%2?25:125),
   sourcePageStart:1,sourcePageEnd:1
 }))
 const draft=projectFinacleBankDraft({sourceSha256:'d'.repeat(64),order:'newest-first',pageCount:1,openingBankPaise:0,closingBankPaise:25000,rows:[...rows].reverse()})
 const all=findBankMovements(draft,'','all','','')
 assert.deepEqual([all.rows.length,all.credits,all.debits,all.filtered],[2000,125000,100000,false])
 assert.equal(reviewWindow(all.rows,40).items[49]!.line.sourceIndex,0)
 const credits=findBankMovements(draft,'সঞ্চয়','receipt','2025-01','১.২৫')
 assert.deepEqual([credits.rows.length,credits.credits,credits.debits],[1000,125000,0])
 assert.equal(findBankMovements(draft,'id-১৯৯৯','payment','','1.00').rows[0]?.sourceIndex,0)
 assert.equal(findBankMovements(draft,'2025-01-02','all','','').rows.length,2000)
 assert.equal(findBankMovements(draft,'','payment','2025-02','').rows.length,0)
 assert.equal(findBankMovements(draft,'','all','','1.2').invalidAmount,true)
 assert.equal(findBankMovements(draft,'','all','','1.2').rows.length,0)
 assert.equal(findBankMovements(draft,'.*','all','','').rows.length,0)
 assert.equal(draft.transactionCount,2000)
})

test('diagnostics compare consecutive balances in ledger order without changing source lines',()=>{
 const line=(...cells:string[])=>({page:1,cells})
 const a=line('01-02-2024','01-02-2024','','','50.00 Cr','151.00 Cr','Credit')
 const b=line('02-02-2024','02-02-2024','','25.00 Dr','','125.00 Cr','Debit')
 const input={sourceSha256:'a'.repeat(64),pageCount:1,order:'oldest-first' as const,opening:'100.00 Cr',closing:'125.00 Cr',lines:[a,b]}
 const before=JSON.stringify(input)
 const issue=(data:Parameters<typeof checkFinacleSource>[0])=>{
   const result=checkFinacleSource(data)
   assert.ok(!result.ok)
   return result.problem
 }
 assert.deepEqual(issue(input).gaps,[{previous:null,line:1,variance:100},{previous:1,line:2,variance:-100}])
 assert.deepEqual(issue({...input,order:'newest-first',lines:[b,a]}).gaps,[{previous:null,line:2,variance:100},{previous:2,line:1,variance:-100}])
 const valid=line('01-02-2024','01-02-2024','','','50.00 Cr','150.00 Cr','Credit')
 assert.deepEqual(issue({...input,lines:[b,valid]}).gaps,[])
 assert.equal(issue({...input,opening:'100.00 Dr'}).header,'opening')
 assert.equal(issue({...input,closing:'unreadable'}).header,'closing')
 assert.deepEqual(issue({...input,lines:[valid,b],closing:'124.99 Cr'}).gaps,[{previous:2,line:null,variance:-1}])
 const first=line('01-02-2024','01-02-2024','','','','','Credit')
 const second=(amount:string)=>({page:2,cells:['','','','',amount,'151.00 Cr','']})
 const split={...input,pageCount:2,closing:'150.00 Cr'}
 assert.deepEqual(issue({...split,lines:[first,second('5O.00 Cr')]}).cell,{line:2,column:4})
 assert.deepEqual(issue({...split,lines:[a,second('50.00 Cr')]}).cell,{line:2,column:4})
 assert.deepEqual(issue({...split,lines:[first,second('50.00 Cr')]}).gaps,[{previous:null,line:2,variance:100},{previous:2,line:null,variance:-100}])
 const many=Array.from({length:51},(_,n)=>line('01-02-2024','01-02-2024','','','1.00 Cr','100.00 Cr','Credit '+n))
 const gaps=issue({...input,lines:many,closing:'100.00 Cr'}).gaps
 assert.equal(gaps.length,51)
 assert.deepEqual(reviewWindow(gaps,2).items[0]?.line,{previous:50,line:51,variance:-100})
 assert.equal(JSON.stringify(input),before)
})

test('match only explicit balances with a complete unambiguous review path',()=>{
 const source='b'.repeat(64)
 const first={page:1,cells:['01-02-2024','01-02-2024','','','50.00 Cr','150.00 Cr','Credit']}
 const second={page:2,cells:['02-02-2024','02-02-2024','','25.00 Dr','','125.00 Cr','Debit']}
 const pages=[{fragments:[first]},{fragments:[second]}]
 const opening={kind:'opening' as const,page:1,raw:'100.00 Cr',paise:10000}
 const closing={kind:'closing' as const,page:2,raw:'125.00 Cr',paise:12500}
 const headers=[opening,closing]
 const before=JSON.stringify({pages,headers})
 assert.deepEqual(matchedBankDraft(source,pages,headers),{opening,closing,order:'oldest-first',transactionCount:2,reviewRequired:true})
 assert.equal(matchedBankDraft(source,[{fragments:[{...second,page:1}]},{fragments:[{...first,page:2}]}],headers)?.order,'newest-first')
 for(const bad of [[],[opening],[closing],[opening,{...closing,raw:'125.01 Cr'}],[opening,{...closing,page:3}],[...headers,{...opening,raw:'1.00 Cr',paise:100}],[opening,{...closing,paise:12501,raw:'125.01 Cr'}]]){
   assert.equal(matchedBankDraft(source,pages,bad),null)
 }
 assert.equal(matchedBankDraft(source,[...pages,{fragments:[]}],headers),null)
 assert.equal(matchedBankDraft(source,pages.slice().reverse(),headers),null)
 assert.equal(matchedBankDraft(source,[{fragments:[first],unplaced:['extra']},pages[1]!],headers),null)
 assert.equal(matchedBankDraft(source,[{fragments:[first]}, {fragments:[{...second,cells:['02-02-2024','02-02-2024','','24.99 Dr','','125.00 Cr','Debit']}]}],headers),null)
 assert.equal(JSON.stringify({pages,headers}),before)
})

test('bank tilt uses the signed source slope and abstains on weak or out-of-range evidence',()=>{
 const w=1200,h=520
 const sample=(degrees:number,count=5)=>{
   const a=new Uint8ClampedArray(w*h*4).fill(255)
   const slope=Math.tan(degrees*Math.PI/180)
   for(let line=0;line<count;line++)for(let x=50;x<w-50;x++){
     if(x%160>112||x%17>=12)continue
     const top=70+line*90+Math.round((x-w/2)*slope)
     for(let y=top;y<top+15;y++){
       const j=(w*y+x)*4
       a[j]=a[j+1]=a[j+2]=45
     }
   }
   return a
 }
 for(const angle of [-2.1,-1.2,1.2,2.1]){
   const page=sample(angle),copy=page.slice(),found=estimateBankTilt(page,w,h)
   assert.ok(found!==null&&Math.abs(found-angle)<=.11)
   assert.deepEqual(page,copy)
 }
 for(const page of [sample(0),sample(1,0),sample(1,1),sample(4),new Uint8ClampedArray(w*h*4)]){
   assert.equal(estimateBankTilt(page,w,h),null)
 }
 assert.throws(()=>estimateBankTilt(new Uint8ClampedArray(4),w,h),/FINACLE_PREPROCESS_LIMIT/)
})

test('source inspector retains original word coordinates and rejects stale or unsafe rereads',()=>{
 const line=(text:string,x:number,w:number)=>[5,1,1,1,1,1,x,2,w,20,90,text].join('\t')
 const tsv=[line('02-03-2024',4,100),line('TRAINING',850,140)].join('\n')
 const layout={top:0,bottom:1000,edges:[0,150,280,400,530,660,800,1000]}
 const result=extractFinaclePageLines(tsv,1000,900,1,layout)
 const observed=bankObservations(result.fragments,result.minimumScores,result.regions)[0]!
 assert.ok(Object.isFrozen(observed.regions)&&Object.isFrozen(observed.regions?.[0]))
 assert.equal(bankFieldView(observed,0,1000,900)?.box,'0 0 130 35')
 assert.equal(bankFieldView(observed,6,1000,900)?.box,'824 0 176 35')
 assert.equal(bankFieldView(observed,6,1000,900,true)?.box,'0 0 1000 35')
 assert.equal(bankFieldView(observed,1,1000,900),null)
 assert.equal(bankFieldView(observed,6,850,900),null)
 assert.throws(()=>bankObservations(result.fragments,null,[[null]]),/FINACLE_REGION_SHAPE/)
 assert.deepEqual(originalBankRegion(tsv,1000,900,1,layout,result.fragments,0,6),{left:850,top:2,width:140,height:20})
 assert.deepEqual(originalBankRegion(tsv,1000,900,1,layout,result.fragments,0,0),observed.regions?.[0])
 const edited=[{page:1,cells:['02-03-2024','','','','','','CORRECTED']}]
 assert.equal(originalBankRegion(tsv,1000,900,1,layout,edited,0,6),null)
 assert.equal(observed.cells[6],'TRAINING')
 assert.equal(bankFieldAlternative('0Z-03-2024','02-03-2024',0),'02-03-2024')
 assert.equal(bankFieldAlternative('28-02-2024','২৯-০২-২০২৪',1),'২৯-০২-২০২৪')
 for(const raw of ['31-02-2024','29-02-2025','02/03/2024','20-03-','2024','0 2-03-2024'])assert.equal(bankFieldAlternative('02-03-2024',raw,1),null)
 assert.equal(bankFieldAlternative('SAVINGS','Savings collection',6),'Savings collection')
 assert.equal(bankFieldAlternative('SYN-I','SYN-1',2),'SYN-1')
 for(const raw of ['A\nB','A\u202eB','....','SAVINGS','x'.repeat(121)])assert.equal(bankFieldAlternative('SAVINGS',raw,6),null)
 assert.equal(bankFieldAlternative('10.OO Dr','10.00 Cr',3),null)
})

test('bank progress counts real pages and separates cancellation from a retry',()=>{
 assert.deepEqual(bankActivity('scan',2,3,'en'),{stage:'scan',page:2,total:3,message:'Reading scanned page · 2 / 3',discardBatch:true})
 assert.equal(bankActivity('pdf',8,8,'as').discardBatch,true)
 assert.match(bankActivity('field',1,2,'as').message,/ঘৰ/)
 for(const stage of ['retry','field'] as const)assert.equal(bankActivity(stage,1,1,'en').discardBatch,false)
 for(const bad of [0,-1,1.5,3,NaN])assert.throws(()=>bankActivity('scan',bad,2,'en'),/FINACLE_ACTIVITY_PAGE/)
 assert.throws(()=>bankActivity('pdf',1,9,'as'),/FINACLE_ACTIVITY_PAGE/)
})

test('align reporting year only to unambiguous complete printed coverage',()=>{
 const hints={periods:[{start:'2024-04-01',end:'2025-03-31',page:1}],figures:[],incomplete:false}
 const rows=[{ledgerDate:'2024-04-01'},{ledgerDate:'2025-03-31'}]
 assert.equal(printedReportingYear(hints,rows),'2024-04')
 assert.equal(printedReportingYear({...hints,periods:[{start:'2024-01-01',end:'2024-12-31',page:1}]},[{ledgerDate:'2024-02-29'}]),'2024-01')
 assert.equal(printedReportingYear(hints,[]),null)
 assert.equal(printedReportingYear(hints,[...rows,{ledgerDate:'2025-04-01'}]),null)
 assert.equal(printedReportingYear({...hints,incomplete:true},rows),null)
 assert.equal(printedReportingYear({...hints,periods:[...hints.periods,...hints.periods]},rows),null)
 for(const [start,end] of [['2024-04-01','2025-03-30'],['2024-07-01','2025-06-30'],['2099-04-01','2100-03-31'],['2024-04-02','2025-03-31']] as const)
   assert.equal(printedReportingYear({...hints,periods:[{start,end,page:1}]},[{ledgerDate:start}]),null)
})

test('PDF footers include physical continuations and restart on each new download',async()=>{
 // Exercise pagination with deterministic metrics. The browser separately
 // verifies the digits embedded in the real downloaded JPEGs.
 const {renderDocumentPdf,renderDocumentImages}:typeof import('../src/document-image.ts')=await import(new URL('../src/document-image.ts?pagination',import.meta.url).href)
 const numbers:string[]=[]
 const ctx={
   measureText:(s:string)=>({width:s.length*20}),fillRect(){},strokeRect(){},
   fillText(s:string){if(s.startsWith('Training document · Page '))numbers.push(s)}
 }
 const canvas=()=>({width:0,height:0,getContext:()=>ctx,
   toBlob:(done:(b:Blob)=>void,type:string)=>done(new Blob([new Uint8Array(32)],{type}))})
 const saved=['document','FontFace'].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)] as const)
 try{
   Object.defineProperties(globalThis,{
     document:{configurable:true,value:{fonts:{add(){}},createElement:canvas}},
     FontFace:{configurable:true,value:class{async load(){return this}}}
   })
   const sheet={title:'Training',notes:[],headings:['Entry'],widths:[1],rows:[['One']]}
   const long={...sheet,rows:Array.from({length:40},()=>['Entry'])}
   const pdf=await renderDocumentPdf([long,sheet])
   assert.equal(pdf.pageCount,3)
   assert.deepEqual(numbers.splice(0),[1,2,3].map(n=>'Training document · Page '+n))
   assert.equal((await renderDocumentPdf([sheet])).pageCount,1)
   assert.deepEqual(numbers.splice(0),['Training document · Page 1'])
   assert.equal((await renderDocumentImages(long,'png')).length,2)
   assert.deepEqual(numbers,['Training document · Page 1','Training document · Page 2'])
 }finally{
   for(const [key,desc] of saved)if(desc)Object.defineProperty(globalThis,key,desc);else Reflect.deleteProperty(globalThis,key)
 }
})
