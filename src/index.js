const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const cheerio = require("cheerio");

const { extractBookDetails } = require("./extractor");

// Project paths
const BASE_URL = "https://books.toscrape.com/";

const CACHE_DIR = path.join(__dirname, "..", "cache");
const OUTPUT_DIR = path.join(__dirname, "..", "output");

const URLS_FILE = path.join(
    OUTPUT_DIR,
    "discovered-urls.json"
);

const RAW_OUTPUT = path.join(
    OUTPUT_DIR,
    "raw-books.json"
);

// Identify our scraper
const USER_AGENT =
    "FlyRankInternship-BE05/1.0 (educational web scraper)";

// Delay between real requests
const sleep = (ms) =>
    new Promise((resolve) => setTimeout(resolve, ms));

// Generate a unique cache filename for each URL
function getCacheFilename(url) {
    const hash = crypto
        .createHash("sha256")
        .update(url)
        .digest("hex");

    return `book-${hash}.html`;
}

// Fetch HTML or reuse cached HTML
async function getPage(url, filename) {
    const cacheFile = path.join(CACHE_DIR, filename);

    // Check cache first
    if (fs.existsSync(cacheFile)) {
        console.log(`CACHE HIT: ${filename}`);

        return fs.readFileSync(cacheFile, "utf-8");
    }

    // Wait before a real network request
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
            `HTTP ${response.status}: ${url}`
        );
    }

    const html = await response.text();

    fs.writeFileSync(cacheFile, html, "utf-8");

    console.log(`FETCH SUCCESS: ${filename}`);

    return html;
}

// Identify which catalogue page contains each book
function buildSourcePageMap() {
    const sourceMap = new Map();

    for (let page = 1; page <= 3; page++) {
        const catalogueFile = path.join(
            CACHE_DIR,
            `catalogue-page-${page}.html`
        );

        if (!fs.existsSync(catalogueFile)) {
            throw new Error(
                `Missing catalogue cache: ${catalogueFile}`
            );
        }

        const html = fs.readFileSync(
            catalogueFile,
            "utf-8"
        );

        const $ = cheerio.load(html);

        const sourcePage =
            page === 1 ?
            BASE_URL :
            new URL(
                `catalogue/page-${page}.html`,
                BASE_URL
            ).href;

        $(".product_pod h3 a").each((index, element) => {
            const href = $(element).attr("href");

            if (href) {
                const productUrl = new URL(
                    href,
                    sourcePage
                ).href;

                sourceMap.set(productUrl, sourcePage);
            }
        });
    }

    return sourceMap;
}

// Main extraction process
async function extractAllBooks() {
    try {
        fs.mkdirSync(CACHE_DIR, { recursive: true });
        fs.mkdirSync(OUTPUT_DIR, { recursive: true });

        // Read discovered URLs
        if (!fs.existsSync(URLS_FILE)) {
            throw new Error(
                "discovered-urls.json not found. Complete Stage 2 first."
            );
        }

        const bookUrls = JSON.parse(
            fs.readFileSync(URLS_FILE, "utf-8")
        );

        console.log(`Total discovered URLs: ${bookUrls.length}`);

        // Build source page mapping
        const sourcePageMap = buildSourcePageMap();

        const rawBooks = [];

        let successfulPages = 0;

        // Visit every book page
        for (let i = 0; i < bookUrls.length; i++) {
            const productUrl = bookUrls[i];

            console.log(
                `\nProcessing book ${i + 1}/${bookUrls.length}`
            );

            const filename = getCacheFilename(productUrl);

            try {
                // Fetch or load cached detail HTML
                const html = await getPage(
                    productUrl,
                    filename
                );

                // Find the source catalogue page
                const sourcePage =
                    sourcePageMap.get(productUrl) || null;

                // Extract all eight raw fields
                const book = extractBookDetails(
                    html,
                    productUrl,
                    sourcePage
                );

                rawBooks.push(book);

                successfulPages++;

            } catch (error) {
                console.error(
                    `FAILED: ${productUrl}`,
                    error.message
                );
            }
        }

        // Save raw records
        fs.writeFileSync(
            RAW_OUTPUT,
            JSON.stringify(rawBooks, null, 2),
            "utf-8"
        );

        // Print Stage 3 report
        console.log("\n========== STAGE 3 REPORT ==========");
        console.log(`discovered_urls=${bookUrls.length}`);
        console.log(`detail_pages=${successfulPages}`);
        console.log(`raw_records=${rawBooks.length}`);
        console.log(`failed_pages=${bookUrls.length - successfulPages}`);
        console.log(`Saved to: ${RAW_OUTPUT}`);
        console.log("====================================");

        // Display one sample record
        if (rawBooks.length > 0) {
            console.log("\nSAMPLE RAW RECORD:");
            console.log(
                JSON.stringify(rawBooks[0], null, 2)
            );
        }

    } catch (error) {
        console.error("SCRAPER ERROR:", error.message);
        process.exitCode = 1;
    }
}

// Start scraper
extractAllBooks();