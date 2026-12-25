import {createHash} from 'node:crypto';
import {counts, scores, recordings, cases} from "../publication-v1.mjs";
import metadata from "../../reports/metadata.json" with {type:"json"};
import { test, expect } from '@playwright/test';

test.beforeEach(async ({page},info)=>{
  await page.addInitScript(lang=>localStorage.setItem('livestage-language',lang),info.project.metadata.language);
  // The same tests run on the public site after a release. Keep them out of the visitor counts.
  await page.context().route(/^https:\/\/(?:cloud|gateway)\.umami\.is\//,route=>route.abort());
});

test('Open every study in the selected language', async ({page}, info)=>{
  test.setTimeout(60_000);
  const {language} = info.project.metadata;
  const response = await page.request.get('/results/reports.json');
  expect(response.ok()).toBeTruthy();
  const articles = (await response.json()).length;
  expect(articles).toBeGreaterThan(0);
  const errors = [];
  page.context().on('weberror',e=>errors.push(e.error().message));
  page.context().on('response',r=>{if(r.status()>=400)errors.push(r.url())});

  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang',language);
  const seen = new Set();
  const zh = language==='zh';
  const cards = page.locator('#reports .article-card');
  // The full comparison is an ordinary card in the grid, first in line.
  await expect(cards.first()).toHaveAttribute('data-report','freefall-vs-skydive');
  await expect(cards.first().locator('h3 a')).toHaveAttribute('href',zh?'https://yours.lexmount.cn/artifact-site/s/akkNHIVdQZv_':'https://yours.page/s/XEw5CvmHiuOE');
  const next = page.locator('.report-pagination').getByRole('button',{name:zh?'下一页':'Next'});
  const listed = [];
  for (;;) {
    const shown = await cards.evaluateAll(items=>items.map(item=>({source:item.dataset.report,width:Math.round(item.getBoundingClientRect().width),
      title:item.querySelector('h3 a').textContent,url:item.querySelector('h3 a').getAttribute('href'),lang:item.querySelector('h3 a').hreflang,
      summary:item.querySelector('p').textContent,tags:item.querySelectorAll('.article-tags a').length})));
    // Every card on a page has the same width, so none of them turns into a banner.
    expect(Math.max(...shown.map(card=>card.width))-Math.min(...shown.map(card=>card.width))).toBeLessThanOrEqual(1);
    for (const card of shown) {
      expect(card.tags).toBeGreaterThan(0);
      listed.push(card);
      if (card.source==='freefall-vs-skydive') continue;
      const opened = page.waitForEvent('popup');
      await page.locator(`.article-card[data-report="${card.source}"] h3 a`).click();
      await checkStudy(await opened,card.source);
    }
    if (!await next.count() || await next.isDisabled()) break;
    await next.click();
    await expect(cards.first()).not.toHaveAttribute('data-report',shown[0].source);
  }
  expect(listed).toHaveLength(articles+1);
  expect(new Set(listed.map(card=>card.title)).size).toBe(articles+1);
  const finding = source=>listed.find(card=>card.source===source).summary;
  expect(finding('mac-desktop')).toMatch(/217.*162.*26/);
  expect(finding('game-bench')).toMatch(/50.*36.*3.*14/);
  expect(finding('osworld-v21')).toMatch(/10\.7.*1\.2/);
  expect(finding('fdb-acoustic')).toMatch(zh?/400.*248/:/248.*400/);

  async function checkStudy(page,source) {
    seen.add(source);
    const {url,lang} = listed.find(card=>card.source===source);
    // The site language picks the edition, so no card offers the other one.
    expect(lang).toBe(language);
    expect(url).toBe(`/studies/${source}/${language}/index.html`);
    await expect(page).toHaveURL(new RegExp(`/studies/${source}/${language}/(?:index(?:\\.html)?)?$`));
    await expect(page.locator('html')).toHaveAttribute('lang',language);
    await expect(page.locator('body')).toContainText('Skydive');
    await expect(page).toHaveTitle(language==='zh' ? /^概览 · / : /^Overview · /);
    if (source === 'game-bench') {
      await expect(page.locator('body')).toContainText('36/50 (72.0%)');
      await expect(page.locator('body')).toContainText('73.4/100');
      for (const score of ['3/50 (6.0%)','11.2/100','14/50 (28.0%)','37.2/100']) await expect(page.locator('body')).toContainText(score);
    } else await expect(page.locator('body')).toContainText('Freefall');
    await page.locator('a[href="tasks.html"]').first().click();
    await expect(page.locator('tbody tr').first()).toBeAttached();
    // Every report page leads back to the home page in the same language.
    await page.locator('.shell-brand').click();
    await expect(page.locator('#reports .article-card').first()).toBeVisible();
    expect(new URL(page.url()).pathname).toBe(language==='zh'?'/zh':'/');
    await page.close();
  }
  expect(seen.size).toBe(articles);
  await expect(page.locator('.overview h1')).toHaveText('LiveStage');
  await expect(page.locator('.overview-hero')).not.toContainText('by Lexmount');
  await expect(page.locator('.overview-hero strong')).toHaveText(language === 'zh' ? '智能体操作电脑时，还听得进你说的话吗？' : 'Can an agent work and listen at the same time?');
  await expect(page.locator('.overview-star')).toHaveAttribute('href', 'https://github.com/lexmount/livestage');
  for(const {id,metrics,decimals,expected} of cases){
    await page.goto('/?benchmark='+id);
    const exportLink=page.locator('.download-link');
    const {benchmarks}=await (await page.request.get(await exportLink.getAttribute('href'))).json();
    expect(benchmarks).toHaveLength(1);
    const [benchmark]=benchmarks;
    expect(benchmark.id).toBe(id);
    expect(benchmark.providers).toHaveLength(expected.length);
    const diagnostic=id==='full-duplex-audio';
    for(const [index,product] of ['skydive','freefall','glide'].slice(0,expected.length).entries()){
      const provider=benchmark.providers.find(item=>item.id===product);
      const row=page.locator(`tr[data-provider="${product}"]`);
      expect(provider.passed).toBe(diagnostic?null:expected[index][0][0]);
      for(const [column,metric] of metrics.entries()){
        const [count,total]=expected[index][column];
        const cell=row.locator(`td[data-column="metric:${metric}"]`);
        expect(provider.counts[metric]).toEqual({count,total});
        expect(provider.scores[metric]).toBeCloseTo(100*count/total,8);
        await expect(cell).toContainText((100*count/total).toFixed(decimals)+'%');
        await expect(cell).toHaveAttribute('title',new RegExp(`^${count} / ${total}(?: ·|$)`));
      }
    }
    if (id === 'full-duplex-audio') {
      expect(await page.locator('main').innerText()).not.toContain('Glide');
    }
    if(diagnostic)await expect(page.locator('#results .best-value, #results [data-column="passed"]')).toHaveCount(0);
    const selected=page.locator('.benchmark-navigation [aria-current="page"]');
    await expect(selected).toHaveText(await page.locator('.benchmark-heading h1').innerText());
    if (id === 'cekura' || id === 'full-duplex-audio') {
      const link = page.locator('.benchmark-links a[download][href="/recordings.csv"]');
      await expect(link).toBeVisible();
      const file = await page.request.get(await link.getAttribute('href'));
      expect(file.ok()).toBe(true);
      const [header,...rows] = (await file.text()).trim().split(/\r?\n/);
      expect(header).toContain('skydive_app_audio,freefall_audio_packets');
      expect(rows.filter(row => row.startsWith('Cekura public '))).toHaveLength(recordings.cekura);
      expect(rows.filter(row => row.startsWith('Full-Duplex-Bench,'))).toHaveLength(recordings.fullDuplex);
      expect(new Set(rows.map(row => row.split(',')[1])).size).toBe(recordings.cekura+recordings.fullDuplex);
    }
    for(const product of ['Skydive','Freefall'])await expect(page.locator('body')).toContainText(product);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
  }
  expect(errors).toEqual([]);
});

test('Inspect a task, statistics, charts and exported results',async({page})=>{
  await page.goto('/');
  await page.locator('.score-row [data-sample]').first().click();
  await expect(page.locator('dialog[open]')).toContainText('ascending-numbers');
  await page.keyboard.press('Escape');
  await page.locator('.score-row a[href*="benchmark=miniwob"]').click();
  await page.locator('.stats-open').first().click();
  await expect(page.locator('dialog[open] dd[data-count]')).toHaveText(String(counts[0][0][0][1]));
  await page.keyboard.press('Escape');
  await expect(page.locator('#charts')).toBeVisible();
  await page.locator('.method-open').first().click();
  const history=page.locator('dialog[open] .method-history > ul > li');
  await expect(history).toHaveCount(counts.length);
  for(const id of [...Object.keys(scores),'game-bench']){
    await expect(history.locator('a[href*="benchmark='+id+'&"]')).toHaveCount(1);
  }
  await page.keyboard.press('Escape');
  const bars=page.locator(".chart-switch button").last();
  await bars.click();
  await expect(bars).toHaveAttribute("aria-pressed","true");
  await page.locator('.benchmark-links a[href="#reports"]').click();
  await expect(page).toHaveURL(/#reports$/);
  await page.goBack();
  await expect(page).not.toHaveURL(/#reports$/);
  await expect(bars).toHaveAttribute("aria-pressed","true");
  const sort=page.locator('th[data-column="metric:typed"] button').first();
  await sort.click();
  await expect(page.locator('th[data-column="metric:typed"]').first()).toHaveAttribute('aria-sort',/ascending|descending/);
});

test('An update can be loaded with session storage disabled',async({page},info)=>{
  await page.addInitScript(()=>Object.defineProperty(window,'sessionStorage',{get(){throw new Error('blocked')}}));
  const releasePath='**/release.json?*';
  const current=await (await page.request.get('/release.json')).json();
  const next=current.release.startsWith('f')?'a'.repeat(64):'f'.repeat(64);
  await page.route(releasePath,route=>route.fulfill({json:{release:next}}));
  await page.goto('/');
  const button=page.getByRole('button',{name:info.project.metadata.language==='zh'?'刷新查看最新结果':'Refresh to see updated results'});
  await expect(button).toBeVisible();
  await page.unroute(releasePath);
  const [checked]=await Promise.all([
    page.waitForResponse(releasePath),page.waitForEvent('load'),button.click()
  ]);
  expect((await checked.json()).release).toBe(current.release);
  await expect(page.locator('.article-card').first()).toBeVisible();
  await expect(button).toBeHidden();
  await page.locator('.score-row a[href*="benchmark=miniwob"]').click();
  await expect(page.locator('body')).toContainText(scores.miniwob);
});

test('Back and Forward restore the selected benchmark and track',async({page},info)=>{
  await page.goto('/?benchmark=miniwob');
  await expect(page.locator('body')).toContainText(scores.miniwob);
  if(info.project.name.startsWith('phone')) await page.locator('.mobile-menu').click();
  const link=page.locator('.nav-track a[href*="track="]').last();
  const target=new URL(await link.getAttribute('href'),page.url());
  await link.click();
  const active=page.locator('.nav-track a[aria-current="page"]');
  await expect(active).toHaveAttribute('href',target.search);
  await page.goBack();
  await expect(page).toHaveURL(/benchmark=miniwob/);
  await expect(page.locator('body')).toContainText(scores.miniwob);
  await page.goForward();
  await expect(active).toHaveAttribute('href',target.search);
});

// Run against the receipt-bound release checkout, before and after Pages deployment.
if(process.env.VERIFY_YOURS || process.env.SITE_ORIGIN){
  test('Published reports open in their selected language',async({page},info)=>{
    test.setTimeout(150_000);
    const {language}=info.project.metadata;
    const studies=await (await page.request.get('/results/reports.json')).json();
    for(const {report} of studies){
      const url=metadata.reports[report.id].urls[language];
      if (url.startsWith('/studies/')) {
        const response = await page.goto(url);
        expect(response.ok()).toBeTruthy();
        await expect(page.locator('html')).toHaveAttribute('lang', language);
        for (const {name} of report.benchmarks[0].providers) await expect(page.locator('body')).toContainText(name);
        const evidence = await page.request.get(new URL('paired.json', page.url()).href);
        expect(evidence.ok()).toBeTruthy();
        expect(createHash('sha256').update(await evidence.body()).digest('hex')).toBe(report.source.sha256);
        continue;
      }
      expect(url).toMatch(/^https:\/\/yours\.lexmount\.cn\/artifact-site\/[sv]\//);
      const reportFrame=page.frameLocator('iframe.fs-frame');
      // An anonymous first visit can stall in Yours' optional sign-in navigation.
      // Reopen the same public link once in that session if the frame never loads.
      let signingIn=false;
      const observe=request=>{
        const target=new URL(request.url());
        if(request.isNavigationRequest() && target.origin===new URL(url).origin &&
           target.pathname==='/artifact-site/api/auth/login' && target.searchParams.get('silent')==='1') signingIn=true;
      };
      const openReport=async timeout=>{
        const response=await page.goto(url,{waitUntil:'domcontentloaded'});
        expect(response.ok()).toBeTruthy();
        // Chromium can paint a blank frame while the outer page is navigating.
        await reportFrame.locator('html[lang]:not([lang=""])').waitFor({state:'attached',timeout});
      };
      page.on('request',observe);
      try {
        await openReport(15000);
      } catch(error) {
        if(!signingIn || error.name!=='TimeoutError') throw error;
        await openReport(30000);
      } finally {
        page.off('request',observe);
      }
      await expect(reportFrame.locator('html')).toHaveAttribute('lang',language);
      for(const {name} of report.benchmarks[0].providers)await expect(reportFrame.locator('body')).toContainText(name);
    }
  });
}

test('Empty track and benchmark parameters return to the home view',async({page},info)=>{
  for(const query of ['?track=','?benchmark=']){
    await page.goto('/'+query);
    await expect(page.locator('.article-card').first()).toBeVisible();
    if(info.project.name.startsWith('phone')) await page.locator('.mobile-menu').click();
    await page.locator('.nav-track a[href*="track="]').last().click();
    await expect(page.locator('.nav-track a[aria-current="page"]')).toHaveCount(1);
    await page.goBack();
    await expect(page.locator('.article-card').first()).toBeVisible();
  }
});

test('Playback coverage and interruption latency stay separate',async({page})=>{
  await page.goto('/?benchmark=full-duplex-audio');
  const panel=page.locator('.timing');
  await expect(panel).toContainText('248/400 (62.0%)');
  await expect(panel).toContainText('377/400');
  await expect(panel).toContainText('0/400');
  await expect(panel.locator('table')).toHaveCount(0);
  const latency=page.locator('[data-column="metric:time-silence"]');
  await expect(page.locator('tr[data-provider="skydive"]').locator(latency)).toContainText(/not applicable|不适用/i);
  await expect(page.locator('tr[data-provider="freefall"]').locator(latency)).toContainText('0.71 sP95 2.67 s · n=248');
  await panel.locator('summary').click();
  await expect(panel.locator('details[open]')).toContainText('lighthouse');
  await expect(panel).toContainText('186/400 (46.5%)');
});

test('Audio-only reference prices appear only with measured input',async({page})=>{
  for(const [id,price] of [['full-duplex-bench','$4.16'],['cekura','$0.67'],['macosworld',null]]){
    await page.goto('/?benchmark='+id);
    const panel=page.locator('.timing');
    await expect(panel).toBeVisible();
    if(price) await expect(panel).toContainText(price);
    else await expect(panel).not.toContainText('$');
  }
});

test('Overview compares matched outcomes and loads each example only on demand',async({page},info)=>{
  test.setTimeout(60000);
  const media=[];
  page.on('request',r=>{if(r.url().includes('.mp4')) media.push(r.url())});
  await page.goto('/');
  const chart=page.locator('.score-overview');
  await expect(chart.locator('.score-group')).toHaveCount(3);
  await expect(page.locator('.track-overview')).toHaveCount(0);
  await expect(chart.locator('th[scope=rowgroup] a')).toHaveCount(3);
  for (const row of await chart.locator('.score-row').all()) {
    const cells = row.locator('.score-line');
    const values = (await cells.allTextContents()).map(parseFloat);
    const colors = await cells.evaluateAll(items => items.map(cell => getComputedStyle(cell).backgroundColor));
    const scored = values.filter(value => !Number.isNaN(value));
    // The audio row is a check without a winner. Other rows compare the products that have a score.
    if (scored.length < 2 || (await row.getAttribute('data-benchmark')) === 'full-duplex-audio') {
      expect(new Set(colors).size).toBe(1);
    } else {
      const best = values.indexOf(Math.max(...scored));
      for (const [i,color] of colors.entries()) if (i !== best) expect(color).not.toBe(colors[best]);
      await expect(cells.nth(best).locator('b')).toHaveCSS('text-decoration-line', 'underline');
    }
  }
  await expect(chart.locator('table')).toHaveCount(1);
  await expect(chart.locator('thead th[data-product]')).toHaveText(['Skydive','Freefall','Glide']);
  await expect(chart.locator('tbody [scope=row]')).toHaveCount(7);
  for (const button of await chart.locator("[data-sample]").all()) {
    expect(await button.evaluate(el => el.getBoundingClientRect().left >= el.closest("td").getBoundingClientRect().left)).toBe(true);
  }
  // Task scores remain percentages. Only the audio row needs a voice detection count.
  for (const row of await chart.locator('.score-row:not([data-benchmark="full-duplex-audio"])').all()) {
    await expect(row).not.toContainText(/\d+\s*\/\s*\d+/);
  }
  await expect(chart.locator('[data-benchmark="miniwob"] .score-line')).toHaveText(['86.9%','63.1%','80.8%']);
  await expect(chart.locator('[data-benchmark="macosworld"] .score-line')).toHaveText(['74.7%','12.0%',/No data|暂无数据/]);
  await expect(chart.locator('[data-benchmark="osworld"] .score-line')).toHaveText(['10.7%','1.2%',/No data|暂无数据/]);
  await expect(chart.locator('[data-benchmark="cekura"] .score-line')).toHaveText(['88.1%','67.9%','94.0%']);
  await expect(chart.locator('[data-benchmark="full-duplex-bench"] .score-line')).toHaveText(['95.4%','75.3%','84.7%']);
  const audio=chart.locator('[data-benchmark="full-duplex-audio"]');
  await expect(audio.locator('[data-product="skydive"] .score-track')).toHaveCount(0);
  await expect(audio.locator('[data-product="freefall"]')).toContainText("62.0%");
  expect(media).toEqual([]);
  for(const {id} of cases){
    const card=chart.locator('[data-benchmark="'+id+'"]');
    const before = media.slice();
    await card.locator('[data-sample="example"]').click();
    const dialog=page.locator('dialog[open]');
    await expect(dialog.locator('.clip-id')).toBeVisible();
    await expect(card.locator('[data-sample]')).toHaveCount(1);
    const player=dialog.locator('video');
    await expect.poll(()=>player.evaluate(v=>v.currentTime),{timeout:12000}).toBeGreaterThan(0);
    expect(await player.evaluate(v=>v.videoWidth)).toBeGreaterThanOrEqual(1440);
    expect(await player.evaluate(v=>v.muted || v.volume===0)).toBe(false);
    await expect.poll(()=>player.evaluate(v=>v.webkitAudioDecodedByteCount)).toBeGreaterThan(0);
    const clip = await player.evaluate(v=>v.currentSrc);
    await player.evaluate(v=>{v.pause();v.currentTime=2;});
    await expect.poll(()=>player.evaluate(v=>!v.seeking && v.currentTime)).toBe(2);
    const start = await player.evaluate(v=>v.currentTime);
    for(const index of [1,2,0]){
      await dialog.locator('input[type=radio]').nth(index).check();
      expect(await player.evaluate(v=>v.currentSrc)).toBe(clip);
      expect(await player.evaluate(v=>v.currentTime)).toBe(start);
      const ratio = await player.evaluate(v=>v.clientWidth / v.clientHeight);
      expect(ratio).toBeCloseTo((index ? 450 : 900)/504,1);
    }
    expect(media).toHaveLength(before.length+1);
    expect(before).not.toContain(media.at(-1));
    expect(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBeTruthy();
    await page.keyboard.press('Escape');
    await expect(page.locator('video')).toHaveCount(0);
    // Probe through a media element so the page's connect-src policy
    // cannot make an unreleased object URL look inaccessible.
    await expect.poll(()=>page.evaluate(url=>new Promise(resolve=>{
      const probe=document.createElement('video');
      probe.onloadedmetadata=()=>resolve(true);
      probe.onerror=()=>resolve(false);
      probe.preload='metadata';
      probe.src=url;
    }),clip)).toBe(false);
  }
  expect(new Set(media).size).toBe(5);
  await page.goto('/?track=interruption');
  await expect(page.locator('.track-results')).toBeVisible();
  await expect(chart).toHaveCount(0);
  await expect(page.locator('#charts .chart-switch')).toHaveCount(1);
  await expect(page.locator('.track-results [data-sample]')).toHaveCount(3);
  await page.locator('.track-results [data-sample]').last().click();
  await expect(page.locator('dialog[open] .clip-id')).toHaveText('user_interruption/1');
  await page.keyboard.press('Escape');
  await page.locator('.track-results .overview-benchmark-link').first().click();
  await page.locator('.benchmark-links [data-sample="example"]').click();
  await expect(page.locator('dialog[open] video')).toBeVisible();
  await expect(page.locator('.clip-content h3')).toContainText(info.project.name.endsWith('zh')?'？':'?');
});

test('Home switches charts without changing scores, samples or missing data',async({page})=>{
  await page.goto('/');
  const overview=page.locator('.score-overview');
  const controls=overview.locator('.chart-switch button');
  await expect(overview.locator('.score-radar')).toBeVisible();
  const metrics=await overview.locator('.score-row p').allTextContents();
  const scores=await overview.locator('.score-line').allTextContents();
  await expect(overview.locator('.score-track')).toHaveCount(0);
  await controls.last().click();
  await expect(controls.last()).toHaveAttribute('aria-pressed','true');
  await expect(overview.locator('.score-radar')).toHaveCount(0);
  await expect(overview.locator('.score-track')).toHaveCount(16);
  const audio = overview.locator('[data-benchmark="full-duplex-audio"]');
  await expect(audio.locator('[data-leading], .score-track')).toHaveCount(0);
  const silent = audio.locator('[data-product="skydive"]');
  await expect(silent).toContainText(/Not applicable|N\/A|不适用/, {useInnerText:true});
  await expect(silent).toContainText(/voice|发声/i, {useInnerText:true});
  await expect(silent).toContainText('0/400');
  await expect(silent).not.toContainText('%');
  await expect(audio.locator('[data-product="freefall"]')).toContainText('62.0%');
  await expect(overview.locator('.audio-context')).toContainText('Skydive');
  await expect(overview.locator('.audio-context')).toContainText('399');
  await expect(overview.locator('.audio-context')).toContainText('248');
  await expect(overview.locator('.speech-check').filter({hasText:'74, 108, 112, 109'}).or(overview.locator('.speech-check').filter({hasText:'74、108、112、109'}))).toHaveCount(1);
  const check = overview.locator('.speech-check').filter({hasText:'lighthouse'});
  await check.locator('summary').click();
  await expect(check.locator('p').first()).toBeVisible();
  await expect(check).toContainText('lighthouse');
  await expect(check).toContainText('1002633');
  await expect(check).toContainText('1002610');
  await expect(overview.locator('.score-na')).toHaveCount(4);
  await expect(overview.locator('[data-sample]')).toHaveCount(7);
  expect(await overview.locator('.score-line').allTextContents()).toEqual(scores);
  expect(await overview.locator('.score-row p').allTextContents()).toEqual(metrics);
  await controls.first().click();
  await expect(overview.locator('.score-radar')).toBeVisible();
  await expect(overview.locator('.score-track')).toHaveCount(0);
});

test('The player uses the clip URL supplied by the catalog',async({page})=>{
  await page.route('**/results/dashboard.json*',async route=>{
    const response=await route.fetch();
    const json=await response.json();
    for(const {sample} of json.catalog.benchmarks) if (sample) sample.url += '?edition=2';
    await route.fulfill({response,json});
  });
  await page.goto('/?track=browser');
  const clipRequest=page.waitForRequest(r=>r.url().endsWith('.mp4?edition=2'));
  await page.locator('.track-results [data-sample="example"]').first().click();
  await clipRequest;
  await expect(page.locator('dialog[open] video')).toBeVisible({timeout:15000});
});

test('Home radar follows setup, compares shared scores and keeps one video label',async({page},info)=>{
  const zh = info.project.metadata.language === 'zh';
  await page.goto('/');
  const overview = page.locator('.getting-started:has(#run-evaluation) + .score-overview');
  const radar = overview.locator('.score-radar');
  await expect(radar).toBeVisible();
  await expect(radar.locator('a')).toHaveCount(6);
  await expect(radar.locator('a[href*="full-duplex-audio"]')).toHaveCount(0);
  for (const product of ['skydive','freefall']) {
    const points = radar.locator('[data-series="'+product+'"] circle');
    await expect(points).toHaveCount(6);
    for (const [i,id] of ['miniwob','macosworld','osworld','game-bench','cekura','full-duplex-bench'].entries()) {
      const rate = await overview.locator(`[data-benchmark="${id}"] [data-product="${product}"] b`).innerText();
      await expect(points.nth(i).locator('title')).toContainText(rate);
    }
  }
  const hero = page.locator('.overview-hero');
  await expect(hero.locator('.brand-note b')).toHaveText(['Live','Stage']);
  await expect(hero.getByText(zh ? /实时操作/ : /act in real time/)).toBeVisible();
  const label = zh ? '视频示例' : 'Video example';
  await expect(overview.locator('[data-sample="example"]')).toHaveText(Array(7).fill(label));
  await radar.locator('a[href*="macosworld"]').click();
  await expect(page).toHaveURL(/benchmark=macosworld/);
  await expect(page.locator('.benchmark-links [data-sample="example"]')).toHaveText(label);
  await page.locator('.benchmark-links [data-sample="example"]').click();
  await expect(page.locator('.clip-note')).toContainText(zh ? '独立补录' : 'Recorded separately');
});

test('A failed clip can be retried in place',async({page})=>{
  await page.route('**/*.mp4',route=>route.fulfill({status:503}),{times:1});
  await page.goto('/');
  await page.locator('.score-row [data-sample="example"]').first().click();
  const dialog=page.locator('dialog[open]');
  await dialog.locator('[role="alert"] button').click();
  await expect(dialog.locator('video')).toBeVisible({timeout:15000});
  await expect(dialog.locator('[role="alert"]')).toHaveCount(0);
});

test('Home links directly to the comparison and all described tracks', async ({page}, info) => {
  await page.goto('/');
  if (info.project.name.startsWith('phone')) {
    await page.locator('.mobile-menu').click();
    await page.locator('.menu-close').click();
    await expect(page.locator('.mobile-menu')).toBeFocused();
  }
  await page.locator('.overview-primary').click();
  await expect(page.locator('#overview-title')).toBeInViewport();
  for (const id of ['browser', 'games', 'interruption']) {
    await page.locator(`.score-group a[href*="track=${id}"]`).click();
    await expect(page.locator('.track-results')).toBeVisible();
    if (info.project.name.startsWith('phone')) await page.locator('.mobile-menu').click();
    await expect(page.locator('.topbar .benchmark-description')).toBeVisible();
    const hint = page.locator('.nav-track [aria-current="page"] .track-name > span');
    await expect(hint).toBeVisible();
    await expect(hint).toHaveText(/\S/);
    await page.goBack();
    await expect(page.locator('#overview-title')).toBeVisible();
  }
});

test('Pages focus on the benchmark and link to live evaluation instructions', async ({page}) => {
  for (const path of ['/', '/?track=games', '/?benchmark=game-bench', '/?benchmark=miniwob', '/versioning']) {
    await page.goto(path);
    await expect(page.locator('main h1, .benchmark-heading h1, .overview h1').first()).toBeVisible();
    if (path !== '/') await expect(page.locator('a[href*="browser.lexmount.com"], a[href*="github.com/lexmount/moli"], a[href*="webstone.lexmount.io"]')).toHaveCount(0);
    if (path === '/') {
      await expect(page.locator('.related-work a')).toHaveText(['Lexmount Browser','Moli','Webstone']);
      await expect(page.locator('.related-work span')).toHaveText([/cloud|云端/, /fast, precise.*memory|速度快.*操作准.*省内存/, /browser and web tools|浏览器和网页工具/]);
      await expect(page.locator('.brand-note')).toContainText(/agent apps and infrastructure|智能体应用和基础设施/);
      await expect(page.locator('#run-evaluation a')).toHaveAttribute('href', /#prepare-a-new-live-run$/);
    }
    if (path.includes('benchmark=')) await expect(page.locator('.download-link')).toContainText('JSON');
  }
});

test('Shared pages point to the public website and the project citation', async ({page}, info) => {
  const zh = info.project.metadata.language === 'zh';
  for (const path of ['/archive', '/']) {
    await page.goto(path);
    // The Chinese home page is its own copy, so it names its own address.
    const url = 'https://livestage.lexmount.io' + (zh && path === '/' ? '/zh' : path);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', url);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', url);
  }
  if (info.project.name.startsWith('phone')) await page.locator('.mobile-menu').click();
  await page.locator('.sidebar-resources summary').click();
  const cite = page.getByRole('link', {name: zh ? /引用 LiveStage/ : /Cite LiveStage/});
  await expect(cite).toBeVisible();
  await expect(cite).toHaveAttribute('href', 'https://github.com/lexmount/livestage#cite-livestage');
});

test('Game Bench follows the same overview, track, scores and export routes', async ({page}, info) => {
  const zh = info.project.metadata.language === 'zh';
  await page.goto('/');
  await expect(page.locator('.overview-stats dd')).toHaveText(['3', '7', '3']);
  const game = page.locator('.score-row[data-benchmark="game-bench"]');
  await expect(game.locator('.score-line')).toHaveText(['72.0%','6.0%','28.0%']);
  await expect(game.locator('a')).toHaveAttribute('href','?benchmark=game-bench');
  if (info.project.name.startsWith('phone')) await page.locator('.mobile-menu').click();
  const group = page.getByRole('region', {name: zh ? '电脑操作' : 'Computer use', exact: true});
  await expect(group.locator('.nav-track a')).toHaveCount(2);
  await expect(group.locator('a[href="?track=browser"]')).toBeVisible();
  const track = group.locator('a[href="?track=games"]');
  await expect(track).toContainText(zh ? '玩游戏' : 'Play Games');
  await track.click();
  await expect(page.locator('.track-results')).toContainText('72.0%');
  await page.locator('.track-results .overview-benchmark-link').click();
  await expect(page.locator('.benchmark-heading h1')).toHaveText('Game Bench');
  await expect(page.locator('.benchmark-links a[href$="#run-game-bench"]')).toBeVisible();
  const row = page.locator('tr[data-provider="skydive"]');
  await expect(row.locator('[data-column="metric:overall"]')).toContainText('72.0%');
  await expect(row.locator('[data-column="metric:points"]')).toContainText('73.4');
  await expect(page.locator('#charts h2')).toHaveText(zh ? '成绩对比' : 'Results comparison');
  if (!info.project.name.startsWith('phone')) await expect(row.locator('[data-column="metric:points"]')).toBeInViewport();
  await expect(page.locator('.benchmark-links a[href*="ALJn_HAWlm4P"]')).toBeVisible();
  const url = await page.locator('.download-link').getAttribute('href');
  const {benchmarks} = await (await page.request.get(url)).json();
  expect(benchmarks[0].providers.map(p=>[p.id,p.passed,p.scores.points])).toEqual([['skydive',36,73.4],['freefall',3,11.2],['glide',14,37.2]]);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});

test('Score explanations start closed and project links lead to public products only', async ({page}, info)=>{
  await page.goto('/');
  const notes=page.locator('.score-overview .speech-check');
  await expect(notes.first()).toBeVisible();
  await expect(notes.locator('summary').filter({hasText:'Glide'})).toHaveCount(0);
  await expect(page.locator('.score-overview details[open]')).toHaveCount(0);
  const disclosure=info.project.metadata.language==='zh'
    ? 'Lexmount 开发 Glide，也维护 LiveStage。'
    : 'Lexmount develops Glide and maintains LiveStage.';
  for (const name of ['MiniWoB','Cekura','Full-Duplex-Bench']) {
    const runs=notes.filter({has:page.locator('summary',{hasText:name})});
    await runs.locator('summary').click();
    await expect(runs.locator('p').filter({hasText:disclosure})).toBeVisible();
  }
  const audio=page.locator('.score-overview .audio-context');
  await expect(audio.locator('p').first()).toBeHidden();
  await audio.locator('summary').click();
  await expect(audio.locator('p').first()).toBeVisible();
  await audio.locator('summary').click();
  await expect(audio.locator('p').first()).toBeHidden();
  await page.goto('/?benchmark=miniwob');
  const row=page.locator('tr[data-provider="glide"]');
  await expect(row.locator('button.method-open')).toContainText('Glide');
  await expect(row.locator('a.provider-link')).toHaveCount(0);
  await expect(page.locator('tr[data-provider="freefall"] a.provider-link')).toHaveAttribute('href',/^https:\/\/github.com\/walidboulanouar\/freefall/);
  const report=await page.request.get('/studies/miniwob-standalone/'+info.project.metadata.language+'/index.html');
  expect(report.ok()).toBeTruthy();
  const html=await report.text();
  expect(html).toContain('Glide');
  expect(html).toContain(disclosure);
});

test('Guides include feedback and close on outside click and Escape', async ({page}, info)=>{
  await page.goto('/');
  const phone=info.project.name.startsWith('phone');
  if(phone) await page.locator('.mobile-menu').click();
  const sidebar=page.locator('.sidebar');
  const feedback=sidebar.getByRole('link',{name:/Feedback|问题与建议/});
  await expect(page.locator('.overview a[href$="/issues"]')).toHaveCount(0);
  const trigger=sidebar.getByText(info.project.metadata.language==='zh'?'指南与数据':'Guides & data',{exact:true});
  const panel=sidebar.locator('.sidebar-guides');
  await expect(feedback).toBeHidden();
  await trigger.click();
  await expect(panel).toBeVisible();
  await expect(panel.getByRole('link',{name:/Feedback|问题与建议/})).toBeVisible();
  await expect(feedback).toHaveAttribute('href','https://github.com/lexmount/livestage-site/issues');
  await sidebar.locator('.language-control button[aria-pressed=true]').click();
  await expect(panel).toBeHidden();
  await trigger.click();
  await panel.locator('a').first().focus();
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(sidebar.locator('summary')).toBeFocused();
  await trigger.click();
  await (phone?page.locator('.sidebar-scrim'):page.locator('h1')).click({position:{x:phone?300:5,y:10}});
  await expect(panel).toBeHidden();
  if(phone) {
    await page.locator('.mobile-menu').click();
    await expect(panel).toBeHidden();
  }
});

test('Interruption results show only measured products and collapse scoring notes', async ({page})=>{
  await page.goto('/?track=interruption');
  const results=page.locator('main');
  await expect(results.locator('tr[data-provider="skydive"]')).toBeVisible();
  await expect(results.locator('tr[data-provider="glide"]')).toBeVisible();
  await page.goto('/?benchmark=full-duplex-audio');
  await expect(results.locator('tr[data-provider="skydive"]')).toBeVisible();
  expect(await results.innerText()).not.toContain('Glide');
  await page.goto('/?track=interruption');
  const note=results.locator('details.audio-context');
  await expect(note.locator('p')).toBeHidden();
  await note.locator('summary').click();
  await expect(note.locator('p')).toBeVisible();
});

test('OSWorld video plays from home, track and benchmark without changing the study',async({page},info)=>{
  test.setTimeout(60000);
  const zh=info.project.metadata.language==='zh';
  const name=zh ? /视频示例 · OSWorld/ : /Video example · OSWorld/;
  for(const path of ['/', '/?track=browser', '/?benchmark=osworld']){
    await page.goto(path);
    await page.getByRole('button',{name}).click();
    const dialog=page.locator('dialog[open]');
    await expect(dialog.locator('.clip-id')).toContainText('044');
    await expect(dialog.locator('.clip-note')).toContainText(zh?'无声':'silent');
    await expect(dialog.locator('.clip-note')).toContainText(zh?'不计入':'excluded');
    const video=dialog.locator('video');
    await expect.poll(()=>video.evaluate(v=>v.currentTime),{timeout:15000}).toBeGreaterThan(0);
    expect(await video.evaluate(v=>v.duration)).toBeCloseTo(38,1);
    await video.evaluate(v=>{v.pause();v.currentTime=20});
    await expect.poll(()=>video.evaluate(v=>!v.seeking && v.currentTime)).toBe(20);
    for(const view of [1,2,0]){
      await dialog.getByRole('radio').nth(view).check();
      expect(await video.evaluate(v=>v.currentTime)).toBe(20);
    }
    await expect(dialog.locator('.case-link')).toHaveAttribute('href', '/studies/osworld-v21/'+(zh?'zh':'en')+'/ubuntu-044.html');
    await page.keyboard.press('Escape');
  }
});

test('Game Bench video plays from home, track and benchmark without changing the study',async({page},info)=>{
  test.setTimeout(60000);
  const zh=info.project.metadata.language==='zh';
  const name=zh ? /视频示例 · Game Bench/ : /Video example · Game Bench/;
  for(const path of ['/', '/?track=games', '/?benchmark=game-bench']){
    await page.goto(path);
    await page.getByRole('button',{name}).click();
    const dialog=page.locator('dialog[open]');
    await expect(dialog.locator('.clip-id')).toContainText('Slalom');
    await expect(dialog.locator('.clip-note')).toContainText(zh?'不计入榜单':'excluded from the leaderboard');
    await expect(dialog.locator('.clip-note')).not.toContainText('108');
    const video=dialog.locator('video');
    await expect.poll(()=>video.evaluate(v=>v.currentTime),{timeout:15000}).toBeGreaterThan(0);
    expect(await video.evaluate(v=>v.duration)).toBeCloseTo(26,1);
    await video.evaluate(v=>{v.pause();v.currentTime=20});
    await expect.poll(()=>video.evaluate(v=>!v.seeking && v.currentTime)).toBe(20);
    for(const view of [1,2,0]){
      await dialog.getByRole('radio').nth(view).check();
      expect(await video.evaluate(v=>v.currentTime)).toBe(20);
    }
    await page.keyboard.press('Escape');
  }
  await expect(page.locator('tr[data-provider="skydive"] [data-column="metric:overall"]')).toContainText('72.0%');
});

test('OSWorld shows mean scores including partial credit and links to the runner', async ({page}) => {
  await page.goto('/?benchmark=osworld');
  await expect(page.locator('.benchmark-heading h1')).toHaveText('OSWorld v2.1');
  await expect(page.locator('.benchmark-links a[href$="/docs/osworld.md"]')).toBeVisible();
  await expect(page.locator('#results')).toContainText('10.7%');
  await expect(page.locator('#results')).toContainText('1.2%');
  await expect(page.locator('#results')).toContainText('3.7%');
  await expect(page.locator('#results tr[data-provider="skydive"]')).toContainText('605.5 s');
  await expect(page.locator('#results tr[data-provider="freefall"]')).toContainText('5.15 sP95 34.1 s · n=94');
  await expect(page.locator('#charts .radar-axis')).toHaveCount(3);
  await expect(page.locator('.timing table')).toHaveCount(0);
  await page.goto('/');
  await page.locator('.show-times input').check();
  const row=page.locator('[data-benchmark="osworld"]');
  await expect(row).toContainText('12.3 s');
  await row.locator('[data-sample]').click();
  await page.locator('dialog .case-link').click();
  await expect(page.locator('body')).toContainText('044');
});

test('Open a page in the language named by the link', async ({page}, info)=>{
  // The saved choice is the project language. The link asks for the other one.
  const linked = info.project.metadata.language === 'en' ? 'zh' : 'en';
  const saved = () => page.evaluate(()=>localStorage.getItem('livestage-language'));

  await page.goto(`/?lang=${linked}`);
  await expect(page.locator('html')).toHaveAttribute('lang',linked);
  await expect(page.locator('.language-control button[aria-pressed="true"]')).toHaveAttribute('lang',linked);
  expect(new URL(page.url()).search).toBe('');
  expect(await saved()).toBe(linked);

  await page.goto(`/?benchmark=macosworld&lang=${linked}`);
  await expect(page.locator('html')).toHaveAttribute('lang',linked);
  await expect(page.locator('main')).toContainText('162 / 217');
  await expect(page).toHaveURL(/benchmark=macosworld/);
  expect(new URL(page.url()).searchParams.has('lang')).toBe(false);

  await page.goto(`/versioning?lang=${linked}`);
  await expect(page.locator('html')).toHaveAttribute('lang',linked);

  await page.goto('/?lang=fr');
  await expect(page.locator('html')).toHaveAttribute('lang',info.project.metadata.language);
});

test('Chinese pages arrive in Chinese and never show English first', async ({browser,baseURL}, info)=>{
  test.skip(info.project.metadata.language !== 'zh');
  // With scripts off, only the built HTML is visible.
  const plain = await browser.newContext({baseURL,javaScriptEnabled:false});
  const still = await plain.newPage();
  await still.goto('/zh');
  await expect(still.locator('html')).toHaveAttribute('lang','zh');
  await expect(still.locator('#overview-title')).toHaveText('评测总览');
  await still.goto('/zh/versioning');
  await expect(still.locator('h1')).toHaveText('结果版本规范');
  await plain.close();

  // Hold back the app bundle, as on a slow connection. The right language must already be there.
  for (const [saved,path,target] of [[null,'/?lang=zh','/zh'],['zh','/','/zh'],['zh','/?track=browser','/zh'],['zh','/versioning','/zh/versioning'],[null,'/zh','/zh']]) {
    const context = await browser.newContext({baseURL});
    await context.route(/^https:\/\/(?:cloud|gateway)\.umami\.is\//,route=>route.abort());
    if (saved) await context.addInitScript(value=>localStorage.setItem('livestage-language',value),saved);
    const page = await context.newPage();
    await page.route('**/_next/static/**/*.js',()=>{});
    await page.goto(path,{waitUntil:'commit'});
    await expect(page.locator('html')).toHaveAttribute('lang','zh');
    await expect(page.locator('body')).toContainText(/[一-龥]/,{useInnerText:true});
    await expect(page.locator('body')).not.toContainText(/Benchmark overview|Result versioning/,{useInnerText:true});
    expect(new URL(page.url()).pathname).toBe(target);
    await context.close();
  }
});

test('The address follows the language and survives reload and Back', async ({browser,baseURL})=>{
  const context = await browser.newContext({baseURL});
  await context.route(/^https:\/\/(?:cloud|gateway)\.umami\.is\//,route=>route.abort());
  const page = await context.newPage();
  const path = () => new URL(page.url()).pathname;
  await page.goto('/zh?lang=en');
  await expect(page.locator('html')).toHaveAttribute('lang','en');
  await expect.poll(()=>new URL(page.url()).pathname+new URL(page.url()).search).toBe('/');
  await page.goto('/zh?benchmark=macosworld');
  await expect(page.locator('main')).toContainText('162 / 217');
  expect(path()).toBe('/zh');
  await page.locator('.brand').first().evaluate(link=>link.click());
  await expect(page.locator('#overview-title')).toHaveText('评测总览');
  expect(path()).toBe('/zh');
  await page.locator('.language-control button[lang=en]').evaluate(button=>button.click());
  await expect(page.locator('#overview-title')).toHaveText('Benchmark overview');
  await expect.poll(path).toBe('/');
  await page.reload();
  await expect(page.locator('#overview-title')).toHaveText('Benchmark overview');
  await page.goBack();
  await expect(page.locator('main')).toContainText('162 / 217');
  await context.close();
});

test('Only comparable timing columns assign ranks after sorting', async ({page}) => {
  for (const [benchmark, clocks] of [['osworld',['session','first']],['miniwob',['typed','audio']]]) {
    await page.goto('/?benchmark='+benchmark);
    for (const clock of clocks) {
      const header = page.locator(`#results th[data-column="metric:time-${clock}"]`);
      await header.getByRole('button').first().click();
      await expect(header).toHaveAttribute('aria-sort','ascending');
      const ranks = page.locator('#results tbody .rank-cell');
      if (clock==='first') await expect(ranks).toHaveText(['1','2']);
      else await expect(ranks).toHaveCount(0);
    }
  }
});

test('OSWorld retains the previous evidence and ranks only the revised cohort', async ({request}, info) => {
  const language = info.project.metadata.language;
  const index = await (await request.get('/results/reports.json')).json();
  const current = index.filter(item => item.report.id === 'osworld-v21');
  expect(current).toHaveLength(1);
  const previous = await (await request.get('/results/osworld/osworld-v1.0.0-report.json')).json();
  const read = async (path, report) => {
    const response = await request.get(path);
    expect(response.ok()).toBeTruthy();
    const bytes = await response.body();
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(report.source.sha256);
    return JSON.parse(bytes).rows;
  };
  const before = await read('/results/osworld/osworld-v1.0.0-paired.json', previous);
  const after = await read(`/studies/osworld-v21/${language}/paired.json`, current[0].report);
  expect(after).toHaveLength(108);
  expect(after.map(({id,skydive}) => ({id,skydive}))).toEqual(before.map(({id,skydive}) => ({id,skydive})));
  const changed = after.filter(row => row.freefall.input_mode);
  expect(changed).toHaveLength(52);
  expect(after.filter(row => !row.freefall.input_mode)).toEqual(before.filter(row => !changed.some(r => r.id === row.id)));
  expect(changed.reduce((n,row) => n + row.freefall.guest_confirmations, 0)).toBe(806);
});
