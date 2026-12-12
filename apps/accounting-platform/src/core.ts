// Browser-independent, immutable, integer-paise journal. Training policies only.
import type { ProfileId } from './config.ts'
export type Kind='savings'|'principal'|'interest'|'loan'|'deposit'|'expense'
export type Account='cash'|'bank'|'loan'|'savings'|'interest'|'expense'|'fund'
export type Line=Readonly<{account:Account;debit:number;credit:number;party?:string}>
export type Input=Readonly<{id:string;date:string;kind:Kind;amount:number;party?:string;reference:string;verified:boolean}>
export type Entry=Readonly<{id:string;date:string;kind:Kind;amount:number;party?:string;reference:string;lines:readonly Line[]}>
export type Opening=Readonly<{cash:number;bank:number;loans:Readonly<Record<string,number>>;savings:Readonly<Record<string,number>>;fund:number}>
export type Project=Readonly<{profile:ProfileId;organisationId:string;start:string;end:string;opening:Opening;entries:readonly Entry[]}>
export const kinds:readonly Kind[]=Object.freeze(['savings','principal','interest','loan','deposit','expense'])
const max=1_000_000_000_000
function reject(reason:string):never{throw new Error(reason)}
function checked(n:number):number{if(!Number.isSafeInteger(n)||Math.abs(n)>max)reject('MONEY_LIMIT');return n}
function positive(n:number,zero=false):number{checked(n);if(n<0||(!zero&&n===0))reject('INVALID_AMOUNT');return n}
function date(s:string):boolean{return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s}
function id(s:string):boolean{return typeof s==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(s)}
function party(profile:ProfileId,s:string):boolean{return id(s)&&(profile==='SHG'?/^M[0-9]+$/:/^SHG[0-9]+$/).test(s)}
export function parseRupees(text:string):number{
  const s=text.replace(/[০-৯]/g,c=>String('০১২৩৪৫৬৭৮৯'.indexOf(c))).trim()
  if(!/^\d{1,10}(?:\.\d{1,2})?$/.test(s))reject('INVALID_AMOUNT')
  const [a,b='']=s.split('.');return positive(Number(a)*100+Number(b.padEnd(2,'0')))
}
const sum=(v:Iterable<number>)=>{let n=0;for(const a of v)n=checked(n+a);return n}
export function createProject(profile:ProfileId,organisationId:string,start:string,end:string,opening:Opening):Project{
  if(!['SHG','VO'].includes(profile)||!id(organisationId)||!date(start)||!date(end)||start>end)reject('INVALID_PROJECT')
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
  return {cash,bank,loans:loanTotal,savings:savingsTotal,interest,expenses,assets,surplus,fund:o.fund,rows}
}
export function post(project:Project,input:Input):Project{
  const {id:entryId,date:when,kind,amount:a,party:p,reference,verified}=input
  if(verified!==true)reject('REVIEW_REQUIRED')
  if(!id(entryId)||project.entries.some(e=>e.id===entryId))reject('DUPLICATE_OR_INVALID_ID')
  if(!date(when)||when<project.start||when>project.end||when<(project.entries.at(-1)?.date??project.start))reject('INVALID_DATE')
  if(!kinds.includes(kind)||typeof reference!=='string'||!reference.trim()||reference.length>120||/[\u0000-\u001f\u007f]/.test(reference))reject('INVALID_TRANSACTION')
  positive(a)
  const usesParty=['savings','principal','interest','loan'].includes(kind)
  if(usesParty?(!p||!party(project.profile,p)):p!==undefined)reject('INVALID_PARTY')
  const line=(account:Account,debit:number,credit:number,byParty=false):Line=>Object.freeze({account,debit,credit,...(byParty?{party:p}: {})})
  const lines:Line[] = kind==='savings'?[line('cash',a,0),line('savings',0,a,true)]:
    kind==='principal'?[line('cash',a,0),line('loan',0,a,true)]:
    kind==='interest'?[line('cash',a,0),line('interest',0,a)]:
    kind==='loan'?[line('loan',a,0,true),line('cash',0,a)]:
    kind==='deposit'?[line('bank',a,0),line('cash',0,a)]:[line('expense',a,0),line('cash',0,a)]
  const entry:Entry=Object.freeze({id:entryId,date:when,kind,amount:a,reference,...(usesParty?{party:p}:{}),lines:Object.freeze(lines)})
  const next=Object.freeze({...project,entries:Object.freeze([...project.entries,entry])})
  balances(next);return next
}
