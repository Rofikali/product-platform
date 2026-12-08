import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { expectedLocalToolOrigin, isApprovedStaticNuxtPayload } from './static-payload'

async function choose(page: Page) {
  const buffer=Buffer.from(await page.evaluate(() => {
    const c=document.createElement('canvas'); c.width=300; c.height=100
    const ctx=c.getContext('2d')!
    for(const [i,color] of ['#ff0000','#00ff00','#0000ff'].entries()) { ctx.fillStyle=color;ctx.fillRect(i*100,0,100,100) }
    return c.toDataURL('image/png').split(',')[1]!
  }),'base64')
  await page.getByLabel('Choose a JPEG or PNG',{exact:true}).setInputFiles({name:'private-application-fixture.png',mimeType:'image/png',buffer})
  await expect(page.getByAltText('Local source image')).toBeVisible()
}

test('application photo crops without stretching, honors maximum JPEG bytes and preserves local privacy',async({page,context})=>{
  test.slow()
  const requests:string[]=[]
  context.on('request',req=>{
    if(!/^https?:/.test(req.url()))return
    const u=new URL(req.url())
    if(u.origin!==expectedLocalToolOrigin()||req.method()!=='GET'||req.postData()||u.pathname.startsWith('/api')||u.href.includes('private-application-fixture')||(u.search&&!isApprovedStaticNuxtPayload(u)))requests.push(req.url())
  })
  await page.goto('/application-photo',{waitUntil:'domcontentloaded'})
  await choose(page)
  await page.getByLabel('Width (pixels)').fill('100')
  await page.getByLabel('Height (pixels)').fill('100')
  await page.getByLabel('Maximum size (KB)').fill('20')
  const image=page.getByAltText('Prepared application photo')
  const generate=page.getByRole('button',{name:'Prepare photo locally'})
  const read=()=>image.evaluate(async(img:HTMLImageElement)=>{
    await img.decode()
    const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight
    const ctx=c.getContext('2d')!;ctx.drawImage(img,0,0)
    const blob=await (await fetch(img.src)).blob()
    return {width:c.width,height:c.height,rgba:Array.from(ctx.getImageData(50,50,1,1).data),size:blob.size,type:blob.type}
  })
  await generate.click();await expect(image).toBeVisible({timeout:35_000})
  const middle=await read()
  expect([middle.width,middle.height,middle.type]).toEqual([100,100,'image/jpeg'])
  expect(middle.size).toBeGreaterThan(0);expect(middle.size).toBeLessThanOrEqual(20000)
  expect(middle.rgba[1]).toBeGreaterThanOrEqual(245);expect(middle.rgba[0]).toBeLessThanOrEqual(10);expect(middle.rgba[2]).toBeLessThanOrEqual(10)
  await page.getByLabel('Horizontal position (%)').fill('100')
  await expect(image).toHaveCount(0)
  await generate.click();await expect(image).toBeVisible({timeout:35_000})
  const right=await read()
  expect(right.rgba[2]).toBeGreaterThanOrEqual(245);expect(right.rgba[0]).toBeLessThanOrEqual(10);expect(right.rgba[1]).toBeLessThanOrEqual(10)
  const download=page.waitForEvent('download')
  await page.getByRole('link',{name:'Download JPEG'}).click()
  expect((await download).suggestedFilename()).toBe('imgengine-application-photo.jpg')
  expect((await new AxeBuilder({page}).include('.local-editor-workspace-card').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations).toEqual([])
  await page.getByLabel('Maximum size (KB)').fill('0')
  await expect(image).toHaveCount(0);await expect(generate).toBeDisabled()
  expect(requests).toEqual([])
})

test('application photo cancellation terminates worker and remove releases local source',async({page})=>{
  await page.addInitScript(()=>{
    const urls=new Set<string>(),create=URL.createObjectURL.bind(URL),revoke=URL.revokeObjectURL.bind(URL)
    URL.createObjectURL=value=>{const url=create(value);urls.add(url);return url}
    URL.revokeObjectURL=url=>{urls.delete(url);revoke(url)}
    let active=0
    window.Worker=class {onmessage=null;onerror=null;onmessageerror=null;constructor(){active++}postMessage(){}terminate(){active--}} as unknown as typeof Worker
    Object.defineProperty(window,'applicationResources',{get:()=>[urls.size,active]})
  })
  await page.goto('/application-photo',{waitUntil:'domcontentloaded'})
  await choose(page)
  const resources=()=>page.evaluate(()=>(window as unknown as {applicationResources:number[]}).applicationResources)
  await page.getByRole('button',{name:'Prepare photo locally'}).click()
  await expect.poll(resources).toEqual([1,1])
  await page.getByRole('button',{name:'Cancel'}).click()
  await expect.poll(resources).toEqual([1,0])
  await expect(page.getByAltText('Prepared application photo')).toHaveCount(0)
  await page.getByRole('button',{name:'Remove image'}).click()
  await expect.poll(resources).toEqual([0,0])
  await expect(page.getByLabel('Choose a JPEG or PNG',{exact:true})).toBeFocused()
})
