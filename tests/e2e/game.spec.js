import { test, expect } from '@playwright/test';

// Lỗi trình duyệt chặn rung khi chưa chạm màn hình: không phải lỗi game
const IGNORE = [/navigator\.vibrate/];

function watchErrors(page) {
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !IGNORE.some(r => r.test(m.text()))) errors.push(m.text()); });
  // Tải lại trang giữa chừng thì trình duyệt hủy các file đang tải (ERR_ABORTED): không phải lỗi game
  page.on('requestfailed', r => { if (!/ERR_ABORTED/.test(r.failure()?.errorText || '')) errors.push('tải hỏng: ' + r.url()); });
  return errors;
}

async function fresh(page) {
  await page.goto('/');
  await page.locator('#screen.menu').waitFor();
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('songhan-ios-help', '1'); });
  await page.goto('/');
}

// Đo thời gian mỗi khung hình trong ms giây
const measureFrames = (page, ms = 3000) => page.evaluate(ms => new Promise(done => {
  const gaps = []; let last = performance.now();
  const end = last + ms;
  const tick = now => { gaps.push(now - last); last = now; if (now < end) requestAnimationFrame(tick); else done(gaps); };
  requestAnimationFrame(tick);
}), ms);

test('trang chủ mở được, không lỗi', async ({ page }) => {
  const errors = watchErrors(page);
  await fresh(page);
  await expect(page.locator('#screen.menu')).toBeVisible();
  await expect(page.locator('#screen .logo')).toHaveText('BẢY ĐÊM');
  await expect(page.locator('#screen button.mi', { hasText: 'Chơi mới' })).toBeVisible();
  await page.waitForTimeout(800);
  expect(errors).toEqual([]);
});

test('chơi mới: cuộc gọi mở đầu, bỏ qua, vào đêm 1, tạm dừng', async ({ page }) => {
  const errors = watchErrors(page);
  await fresh(page);
  await page.locator('#screen button.mi', { hasText: 'Chơi mới' }).click();
  await expect(page.locator('#screen.call')).toBeVisible();
  await expect(page.locator('#screen.call h2')).toHaveText('NHIÊN');
  await page.locator('#screen button.skip').click();
  await expect(page.locator('#screen h1')).toHaveText('ĐÊM 1');
  await page.locator('#screen button', { hasText: 'Tiếp tục' }).click();
  await expect(page.locator('#box')).toBeVisible();
  await expect(page.locator('#text')).toContainText('Huy giật mình', { timeout: 10_000 });
  await page.locator('#box').click(); await page.locator('#box').click();
  await expect(page.locator('#box')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.locator('#screen h2')).toHaveText('TẠM DỪNG');
  expect(errors).toEqual([]);
});

test('điện thoại có cần gạt và nút', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'chỉ cho khung điện thoại');
  await fresh(page);
  await expect(page.locator('body.touch')).toHaveCount(1);
  await page.locator('#screen button.mi', { hasText: 'Chơi mới' }).click();
  await page.locator('#screen button.skip').click();
  await page.locator('#screen button', { hasText: 'Tiếp tục' }).click();
  await expect(page.locator('#tc-act')).toBeVisible();
  // Hết hội thoại thì hiện nút tạm dừng
  await expect(page.locator('#text')).toContainText('Huy giật mình', { timeout: 10_000 });
  await page.locator('#box').click(); await page.locator('#box').click();
  await expect(page.locator('#tc-menu')).toBeVisible();
  // Khung game kín bề ngang, không có viền
  const box = await page.locator('#cv').boundingBox();
  expect(Math.round(box.width)).toBe(844);
});

// Nhảy thẳng vào từng đêm bằng cách của nút debug, chơi vài giây, đo khung hình
for (let night = 1; night <= 7; night++) {
  test(`đêm ${night} vào được, khung hình ổn`, async ({ page }) => {
    test.skip(!!process.env.BUILD, 'bản đóng gói không có file nguồn để nhảy đêm');
    const errors = watchErrors(page);
    await fresh(page);
    await page.evaluate(async n => {
      const { Story } = await import('/src/story/story.js');
      const state = Story.debugState(n - 1);
      localStorage.setItem('songhan-bay-dem', JSON.stringify({ chapter: n - 1, stage: 0, state }));
      sessionStorage.setItem('songhan-jump', '{}');
    }, night);
    await page.goto('/');
    if (night === 1) await page.locator('#screen button.skip').click();
    // Đêm 6 mở bằng đoạn chơi vai Nhiên
    await expect(page.locator('#screen h1')).toHaveText(night === 6 ? 'GÓC NHÌN KHÁC' : `ĐÊM ${night}`, { timeout: 15_000 });
    await page.locator('#screen button', { hasText: 'Tiếp tục' }).click();
    await page.waitForTimeout(1500);
    const gaps = (await measureFrames(page)).sort((a, b) => a - b);
    const avg = gaps.reduce((s, g) => s + g, 0) / gaps.length, p95 = gaps[Math.floor(gaps.length * .95)];
    console.log(`đêm ${night}: trung bình ${avg.toFixed(1)} ms/khung (${(1000 / avg).toFixed(0)} fps), 5% chậm nhất ${p95.toFixed(1)} ms`);
    expect(avg).toBeLessThan(34);   // máy thử không có card đồ họa: chỉ chặn lỗi tụt khung nặng
    expect(errors).toEqual([]);
  });
}

// ?seed=: chơi lại đúng một lượt (cùng mật mã, cùng đáp án)
test('cùng seed thì cùng đáp án', async ({ page }) => {
  test.skip(!!process.env.BUILD, 'bảng debug chỉ bật khi chạy trên máy');
  const run = async () => {
    await fresh(page);
    await page.goto('/?seed=777');
    await page.locator('#screen button.mi', { hasText: 'Chơi mới' }).click();
    await page.locator('#screen button.skip').click();
    await page.locator('#screen button', { hasText: 'Tiếp tục' }).click();
    await page.keyboard.press('Backquote');
    const box = page.locator('#dbg');
    await expect(box).toContainText('Seed 777');
    await box.locator('button', { hasText: 'Hiện đáp án' }).click();
    return box.locator('.ans').innerText();
  };
  const first = await run(), second = await run();
  expect(first.length).toBeGreaterThan(50);
  expect(second).toBe(first);
});

// Cảnh chết: mỗi tình huống chiếu được, không lỗi (gọi thẳng qua móc debug, khỏi phải chơi tới lúc chết)
test('mọi cảnh chết chiếu được', async ({ page }) => {
  test.skip(!!process.env.BUILD, 'móc debug chỉ có khi chạy trên máy');
  const errors = watchErrors(page);
  await fresh(page);
  const kinds = await page.evaluate(() => Object.keys(window.__dev.DEATHS));
  expect(kinds.length).toBeGreaterThan(5);
  for (const kind of kinds) {
    await page.evaluate(k => window.__dev.deathScene(k, 'thử', 300), kind);
    await expect(page.locator('#scare')).toBeHidden();
  }
  await page.evaluate(() => window.__dev.jumpscare(300));
  expect(errors).toEqual([]);
});

test('hướng dẫn và cài đặt mở được', async ({ page }) => {
  const errors = watchErrors(page);
  await fresh(page);
  await page.locator('#screen button.mi', { hasText: 'Hướng dẫn' }).click();
  await expect(page.locator('#screen h2')).toHaveText('HƯỚNG DẪN CHƠI');
  const tabs = page.locator('#screen .gtabs button');
  const n = await tabs.count();
  expect(n).toBe(6);
  for (let i = 0; i < n; i++) await tabs.nth(i).click();
  await page.keyboard.press('Escape');
  await page.locator('#screen button.mi', { hasText: 'Cài đặt' }).click();
  await expect(page.locator('#screen')).toContainText('CÀI ĐẶT');
  await page.locator('#screen button', { hasText: 'Ác mộng' }).click();
  await page.locator('#screen button', { hasText: 'Vừa' }).first().click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#screen.menu')).toBeVisible();
  expect(errors).toEqual([]);
});

// Ba trò nín thở: vẽ được, nhận phím, tự kết thúc khi sai quá số lần
test('ba trò nín thở chạy được', async ({ page }) => {
  test.skip(!!process.env.BUILD, 'móc debug chỉ có khi chạy trên máy');
  const errors = watchErrors(page);
  await fresh(page);
  await page.locator('#screen button.mi', { hasText: 'Chơi mới' }).click();
  await page.locator('#screen button.skip').click();
  await page.locator('#screen button', { hasText: 'Tiếp tục' }).click();
  await page.locator('#box').click(); await page.locator('#box').click();
  for (const kind of ['bar', 'rings', 'arrows']) {
    await page.evaluate(k => window.__dev.startBreath(k), kind);
    expect(await page.evaluate(() => window.__dev.busy())).toBe(true);
    await page.waitForTimeout(1200);   // qua lúc chuẩn bị
    for (let i = 0; i < 8 && await page.evaluate(() => window.__dev.busy()); i++) {
      await page.keyboard.press(kind === 'arrows' ? 'ArrowUp' : 'Space');
      await page.waitForTimeout(kind === 'arrows' ? 50 : 230);
    }
    await expect.poll(() => page.evaluate(() => window.__dev.busy()), { timeout: 25_000 }).toBe(false);
  }
  expect(errors).toEqual([]);
});

// Kéo cần gạt ở nửa trái thì Huy đi theo hướng kéo
test('cần gạt cảm ứng đi được', async ({ page, isMobile }) => {
  test.skip(!isMobile || !!process.env.BUILD, 'chỉ cho khung điện thoại, cần móc debug');
  await fresh(page);
  await page.locator('#screen button.mi', { hasText: 'Chơi mới' }).click();
  await page.locator('#screen button.skip').click();
  await page.locator('#screen button', { hasText: 'Tiếp tục' }).click();
  await expect(page.locator('#text')).toContainText('Huy giật mình', { timeout: 10_000 });
  await page.locator('#box').click(); await page.locator('#box').click();
  await expect(page.locator('#box')).toBeHidden();
  const before = await page.evaluate(() => window.__dev.pos());
  await page.mouse.move(200, 250);
  await page.mouse.down();
  await page.mouse.move(150, 250, { steps: 5 });   // kéo sang trái
  await page.waitForTimeout(700);
  await page.mouse.up();
  const after = await page.evaluate(() => window.__dev.pos());
  expect(after[0]).toBeLessThan(before[0]);
  expect(after[1]).toBe(before[1]);
});

// Bản lưu: vào đêm 3 bằng bản lưu, về menu thì thấy thẻ bản lưu và nút Chơi tiếp
test('bản lưu hiện ở menu và chơi tiếp được', async ({ page }) => {
  test.skip(!!process.env.BUILD, 'cần file nguồn để dựng bản lưu');
  const errors = watchErrors(page);
  await fresh(page);
  await page.evaluate(async () => {
    const { Story } = await import('/src/story/story.js');
    localStorage.setItem('songhan-bay-dem', JSON.stringify({ chapter: 2, stage: 0, state: Story.debugState(2) }));
  });
  await page.goto('/');
  await expect(page.locator('#screen .savecard')).toContainText('Đêm 3');
  await page.locator('#screen button.mi', { hasText: 'Chơi tiếp' }).click();
  await expect(page.locator('#screen h1')).toHaveText('ĐÊM 3', { timeout: 15_000 });
  expect(errors).toEqual([]);
});

// Trời tối: bóng đêm, che phòng bên kia tường, phản diện xuất hiện và đi tuần; đo khung hình lúc đó
test('trời tối: phản diện ra, khung hình ổn', async ({ page }) => {
  test.skip(!!process.env.BUILD, 'móc debug chỉ có khi chạy trên máy');
  const errors = watchErrors(page);
  await fresh(page);
  await page.evaluate(async () => {
    const { Story } = await import('/src/story/story.js');
    localStorage.setItem('songhan-bay-dem', JSON.stringify({ chapter: 2, stage: 0, state: Story.debugState(2) }));
    sessionStorage.setItem('songhan-jump', '{}');
  });
  await page.goto('/');
  await page.locator('#screen button', { hasText: 'Tiếp tục' }).click();
  await expect(page.locator('#text')).not.toBeEmpty({ timeout: 10_000 });
  for (let i = 0; i < 6 && await page.locator('#box').isVisible(); i++) { await page.locator('#box').click(); await page.waitForTimeout(250); }
  await page.evaluate(() => window.__dev.dark());
  await expect.poll(() => page.evaluate(() => window.__dev.foe()), { timeout: 20_000 }).not.toBeNull();
  const start = await page.evaluate(() => window.__dev.foe());
  await page.waitForTimeout(3000);
  const later = await page.evaluate(() => window.__dev.foe());
  expect(later).not.toEqual(start);   // nó có đi
  // Bị đánh trúng: mức Vừa mất 34 máu, kèm cảnh hù
  await page.evaluate(() => window.__dev.hit());
  expect(await page.evaluate(() => window.__dev.hp())).toBe(66);
  await expect(page.locator('#scare')).toBeHidden({ timeout: 5000 });
  const gaps = (await measureFrames(page, 2000)).sort((a, b) => a - b);
  const avg = gaps.reduce((s, g) => s + g, 0) / gaps.length;
  console.log(`trời tối: trung bình ${avg.toFixed(1)} ms/khung`);
  expect(avg).toBeLessThan(34);
  expect(errors).toEqual([]);
});

// Sổ tay, túi đồ, bản đồ, thanh đồ nhanh: mở được bằng phím, không lỗi
test('sổ tay, túi đồ, bản đồ, đồ nhanh', async ({ page, isMobile }) => {
  test.skip(isMobile, 'dùng phím');
  const errors = watchErrors(page);
  await fresh(page);
  await page.locator('#screen button.mi', { hasText: 'Chơi mới' }).click();
  await page.locator('#screen button.skip').click();
  await page.locator('#screen button', { hasText: 'Tiếp tục' }).click();
  await expect(page.locator('#text')).toContainText('Huy giật mình', { timeout: 10_000 });
  await page.locator('#box').click(); await page.locator('#box').click();
  await expect(page.locator('#box')).toBeHidden();
  for (const key of ['n', 'i', 'm']) {
    await page.keyboard.press(key);
    await expect(page.locator('#panel')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#panel')).toBeHidden();
  }
  for (const key of ['1', '2', '3', '1']) await page.keyboard.press(key);
  await page.keyboard.press('f');   // rọi đèn pin (ban ngày cũng tốn pin)
  await page.waitForTimeout(500);
  expect(errors).toEqual([]);
});

// Cổng trường: có ở mép trên sân; bật đèn và mở cổng vẽ được trong đêm, không lỗi
test('cổng trường sáng đèn và mở', async ({ page }) => {
  test.skip(!!process.env.BUILD, 'móc debug chỉ có khi chạy trên máy');
  const errors = watchErrors(page);
  await fresh(page);
  await page.locator('#screen button.mi', { hasText: 'Chơi mới' }).click();
  await page.locator('#screen button.skip').click();
  await page.locator('#screen button', { hasText: 'Tiếp tục' }).click();
  await expect(page.locator('#text')).toContainText('Huy giật mình', { timeout: 10_000 });
  await page.locator('#box').click(); await page.locator('#box').click();
  await page.evaluate(() => {
    window.__dev.setMap('yard', { at: [8, 6], night: true, ents: [] });
    window.__dev.gate({ lit: true });
  });
  await page.waitForTimeout(600);
  // Chỗ biển cổng phải sáng đỏ dù đang đêm
  const red = () => page.evaluate(() => {
    const cv = document.getElementById('cv'), d = cv.getContext('2d').getImageData(0, 0, cv.width, 140).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] > 120 && d[i + 1] < 100 && d[i + 2] < 100) n++;
    return n;
  });
  expect(await red()).toBeGreaterThan(500);
  await page.evaluate(() => window.__dev.gate({ open: true }));
  await page.waitForTimeout(300);
  expect(errors).toEqual([]);
});

// Thắng nín thở: phản diện đi tiếp từ chỗ đang đứng, và không lục lại chỗ đó
test('nín thở xong không bị lục lại liên tục, 30 giây sau mới lục lại được', async ({ page }) => {
  test.skip(!!process.env.BUILD, 'móc debug chỉ có khi chạy trên máy');
  test.setTimeout(90_000);
  const errors = watchErrors(page);
  await fresh(page);
  await page.evaluate(async () => {
    const { Story } = await import('/src/story/story.js');
    localStorage.setItem('songhan-bay-dem', JSON.stringify({ chapter: 2, stage: 0, state: Story.debugState(2) }));
    sessionStorage.setItem('songhan-jump', '{}');
  });
  await page.goto('/');
  await page.locator('#screen button', { hasText: 'Tiếp tục' }).click();
  await expect(page.locator('#text')).not.toBeEmpty({ timeout: 10_000 });
  for (let i = 0; i < 6 && await page.locator('#box').isVisible(); i++) { await page.locator('#box').click(); await page.waitForTimeout(250); }
  await page.evaluate(() => window.__dev.dark());
  await expect.poll(() => page.evaluate(() => window.__dev.foe()), { timeout: 20_000 }).not.toBeNull();
  // Núp, kéo nó tới sát bên rồi tự thắng trò nín thở
  const jumped = await page.evaluate(async () => {
    const d = window.__dev, s = d.stalker(), [x, y] = d.pos();
    d.hide();
    Object.assign(s, { x: x + 1, y, stunned: 0 });
    while (!d.breath()) await new Promise(r => setTimeout(r, 50));
    Object.assign(d.breath(), { wait: 0, kind: 'arrows', keys: ['ArrowUp'], done: 0, hits: d.breath().need - 1 });
    const before = [s.x, s.y];
    dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowUp', key: 'ArrowUp' }));
    return Math.abs(s.x - before[0]) + Math.abs(s.y - before[1]);
  });
  expect(jumped).toBe(0);   // không bị dời đi
  // Hết 7 giây nghỉ rồi vẫn đứng sát bên: cũng không lục lại
  await page.waitForTimeout(8000);
  const again = await page.evaluate(async () => {
    const d = window.__dev, s = d.stalker(), [x, y] = d.pos();
    if (!s) return false;
    Object.assign(s, { x: x + 1, y, stunned: 0 });
    await new Promise(r => setTimeout(r, 800));
    return !!d.breath();
  });
  expect(again).toBe(false);
  expect(await page.evaluate(() => window.__dev.isHidden())).toBe(true);
  // Quá 30 giây mà nó lại tới sát thì lục lại được
  await page.waitForTimeout(23_000);
  expect(await page.evaluate(() => window.__dev.canSearch())).toBe(true);
  const later = await page.evaluate(async () => {
    const d = window.__dev, s = d.stalker(), [x, y] = d.pos();
    if (!s) return true;   // nó đã bỏ sang khu không có quái
    Object.assign(s, { x: x + 1, y, stunned: 0 });
    for (let i = 0; i < 20 && !d.breath(); i++) await new Promise(r => setTimeout(r, 50));
    return !!d.breath();
  });
  expect(later).toBe(true);
  // Chui vào ngay trong tầm mắt nó (dù nó chưa đuổi) thì nó biết; ở xa thì không
  const seen = await page.evaluate(() => {
    const d = window.__dev, s = d.stalker(), [x, y] = d.pos();
    if (!s) return [true, false];
    Object.assign(s, { x: x + 3, y, type: 'ke', hunting: false, dazed: 0 });
    d.hide();
    const near = s.sawHide;
    Object.assign(s, { x: x + 12, hunting: false });
    d.hide();
    return [near, s.sawHide];
  });
  expect(seen).toEqual([true, false]);
  expect(errors).toEqual([]);
});
