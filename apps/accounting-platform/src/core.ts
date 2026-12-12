// Browser-independent, immutable, integer-paise journal. Training policies only.
import type { ProfileId } from './config.ts'
export type Kind='savings'|'principal'|'interest'|'loan'|'deposit'|'expense'
export type Account='cash'|'bank'|'loan'|'savings'|'interest'|'expense'|'fund'
export type Line=Readonly<{account:Account;debit:number;credit:number;party?:string}>
export type SourceEvidence=Readonly<{originalSha256:string;previewSha256:string;draftSha256:string}>
export type Input=Readonly<{id:string;date:string;kind:Kind;amount:number;party?:string;reference:string;verified:boolean;meetingDate?:string;ledgerFolio?:string;source?:SourceEvidence}>
export type Entry=Readonly<{id:string;date:string;kind:Kind;amount:number;party?:string;reference:string;lines:readonly Line[];reversalOf?:string;reason?:string;meetingDate?:string;ledgerFolio?:string;source?:SourceEvidence}>
export type Opening=Readonly<{cash:number;bank:number;loans:Readonly<Record<string,number>>;savings:Readonly<Record<string,number>>;fund:number}>
export type Closure=Readonly<{date:string;cash:number;bank:number;evidence:string;entries:number;verified:true}>
export type Project=Readonly<{profile:ProfileId;organisationId:string;start:string;end:string;opening:Opening;entries:readonly Entry[];closure?:Closure}>
export const kinds:readonly Kind[]=Object.freeze(['savings','principal','interest','loan','deposit','expense'])
const max=1_000_000_000_000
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
  const loans=Object.fromEntries(Object.entries(opening.loans).map(([p,v])=>{if(!party(profile,p))return reject('INVALID_PARTY');return [p,positive(v,true)]}))
  const savings=Object.fromEntries(Object.entries(opening.savings).map(([p,v])=>{if(!party(profile,p))return reject('INVALID_PARTY');return [p,positive(v,true)]}))
  const cash=positive(opening.cash,true),bank=positive(opening.bank,true),fund=positive(opening.fund,true)
  if(sum([cash,bank,...Object.values(loans)])!==sum([fund,...Object.values(savings)]))reject('UNBALANCED_OPENING')
  return Object.freeze({profile,organisationId,start,end,opening:Object.freeze({cash,bank,fund,loans:Object.freeze(loans),savings:Object.freeze(savings)}),entries:Object.freeze([])})
}
export function balances(project:Project){
  const o=project.opening,loans=new Map(Object.entries(o.loans)),savings=new Map(Object.entries(o.savings))
  let cash=o.cash,bank=o.bank,interest=0,expenses=0
  const rows=[] as {entry:Entry;receipt:number;payment:number;balance:number;bankReceipt:number;bankPayment:number;bankBalance:number}[]
  for(const entry of project.entries){
    let receipt=0,payment=0,bankReceipt=0,bankPayment=0
    if(sum(entry.lines.map(l=>l.debit))!==sum(entry.lines.map(l=>l.credit)))reject('UNBALANCED_ENTRY')
    for(const l of entry.lines){
      const movement=checked(l.debit-l.credit)
      switch(l.account){
        case 'cash': cash=checked(cash+movement);receipt=l.debit;payment=l.credit;break
        case 'bank': bank=checked(bank+movement);bankReceipt=l.debit;bankPayment=l.credit;break
        case 'loan': loans.set(l.party!,checked((loans.get(l.party!)??0)+movement));break
        case 'savings': savings.set(l.party!,checked((savings.get(l.party!)??0)-movement));break
        case 'interest': interest=checked(interest-movement);break
        case 'expense': expenses=checked(expenses+movement);break
        default: reject('UNSUPPORTED_ACCOUNT')
      }
    }
    if(cash<0||bank<0||[...loans.values(),...savings.values()].some(n=>n<0))reject('INSUFFICIENT_BALANCE')
    rows.push({entry,receipt,payment,balance:cash,bankReceipt,bankPayment,bankBalance:bank})
  }
  const loanTotal=sum(loans.values()),savingsTotal=sum(savings.values()),assets=sum([cash,bank,loanTotal]),surplus=checked(interest-expenses)
  if(assets!==sum([o.fund,savingsTotal,surplus]))reject('ACCOUNTING_EQUATION')
  const partyBalances=[...new Set([...loans.keys(),...savings.keys()])].sort().map(p=>({party:p,loan:loans.get(p)??0,savings:savings.get(p)??0}))
  return {cash,bank,loans:loanTotal,savings:savingsTotal,interest,expenses,assets,surplus,fund:o.fund,rows,partyBalances}
}
export function post(project:Project,input:Input):Project{
  if(project.closure)reject('PERIOD_CLOSED')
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
  const usesParty=['savings','principal','interest','loan'].includes(kind)
  if(usesParty?(!p||!party(project.profile,p)):p!==undefined)reject('INVALID_PARTY')
  const line=(account:Account,debit:number,credit:number,byParty=false):Line=>Object.freeze({account,debit,credit,...(byParty?{party:p}: {})})
  const lines:Line[] = kind==='savings'?[line('cash',a,0),line('savings',0,a,true)]:
    kind==='principal'?[line('cash',a,0),line('loan',0,a,true)]:
    kind==='interest'?[line('cash',a,0),line('interest',0,a)]:
    kind==='loan'?[line('loan',a,0,true),line('cash',0,a)]:
    kind==='deposit'?[line('bank',a,0),line('cash',0,a)]:[line('expense',a,0),line('cash',0,a)]
  const entry:Entry=Object.freeze({id:entryId,date:when,kind,amount:a,reference,...(usesParty?{party:p}:{}),...(input.meetingDate!==undefined?{meetingDate:input.meetingDate}:{}),...(input.ledgerFolio!==undefined?{ledgerFolio:input.ledgerFolio}:{}),...(source?{source}:{}),lines:Object.freeze(lines)})
  const next=Object.freeze({...project,entries:Object.freeze([...project.entries,entry])})
  reports(next);registerBook(next);return next
}

export type ReversalInput=Readonly<{id:string;date:string;originalId:string;reference:string;reason:string;verified:boolean}>
function validNote(value:string):boolean{return typeof value==='string'&&!!value.trim()&&value.length<=120&&!/[\u0000-\u001f\u007f]/.test(value)}
// Append an exact inverse; never delete or mutate the original posting.
export function reverse(project:Project,input:ReversalInput):Project{
  if(project.closure)reject('PERIOD_CLOSED')
  if(input.verified!==true)reject('REVIEW_REQUIRED')
  if(!id(input.id)||project.entries.some(e=>e.id===input.id))reject('DUPLICATE_OR_INVALID_ID')
  if(!date(input.date)||input.date<project.start||input.date>project.end||input.date<(project.entries.at(-1)?.date??project.start))reject('INVALID_DATE')
  if(!validNote(input.reference)||!validNote(input.reason))reject('INVALID_REVERSAL_EVIDENCE')
  const original=project.entries.find(e=>e.id===input.originalId)
  if(!original||original.reversalOf||project.entries.some(e=>e.reversalOf===original.id))return reject('INVALID_REVERSAL_TARGET')
  const lines=original.lines.map(l=>Object.freeze({...l,debit:l.credit,credit:l.debit}))
  const entry:Entry=Object.freeze({id:input.id,date:input.date,kind:original.kind,amount:original.amount,...(original.party!==undefined?{party:original.party}:{}),reference:input.reference,reversalOf:original.id,reason:input.reason,lines:Object.freeze(lines)})
  const next=Object.freeze({...project,entries:Object.freeze([...project.entries,entry])})
  reports(next);registerBook(next);return next
}
export type ClosingInput=Readonly<{date:string;cash:number;bank:number;evidence:string;verified:boolean;recordsReviewed:boolean;partiesReviewed:boolean}>
export function reconcile(project:Project,cash:number,bank:number){
  positive(cash,true);positive(bank,true)
  const b=balances(project),cashDifference=checked(cash-b.cash),bankDifference=checked(bank-b.bank)
  return Object.freeze({cashExpected:b.cash,bankExpected:b.bank,cashDifference,bankDifference,matched:cashDifference===0&&bankDifference===0})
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
export function reports(project:Project){
  const b=balances(project),o=project.opening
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
      if(x.entry.kind!=='deposit'){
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

export type RegisterRow=Readonly<{id:string;type:'opening'|'entry'|'closing';meetingDate:string;actualDate:string;particulars:string;ledgerFolio:string;reference:string;cash:number;bank:number;total:number;entry?:Entry}>
// Gross cash and bank movements, including both sides of internal transfers.
// Opening and balancing lines are not transactions or external flows.
export function registerBook(project:Project){
 const b=balances(project),o=project.opening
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

/** Apply a reviewed batch atomically, in source order; no partial journal mutation. */
export function postBatch(project:Project,inputs:readonly Input[],verified:boolean):Project{
 if(verified!==true)reject('BATCH_REVIEW_REQUIRED')
 if(!Array.isArray(inputs)||inputs.length<1||inputs.length>50)reject('BATCH_LIMIT')
 let next=project
 for(const input of inputs)next=post(next,input)
 return next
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
 const data=rows.map(row=>{if(row.length!==width)reject('CSV_COLUMN_MISMATCH');return row.map(render).join(',')}).join('\r\n')+'\r\n'
 if(data.length>8*1024*1024)reject('CSV_SIZE_LIMIT')
 return '\uFEFF'+data
}
