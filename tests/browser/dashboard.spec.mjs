import { test, expect } from '@playwright/test';

test('Open both paired studies in the selected language', async ({page}, info)=>{
  const {language} = info.project.metadata;
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  await page.addInitScript(lang=>localStorage.setItem('ostone-language',lang),language);
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang',language);
  await expect(page.locator('.article-card')).toHaveCount(2);
  await expect(page.locator('.article-card h3 a').first()).toHaveAttribute('hreflang',language);
  await expect(page.locator('.overview h1')).toHaveText('OStone');
  for(const [id,score] of [['miniwob','86.9%'],['cekura','88.1%']]){
    await page.goto('/?benchmark='+id);
    await expect(page.locator('body')).toContainText(score,{timeout:5000});
    for(const product of ['Skydive','Freefall'])await expect(page.locator('body')).toContainText(product);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
  }
  expect(errors).toEqual([]);
});

test('Inspect a task, statistics, charts and exported results',async({page})=>{
  await page.goto('/');
  await page.locator('.track-card .example-open').first().click();
  await expect(page.locator('dialog[open]')).toContainText('ascending-numbers');
  await page.keyboard.press('Escape');
  await page.locator('.overview-primary').click();
  await page.locator('.stats-open').first().click();
  await expect(page.locator('dialog[open]')).toContainText('260');
  await page.keyboard.press('Escape');
  await expect(page.locator('#charts')).toBeVisible();
  const bars=page.locator(".chart-switch button").last();
  await bars.click();
  await expect(bars).toHaveAttribute("aria-pressed","true");
  const href=await page.locator('.download-link').getAttribute('href');
  const exportData=await (await page.request.get(href)).json();
  expect(exportData.benchmarks[0].providers).toHaveLength(2);
  const sort=page.locator('th[data-column="metric:typed"] button').first();
  await sort.click();
  await expect(page.locator('th[data-column="metric:typed"]').first()).toHaveAttribute('aria-sort',/ascending|descending/);
});
