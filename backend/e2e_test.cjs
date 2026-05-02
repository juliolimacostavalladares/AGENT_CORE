const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
puppeteer.use(StealthPlugin());

(async () => {
  console.log('Launching browser for E2E Test...');
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  try {
    const page = await browser.newPage();
    page.on('console', msg => console.log('BROWSER LOG:', msg.text()));
    page.on('pageerror', error => console.log('BROWSER ERROR:', error.message));
    
    // 1. Register a new user
    console.log('Navigating to http://localhost:3004/register ...');
    await page.goto('http://localhost:3004/register', { waitUntil: 'networkidle0' });
    
    console.log('Registering test user...');
    const email = `test_${Date.now()}@test.com`;
    const inputs = await page.$$('input');
    await inputs[0].type('Test User'); // Name
    await inputs[1].type(email); // Email
    await inputs[2].type('password123'); // Password
    
    await page.click('button[type="submit"]');
    console.log('Wait for login redirect...');
    await page.waitForNavigation({ waitUntil: 'networkidle0' });
    console.log('Logged in. URL:', page.url());

    // 2. Navigate to Scripts
    console.log('Navigating to Scripts page...');
    await page.goto('http://localhost:3004/scripts', { waitUntil: 'networkidle0' });

    // 3. Click "New Script" button
    console.log('Finding "New Script" button...');
    await page.waitForSelector('button');
    const buttons = await page.$$('button');
    let newScriptBtn;
    for (let btn of buttons) {
      const text = await page.evaluate(el => el.textContent, btn);
      if (text && text.includes('New Script')) {
        newScriptBtn = btn;
        break;
      }
    }
    
    if (!newScriptBtn) {
        throw new Error('New Script button not found! Is the page loaded correctly?');
    }
    await newScriptBtn.click();
    console.log('Clicked "New Script"');
    
    // 4. Fill form
    await new Promise(r => setTimeout(r, 1000)); // wait for modal
    console.log('Filling out script form...');
    const modalInputs = await page.$$('input[type="text"]');
    await modalInputs[0].type('E2E Test Script');
    await modalInputs[1].type('Automated regression test');
    
    const textareas = await page.$$('textarea');
    if (textareas.length > 0) {
        await textareas[0].click({clickCount: 3});
        await textareas[0].press('Backspace');
        await textareas[0].type("log('Starting test...'); setTimeout(() => log('Test completed!'), 1000);");
    }
    
    // 5. Create
    const modalButtons = await page.$$('button');
    let createBtn;
    for (let btn of modalButtons) {
      const text = await page.evaluate(el => el.textContent, btn);
      if (text === 'Create') {
        createBtn = btn;
        break;
      }
    }
    await createBtn.click();
    console.log('Clicked Create');
    
    // 6. Select the script
    await new Promise(r => setTimeout(r, 1500));
    console.log('Finding created script...');
    const scriptElements = await page.$$('.cursor-pointer');
    let foundScript = false;
    for (let el of scriptElements) {
        const text = await page.evaluate(e => e.textContent, el);
        if (text.includes('E2E Test Script')) {
            await el.click();
            foundScript = true;
            break;
        }
    }
    
    if (!foundScript) {
        throw new Error('Script not found in the list after creation');
    }
    
    // 7. Click Run
    console.log('Clicking Run on the script panel...');
    await new Promise(r => setTimeout(r, 500));
    
    const runBtns = await page.$$('button');
    let runBtn;
    for (let btn of runBtns) {
      const text = await page.evaluate(el => el.textContent, btn);
      if (text === 'Run') {
        runBtn = btn;
      }
    }
    await runBtn.click();
    
    // 8. Verify SSE Logs appear
    console.log('Waiting for SSE logs to appear in Terminal...');
    let success = false;
    for(let i = 0; i < 20; i++) {
        await new Promise(r => setTimeout(r, 1000));
        const terminalText = await page.evaluate(() => {
            const terminal = document.querySelector('.bg-\\[\\#0a0a0a\\]');
            return terminal ? terminal.innerText : '';
        });
        
        if (terminalText.includes('Test completed!')) {
            success = true;
            break;
        }
    }
    
    if (success) {
        console.log('✅ SUCCESS: "Test completed!" found in Terminal! SSE streaming works perfectly!');
    } else {
        throw new Error('Failed to see real-time logs in Terminal. SSE stream might be failing.');
    }
    
  } catch (err) {
    console.error('❌ Test failed:', err.message);
  } finally {
    await browser.close();
  }
})();
