import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8'));
function verify(f) {
  const {opening:o,expected:e}=f;
  assert.equal(f.unit,'paise'); assert.equal(f.currency,'INR');
  const loans=new Map(Object.entries(o.loans)), savings=new Map(Object.entries(o.savings)), ids=new Set();
  const sum=m=>[...m.values()].reduce((a,b)=>a+b,0);
  let cash=o.cash,bank=o.bank,interest=0,expenses=0,cashReceipts=0,cashPayments=0,previous='';
  assert.equal(cash+bank+sum(loans),o.fund+sum(savings));
  const monthlyCash=[];
  let index=0;
  for(let i=0;i<12;i++){
    const month=`${i<9?2025:2026}-${String((i+3)%12+1).padStart(2,'0')}`;
    while(index<f.transactions.length && f.transactions[index].date.slice(0,7)===month){
      const t=f.transactions[index++], a=t.amount, p=t.party;
      assert.ok(!ids.has(t.id));ids.add(t.id);
      assert.ok(t.date>=previous && t.date>=f.period.start && t.date<=f.period.end);
      previous=t.date;
      assert.ok(Number.isSafeInteger(a)&&a>0);
      if(['savings','principal','interest','loan'].includes(t.kind))assert.match(p,f.kind==='SHG'?/^M\d{2}$/:/^SHG\d{2}$/);
      switch(t.kind){
        case 'savings': savings.set(p,(savings.get(p)??0)+a); cash+=a;cashReceipts+=a;break;
        case 'principal': assert.ok((loans.get(p)??0)>=a,'principal exceeds individual receivable');loans.set(p,loans.get(p)-a);cash+=a;cashReceipts+=a;break;
        case 'interest':interest+=a;cash+=a;cashReceipts+=a;break;
        case 'loan':loans.set(p,(loans.get(p)??0)+a);cash-=a;cashPayments+=a;break;
        case 'deposit':cash-=a;bank+=a;cashPayments+=a;break;
        case 'expense':expenses+=a;cash-=a;cashPayments+=a;break;
        default:assert.fail('unknown transaction kind');
      }
      assert.ok(cash>=0&&bank>=0);
      assert.equal(cash+bank+sum(loans),o.fund+sum(savings)+interest-expenses);
    }
    monthlyCash.push(cash);
  }
  assert.equal(index,f.transactions.length);
  assert.deepEqual({cash,bank,loans:sum(loans),savings:sum(savings),interest,expenses,fund:o.fund,assets:cash+bank+sum(loans),cashReceipts,cashPayments,monthlyCash},e);
  assert.equal(cash,o.cash+cashReceipts-cashPayments);
}
for(const filename of ['shg-fy-2025-26.json','vo-fy-2025-26.json'])test(filename,()=>verify(read(filename)));
test('invalid principal and duplicate ID rejected',()=>{
  const f=read('shg-fy-2025-26.json');
  f.transactions.find(t=>t.kind==='principal').amount=100001;
  assert.throws(()=>verify(f),/principal exceeds/);
  const g=read('vo-fy-2025-26.json');g.transactions[1].id=g.transactions[0].id;
  assert.throws(()=>verify(g));
});
test('cash book field IDs and sides',()=>{
  const f=read('shg-cash-book-fields.json'), ids=new Set(f.fields.map(x=>x.id));
  assert.equal(ids.size,f.fields.length);assert.deepEqual(f.profiles,['SHG']);
  for(const side of f.sides){const columns=f.columns[side];assert.equal(columns.length,7);assert.ok(columns.every(x=>ids.has(x)));assert.equal(new Set(columns).size,7);assert.ok(columns.includes('cash')&&columns.includes('bank')&&columns.includes('total'));assert.ok(columns.includes(side==='receipt'?'receiptRef':'voucherRef'));}
  assert.equal(f.fields.find(x=>x.id==='total').ruleId,'cashPlusBank');
  assert.equal(f.voStatus,'layout-unverified-do-not-reuse-as-official');
});
