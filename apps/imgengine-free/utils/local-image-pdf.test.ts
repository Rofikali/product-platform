import { expect,it,vi } from 'vitest'
import { parseImagePdf,pdfPage,pdfFit,validatePdfInputs,validImagePdfResult } from './local-image-pdf'
import { createImagePdfWorker } from './local-image-pdf-worker'
const spec=parseImagePdf('letter','landscape','36')
it('calculates centered physical pages in points, without stretching',()=>{
  expect(pdfPage(spec)).toEqual({width:792,height:612})
  expect(pdfFit(200,100,spec)).toEqual({x:36,y:126,width:720,height:360})
  expect(pdfPage(parseImagePdf('a4','portrait','0'))).toEqual({width:595.28,height:841.89})
  for(const args of [['bad','portrait','0'],['a4','bad','0'],['a4','portrait','73'],['a4','portrait','1.5']]) expect(()=>parseImagePdf(args[0]!,args[1]!,args[2]!)).toThrow()
  expect(()=>pdfFit(8192,8192,spec)).toThrow()
})
it('enforces image count, individual and aggregate bytes',()=>{
  const small=new Blob(['x']),large=new Blob([new Uint8Array(4*1024*1024)])
  validatePdfInputs([small]);validatePdfInputs(Array(4).fill(large))
  for(const files of [[],Array(9).fill(small),Array(5).fill(large),[new Blob()],[new Blob([new Uint8Array(4*1024*1024+1)])]]) expect(()=>validatePdfInputs(files)).toThrow()
})
it('rejects wrong type, page count and output size',()=>{
  const blob=new Blob(['%PDF-1.7'],{type:'application/pdf'})
  expect(validImagePdfResult({blob,pages:2},2)).toBe(true)
  expect(validImagePdfResult({blob,pages:1},2)).toBe(false)
  expect(validImagePdfResult({blob:new Blob(['%PDF-1.7']),pages:2},2)).toBe(false)
})
it('terminates once and ignores stale worker callbacks',async()=>{
  const worker={onmessage:null as ((event:MessageEvent)=>void)|null,onerror:null,onmessageerror:null,postMessage:vi.fn(),terminate:vi.fn()}
  const owner=createImagePdfWorker(()=>worker as unknown as Worker)
  const first=owner.render([new Blob(['x'])],spec),rejected=expect(first).rejects.toThrow(),stale=worker.onmessage!
  owner.cancel();await rejected
  const second=owner.render([new Blob(['y'])],spec)
  stale({data:{blob:new Blob(['%PDF-1.7'],{type:'application/pdf'}),pages:1}} as MessageEvent)
  expect(owner.busy).toBe(true)
  worker.onmessage!({data:{blob:new Blob(['%PDF-1.7'],{type:'application/pdf'}),pages:1}} as MessageEvent)
  await expect(second).resolves.toMatchObject({pages:1})
  expect(owner.busy).toBe(false);expect(worker.terminate).toHaveBeenCalledTimes(2)
})
