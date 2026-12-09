const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const cheerio = require("cheerio");

const { extractBookDetails } = require("./extractor");

// Project paths
const BASE_URL = "https://books.toscrape.com/";

const CACHE_DIR = path.join(__dirname, "..", "cache");
const OUTPUT_DIR = path.join(__dirname, "..", "output");

const URLS_FILE = path.join(OUTPUT_DIR, "discovered-urls.json");
const RAW_OUTPUT = path.join(OUTPUT_DIR, "raw-books.json");
const REPORT_FILE = path.join(OUTPUT_DIR, "run-report.json");

// Scraper identity
const USER_AGENT =
    "FlyRankInternship-BE05/1.0 (educational web scraper)";

// Reliability settings
const MAX_RETRIES = 3;
const REQUEST_TIMEOUT = 10000;
const POLITE_DELAY = 500;

// Sleep helper
const sleep = (ms) =>
    new Promise((resolve) => setTimeout(resolve, ms));

// Generate unique cache filename
function getCacheFilename(url) {
    return crypto
        .createHash("sha256")
        .update(url)
        .digest("hex")
        .replace(/^/, "book-") + ".html";
}

// Fetch with retries and caching
async function getPage(url, filename) {
    const cacheFile = path.join(CACHE_DIR, filename);

    // Reuse cached HTML
    if (fs.existsSync(cacheFile)) {
        console.log(`CACHE HIT: ${filename}`);

        return fs.readFileSync(cacheFile, "utf-8");
    }

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
        try {
            // Polite delay before network request
            await sleep(POLITE_DELAY);

            console.log(
                `FETCH ATTEMPT ${attempt}/${MAX_RETRIES}: ${url}`
            );

            const response = await fetch(url, {
                method: "GET",
                headers: {
                    "User-Agent": USER_AGENT,
                },
                signal: AbortSignal.timeout(REQUEST_TIMEOUT),
            });

            if (!response.ok) {
                const error = new Error(
                    `HTTP ${response.status}: ${url}`
                );

                // Retry rate limits and server errors
                if (
                    response.status === 429 ||
                    response.status >= 500
                ) {
                    throw error;
                }

                // Client errors are not normally retryable
                error.retryable = false;
                throw error;
            }

            const html = await response.text();

            // Save successful response to cache
            fs.writeFileSync(cacheFile, html, "utf-8");

            console.log(`FETCH SUCCESS: ${filename}`);

            return html;

        } catch (error) {
            console.error(
                `ATTEMPT ${attempt} FAILED: ${error.message}`
            );

            const isLastAttempt = attempt === MAX_RETRIES;
            const isRetryable = error.retryable !== false;

            if (isLastAttempt || !isRetryable) {
                throw error;
            }

            // Exponential backoff
            const retryDelay = 1000 * Math.pow(2, attempt - 1);

            console.log(
                `Retrying in ${retryDelay} ms...`
            );

            await sleep(retryDelay);
        }
    }

    throw new Error(`All retries exhausted: ${url}`);
}

// Build source catalogue mapping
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
    const startTime = Date.now();

    const failedPages = [];
    const rawBooks = [];

    let successfulPages = 0;

    try {
        fs.mkdirSync(CACHE_DIR, { recursive: true });
        fs.mkdirSync(OUTPUT_DIR, { recursive: true });

        if (!fs.existsSync(URLS_FILE)) {
            throw new Error(
                "discovered-urls.json not found. Complete Stage 2 first."
            );
        }

        const bookUrls = JSON.parse(
            fs.readFileSync(URLS_FILE, "utf-8")
        );

        if (!Array.isArray(bookUrls)) {
            throw new Error(
                "discovered-urls.json must contain an array."
            );
        }

        console.log(
            `Total discovered URLs: ${bookUrls.length}`
        );

        const sourcePageMap = buildSourcePageMap();

        // Process each book independently
        for (let i = 0; i < bookUrls.length; i++) {
            const productUrl = bookUrls[i];

            console.log(
                `\nProcessing book ${i + 1}/${bookUrls.length}`
            );

            try {
                const filename = getCacheFilename(productUrl);

                const html = await getPage(
                    productUrl,
                    filename
                );

                const sourcePage =
                    sourcePageMap.get(productUrl) || null;

                const book = extractBookDetails(
                    html,
                    productUrl,
                    sourcePage
                );

                rawBooks.push(book);
                successfulPages++;

            } catch (error) {
                console.error(
                    `BOOK FAILED: ${productUrl}`
                );

                failedPages.push({
                    url: productUrl,
                    error: error.message,
                    timestamp: new Date().toISOString(),
                });

                // Continue to the next book
                continue;
            }
        }

        // Save raw extracted records
        fs.writeFileSync(
            RAW_OUTPUT,
            JSON.stringify(rawBooks, null, 2),
            "utf-8"
        );

    } catch (error) {
        console.error(
            "FATAL SCRAPER ERROR:",
            error.message
        );

        failedPages.push({
            url: null,
            error: error.message,
            type: "fatal",
            timestamp: new Date().toISOString(),
        });

    } finally {
        // Generate execution report
        const endTime = Date.now();

        const totalDuration = (
            (endTime - startTime) / 1000
        ).toFixed(2);

        const discoveredCount =
            fs.existsSync(URLS_FILE) ?
            JSON.parse(
                fs.readFileSync(URLS_FILE, "utf-8")
            ).length :
            0;

        const report = {
            project: "BE-05 The Polite Scraper",
            started_at: new Date(startTime).toISOString(),
            completed_at: new Date(endTime).toISOString(),
            duration_seconds: Number(totalDuration),

            discovered_urls: discoveredCount,
            successful_pages: successfulPages,
            failed_pages: failedPages.length,
            raw_records: rawBooks.length,

            retries_per_request: MAX_RETRIES,
            request_timeout_ms: REQUEST_TIMEOUT,
            polite_delay_ms: POLITE_DELAY,

            failures: failedPages,
            status: failedPages.length === 0 ?
                "SUCCESS" :
                successfulPages > 0 ?
                "PARTIAL_SUCCESS" :
                "FAILED",
        };

        fs.writeFileSync(
            REPORT_FILE,
            JSON.stringify(report, null, 2),
            "utf-8"
        );

        console.log("\n========== STAGE 5 REPORT ==========");

        console.log(
            `discovered_urls=${report.discovered_urls}`
        );

        console.log(
            `successful_pages=${report.successful_pages}`
        );

        console.log(
            `failed_pages=${report.failed_pages}`
        );

        console.log(
            `raw_records=${report.raw_records}`
        );

        console.log(
            `duration_seconds=${report.duration_seconds}`
        );

        console.log(`status=${report.status}`);

        console.log(`Report saved: ${REPORT_FILE}`);

        console.log("====================================");
    }
}

// Start scraper
extractAllBooks();