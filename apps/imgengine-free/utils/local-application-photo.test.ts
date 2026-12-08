import { expect, it, vi } from 'vitest'
import { applicationCrop, parseApplicationPhoto } from './local-application-photo'
import { createApplicationPhotoWorker } from './local-application-photo-worker'

const spec = parseApplicationPhoto('200','300','50','50','50','100')
it('uses exact user dimensions and decimal bytes without a named official preset', () => {
  expect(spec).toEqual({width:200,height:300,maxBytes:50000,x:50,y:50,zoom:100})
  for (const args of [['0','300','50','50','50','100'],['200','300','0','50','50','100'],['200','300','50','101','50','100'],['200','300','50','50','50','401']]) {
    expect(() => parseApplicationPhoto(args[0]!,args[1]!,args[2]!,args[3]!,args[4]!,args[5]!)).toThrow()
  }
})
it('preserves crop aspect and clamps travel to the stored raster', () => {
  expect(applicationCrop(600,300,spec)).toEqual({x:200,y:0,width:200,height:300})
  expect(applicationCrop(600,300,{...spec,x:100,y:100,zoom:200})).toEqual({x:500,y:150,width:100,height:150})
  expect(() => applicationCrop(8192,8192,spec)).toThrow()
  expect(() => applicationCrop(100,100,{...spec,maxBytes:999})).toThrow()
})
it('cancels dedicated workers and rejects over-target results', async () => {
  const worker = { onmessage:null as ((event:MessageEvent)=>void)|null, onerror:null, onmessageerror:null, postMessage:vi.fn(), terminate:vi.fn() }
  const owner = createApplicationPhotoWorker(() => worker as unknown as Worker)
  const input = new Blob(['fixture'])
  const first = owner.render(input,spec)
  const rejection = expect(first).rejects.toThrow()
  const stale = worker.onmessage!
  owner.cancel()
  await rejection
  expect(worker.terminate).toHaveBeenCalledTimes(1)
  stale({data:{blob:new Blob(['x'],{type:'image/jpeg'}),width:200,height:300,quality:95}} as MessageEvent)
  const next = owner.render(input,spec)
  const rejected = expect(next).rejects.toThrow()
  worker.onmessage!({data:{blob:new Blob([new Uint8Array(50001)],{type:'image/jpeg'}),width:200,height:300,quality:95}} as MessageEvent)
  await rejected
  expect(worker.terminate).toHaveBeenCalledTimes(2)
  expect(owner.busy).toBe(false)
})
