const fs = require("fs");
const path = require("path");
const cheerio = require("cheerio");

// Website configuration
const BASE_URL = "https://books.toscrape.com/";

const CACHE_DIR = path.join(__dirname, "..", "cache");
const OUTPUT_DIR = path.join(__dirname, "..", "output");

const USER_AGENT =
    "FlyRankInternship-BE05/1.0 (educational web scraper)";

// Wait between real website requests
const sleep = (ms) =>
    new Promise((resolve) => setTimeout(resolve, ms));

// Fetch HTML or read from cache
async function getPage(url, filename) {
    const cacheFile = path.join(CACHE_DIR, filename);

    // Use cached HTML if available
    if (fs.existsSync(cacheFile)) {
        const html = fs.readFileSync(cacheFile, "utf-8");

        console.log(`CACHE HIT: ${filename}`);
        return html;
    }

    // Wait before making a real request
    await sleep(500);

    console.log(`FETCH: ${url}`);

    const response = await fetch(url, {
        method: "GET",
        headers: {
            "User-Agent": USER_AGENT,
        },
        signal: AbortSignal.timeout(10000),
    });

    if (response.status !== 200) {
        throw new Error(
            `HTTP ${response.status} while fetching ${url}`
        );
    }

    const html = await response.text();

    fs.writeFileSync(cacheFile, html, "utf-8");

    console.log(`FETCH SUCCESS: ${filename}`);
    console.log(`Response size: ${Buffer.byteLength(html)} bytes`);

    return html;
}

// Discover books across three catalogue pages
async function discoverBooks() {
    try {
        fs.mkdirSync(CACHE_DIR, { recursive: true });
        fs.mkdirSync(OUTPUT_DIR, { recursive: true });

        let currentUrl = BASE_URL;
        let cataloguePages = 0;

        const allBookUrls = new Set();

        while (currentUrl && cataloguePages < 3) {
            cataloguePages++;

            console.log(`\nProcessing catalogue page ${cataloguePages}`);

            const filename = `catalogue-page-${cataloguePages}.html`;

            const html = await getPage(currentUrl, filename);

            const $ = cheerio.load(html);

            // Extract book links
            $(".product_pod h3 a").each((index, element) => {
                const href = $(element).attr("href");

                if (href) {
                    const absoluteUrl = new URL(href, currentUrl).href;
                    allBookUrls.add(absoluteUrl);
                }
            });

            // Find the catalogue's own Next link
            const nextLink = $("li.next a").attr("href");

            if (nextLink) {
                currentUrl = new URL(nextLink, currentUrl).href;
            } else {
                currentUrl = null;
            }
        }

        // Save discovered URLs
        const bookUrls = Array.from(allBookUrls);

        const outputFile = path.join(
            OUTPUT_DIR,
            "discovered-urls.json"
        );

        fs.writeFileSync(
            outputFile,
            JSON.stringify(bookUrls, null, 2),
            "utf-8"
        );

        // Print assignment checkpoint
        console.log("\n========== STAGE 2 REPORT ==========");
        console.log(`catalogue_pages=${cataloguePages}`);
        console.log(`discovered=${bookUrls.length}`);
        console.log(`unique_urls=${allBookUrls.size}`);
        console.log(`Saved to: ${outputFile}`);
        console.log("===================================");

    } catch (error) {
        console.error("SCRAPER ERROR:", error.message);
        process.exitCode = 1;
    }
}

// Run scraper
discoverBooks();