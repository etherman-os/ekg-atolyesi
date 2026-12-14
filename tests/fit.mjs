import assert from 'node:assert/strict';

// Check the visible CSS frame, not just WebGL's drawing-buffer resolution.
export async function checkFit(page) {
  const stage = page.locator('#model-stage');
  await page.locator('#model-canvas[data-ready=true]').waitFor();
  await stage.scrollIntoViewIfNeeded();
  const geometry = await stage.evaluate(node => {
    const rect = el => {
      const {x,y,width,height} = el.getBoundingClientRect();
      return [x,y,width,height].map(Math.round);
    };
    return {stage:rect(node),canvas:rect(node.querySelector('canvas')),labels:rect(node.querySelector('#model-callouts'))};
  });
  assert.deepEqual(geometry.canvas,geometry.stage,'WebGL canvas must stay inside its panel');
  assert.deepEqual(geometry.labels,geometry.canvas,'labels and WebGL must share one frame');
  const png = await stage.screenshot({scale:'css'});
  const edges = await page.evaluate(async encoded => {
    const source = new Image();
    source.src='data:image/png;base64,'+encoded;
    await source.decode();
    const w=source.width,h=source.height, c=document.createElement('canvas');
    c.width=w;c.height=h;
    const ctx=c.getContext('2d');
    ctx.drawImage(source,0,0);
    const pix=ctx.getImageData(0,0,w,h).data;
    let l=w,r=0,t=h,b=0,count=0;
    for(let y=0;y<h;y++) for(let x=0;x<w;x++){
      const i=(y*w+x)*4;
      // Saturated red myocardium and blue vessels, ignoring ink and paper.
      if(pix[i]-pix[i+1]<42 && pix[i+2]-pix[i]<35)continue;
      l=Math.min(x,l);r=Math.max(x,r);t=Math.min(y,t);b=Math.max(y,b);count++;
    }
    return {margins:[l,t,w-r-1,h-b-1],coverage:count/(w*h)};
  },png.toString('base64'));
  assert.ok(edges.coverage>.07,'heart must be visible');
  assert.ok(Math.min(...edges.margins)>4,'all four sides must clear the panel '+JSON.stringify(edges));
  return edges;
}

// The heart and strip must stay together even when the viewport crosses the
// old sticky threshold. Measure visible elements, not their CSS declarations.
export async function checkScrollAlignment(page) {
  const rows = await page.evaluate(async () => {
    const top = selector => document.querySelector(selector).getBoundingClientRect().top;
    const values = [];
    const initial = window.scrollY;
    for (const y of [0, 220, 380, 0]) {
      window.scrollTo(0, y);
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      values.push({scroll: window.scrollY, heart: top('#model-canvas canvas'), strip: top('#single-chart')});
    }
    window.scrollTo(0,initial);
    return values;
  });
  assert.ok(rows[1].scroll>150, 'page must scroll past the header');
  for (const {scroll, heart, strip} of rows) {
    assert.ok(Math.abs(heart + scroll - rows[0].heart)<1, 'heart moved relative to the page');
    assert.ok(Math.abs(heart - strip - (rows[0].heart - rows[0].strip))<1, 'heart drifted from strip');
  }
}
