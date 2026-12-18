// Browser-independent, immutable, integer-paise journal. Training policies only.
import type { ProfileId, AsrlmFormat } from './config.ts'
export type Kind='savings'|'principal'|'interest'|'loan'|'deposit'|'withdrawal'|'expense'|'bank-expense'|'savings-refund'|'bank-savings-refund'|'bank-savings'|'bank-principal'|'bank-interest'|'bank-loan'
export type Account='cash'|'bank'|'loan'|'savings'|'interest'|'expense'|'fund'
export type Line=Readonly<{account:Account;debit:number;credit:number;party?:string}>
export type SourceEvidence=Readonly<{originalSha256:string;previewSha256:string;draftSha256:string}>
export type Input=Readonly<{id:string;date:string;kind:Kind;amount:number;party?:string;reference:string;verified:boolean;meetingDate?:string;ledgerFolio?:string;source?:SourceEvidence}>
export type Entry=Readonly<{id:string;date:string;kind:Kind;amount:number;party?:string;reference:string;lines:readonly Line[];reversalOf?:string;reason?:string;meetingDate?:string;ledgerFolio?:string;source?:SourceEvidence}>
export type Opening=Readonly<{cash:number;bank:number;loans:Readonly<Record<string,number>>;savings:Readonly<Record<string,number>>;fund:number}>
export type Closure=Readonly<{date:string;cash:number;bank:number;evidence:string;entries:number;verified:true}>
export type Project=Readonly<{profile:ProfileId;organisationId:string;start:string;end:string;opening:Opening;entries:readonly Entry[];closure?:Closure}>
export const kinds:readonly Kind[]=Object.freeze(['savings','principal','interest','loan','deposit','withdrawal','expense','bank-expense','savings-refund','bank-savings-refund','bank-savings','bank-principal','bank-interest','bank-loan'])
const max=1_000_000_000_000
// Keep the candidate journal within the version-1 backup entry ceiling.
export const JOURNAL_ENTRY_LIMIT=1000
export const OPENING_PARTY_MAP_LIMIT=1000
export const OPENING_PARTY_ROW_LIMIT=2*OPENING_PARTY_MAP_LIMIT
function reject(reason:string):never{throw new Error(reason)}
function checked(n:number):number{if(!Number.isSafeInteger(n)||Math.abs(n)>max)reject('MONEY_LIMIT');return n}
function positive(n:number,zero=false):number{checked(n);if(n<0||(!zero&&n===0))reject('INVALID_AMOUNT');return n}
function date(s:string):boolean{return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s}
function id(s:string):boolean{return typeof s==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(s)}
function party(profile:ProfileId,s:string):boolean{return id(s)&&(profile==='SHG'?/^M[0-9]+$/:/^SHG[0-9]+$/).test(s)}
export function parseRupees(text:string,allowZero=false):number{
  const s=text.replace(/[০-৯]/g,c=>String('০১২৩৪৫৬৭৮৯'.indexOf(c))).trim()
  if(!/^\d{1,10}(?:\.\d{1,2})?$/.test(s))reject('INVALID_AMOUNT')
  const [a,b='']=s.split('.');return positive(Number(a)*100+Number(b.padEnd(2,'0')),allowZero)
}
const sum=(v:Iterable<number>)=>{let n=0;for(const a of v)n=checked(n+a);return n}
export function createProject(profile:ProfileId,organisationId:string,start:string,end:string,opening:Opening):Project{
  if(!['SHG','VO'].includes(profile)||!id(organisationId)||!date(start)||!date(end)||start>end)reject('INVALID_PROJECT')
  if((Number(end.slice(0,4))-Number(start.slice(0,4)))*12+Number(end.slice(5,7))-Number(start.slice(5,7))>=120)reject('REPORT_PERIOD_LIMIT')
  const loanPairs=Object.entries(opening.loans),savingsPairs=Object.entries(opening.savings)
  if(loanPairs.length>OPENING_PARTY_MAP_LIMIT||savingsPairs.length>OPENING_PARTY_MAP_LIMIT)reject('OPENING_PARTY_LIMIT')
  const loans=Object.fromEntries(loanPairs.map(([p,v])=>{if(!party(profile,p))return reject('INVALID_PARTY');return [p,positive(v,true)]}))
  const savings=Object.fromEntries(savingsPairs.map(([p,v])=>{if(!party(profile,p))return reject('INVALID_PARTY');return [p,positive(v,true)]}))
  const cash=positive(opening.cash,true),bank=positive(opening.bank,true),fund=positive(opening.fund,true)
  if(sum([cash,bank,...Object.values(loans)])!==sum([fund,...Object.values(savings)]))reject('UNBALANCED_OPENING')
  return Object.freeze({profile,organisationId,start,end,opening:Object.freeze({cash,bank,fund,loans:Object.freeze(loans),savings:Object.freeze(savings)}),entries:Object.freeze([])})
}
// Blank means absent; explicit zero preserves a recorded map key.
export function openingPartyMaps(profile:ProfileId,rows:readonly {party:string;loan:string;savings:string}[]){
 if(rows.length>OPENING_PARTY_ROW_LIMIT)reject('OPENING_PARTY_LIMIT')
 const seen=new Set<string>(),loans=new Map<string,number>(),savings=new Map<string,number>()
 for(const row of rows){
   if(!party(profile,row.party))reject('INVALID_PARTY')
   if(seen.has(row.party))reject('DUPLICATE_OPENING_PARTY')
   seen.add(row.party)
   if(!row.loan.trim()&&!row.savings.trim())reject('EMPTY_OPENING_PARTY')
   if(row.loan.trim())loans.set(row.party,parseRupees(row.loan,true))
   if(row.savings.trim())savings.set(row.party,parseRupees(row.savings,true))
 }
 if(loans.size>OPENING_PARTY_MAP_LIMIT||savings.size>OPENING_PARTY_MAP_LIMIT)reject('OPENING_PARTY_LIMIT')
 return {loans:Object.fromEntries(loans),savings:Object.fromEntries(savings)}
}
export function balances(project:Project){
  const o=project.opening,loans=new Map(Object.entries(o.loans)),savings=new Map(Object.entries(o.savings))
  let cash=o.cash,bank=o.bank,interest=0,expenses=0
  const rows=[] as {entry:Entry;receipt:number;payment:number;balance:number;bankReceipt:number;bankPayment:number;bankBalance:number}[]
  // Opening values are checked once; only touched party accounts can change
  // during an entry. Check after all lines, not between its debit/credit lines.
  if(cash<0||bank<0||[...loans.values(),...savings.values()].some(n=>n<0))reject('INSUFFICIENT_BALANCE')
  for(const entry of project.entries){
    let receipt=0,payment=0,bankReceipt=0,bankPayment=0
    if(sum(entry.lines.map(l=>l.debit))!==sum(entry.lines.map(l=>l.credit)))reject('UNBALANCED_ENTRY')
    const touchedLoans=new Set<string>(),touchedSavings=new Set<string>()
    for(const l of entry.lines){
      const movement=checked(l.debit-l.credit)
      switch(l.account){
        case 'cash': cash=checked(cash+movement);receipt=l.debit;payment=l.credit;break
        case 'bank': bank=checked(bank+movement);bankReceipt=l.debit;bankPayment=l.credit;break
        case 'loan': loans.set(l.party!,checked((loans.get(l.party!)??0)+movement));touchedLoans.add(l.party!);break
        case 'savings': savings.set(l.party!,checked((savings.get(l.party!)??0)-movement));touchedSavings.add(l.party!);break
        case 'interest': interest=checked(interest-movement);break
        case 'expense': expenses=checked(expenses+movement);break
        default: reject('UNSUPPORTED_ACCOUNT')
      }
    }
    if(cash<0||bank<0||[...touchedLoans].some(p=>loans.get(p)!<0)||[...touchedSavings].some(p=>savings.get(p)!<0))reject('INSUFFICIENT_BALANCE')
    rows.push({entry,receipt,payment,balance:cash,bankReceipt,bankPayment,bankBalance:bank})
  }
  const loanTotal=sum(loans.values()),savingsTotal=sum(savings.values()),assets=sum([cash,bank,loanTotal]),surplus=checked(interest-expenses)
  if(assets!==sum([o.fund,savingsTotal,surplus]))reject('ACCOUNTING_EQUATION')
  const partyBalances=[...new Set([...loans.keys(),...savings.keys()])].sort().map(p=>({party:p,loan:loans.get(p)??0,savings:savings.get(p)??0}))
  return {cash,bank,loans:loanTotal,savings:savingsTotal,interest,expenses,assets,surplus,fund:o.fund,rows,partyBalances}
}
function stagePost(project:Project,input:Input):Project{
  if(project.closure)reject('PERIOD_CLOSED')
  if(project.entries.length>=JOURNAL_ENTRY_LIMIT)reject('JOURNAL_ENTRY_LIMIT')
  const {id:entryId,date:when,kind,amount:a,party:p,reference,verified}=input
  if(verified!==true)reject('REVIEW_REQUIRED')
  if(!id(entryId)||project.entries.some(e=>e.id===entryId))reject('DUPLICATE_OR_INVALID_ID')
  if(!date(when)||when<project.start||when>project.end||when<(project.entries.at(-1)?.date??project.start))reject('INVALID_DATE')
  if(!kinds.includes(kind)||typeof reference!=='string'||!reference.trim()||reference.length>120||/[\u0000-\u001f\u007f]/.test(reference))reject('INVALID_TRANSACTION')
  if(input.meetingDate!==undefined&&(!date(input.meetingDate)||input.meetingDate<when||input.meetingDate>project.end))reject('INVALID_MEETING_DATE')
  if(input.ledgerFolio!==undefined&&!validNote(input.ledgerFolio))reject('INVALID_LEDGER_FOLIO')
  let source:SourceEvidence|undefined
  if(input.source!==undefined){
    const e=input.source
    if(!e||typeof e!=='object'||Object.keys(e).sort().join(',')!=='draftSha256,originalSha256,previewSha256'||![e.originalSha256,e.previewSha256,e.draftSha256].every(x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)))reject('INVALID_SOURCE_EVIDENCE')
    if(project.entries.some(x=>x.source?.originalSha256===e.originalSha256&&x.source?.draftSha256===e.draftSha256))reject('DUPLICATE_SOURCE_DRAFT')
    source=Object.freeze({originalSha256:e.originalSha256,previewSha256:e.previewSha256,draftSha256:e.draftSha256})
  }
  positive(a)
  const usesParty=['savings','principal','interest','loan','savings-refund','bank-savings-refund','bank-savings','bank-principal','bank-interest','bank-loan'].includes(kind)
  if(usesParty?(!p||!party(project.profile,p)):p!==undefined)reject('INVALID_PARTY')
  const line=(account:Account,debit:number,credit:number,byParty=false):Line=>Object.freeze({account,debit,credit,...(byParty?{party:p}: {})})
  const lines:Line[] = kind==='savings'?[line('cash',a,0),line('savings',0,a,true)]:
    kind==='principal'?[line('cash',a,0),line('loan',0,a,true)]:
    kind==='interest'?[line('cash',a,0),line('interest',0,a)]:
    kind==='loan'?[line('loan',a,0,true),line('cash',0,a)]:
    kind==='deposit'?[line('bank',a,0),line('cash',0,a)]:
    kind==='withdrawal'?[line('cash',a,0),line('bank',0,a)]:
    kind==='bank-expense'?[line('expense',a,0),line('bank',0,a)]:
    kind==='savings-refund'?[line('savings',a,0,true),line('cash',0,a)]:
    kind==='bank-savings-refund'?[line('savings',a,0,true),line('bank',0,a)]:
    kind==='bank-savings'?[line('bank',a,0),line('savings',0,a,true)]:
    kind==='bank-principal'?[line('bank',a,0),line('loan',0,a,true)]:
    kind==='bank-interest'?[line('bank',a,0),line('interest',0,a)]:
    kind==='bank-loan'?[line('loan',a,0,true),line('bank',0,a)]:[line('expense',a,0),line('cash',0,a)]
  const entry:Entry=Object.freeze({id:entryId,date:when,kind,amount:a,reference,...(usesParty?{party:p}:{}),...(input.meetingDate!==undefined?{meetingDate:input.meetingDate}:{}),...(input.ledgerFolio!==undefined?{ledgerFolio:input.ledgerFolio}:{}),...(source?{source}:{}),lines:Object.freeze(lines)})
  const next=Object.freeze({...project,entries:Object.freeze([...project.entries,entry])})
  return next
}
export function post(project:Project,input:Input):Project{
 const next=stagePost(project,input)
 projectViews(next);return next
}

export type ReversalInput=Readonly<{id:string;date:string;originalId:string;reference:string;reason:string;verified:boolean}>
function validNote(value:string):boolean{return typeof value==='string'&&!!value.trim()&&value.length<=120&&!/[\u0000-\u001f\u007f]/.test(value)}
// Append an exact inverse; never delete or mutate the original posting.
export function reverse(project:Project,input:ReversalInput):Project{
  if(project.closure)reject('PERIOD_CLOSED')
  if(project.entries.length>=JOURNAL_ENTRY_LIMIT)reject('JOURNAL_ENTRY_LIMIT')
  if(input.verified!==true)reject('REVIEW_REQUIRED')
  if(!id(input.id)||project.entries.some(e=>e.id===input.id))reject('DUPLICATE_OR_INVALID_ID')
  if(!date(input.date)||input.date<project.start||input.date>project.end||input.date<(project.entries.at(-1)?.date??project.start))reject('INVALID_DATE')
  if(!validNote(input.reference)||!validNote(input.reason))reject('INVALID_REVERSAL_EVIDENCE')
  const original=project.entries.find(e=>e.id===input.originalId)
  if(!original||original.reversalOf||project.entries.some(e=>e.reversalOf===original.id))return reject('INVALID_REVERSAL_TARGET')
  const lines=original.lines.map(l=>Object.freeze({...l,debit:l.credit,credit:l.debit}))
  const entry:Entry=Object.freeze({id:input.id,date:input.date,kind:original.kind,amount:original.amount,...(original.party!==undefined?{party:original.party}:{}),reference:input.reference,reversalOf:original.id,reason:input.reason,lines:Object.freeze(lines)})
  const next=Object.freeze({...project,entries:Object.freeze([...project.entries,entry])})
  projectViews(next);return next
}
// Amount/reference correction only: preserve original kind and party. Both
// entries must pass the normal chronological journal checks independently.
// No source fingerprint is copied to a manually reviewed replacement.
export type ReplacementInput=Readonly<{id:string;amount:number;reference:string;verified:boolean;duplicateReviewed:boolean}>
export function correctPosting(project:Project,reversal:ReversalInput,replacement:ReplacementInput):Project{
 if(project.closure)reject('PERIOD_CLOSED')
 if(project.entries.length+2>JOURNAL_ENTRY_LIMIT)reject('JOURNAL_ENTRY_LIMIT')
 if(reversal.verified!==true||replacement.verified!==true)reject('REVIEW_REQUIRED')
 const intermediate=reverse(project,reversal)
 const original=project.entries.find(e=>e.id===reversal.originalId)!
 const input:Input={id:replacement.id,date:reversal.date,kind:original.kind,amount:replacement.amount,reference:replacement.reference,...(original.party!==undefined?{party:original.party}:{}),verified:true}
 const corrected=post(intermediate,input)
 if(possibleDuplicates(intermediate,[input]).length&&replacement.duplicateReviewed!==true)reject('DUPLICATE_REVIEW_REQUIRED')
 return corrected
}
export type ClosingInput=Readonly<{date:string;cash:number;bank:number;evidence:string;verified:boolean;recordsReviewed:boolean;partiesReviewed:boolean}>
export function reconcile(project:Project,cash:number,bank:number){
  positive(cash,true);positive(bank,true)
  const b=balances(project),cashDifference=checked(cash-b.cash),bankDifference=checked(bank-b.bank)
  return Object.freeze({cashExpected:b.cash,bankExpected:b.bank,cashDifference,bankDifference,matched:cashDifference===0&&bankDifference===0})
}
// Interim worksheet is observational only: no posting or closing authority.
export function reconcileAsOf(project:Project,asOf:string,cash:number,bank:number){
 if(!date(asOf)||asOf<project.start||asOf>project.end)reject('INVALID_RECONCILIATION_DATE')
 const entries=project.entries.filter(e=>e.date<=asOf)
 const snapshot:Project=Object.freeze({profile:project.profile,organisationId:project.organisationId,start:project.start,end:project.end,opening:project.opening,entries:Object.freeze(entries)})
 return Object.freeze({asOf,entries:entries.length,cashObserved:positive(cash,true),bankObserved:positive(bank,true),...reconcile(snapshot,cash,bank)})
}
// Only active, posted bank movements through the cutoff are eligible. An
// independently evidenced outstanding portion may be less than the posting;
// never infer it from the residual or treat a reversal as a bank movement.
export const BANK_TIMING_ITEM_LIMIT=50
export function bankTimingCandidates(project:Project,asOf:string){
 if(!date(asOf)||asOf<project.start||asOf>project.end)reject('INVALID_RECONCILIATION_DATE')
 const entries=project.entries.filter(e=>e.date<=asOf)
 const reversed=new Set(entries.flatMap(e=>e.reversalOf?[e.reversalOf]:[]))
 return Object.freeze(entries.filter(e=>['deposit','withdrawal','bank-expense','bank-savings-refund','bank-savings','bank-principal','bank-interest','bank-loan'].includes(e.kind)&&!e.reversalOf&&!reversed.has(e.id)).map(e=>Object.freeze({entryId:e.id,date:e.date,reference:e.reference,amount:e.amount,kind:e.kind,direction:['deposit','bank-savings','bank-principal','bank-interest'].includes(e.kind)?'deposit' as const:'payment' as const})))
}
// Preserve the original deposit-only selector contract.
export function depositTimingCandidates(project:Project,asOf:string){
 return Object.freeze(bankTimingCandidates(project,asOf).filter(e=>e.kind==='deposit').map(({entryId,date,reference,amount})=>Object.freeze({entryId,date,reference,amount})))
}
export type DepositTimingInput=Readonly<{entryId:string;evidence:string;outstanding?:number}>
export function bankTimingReconciliation(project:Project,asOf:string,statement:number,items:readonly DepositTimingInput[]){
 positive(statement,true)
 if(!Array.isArray(items)||items.length>BANK_TIMING_ITEM_LIMIT)reject('BANK_TIMING_LIMIT')
 const candidates=new Map(bankTimingCandidates(project,asOf).map(e=>[e.entryId,e]))
 const seen=new Set<string>()
 const resolved=items.map(item=>{
   if(!item||!validNote(item.evidence))return reject('INVALID_TIMING_EVIDENCE')
   if(seen.has(item.entryId))return reject('DUPLICATE_TIMING_ITEM')
   seen.add(item.entryId)
   const e=candidates.get(item.entryId)
   if(!e)return reject('INVALID_TIMING_ITEM')
   const outstanding=item.outstanding===undefined?e.amount:positive(item.outstanding)
   if(outstanding>e.amount)return reject('INVALID_TIMING_AMOUNT')
   return Object.freeze({...e,postedAmount:e.amount,amount:outstanding,evidence:item.evidence})
 })
 const deposits=Object.freeze(resolved.filter(e=>e.direction==='deposit')),payments=Object.freeze(resolved.filter(e=>e.direction==='payment'))
 const x=reconcileAsOf(project,asOf,0,statement)
 const depositsInTransit=sum(deposits.map(e=>e.amount)),outstandingPayments=sum(payments.map(e=>e.amount))
 const adjustedStatement=checked(statement+checked(depositsInTransit-outstandingPayments))
 const difference=checked(adjustedStatement-x.bankExpected)
 return Object.freeze({asOf,entries:x.entries,book:x.bankExpected,statement,rawDifference:x.bankDifference,depositsInTransit,outstandingPayments,adjustedStatement,difference,matched:difference===0,deposits,payments})
}
export function closePeriod(project:Project,input:ClosingInput):Project{
  if(project.closure)reject('PERIOD_CLOSED')
  if(input.verified!==true||input.recordsReviewed!==true||input.partiesReviewed!==true)reject('CLOSING_REVIEW_REQUIRED')
  if(input.date!==project.end||!validNote(input.evidence))reject('INVALID_CLOSING_EVIDENCE')
  if(!reconcile(project,input.cash,input.bank).matched)reject('RECONCILIATION_MISMATCH')
  reports(project)
  return Object.freeze({...project,closure:Object.freeze({date:input.date,cash:input.cash,bank:input.bank,evidence:input.evidence,entries:project.entries.length,verified:true as const})})
}

export function financialYear(year:number):Readonly<{start:string;end:string}>{
  if(!Number.isInteger(year)||year<1900||year>9998)reject('INVALID_FINANCIAL_YEAR')
  return Object.freeze({start:year+'-04-01',end:(year+1)+'-03-31'})
}
export function reports(project:Project){return reportsFrom(project,balances(project))}
function reportsFrom(project:Project,b:ReturnType<typeof balances>){
  const o=project.opening
  const trialBalance:{account:Account;debit:number;credit:number}[]=[
    {account:'cash',debit:b.cash,credit:0},{account:'bank',debit:b.bank,credit:0},
    {account:'loan',debit:b.loans,credit:0},{account:'expense',debit:b.expenses,credit:0},
    {account:'savings',debit:0,credit:b.savings},{account:'interest',debit:0,credit:b.interest},
    {account:'fund',debit:0,credit:b.fund}
  ]
  const debit=sum(trialBalance.map(x=>x.debit)),credit=sum(trialBalance.map(x=>x.credit))
  if(debit!==credit)reject('UNBALANCED_TRIAL_BALANCE')
  const monthIndex=(d:string)=>Number(d.slice(0,4))*12+Number(d.slice(5,7))-1
  const first=monthIndex(project.start),last=monthIndex(project.end)
  if(last<first||last-first>=120)reject('REPORT_PERIOD_LIMIT')
  const months:Array<{month:string;openingCash:number;openingBank:number;cashReceipts:number;cashPayments:number;bankReceipts:number;bankPayments:number;externalReceipts:number;externalPayments:number;closingCash:number;closingBank:number;entries:number}>=[]
  let cash=o.cash,bank=o.bank,index=0
  for(let m=first;m<=last;m++){
    const month=String(Math.floor(m/12)).padStart(4,'0')+'-'+String(m%12+1).padStart(2,'0')
    const row={month,openingCash:cash,openingBank:bank,cashReceipts:0,cashPayments:0,bankReceipts:0,bankPayments:0,externalReceipts:0,externalPayments:0,closingCash:cash,closingBank:bank,entries:0}
    for(;;){
      const x=b.rows[index];if(!x||!x.entry.date.startsWith(month+'-'))break
      index++;row.entries++
      row.cashReceipts=checked(row.cashReceipts+x.receipt);row.cashPayments=checked(row.cashPayments+x.payment)
      row.bankReceipts=checked(row.bankReceipts+x.bankReceipt);row.bankPayments=checked(row.bankPayments+x.bankPayment)
      if(x.entry.kind!=='deposit'&&x.entry.kind!=='withdrawal'){
        row.externalReceipts=sum([row.externalReceipts,x.receipt,x.bankReceipt])
        row.externalPayments=sum([row.externalPayments,x.payment,x.bankPayment])
      }
      cash=x.balance;bank=x.bankBalance
    }
    row.closingCash=cash;row.closingBank=bank;months.push(row)
  }
  if(index!==b.rows.length||cash!==b.cash||bank!==b.bank)reject('REPORT_RECONCILIATION')
  const totals={cashReceipts:sum(months.map(x=>x.cashReceipts)),cashPayments:sum(months.map(x=>x.cashPayments)),bankReceipts:sum(months.map(x=>x.bankReceipts)),bankPayments:sum(months.map(x=>x.bankPayments)),externalReceipts:sum(months.map(x=>x.externalReceipts)),externalPayments:sum(months.map(x=>x.externalPayments))}
  if(checked(o.cash+o.bank+totals.externalReceipts-totals.externalPayments)!==sum([b.cash,b.bank]))reject('REPORT_RECONCILIATION')
  return {months,totals,trialBalance,debit,credit,closure:project.closure??null,partyBalances:b.partyBalances,incomeExpenditure:{income:b.interest,expense:b.expenses,surplus:b.surplus},position:{cash:b.cash,bank:b.bank,loans:b.loans,assets:b.assets,savings:b.savings,fund:b.fund,surplus:b.surplus,liabilitiesAndFunds:sum([b.savings,b.fund,b.surplus])}}
}

// Inclusive financial cutoff, with the same opening and journal invariants.
export function financialSnapshotAsOf(project:Project,asOf:string){
 if(!date(asOf)||asOf<project.start||asOf>project.end)reject('INVALID_REPORT_DATE')
 const entries=Object.freeze(project.entries.filter(e=>e.date<=asOf))
 const prefix:Project=Object.freeze({profile:project.profile,organisationId:project.organisationId,start:project.start,end:asOf,opening:project.opening,entries})
 const r=reports(prefix)
 return Object.freeze({asOf,entries:entries.length,trialBalance:r.trialBalance,debit:r.debit,credit:r.credit,incomeExpenditure:r.incomeExpenditure,position:r.position})
}

// Inclusive interval: movement of posted account balances, not a new financial year.
// Opening is immediately before from; closing includes every posting through to.
export function periodMovement(project:Project,from:string,to:string){
 if(!date(from)||!date(to)||from<project.start||to>project.end||from>to)reject('INVALID_REPORT_PERIOD')
 const before:Project=Object.freeze({profile:project.profile,organisationId:project.organisationId,start:project.start,end:project.end,opening:project.opening,entries:Object.freeze(project.entries.filter(e=>e.date<from))})
 const start=reports(before),end=financialSnapshotAsOf(project,to)
 const rows=start.trialBalance.map((a,i)=>{
   const z=end.trialBalance[i]!
   if(a.account!==z.account)reject('REPORT_RECONCILIATION')
   const opening=checked(a.debit-a.credit)||0,closing=checked(z.debit-z.credit)||0
   return Object.freeze({account:a.account,opening,closing,movement:checked(closing-opening)||0})
 })
 const income=checked(end.incomeExpenditure.income-start.incomeExpenditure.income)||0
 const expense=checked(end.incomeExpenditure.expense-start.incomeExpenditure.expense)||0
 return Object.freeze({from,to,entries:project.entries.filter(e=>e.date>=from&&e.date<=to).length,rows:Object.freeze(rows),income,expense,surplus:checked(income-expense)||0})
}

// General journal is a projection of posted lines, not a new posting path.
// Opening balances are deliberately excluded; reversal lines retain their link.
export function journalLines(project:Project){
 const rows=project.entries.flatMap(entry=>{
   if(sum(entry.lines.map(l=>l.debit))!==sum(entry.lines.map(l=>l.credit)))reject('UNBALANCED_ENTRY')
   return entry.lines.map((line,index)=>Object.freeze({entryId:entry.id,lineNumber:index+1,date:entry.date,kind:entry.kind,reference:entry.reference,transactionParty:entry.party??'',account:line.account,accountParty:line.party??'',debit:line.debit,credit:line.credit,reversalOf:entry.reversalOf??'',reason:entry.reason??''}))
 })
 return Object.freeze(rows)
}
export const ledgerAccounts:readonly Account[]=Object.freeze(['cash','bank','loan','savings','interest','expense','fund'])
export type LedgerRow=Readonly<{entryId:string;date:string;reference:string;party:string;reversalOf:string;debit:number;credit:number;balance:number}>
// Signed balance is debit minus credit. Opening is separate from period movement.
function ledgerFrom(project:Project,account:Account,openingValue:number,expected:number,partyId?:string){
 const opening=openingValue||0
 let balance=opening,debits=0,credits=0
 const rows:LedgerRow[]=[]
 for(const entry of project.entries){
   const lines=entry.lines.filter(l=>l.account===account&&(partyId===undefined||l.party===partyId))
   if(!lines.length)continue
   const debit=sum(lines.map(l=>l.debit)),credit=sum(lines.map(l=>l.credit))
   debits=checked(debits+debit);credits=checked(credits+credit)
   balance=checked(balance+debit-credit)||0
   rows.push(Object.freeze({entryId:entry.id,date:entry.date,reference:entry.reference,party:partyId??entry.party??'',reversalOf:entry.reversalOf??'',debit,credit,balance}))
 }
 if(balance!==expected||checked(opening+debits-credits)!==expected)reject('LEDGER_RECONCILIATION')
 return {account,opening,debits,credits,closing:balance,rows:Object.freeze(rows)}
}
// Account-level ledger includes every posted line, including contra and reversals.
export function generalLedger(project:Project,account:Account){
 if(!ledgerAccounts.includes(account))reject('INVALID_LEDGER_ACCOUNT')
 const o=project.opening,b=balances(project)
 const opening=account==='cash'?o.cash:account==='bank'?o.bank:account==='loan'?sum(Object.values(o.loans)):account==='savings'?-sum(Object.values(o.savings)):account==='fund'?-o.fund:0
 const expected=account==='cash'?b.cash:account==='bank'?b.bank:account==='loan'?b.loans:account==='savings'?-b.savings:account==='interest'?-b.interest:account==='expense'?b.expenses:-b.fund
 return Object.freeze(ledgerFrom(project,account,opening,expected))
}
// Subsidiary ledger: only lines belonging to the selected party are included.
// Interest is income, not loan principal or savings liability.
export function partyLedger(project:Project,partyId:string,account:'loan'|'savings'){
 if(!party(project.profile,partyId))reject('INVALID_PARTY')
 if(account!=='loan'&&account!=='savings')reject('INVALID_LEDGER_ACCOUNT')
 const b=balances(project),p=b.partyBalances.find(x=>x.party===partyId)
 if(!p)reject('UNKNOWN_LEDGER_PARTY')
 const opening=account==='loan'?(project.opening.loans[partyId]??0):-(project.opening.savings[partyId]??0)
 const expected=account==='loan'?p.loan:-p.savings
 return Object.freeze({...ledgerFrom(project,account,opening,expected,partyId),party:partyId})
}

export type RegisterRow=Readonly<{id:string;type:'opening'|'entry'|'closing';meetingDate:string;actualDate:string;particulars:string;ledgerFolio:string;reference:string;cash:number;bank:number;total:number;entry?:Entry}>
// Gross cash and bank movements, including both sides of internal transfers.
// Opening and balancing lines are not transactions or external flows.
export function registerBook(project:Project){return registerFrom(project,balances(project))}
function registerFrom(project:Project,b:ReturnType<typeof balances>){
 const o=project.opening
 const row=(id:string,type:RegisterRow['type'],cash:number,bank:number,entry?:Entry):RegisterRow=>Object.freeze({id,type,meetingDate:entry?.meetingDate??'',actualDate:entry?.date??(type==='opening'?project.start:project.end),particulars:type==='opening'?'Opening balance':type==='closing'?'Closing balance':'',ledgerFolio:entry?.ledgerFolio??'',reference:entry?.reference??'',cash,bank,total:sum([cash,bank]),...(entry?{entry}:{})})
 const receipt:RegisterRow[]=[row('opening','opening',o.cash,o.bank)],payment:RegisterRow[]=[]
 for(const x of b.rows){
   if(x.receipt||x.bankReceipt)receipt.push(row(x.entry.id,'entry',x.receipt,x.bankReceipt,x.entry))
   if(x.payment||x.bankPayment)payment.push(row(x.entry.id,'entry',x.payment,x.bankPayment,x.entry))
 }
 payment.push(row('closing','closing',b.cash,b.bank))
 const totals=(rows:RegisterRow[])=>({cash:sum(rows.map(r=>r.cash)),bank:sum(rows.map(r=>r.bank)),total:sum(rows.map(r=>r.total))})
 const a=totals(receipt),z=totals(payment)
 if(a.cash!==z.cash||a.bank!==z.bank||a.total!==z.total)reject('REGISTER_RECONCILIATION')
 return Object.freeze({receipt:Object.freeze(receipt),payment:Object.freeze(payment),totals:Object.freeze({receipt:Object.freeze(a),payment:Object.freeze(z)})})
}

// A single journal traversal for callers requiring all three projections.
// No shared mutable cache; each invocation returns fresh derived data.
export function projectViews(project:Project){
 const summary=balances(project)
 return {summary,annual:reportsFrom(project,summary),register:registerFrom(project,summary)}
}
type DuplicateFacts=Pick<Input,'date'|'kind'|'amount'|'party'|'reference'>
// Advisory only: same financial facts and NFC/trimmed reference, case-sensitive.
// Exclude reversed originals; do not change replay or hard source-hash rejection.
export function possibleDuplicates(project:Project,candidates:readonly DuplicateFacts[]){
 if(candidates.length>50)reject('BATCH_LIMIT')
 const reversed=new Set(project.entries.flatMap(e=>e.reversalOf?[e.reversalOf]:[]))
 const key=(e:DuplicateFacts)=>JSON.stringify([e.date,e.kind,e.amount,e.party??'',e.reference.normalize('NFC').trim()])
 const seen=new Map<string,string[]>()
 const add=(k:string,id:string)=>{const prior=seen.get(k);if(prior)prior.push(id);else seen.set(k,[id])}
 for(const e of project.entries)if(!e.reversalOf&&!reversed.has(e.id))add(key(e),e.id)
 return candidates.flatMap((e,i)=>{
   const k=key(e),matches=[...(seen.get(k)??[])]
   add(k,'Batch row '+(i+1))
   return matches.length?[{row:i+1,matches}]:[]
 })
}

/** Apply a reviewed batch atomically, in source order; no partial journal mutation. */
export function postBatch(project:Project,inputs:readonly Input[],verified:boolean):Project{
 if(verified!==true)reject('BATCH_REVIEW_REQUIRED')
 if(!Array.isArray(inputs)||inputs.length<1||inputs.length>50)reject('BATCH_LIMIT')
 if(project.entries.length+inputs.length>JOURNAL_ENTRY_LIMIT)reject('JOURNAL_ENTRY_LIMIT')
 // Sequential fallback preserves every historical validation and rejection.
 const sequential=()=>{let next=project;for(const input of inputs)next=post(next,input);return next}
 if(inputs.length===1)return sequential()
 // Only stage a batch when a conservative absolute-money budget proves that
 // every intermediate aggregate is far below the checked arithmetic ceiling.
 // All opening amounts and journal line sides must be nonnegative safe integers.
 // Four times their total bounds every supported prefix report subtotal,
 // trial balance, equation, register total and external-flow expression.
 try{
   let budget=0
   const add=(n:number)=>{if(!Number.isSafeInteger(n)||n<0)reject('UNSAFE_BATCH_BUDGET');budget+=n;if(budget>max/4)reject('UNSAFE_BATCH_BUDGET')}
   const o=project.opening
   for(const n of [o.cash,o.bank,o.fund,...Object.values(o.loans),...Object.values(o.savings)])add(n)
   for(const e of project.entries)for(const l of e.lines){add(l.debit);add(l.credit)}
   for(const input of inputs){add(input.amount);add(input.amount)}
   projectViews(project)
   let next=project
   for(const input of inputs)next=stagePost(next,input)
   // Replay still checks cash/bank and touched party balances at EVERY entry.
   // Dates, references, source uniqueness and capacity were checked in staging.
   projectViews(next)
   return next
 }catch{
   // Any invalid prefix, unusual input or conservative-budget refusal uses
   // the original path; no partial project has escaped.
   return sequential()
 }
}
export type CsvCell=string|number
// Numbers are typed integer paise and rendered as exact decimal INR, not locale text.
// Text is quoted and formula-neutralized before spreadsheet import.
export function csvReport(rows:readonly (readonly CsvCell[])[]):string{
 if(rows.length<1||rows.length>20000)reject('CSV_ROW_LIMIT')
 const width=rows[0]!.length
 if(width<1||width>64)reject('CSV_COLUMN_LIMIT')
 const render=(v:CsvCell)=>{
   if(typeof v==='number'){
     checked(v)
     const n=Math.abs(v)
     return (v<0?'-':'')+Math.floor(n/100)+'.'+String(n%100).padStart(2,'0')
   }
   if(typeof v!=='string'||v.length>4096)reject('CSV_CELL_LIMIT')
   const safe=(/^[\s\uFEFF]*[=+\-@＝＋－＠]/u.test(v)||/^[\t\r\n]/.test(v))?"'"+v:v
   return '"'+safe.replace(/"/g,'""')+'"'
 }
 const encoder=new TextEncoder(),parts=['\uFEFF']
 let bytes=3
 for(const row of rows){
   if(row.length!==width)reject('CSV_COLUMN_MISMATCH')
   const line=row.map(render).join(',')+'\r\n'
   bytes+=encoder.encode(line).length
   if(bytes>8*1024*1024)reject('CSV_SIZE_LIMIT')
   parts.push(line)
 }
 return parts.join('')
}

const backupMaxBytes=2*1024*1024,backupMaxEntries=JOURNAL_ENTRY_LIMIT
// Native syntax validation followed by a bounded structural scan. Decode
// object key escapes before comparison; do not inspect string value contents.
function parseBackupJson(text:string):unknown{
 let raw:unknown
 try{raw=JSON.parse(text)}catch{return reject('BACKUP_JSON')}
 const scopes:(Set<string>|null)[]=[]
 for(let i=0;i<text.length;i++){
   const c=text[i]
   if(c==='{'||c==='['){
     if(scopes.length>=16)return reject('BACKUP_JSON_DEPTH')
     scopes.push(c==='{'?new Set<string>():null)
   }else if(c==='}'||c===']'){
     scopes.pop()
   }else if(c==='"'){
     const start=i
     for(i++;i<text.length;i++){
       if(text[i]==='\\')i++
       else if(text[i]==='"')break
     }
     let next=i+1
     while(next<text.length&&' \t\r\n'.includes(text[next]!))next++
     if(text[next]!==':')continue
     const keys=scopes.at(-1)
     if(!keys)return reject('BACKUP_JSON')
     const key=JSON.parse(text.slice(start,i+1)) as string
     if(keys.has(key))return reject('BACKUP_DUPLICATE_KEY')
     keys.add(key)
   }else if(c==='-'||(c!==undefined&&c>='0'&&c<='9')){
     // v1 exports contain only unsigned integer tokens (version and paise).
     // Validate the original token, not its possibly rounded IEEE-754 value.
     const start=i
     while(i+1<text.length&&/[0-9eE+.\-]/.test(text[i+1]!))i++
     const token=text.slice(start,i+1)
     if(!/^(?:0|[1-9][0-9]{0,12})$/.test(token)||Number(token)>max)return reject('BACKUP_NUMBER_TOKEN')
   }
 }
 return raw
}
function backupObject(value:unknown,required:readonly string[],optional:readonly string[]=[]):Record<string,unknown>{
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.getPrototypeOf(value)!==Object.prototype)return reject('BACKUP_SCHEMA')
 const r=value as Record<string,unknown>,keys=Object.keys(r)
 if(required.some(k=>!Object.hasOwn(r,k))||keys.some(k=>!required.includes(k)&&!optional.includes(k)))return reject('BACKUP_SCHEMA')
 return r
}
function backupString(value:unknown):string{if(typeof value!=='string')return reject('BACKUP_SCHEMA');return value}
function backupMoney(value:unknown):number{if(typeof value!=='number')return reject('BACKUP_SCHEMA');return positive(value,true)}
function backupParties(value:unknown):Record<string,number>{
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.getPrototypeOf(value)!==Object.prototype)return reject('BACKUP_SCHEMA')
 const pairs=Object.entries(value)
 if(pairs.length>OPENING_PARTY_MAP_LIMIT)return reject('BACKUP_LIMIT')
 return Object.fromEntries(pairs.map(([k,v])=>[k,backupMoney(v)]))
}
export function serializeBackup(project:Project):string{
 if(project.entries.length>backupMaxEntries||Object.keys(project.opening.loans).length>OPENING_PARTY_MAP_LIMIT||Object.keys(project.opening.savings).length>OPENING_PARTY_MAP_LIMIT)reject('BACKUP_LIMIT')
 const fy=financialYear(Number(project.start.slice(0,4)))
 if(project.start!==fy.start||project.end!==fy.end)reject('BACKUP_PERIOD')
 const entries=project.entries.map(e=>e.reversalOf?{id:e.id,date:e.date,reference:e.reference,reversalOf:e.reversalOf,reason:e.reason}:{id:e.id,date:e.date,kind:e.kind,amount:e.amount,reference:e.reference,...(e.party!==undefined?{party:e.party}:{}),...(e.meetingDate!==undefined?{meetingDate:e.meetingDate}:{}),...(e.ledgerFolio!==undefined?{ledgerFolio:e.ledgerFolio}:{}),...(e.source?{source:e.source}:{})})
 const payload=JSON.stringify({format:'accounting-training-backup',version:1,profile:project.profile,organisationId:project.organisationId,start:project.start,end:project.end,opening:project.opening,entries,...(project.closure?{closure:{date:project.closure.date,cash:project.closure.cash,bank:project.closure.bank,evidence:project.closure.evidence}}:{})},null,2)+'\n'
 if(new TextEncoder().encode(payload).length>backupMaxBytes)reject('BACKUP_LIMIT')
 return payload
}
// Import facts only, never precomputed balances, arbitrary lines or claimed verification.
// Callers must obtain explicit human approval before replacing their current project.
export function restoreBackup(text:string):Project{
 if(typeof text!=='string'||text.length>backupMaxBytes||new TextEncoder().encode(text).length>backupMaxBytes)return reject('BACKUP_LIMIT')
 const p=backupObject(parseBackupJson(text),['format','version','profile','organisationId','start','end','opening','entries'],['closure'])
 if(p.format!=='accounting-training-backup'||p.version!==1||(p.profile!=='SHG'&&p.profile!=='VO'))return reject('BACKUP_VERSION')
 const o=backupObject(p.opening,['cash','bank','fund','loans','savings'])
 const start=backupString(p.start),end=backupString(p.end)
 const fy=financialYear(Number(start.slice(0,4)))
 if(start!==fy.start||end!==fy.end)return reject('BACKUP_PERIOD')
 let next=createProject(p.profile,backupString(p.organisationId),start,end,{cash:backupMoney(o.cash),bank:backupMoney(o.bank),fund:backupMoney(o.fund),loans:backupParties(o.loans),savings:backupParties(o.savings)})
 if(!Array.isArray(p.entries)||p.entries.length>backupMaxEntries)return reject('BACKUP_LIMIT')
 let pending:Input[]=[]
 const flush=()=>{if(pending.length){next=postBatch(next,pending,true);pending=[]}}
 for(const rawEntry of p.entries){
   const isReversal=!!rawEntry&&typeof rawEntry==='object'&&Object.hasOwn(rawEntry,'reversalOf')
   if(isReversal){
     flush()
     const e=backupObject(rawEntry,['id','date','reference','reversalOf','reason'])
     next=reverse(next,{id:backupString(e.id),date:backupString(e.date),reference:backupString(e.reference),originalId:backupString(e.reversalOf),reason:backupString(e.reason),verified:true})
   }else{
     const e=backupObject(rawEntry,['id','date','kind','amount','reference'],['party','meetingDate','ledgerFolio','source'])
     const kind=backupString(e.kind) as Kind
     if(!kinds.includes(kind))return reject('BACKUP_SCHEMA')
     let source:SourceEvidence|undefined
     if(Object.hasOwn(e,'source')){
       const s=backupObject(e.source,['originalSha256','previewSha256','draftSha256'])
       source={originalSha256:backupString(s.originalSha256),previewSha256:backupString(s.previewSha256),draftSha256:backupString(s.draftSha256)}
     }
     pending.push({id:backupString(e.id),date:backupString(e.date),kind,amount:backupMoney(e.amount),reference:backupString(e.reference),verified:true,...(Object.hasOwn(e,'party')?{party:backupString(e.party)}:{}),...(Object.hasOwn(e,'meetingDate')?{meetingDate:backupString(e.meetingDate)}:{}),...(Object.hasOwn(e,'ledgerFolio')?{ledgerFolio:backupString(e.ledgerFolio)}:{}),...(source?{source}:{})})
     if(pending.length===50)flush()
   }
 }
 flush()
 if(Object.hasOwn(p,'closure')){
   const c=backupObject(p.closure,['date','cash','bank','evidence'])
   next=closePeriod(next,{date:backupString(c.date),cash:backupMoney(c.cash),bank:backupMoney(c.bank),evidence:backupString(c.evidence),verified:true,recordsReviewed:true,partiesReviewed:true})
 }
 return next
}

/** Bounded typed spreadsheet values; never generate formulas from user text. */
export function spreadsheetCells(rows:readonly (readonly CsvCell[])[]){
 if(rows.length<1||rows.length>3_002)reject('XLSX_ROW_LIMIT')
 const width=rows[0]!.length
 if(width<1||width>64||rows.length*width>40000)reject('XLSX_COLUMN_LIMIT')
 let textBytes=0
 return rows.map(row=>{
   if(row.length!==width)reject('XLSX_COLUMN_MISMATCH')
   return row.map(value=>{
     if(typeof value==='number'){
       checked(value)
       return {value:value/100,type:Number,format:'0.00'}
     }
     if(typeof value!=='string'||value.length>4096||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\uFFFE\uFFFF]/u.test(value))reject('XLSX_CELL_LIMIT')
     textBytes+=new TextEncoder().encode(value).length
     if(textBytes>2*1024*1024)reject('XLSX_SIZE_LIMIT')
     return {value,type:String,format:'@'}
   })
 })
}

// Training policy only: retain cumulative surplus in own fund; do not invent
// financing for a negative fund. The original closed period is never changed.
export function carryForward(project:Project):Project{
 if(!project.closure||project.closure.verified!==true||project.closure.date!==project.end||project.closure.entries!==project.entries.length)reject('CARRY_FORWARD_REQUIRES_CLOSE')
 const previous=financialYear(Number(project.start.slice(0,4)))
 if(project.start!==previous.start||project.end!==previous.end)reject('CARRY_FORWARD_PERIOD')
 const b=balances(project)
 if(b.cash!==project.closure.cash||b.bank!==project.closure.bank)reject('RECONCILIATION_MISMATCH')
 const fund=checked(b.fund+b.surplus)
 if(fund<0)reject('CARRY_FORWARD_NEGATIVE_FUND')
 const next=financialYear(Number(project.start.slice(0,4))+1)
 const loans=Object.fromEntries(b.partyBalances.filter(p=>p.loan!==0).map(p=>[p.party,p.loan]))
 const savings=Object.fromEntries(b.partyBalances.filter(p=>p.savings!==0).map(p=>[p.party,p.savings]))
 return createProject(project.profile,project.organisationId,next.start,next.end,{cash:b.cash,bank:b.bank,fund,loans,savings})
}

// Separate portable package; embedded v1 backups remain independently usable.
// Structural validation is not authentication of the original financial facts.
export const YEAR_END_PACKAGE_BYTES=8*1024*1024
export function serializeYearEndPackage(closed:Project):string{
 const opening=carryForward(closed)
 const payload=JSON.stringify({format:'accounting-training-year-end',version:1,closedBackup:serializeBackup(closed),openingBackup:serializeBackup(opening)})+'\n'
 if(new TextEncoder().encode(payload).length>YEAR_END_PACKAGE_BYTES)reject('YEAR_END_PACKAGE_LIMIT')
 return payload
}
export function restoreYearEndPackage(text:string):Readonly<{closed:Project;opening:Project}>{
 if(typeof text!=='string'||text.length>YEAR_END_PACKAGE_BYTES||new TextEncoder().encode(text).length>YEAR_END_PACKAGE_BYTES)return reject('YEAR_END_PACKAGE_LIMIT')
 const p=backupObject(parseBackupJson(text),['format','version','closedBackup','openingBackup'])
 if(p.format!=='accounting-training-year-end'||p.version!==1)return reject('YEAR_END_PACKAGE_VERSION')
 const closed=restoreBackup(backupString(p.closedBackup)),opening=restoreBackup(backupString(p.openingBackup))
 const expected=carryForward(closed)
 const sameMap=(a:Readonly<Record<string,number>>,b:Readonly<Record<string,number>>)=>Object.keys(a).length===Object.keys(b).length&&Object.entries(a).every(([k,v])=>Object.hasOwn(b,k)&&b[k]===v)
 if(opening.profile!==expected.profile||opening.organisationId!==expected.organisationId||opening.start!==expected.start||opening.end!==expected.end||opening.entries.length!==0||opening.closure||
 opening.opening.cash!==expected.opening.cash||opening.opening.bank!==expected.opening.bank||opening.opening.fund!==expected.opening.fund||
 !sameMap(opening.opening.loans,expected.opening.loans)||!sameMap(opening.opening.savings,expected.opening.savings))return reject('YEAR_END_OPENING_MISMATCH')
 return Object.freeze({closed,opening})
}


// Isolated deterministic practice scenarios. Internal journal replay uses the
// same invariant checks, but no Project, backup, source identity or posting API
// is returned to the caller. All outputs are explicitly fictitious.
export type PracticeSettings=Readonly<{profile:ProfileId;year:number;startMonth:1|4;participants:number;meetingWeekday:number;weeklySavingsPaise:number;openingCashPaise:number;loanPaise:number;monthlyInterestPaise:number;monthlyExpensePaise:number;monthlyDepositPaise:number}>
export const PRACTICE_NOTICE='SAMPLE / PRACTICE / NOT AN ACTUAL ACCOUNT RECORD'
export type PracticePage=Readonly<{month:string;side:'receipt'|'payment';part:number;parts:number;rows:readonly (readonly string[])[]}>
const practiceKinds:Readonly<Partial<Record<Kind,readonly [string,string]>>>=Object.freeze({
 savings:['Weekly savings','সাপ্তাহিক জমা'],principal:['Loan principal recovery','ঋণৰ মূলধন আদায়'],interest:['Loan interest','ঋণৰ সুদ'],loan:['Loan disbursement','ঋণ প্ৰদান'],expense:['General expenses','সাধাৰণ খৰচ'],deposit:['C — Cash-to-bank transfer','C — বেংকত নগদ জমা']
})
export function generatePracticeBook(settings:PracticeSettings,format:AsrlmFormat,language:'en'|'as'='en'){
 const s=settings
 if(!['SHG','VO'].includes(s.profile)||!['en','as'].includes(language)||!Number.isInteger(s.year)||s.year<2000||s.year>2098||![1,4].includes(s.startMonth)||!Number.isInteger(s.participants)||s.participants<1||s.participants>16||!Number.isInteger(s.meetingWeekday)||s.meetingWeekday<0||s.meetingWeekday>6)reject('PRACTICE_SETTINGS')
 for(const n of [s.weeklySavingsPaise,s.openingCashPaise,s.loanPaise,s.monthlyInterestPaise,s.monthlyExpensePaise,s.monthlyDepositPaise])if(!Number.isSafeInteger(n)||n<0||n>100_000_000)reject('PRACTICE_AMOUNT_LIMIT')
 if(s.weeklySavingsPaise===0||(s.loanPaise===0&&s.monthlyInterestPaise!==0)||(s.loanPaise>0&&s.loanPaise<6))reject('PRACTICE_AMOUNT')
 const iso=(d:Date)=>d.toISOString().slice(0,10),first=new Date(Date.UTC(s.year,s.startMonth-1,1)),end=new Date(Date.UTC(s.year,s.startMonth+11,0))
 const start=iso(first),last=iso(end),months=Array.from({length:12},(_,i)=>iso(new Date(Date.UTC(s.year,s.startMonth-1+i,1))).slice(0,7))
 const parties=Array.from({length:s.participants},(_,i)=>(s.profile==='SHG'?'M':'SHG')+String(i+1).padStart(2,'0'))
 const meetings:string[]=[]
 for(let t=first.getTime();t<=end.getTime();t+=86400000){const d=new Date(t);if(d.getUTCDay()===s.meetingWeekday)meetings.push(iso(d))}
 type Scheduled={date:string;kind:Kind;amount:number;party?:string;meetingDate?:string;priority:number}
 const schedule:Scheduled[]=[]
 for(const date of meetings)for(const party of parties)schedule.push({date,kind:'savings',amount:s.weeklySavingsPaise,party,meetingDate:date,priority:0})
 if(s.loanPaise){
   schedule.push({date:months[0]+'-15',kind:'loan',amount:s.loanPaise,party:parties[0]!,priority:2})
   for(let i=1;i<=6;i++){
     const principal=Math.floor(s.loanPaise/6)+(i<=s.loanPaise%6?1:0)
     schedule.push({date:months[i]+'-15',kind:'principal',amount:principal,party:parties[0]!,priority:1})
     if(s.monthlyInterestPaise)schedule.push({date:months[i]+'-15',kind:'interest',amount:s.monthlyInterestPaise,party:parties[0]!,priority:1})
   }
 }
 for(const [i,month] of months.entries()){
   const date=iso(new Date(Date.UTC(s.year,s.startMonth+i,0)))
   if(s.monthlyExpensePaise)schedule.push({date,kind:'expense',amount:s.monthlyExpensePaise,priority:3})
   if(s.monthlyDepositPaise)schedule.push({date,kind:'deposit',amount:s.monthlyDepositPaise,priority:4})
 }
 schedule.sort((a,b)=>a.date.localeCompare(b.date)||a.priority-b.priority)
 if(schedule.length>JOURNAL_ENTRY_LIMIT)reject('PRACTICE_ENTRY_LIMIT')
 let practice=createProject(s.profile,'PRACTICE-ONLY',start,last,{cash:s.openingCashPaise,bank:0,loans:{},savings:{},fund:s.openingCashPaise})
 const inputs:Input[]=schedule.map(({priority,...x},i)=>({...x,id:'P'+(i+1),reference:'SAMPLE-'+(i+1),verified:true}))
 for(let i=0;i<inputs.length;i+=50)practice=postBatch(practice,inputs.slice(i,i+50),true)
 const result=projectViews(practice),summary=result.summary
 const label=(en:string,as:string)=>language==='as'?as:en
 const headers=format.columns.map((c,i)=>language==='as'?c.label:['Date','Particulars','General ledger folio','Reference','Cash','Bank','Total'][i]!)
 const headings=Object.freeze(headers.flatMap((v,i)=>i===4||i===5?[v+' '+(language==='as'?'টকা':'(Rs)'),language==='as'?'পইচা':'Paise']:[v]))
 const money=(n:number)=>Math.floor(n/100).toLocaleString('en-IN')+'.'+String(n%100).padStart(2,'0')
 const split=(n:number|null)=>n===null?['','']:[Math.floor(n/100).toLocaleString('en-IN'),String(n%100).padStart(2,'0')]
 const day=(date:string)=>date?date.slice(8)+'/'+date.slice(5,7)+'/'+date.slice(2,4):''
 const row=(date:string,name:string,cash:number|null=null,bank:number|null=null,reference='')=>Object.freeze([day(date),name,'',reference,...split(cash),...split(bank),cash===null&&bank===null?'':money(sum([cash??0,bank??0]))])
 const pages:PracticePage[]=[]
 let cash=s.openingCashPaise,bank=0
 for(const month of months){
   const movements=summary.rows.filter(r=>r.entry.date.startsWith(month))
   const receipts=sum(movements.map(r=>r.receipt)),payments=sum(movements.map(r=>r.payment)),bankReceipts=sum(movements.map(r=>r.bankReceipt)),bankPayments=sum(movements.map(r=>r.bankPayment))
   const endCash=checked(cash+receipts-payments),endBank=checked(bank+bankReceipts-bankPayments)
   for(const side of ['receipt','payment'] as const){
     const rows:(readonly string[])[]=[]
     if(side==='receipt')rows.push(row('',label('Opening balance','আগৰ জমা'),cash,bank))
     const maxDay=Number(iso(new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5)),0))).slice(8))
     for(let week=0;week<5;week++){
       const from=week*7+1,to=Math.min(maxDay,from+6);if(from>maxDay)break
       const weekly=format.annual.weekNames[language][week]!+' '+format.annual.weekSuffix[language][side].trim()
       rows.push(row('',weekly+' ('+from+'–'+to+')'))
       const items=movements.filter(r=>{const d=Number(r.entry.date.slice(8));return d>=from&&d<=to&&(side==='receipt'?r.receipt||r.bankReceipt:r.payment||r.bankPayment)})
       for(let i=0;i<items.length;i++){
         const r=items[i]!,e=r.entry
         if(e.kind==='savings'&&side==='receipt'){
           const group=items.filter(x=>x.entry.kind==='savings'&&x.entry.date===e.date)
           if(group[0]!==r)continue
           rows.push(row(e.date,label('Weekly savings','সাপ্তাহিক জমা')+' ('+group.length+' × ₹'+money(s.weeklySavingsPaise)+')',sum(group.map(x=>x.receipt)),null,'SAMPLE meeting'))
         }else{
           const names=practiceKinds[e.kind]
           const name=(names?names[language==='as'?1:0]:e.kind)+(e.party?' · '+e.party:'')
           rows.push(row(e.date,name,side==='receipt'?(r.receipt||null):(r.payment||null),side==='receipt'?(r.bankReceipt||null):(r.bankPayment||null),e.reference))
         }
       }
     }
     // Use the last slots on the final sheet for the complete totals block.
     const footers=format.sides[side].summary.length
     const capacity=Math.ceil((rows.length+footers)/format.rowsPerPage)*format.rowsPerPage
     while(rows.length<capacity-footers)rows.push(row('',''))
     if(side==='receipt')rows.push(row('',label('Total available','মুঠ জমা'),sum([cash,receipts]),sum([bank,bankReceipts])))
     else rows.push(row('',label('Total payments','মুঠ খৰচ'),payments,bankPayments),row('',label('Closing balance','হাতত থকা জমা'),endCash,endBank),row('',label('Grand total','সৰ্বমুঠ'),sum([payments,endCash]),sum([bankPayments,endBank])))
     const parts=Math.ceil(rows.length/format.rowsPerPage)
     for(let i=0;i<parts;i++){const cells=rows.slice(i*format.rowsPerPage,(i+1)*format.rowsPerPage);pages.push(Object.freeze({month,side,part:i+1,parts,rows:Object.freeze(cells)}))}
   }
   cash=endCash;bank=endBank
 }
 if(cash!==summary.cash||bank!==summary.bank||summary.loans!==0)reject('PRACTICE_RECONCILIATION')
 return Object.freeze({mode:'practice-only' as const,notice:PRACTICE_NOTICE,settings:Object.freeze({...s}),start,end:last,headings,pages:Object.freeze(pages),meetings:Object.freeze(meetings),participantBalances:Object.freeze(summary.partyBalances.map(x=>Object.freeze({...x}))),totals:Object.freeze({openingCash:s.openingCashPaise,cash,bank,savings:summary.savings,loans:summary.loans,interest:summary.interest,expenses:summary.expenses,surplus:summary.surplus,assets:summary.assets,entries:inputs.length}),postingAuthorized:false as const})
}
