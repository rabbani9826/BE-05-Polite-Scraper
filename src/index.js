const fs = require("fs");
const path = require("path");

// Website configuration
const PAGE_URL = "https://books.toscrape.com/";

const CACHE_DIR = path.join(__dirname, "..", "cache");
const CACHE_FILE = path.join(CACHE_DIR, "catalogue-page-1.html");

// Identify our scraper
const USER_AGENT =
    "FlyRankInternship-BE05/1.0 (educational web scraper)";

// Fetch and cache HTML
async function fetchAndCachePage() {
    try {
        // Ensure cache directory exists
        fs.mkdirSync(CACHE_DIR, { recursive: true });

        // Check whether cached HTML already exists
        if (fs.existsSync(CACHE_FILE)) {
            const cachedHTML = fs.readFileSync(CACHE_FILE, "utf-8");

            console.log("CACHE HIT");
            console.log(`Response size: ${Buffer.byteLength(cachedHTML)} bytes`);

            return cachedHTML;
        }

        console.log("FETCH: Downloading catalogue page...");

        // Request website with timeout
        const response = await fetch(PAGE_URL, {
            method: "GET",
            headers: {
                "User-Agent": USER_AGENT,
            },
            signal: AbortSignal.timeout(10000),
        });

        // Check HTTP status
        if (response.status !== 200) {
            throw new Error(
                `HTTP request failed with status: ${response.status}`
            );
        }

        // Read HTML response
        const html = await response.text();

        // Save HTML to cache
        fs.writeFileSync(CACHE_FILE, html, "utf-8");

        console.log("FETCH SUCCESS");
        console.log(`Response size: ${Buffer.byteLength(html)} bytes`);
        console.log(`Saved to: ${CACHE_FILE}`);

        return html;

    } catch (error) {
        console.error("SCRAPER ERROR:", error.message);
        process.exitCode = 1;
    }
}

// Run scraper
fetchAndCachePage();