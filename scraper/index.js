const { chromium } = require('playwright');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error("Missing Supabase credentials (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY).");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:109.0) Gecko/20100101 Firefox/121.0'
];

function getRandomUserAgent() {
  return USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];
}

async function randomDelay(min = 1000, max = 3000) {
  const delay = Math.floor(Math.random() * (max - min + 1)) + min;
  return new Promise(resolve => setTimeout(resolve, delay));
}

// Attempts to clear cookie consent modals that might block the UI.
async function handleCookieConsent(page) {
  try {
    const acceptTexts = [/pranoj/i, /accept/i, /lejo/i, /dakord/i, /pajtohem/i];
    for (const text of acceptTexts) {
      const btn = page.getByText(text, { exact: false }).first();
      if (await btn.isVisible({ timeout: 2000 })) {
        await btn.click();
        await randomDelay(500, 1000);
        console.log(`Accepted cookie consent using text: ${text}`);
      }
    }
  } catch (error) {
    // Ignore errors if cookie banners aren't found
  }
}

// Scrapes a specific store based on configuration
async function scrapeStore(browser, store) {
  console.log(`\n--- Scraping Store: ${store.name} ---`);
  
  const context = await browser.newContext({
    userAgent: getRandomUserAgent(),
    viewport: { width: 1280, height: 720 }
  });
  const page = await context.newPage();
  
  let apiDeals = [];
  
  // Strategy 1: Setup API Interception
  page.on('response', async (response) => {
    if (response.request().resourceType() === 'fetch' || response.request().resourceType() === 'xhr') {
      const url = response.url();
      if (url.includes('.json') || response.headers()['content-type']?.includes('application/json')) {
        try {
          const json = await response.json();
          // Heuristic to find arrays of products in the JSON payload
          // This must be tailored per store on a real app; given we want resilience, we look for typical patterns
          let items = Array.isArray(json) ? json : null;
          if (!items) {
            // Traverse object looking for arrays that look like products
            for (const key in json) {
              if (Array.isArray(json[key]) && json[key].length > 0 && typeof json[key][0] === 'object') {
                items = json[key];
                break;
              }
            }
          }
          
          if (items && items.length > 0) {
            // Rough generic extraction mapping (modify based on specific store APIs)
            for (const item of items) {
              const title = item.name || item.title || item.product_name;
              const image_url = item.image || item.image_url || item.thumbnail;
              const deal_link = item.url || item.link || item.product_url;
              
              if (title && image_url) {
                apiDeals.push({
                  store_id: store.id,
                  title: store.name, // Format requested by schema
                  subtitle: String(title).trim(),
                  image_url: String(image_url),
                  deal_link: deal_link ? (deal_link.startsWith('http') ? deal_link : new URL(deal_link, store.url).href) : store.url
                });
              }
            }
          }
        } catch (e) {
          // Ignore parsing errors for non-product APIs
        }
      }
    }
  });

  try {
    await page.goto(store.url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await randomDelay(2000, 4000);
    await handleCookieConsent(page);
    
    // Scroll down to trigger lazy loading / API requests
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
    await randomDelay(2000, 3000);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await randomDelay(2000, 3000);
    
    let dealsToUpsert = [];

    if (apiDeals.length > 0) {
      console.log(`[API Interception] Successfully extracted ${apiDeals.length} deals.`);
      dealsToUpsert = apiDeals;
    } else {
      console.log(`[DOM Scraping] API interception failed or not applicable. Falling back to DOM extraction...`);
      // Strategy 2: DOM Scraping Fallback
      // Try resilient locators
      
      const deals = [];
      // Attempt 1: Data Attributes
      let locators = await page.locator('[data-testid*="product"], [data-sku], article').all();
      
      if (locators.length === 0) {
        // Attempt 2: Structural fallback
        locators = await page.locator('#main-product-grid > div, .products-grid > div').all();
      }
      
      for (const loc of locators) {
        try {
          // Extract Image
          const imgLocator = loc.locator('img');
          let image_url = null;
          if (await imgLocator.count() > 0) {
             image_url = await imgLocator.first().getAttribute('src') || await imgLocator.first().getAttribute('data-src');
          }
          
          // Extract title (usually headings or links inside the product card)
          const titleLocator = loc.locator('h2, h3, [role="heading"], a.product-title');
          let subtitle = null;
          if (await titleLocator.count() > 0) {
             subtitle = await titleLocator.first().innerText();
          }

          // Extract link
          const linkLocator = loc.locator('a');
          let deal_link = store.url;
          if (await linkLocator.count() > 0) {
            const rawLink = await linkLocator.first().getAttribute('href');
            if (rawLink) {
                deal_link = rawLink.startsWith('http') ? rawLink : new URL(rawLink, store.url).href;
            }
          }

          if (image_url && subtitle) {
            deals.push({
              store_id: store.id,
              title: store.name,
              subtitle: subtitle.trim(),
              image_url: image_url.startsWith('http') ? image_url : new URL(image_url, store.url).href,
              deal_link: deal_link
            });
          }
        } catch (e) {
          // Skip card if extraction fails
        }
      }
      
      console.log(`[DOM Scraping] Extracted ${deals.length} deals.`);
      dealsToUpsert = deals;
    }

    // Upsert into Supabase
    if (dealsToUpsert.length > 0) {
      // Basic deduplication based on deal_link
      const uniqueDealsMap = new Map();
      dealsToUpsert.forEach(d => uniqueDealsMap.set(d.deal_link, d));
      const uniqueDeals = Array.from(uniqueDealsMap.values());
      
      const { data, error } = await supabase
        .from('deals')
        .upsert(uniqueDeals, { onConflict: 'deal_link', ignoreDuplicates: true });
        
      if (error) {
        console.error(`Failed to upsert deals for ${store.name}:`, error.message);
      } else {
        console.log(`Upserted ${uniqueDeals.length} deals for ${store.name} into database.`);
      }
    } else {
      console.log(`No deals extracted for ${store.name}.`);
    }

  } catch (err) {
    console.error(`Error scraping ${store.name}:`, err.message);
  } finally {
    await context.close();
  }
}

async function run() {
  console.log("Starting Kape Oferten Scraper Pipeline...");

  // Load stores from Database
  const { data: stores, error } = await supabase.from('stores').select('*');
  if (error || !stores || stores.length === 0) {
    console.error("Failed to load stores from database or zero stores found. Exiting.", error?.message);
    process.exit(1);
  }

  console.log(`Loaded ${stores.length} stores to scrape.`);

  const browser = await chromium.launch({ headless: true });

  for (const store of stores) {
    await scrapeStore(browser, store);
    await randomDelay(3000, 6000); // Delay between scraping different sites
  }

  await browser.close();
  console.log("Pipeline finished.");
}

run();
