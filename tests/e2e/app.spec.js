import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
  await page.route('**/api/news', (route) => route.abort());
});

async function shownRange(page) {
  const count = page.locator('[data-count]');
  await expect(count).toContainText(/hiển thị \d+–\d+/);
  const [, from, to] = (await count.textContent()).match(/hiển thị (\d+)–(\d+)/);
  return [Number(from), Number(to)];
}

test.describe('Việc làm', () => {
  test('lọc theo chip và tìm kiếm bỏ dấu', async ({ page }) => {
    await page.goto('/viec-lam');
    await expect(page.locator('[data-count]')).toContainText('1.842 việc làm');
    await page.getByRole('button', { name: 'Data', exact: true }).click();
    await expect(page.locator('[data-count]')).toContainText('286 việc làm');
    await expect(page).toHaveURL(/chip=data/);
    const [from, to] = await shownRange(page);
    expect(from).toBe(1);
    await expect(page.locator('.jc[data-job]')).toHaveCount(to);
    await page.getByRole('button', { name: 'Xóa bộ lọc' }).click();
    await page.getByLabel('Tìm kiếm').fill('ha noi');
    await expect(page).toHaveURL(/q=ha\+noi/);
    const tags = page.locator('.jc[data-job] .tags');
    await expect(tags.first()).toContainText('Hà Nội');
    for (const t of await tags.allTextContents()) expect(t).toContain('Hà Nội');
  });

  test('phân trang đổi khoảng hiển thị', async ({ page }) => {
    await page.goto('/viec-lam?chip=data');
    const [, size] = await shownRange(page);
    await page.getByRole('link', { name: 'Trang 2' }).click();
    await expect(page.locator('[data-count]')).toContainText(`${size + 1}–${size * 2}`);
    await expect(page).toHaveURL(/page=2/);
  });

  test('ngăn chi tiết: 4 tab bằng phím mũi tên, Esc đóng và trả focus', async ({ page }) => {
    await page.goto('/viec-lam?chip=data');
    const card = page.locator('.jc[data-job]').first();
    await card.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { level: 2 })).toHaveText(
      'Senior Data Engineer (Spark/Airflow)',
    );
    await expect(page).toHaveURL(/job=senior-data-engineer/);
    await expect(dialog.getByRole('tabpanel')).toContainText('Bạn sẽ làm');
    await dialog.getByRole('tab', { name: 'Tổng quan' }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(dialog.getByRole('tab', { name: 'Yêu cầu' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(dialog.getByRole('tabpanel')).toContainText('Kinh nghiệm yêu cầu');
    await page.keyboard.press('ArrowRight');
    await expect(dialog.getByRole('tabpanel')).toContainText(
      'Cao hơn trung vị cùng vị trí khoảng 8%',
    );
    await page.keyboard.press('ArrowRight');
    await expect(dialog.getByRole('tabpanel')).toContainText('Mekong Data Lab');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(card).toBeFocused();
    await expect(page).not.toHaveURL(/job=/);
  });

  test('nút Back đóng ngăn chi tiết', async ({ page }) => {
    await page.goto('/viec-lam');
    await page.locator('.jc[data-job]').first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('dialog')).toBeHidden();
  });

  test('lỗi tải dữ liệu có nút thử lại', async ({ page }) => {
    let fail = true;
    await page.route('**/data/jobs-index.json', (route) =>
      fail ? route.abort() : route.continue(),
    );
    await page.goto('/viec-lam');
    const alert = page.getByRole('alert');
    await expect(alert).toContainText('Không tải được dữ liệu thị trường', { timeout: 15000 });
    fail = false;
    await alert.getByRole('button', { name: 'Thử lại' }).click();
    const [, to] = await shownRange(page);
    expect(to).toBeGreaterThan(0);
    await expect(page.locator('.jc[data-job]')).toHaveCount(to);
  });

  test('ngoại tuyến thì hiện hộp ngoại tuyến', async ({ page }) => {
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'onLine', { get: () => false }),
    );
    await page.route('**/data/jobs-index.json', (route) => route.abort());
    await page.goto('/viec-lam');
    await expect(page.getByRole('alert')).toContainText('Bạn đang ngoại tuyến', { timeout: 15000 });
  });
});

test.describe('Giao diện chung', () => {
  test('đổi theme và tải lại vẫn giữ', async ({ page }) => {
    await page.goto('/');
    const html = page.locator('html');
    const before = await html.getAttribute('data-theme');
    await page.locator('[data-theme-toggle]').click();
    const after = before === 'dark' ? 'light' : 'dark';
    await expect(html).toHaveAttribute('data-theme', after);
    await page.reload();
    await expect(html).toHaveAttribute('data-theme', after);
  });

  test('đường dẫn sai trả về trang 404', async ({ page }) => {
    const res = await page.goto('/khong-ton-tai');
    expect(res.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Trang này đã chìm xuống đáy biển',
    );
  });

  test('ô tìm kiếm trang chủ dẫn sang Việc làm', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-kpi-count]')).toHaveText('1842');
    await page.getByLabel('Tìm việc làm').fill('react');
    await page.getByLabel('Tìm việc làm').press('Enter');
    await expect(page).toHaveURL(/\/viec-lam\?q=react/);
    await expect(page.locator('[data-count]')).toContainText('việc làm cho bộ lọc “react”');
  });
});

test.describe('Phân tích', () => {
  test('đổi lĩnh vực cập nhật biểu đồ và nhận xét', async ({ page }) => {
    await page.goto('/phan-tich');
    await expect(page.locator('[data-insight]')).toContainText(
      'Data: lương trung vị tăng khoảng 3,0 lần',
    );
    await page.getByRole('button', { name: 'AI / ML' }).click();
    await expect(page.locator('#luong-h')).toContainText('AI / ML');
    await expect(page.locator('[data-insight]')).toContainText('AI / ML: lương trung vị');
    await expect(page.locator('[data-top] .an-row')).toHaveCount(8);
    await expect(page.locator('iframe[data-map]')).toHaveAttribute('src', /\/map\/\?theme=/);
  });

  test('bảng tra lương: cấu trúc ngữ nghĩa, sắp xếp theo cột và theo lĩnh vực đang xem', async ({
    page,
  }) => {
    await page.goto('/phan-tich');
    const table = page.getByRole('table', { name: /Lương trung vị theo lĩnh vực/ });
    await expect(table).toBeVisible();
    await expect(table.locator('thead tr')).toHaveCount(2);
    await expect(table.locator('tbody')).toHaveCount(2);
    await expect(table.locator('tbody tr')).toHaveCount(6);
    await expect(table.locator('th[scope="rowgroup"]')).toHaveCount(2);
    await expect(table.locator('th[scope="row"]', { hasText: 'Data' })).toContainText('Đang xem');
    await expect(table.locator('th[scope="row"]', { hasText: 'AI / ML' })).toContainText(
      'Cao nhất mọi mốc',
    );

    const senior = page.locator('#st-b10');
    const sortBtn = senior.getByRole('button');
    await expect(senior).toHaveAttribute('aria-sort', 'none');
    await sortBtn.click();
    await expect(senior).toHaveAttribute('aria-sort', 'descending');
    await expect(page.locator('[data-sort="10"]')).toBeFocused();
    const firstInfra = table
      .locator('tbody')
      .nth(1)
      .locator('tr')
      .first()
      .locator('th[scope="row"]');
    await expect(firstInfra).toContainText('AI / ML');
    await page.locator('[data-sort="10"]').press('Enter');
    await expect(senior).toHaveAttribute('aria-sort', 'ascending');
    await expect(firstInfra).toContainText('Data');

    await page.getByRole('button', { name: 'DevOps', exact: true }).click();
    await expect(table.locator('tr.is-cur th[scope="row"]')).toContainText('DevOps');
  });
});

test.describe('Tin AI', () => {
  test('API lỗi thì hiện bài mẫu và lọc theo chủ đề', async ({ page }) => {
    await page.goto('/tin-ai');
    await expect(page.locator('[data-label]')).toHaveText('BÀI MẪU');
    await expect(page.locator('.it')).toHaveCount(7);
    await page.getByRole('button', { name: 'LLM', exact: true }).click();
    await expect(page.locator('.it')).toHaveCount(2);
    await expect(page.locator('[data-pos]')).toHaveText('1 / 2');
    await page.getByRole('button', { name: 'Bài sau' }).click();
    await expect(page.locator('[data-pos]')).toHaveText('2 / 2');
  });

  test('trang chủ cũng rơi về bài mẫu', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-news] .news-card')).toHaveCount(3);
    await expect(page.locator('[data-news-note]')).toContainText('bài mẫu');
  });
});

test.describe('Di động 390px', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('thanh tab dưới đáy và bottom sheet', async ({ page }) => {
    await page.goto('/viec-lam');
    await expect(page.locator('.mtab')).toBeVisible();
    await expect(page.locator('.main-nav')).toBeHidden();
    await page.locator('.jc[data-job]').first().click();
    const sheet = page.getByRole('dialog');
    await expect(sheet).toBeVisible();
    const box = await sheet.boundingBox();
    expect(Math.round(box.y + box.height)).toBeGreaterThanOrEqual(843);
    expect(Math.round(box.width)).toBe(390);
    await page.mouse.click(195, 40);
    await expect(sheet).toBeHidden();
  });
});
