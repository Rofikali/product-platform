import { expect,test,type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { PDFDocument,PDFDict,PDFName,PDFNumber,PDFRawStream } from 'pdf-lib'
import { readFile } from 'node:fs/promises'
import { expectedLocalToolOrigin,isApprovedStaticNuxtPayload } from './static-payload'

async function files(page:Page){
  const images=await page.evaluate(()=>{
    return [100,150].map((width,i)=>{
      const c=document.createElement('canvas');c.width=width;c.height=100
      const ctx=c.getContext('2d')!;ctx.fillStyle=i?'#00ff00':'#ff0000';ctx.fillRect(0,0,width,100)
      return c.toDataURL('image/png').split(',')[1]!
    })
  })
  await page.getByLabel('Choose JPEG or PNG images',{exact:true}).setInputFiles(images.map((data,i)=>({name:'private-pdf-'+i+'.png',mimeType:'image/png',buffer:Buffer.from(data,'base64')})))
}
test('creates ordered A4 or Letter pages with local JPEG content and privacy',async({page,context})=>{
  test.slow()
  const requests:string[]=[]
  context.on('request',req=>{
    if(!/^https?:/.test(req.url()))return
    const u=new URL(req.url())
    if(u.origin!==expectedLocalToolOrigin()||req.method()!=='GET'||req.postData()||u.pathname.startsWith('/api')||u.href.includes('private-pdf-')||(u.search&&!isApprovedStaticNuxtPayload(u)))requests.push(req.url())
  })
  await page.goto('/image-to-pdf',{waitUntil:'domcontentloaded'})
  await files(page)
  await page.getByRole('button',{name:'Move page 2 up'}).click()
  await expect(page.getByRole('list',{name:'PDF page order'}).locator('li').first()).toContainText('private-pdf-1.png')
  await page.getByRole('combobox',{name:'Paper',exact:true}).selectOption('letter')
  await page.getByRole('combobox',{name:'Orientation',exact:true}).selectOption('landscape')
  await page.getByLabel('Margin (points)').fill('36')
  await page.getByRole('button',{name:'Create PDF locally'}).click()
  const link=page.getByRole('link',{name:'Download PDF'})
  await expect(link).toBeVisible({timeout:65_000})
  const pending=page.waitForEvent('download');await link.click()
  const download=await pending
  expect(download.suggestedFilename()).toBe('imgengine-images.pdf')
  const path=await download.path();if(!path)throw Error('PDF download unavailable')
  const bytes=await readFile(path)
  const doc=await PDFDocument.load(bytes,{updateMetadata:false})
  expect(doc.getPageCount()).toBe(2)
  expect(bytes.includes(Buffer.from('private-pdf-'))).toBe(false)
  const widths=doc.getPages().map(p=>{
    expect(p.getSize()).toEqual({width:792,height:612})
    const xobjects=p.node.Resources()?.lookup(PDFName.of('XObject'),PDFDict)
    if(!xobjects)throw Error('Missing page image')
    const entries=xobjects.entries();expect(entries).toHaveLength(1)
    const stream=doc.context.lookup(entries[0]![1])
    if (!(stream instanceof PDFRawStream)) throw Error('Expected a raw JPEG image stream')
    expect(stream.dict.lookup(PDFName.of('Filter'),PDFName).asString()).toBe('/DCTDecode')
    return stream.dict.lookup(PDFName.of('Width'),PDFNumber).asNumber()
  })
  expect(widths).toEqual([150,100])
  expect((await new AxeBuilder({page}).include('.local-editor-workspace-card').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations).toEqual([])
  await page.getByLabel('Margin (points)').fill('73')
  await expect(link).toHaveCount(0)
  await expect(page.getByRole('button',{name:'Create PDF locally'})).toBeDisabled()
  expect(requests).toEqual([])
})
test('cancellation terminates the PDF worker, invalid selection cannot publish output',async({page})=>{
  await page.addInitScript(()=>{
    let workers=0
    window.Worker=class{onmessage=null;onerror=null;onmessageerror=null;constructor(){workers++}postMessage(){}terminate(){workers--}} as unknown as typeof Worker
    Object.defineProperty(window,'pdfWorkers',{get:()=>workers})
  })
  await page.goto('/image-to-pdf',{waitUntil:'domcontentloaded'})
  await files(page)
  await page.getByRole('button',{name:'Create PDF locally'}).click()
  const workers=()=>page.evaluate(()=>(window as unknown as {pdfWorkers:number}).pdfWorkers)
  await expect.poll(workers).toBe(1)
  await page.getByRole('button',{name:'Cancel'}).click()
  await expect.poll(workers).toBe(0)
  await expect(page.getByRole('link',{name:'Download PDF'})).toHaveCount(0)
  await page.getByRole('button',{name:'Clear images'}).click()
  await expect(page.getByLabel('Choose JPEG or PNG images',{exact:true})).toBeFocused()
  await page.getByLabel('Choose JPEG or PNG images',{exact:true}).setInputFiles(Array.from({length:9},(_,i)=>({name:i+'.png',mimeType:'image/png',buffer:Buffer.from('x')})))
  await expect(page.getByRole('button',{name:'Create PDF locally'})).toBeDisabled()
})
