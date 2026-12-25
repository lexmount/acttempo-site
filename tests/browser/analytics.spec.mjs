import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';

const config=JSON.parse(readFileSync('web/lib/analytics-config.json','utf8'));
const origin=`https://${config.hostname}`;

async function stays(read,expected) {
  for (let i=0;i<10;i++) {
    expect(await read()).toEqual(expected);
    await new Promise(resolve=>setTimeout(resolve,50));
  }
}

// Open the production address with a stand-in tracker, so tests never add visits to the real account.
async function preview(page,baseURL,{language,blocked=false}) {
  await page.addInitScript(lang=>localStorage.setItem('livestage-language',lang),language);
  const events=[];
  const local=new URL(baseURL).origin!==origin;
  await page.context().route('https://**/*',async route=>{
    const request=route.request(), url=new URL(request.url());
    if (url.origin===origin) {
      if (!local) return route.fallback();
      const response=await route.fetch({url:`${baseURL}${url.pathname}${url.search}`});
      return route.fulfill({response});
    }
    if (url.href==='https://cloud.umami.is/script.js') {
      if (blocked) return route.abort();
      return route.fulfill({contentType:'application/javascript',body:`
        const {websiteId,autoTrack}=document.currentScript.dataset;
        window.umami={track:build=>fetch('https://gateway.umami.is/api/send',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'event',payload:build({website:websiteId})})})};
        if(autoTrack!=='false')window.umami.track(defaults=>({...defaults,url:location.pathname}));`});
    }
    if (url.hostname==='gateway.umami.is') {
      if (request.method()==='POST') events.push(request.postDataJSON().payload);
      return route.fulfill({json:{},headers:{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'content-type'}});
    }
    if (request.isNavigationRequest()) return route.fulfill({contentType:'text/html',body:'<title>Report</title>'});
    return route.abort();
  });
  return events;
}

async function openAndClose(page,link) {
  const popup=page.waitForEvent('popup');
  await link.click();
  await (await popup).close();
}

test('Visits and report clicks are counted once, and controls add nothing',async({page,baseURL},info)=>{
  const {language}=info.project.metadata, phone=info.project.name.startsWith('phone');
  const events=await preview(page,baseURL,{language});
  const views=()=>events.filter(event=>!event.name);
  const clicks=()=>events.filter(event=>event.name==='report_click');
  await page.goto(origin+'/');
  await expect.poll(()=>views().length).toBe(1);
  // Both languages count as the same page.
  expect(views()[0]).toMatchObject({website:config.websiteId,url:'/',title:'LiveStage'});
  expect(config.websiteId).toMatch(/^[0-9a-f-]{36}$/);

  await openAndClose(page,page.locator('.article-card[data-report="freefall-vs-skydive"] h3 a'));
  await expect.poll(()=>clicks().map(event=>event.data.report_id)).toEqual(['freefall-vs-skydive']);
  expect(clicks().every(event=>event.data.report)).toBe(true);

  await page.locator('.show-times input').check();
  await page.locator('.chart-switch button').last().click();
  if (phone) await page.locator('.mobile-menu').click();
  await page.locator('.language-control button[aria-pressed=false]').click();
  await stays(()=>views().length,1);

  await page.locator('.nav-track a[href*="track=browser"]').click();
  await expect.poll(()=>views().map(event=>event.url)).toEqual(['/','/?track=browser']);
  await stays(()=>events.length,3);
});

test('Opening a benchmark report counts the click',async({page,baseURL},info)=>{
  const {language}=info.project.metadata;
  const events=await preview(page,baseURL,{language});
  await page.goto(origin+'/');
  await expect.poll(()=>events.length).toBe(1);
  // The card may sit on a later page of the list.
  const card=page.locator('.article-card[data-report="osworld-v21"] h3 a');
  while (!await card.count()) await page.locator('.report-pagination button').last().click();
  const popup=page.waitForEvent('popup');
  await card.click();
  await expect(await popup).toHaveURL(new RegExp(`/studies/osworld-v21/${language}/`));
  await expect.poll(()=>events.filter(event=>event.name==='report_click').map(event=>event.data.report_id)).toEqual(['osworld-v21']);
});

test('A blocked tracker does not get in the way of the results',async({page,baseURL},info)=>{
  const events=await preview(page,baseURL,{language:info.project.metadata.language,blocked:true});
  await page.goto(origin+'/?benchmark=osworld');
  await expect(page.locator('#results')).toContainText('10.7%');
  await page.goto(origin+'/');
  await openAndClose(page,page.locator('.article-card[data-report="freefall-vs-skydive"] h3 a'));
  await stays(()=>events.length,0);
});

test('Preview addresses never load the tracker',async({page,baseURL})=>{
  test.skip(new URL(baseURL).hostname===config.hostname,'This check needs a preview address.');
  const requests=[];
  page.on('request',request=>{if(/umami\.is/.test(request.url()))requests.push(request.url());});
  await page.goto('/');
  await expect(page.locator('.article-card[data-report="freefall-vs-skydive"] h3 a')).toBeVisible();
  await stays(()=>requests,[]);
});
