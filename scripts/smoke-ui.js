const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({
    executablePath: 'C:\\Users\\Aakarshh\\AppData\\Local\\ms-playwright\\chromium_headless_shell-1217\\chrome-headless-shell-win64\\chrome-headless-shell.exe'
  });
  const page = await browser.newPage();

  try {
    const testName = 'ZoeTest';
    // Use Playwright request context to perform login and reuse the session cookie
    const apiContext = await browser.newContext();
    const apiRes = await apiContext.request.post('http://localhost:3000/api/auth/login', {
      data: { username: testName }
    });
    if (apiRes.status() !== 200) {
      throw new Error('Login API failed: ' + apiRes.status());
    }
    const cookies = await apiContext.cookies('http://localhost:3000');
    await page.context().addCookies(cookies.map(c => ({
      name: c.name,
      value: c.value,
      domain: c.domain || 'localhost',
      path: c.path,
      expires: c.expires,
      httpOnly: c.httpOnly,
      secure: c.secure,
      sameSite: c.sameSite
    })));

    console.log('→ Opening app with session cookie');
    page.on('console', msg => console.log('PAGE LOG>', msg.text()));
    await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });

    await page.waitForSelector('#auth-container', { state: 'attached', timeout: 5000 });
    const authHtml = await page.evaluate(() => document.getElementById('auth-container')?.innerHTML);
    console.log('→ auth-container html after login:', authHtml);

    console.log('→ Scrolling viewport to top-left and clicking first checkbox');
    await page.evaluate(() => {
      const vp = document.getElementById('viewport');
      if (vp) vp.scrollTo(0, 0);
    });

    await page.waitForSelector('input[type=checkbox]', { timeout: 5000 });
    await page.click('input[type=checkbox]');

    console.log('→ Waiting briefly for activity log update (and dumping contents)');
    await page.waitForTimeout(2000);
    const logHtml = await page.evaluate(() => document.getElementById('activity-log')?.innerHTML);
    console.log('→ activity-log html after toggle:', logHtml);

    // Then check explicitly for username in log entries
    const found = await page.evaluate((name) => {
      const entries = document.querySelectorAll('.log-entry');
      return Array.from(entries).some(e => e.textContent.includes(name));
    }, testName);
    if (!found) throw new Error('Username not found in activity log after toggle');

    console.log('✅ Smoke test passed: activity log shows username');
    await browser.close();
    process.exit(0);
  } catch (err) {
    console.error('❌ Smoke test failed:', err);
    await browser.close();
    process.exit(1);
  }
})();
