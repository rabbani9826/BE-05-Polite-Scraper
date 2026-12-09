const fs = require("fs");
const path = require("path");
const { z } = require("zod");

// File paths
const OUTPUT_DIR = path.join(__dirname, "..", "output");

const RAW_FILE = path.join(OUTPUT_DIR, "raw-books.json");
const BOOKS_FILE = path.join(OUTPUT_DIR, "books.json");
const ERRORS_FILE = path.join(OUTPUT_DIR, "errors.json");

// Define the finished book record schema
const BookSchema = z.object({
    title: z.string().min(1),

    product_url: z.string().url().refine(
        (url) => url.startsWith("https://"),
        "Product URL must use HTTPS"
    ),

    price_text: z.string().min(1),

    price_gbp: z.number().positive(),

    availability_text: z.string().min(1),

    rating_text: z.string().min(1),

    description: z.string().nullable(),

    source_page: z.string().url(),

    fetched_at: z.string().datetime(),
});

// Convert price text into a number
function normalizePrice(priceText) {
    const match = priceText.match(/£\s*(\d+(?:\.\d{1,2})?)/);

    if (!match) {
        throw new Error(`Invalid price: ${priceText}`);
    }

    return Number(match[1]);
}

// Validate and store records
function validateAndStore() {
    if (!fs.existsSync(RAW_FILE)) {
        throw new Error("raw-books.json not found");
    }

    const rawBooks = JSON.parse(
        fs.readFileSync(RAW_FILE, "utf-8")
    );

    const validBooks = [];
    const invalidBooks = [];

    // Track unique product URLs
    const seenUrls = new Set();

    for (const rawBook of rawBooks) {
        try {
            const normalizedBook = {
                ...rawBook,
                price_gbp: normalizePrice(rawBook.price_text),
            };

            // Validate against Zod schema
            const result = BookSchema.safeParse(normalizedBook);

            if (!result.success) {
                invalidBooks.push({
                    record: rawBook,
                    reason: result.error.issues.map(
                        (issue) =>
                        `${issue.path.join(".")}: ${issue.message}`
                    ),
                });

                continue;
            }

            // Remove duplicate URLs
            if (seenUrls.has(result.data.product_url)) {
                continue;
            }

            seenUrls.add(result.data.product_url);
            validBooks.push(result.data);

        } catch (error) {
            invalidBooks.push({
                record: rawBook,
                reason: [error.message],
            });
        }
    }

    // Save clean records
    fs.writeFileSync(
        BOOKS_FILE,
        JSON.stringify(validBooks, null, 2),
        "utf-8"
    );

    // Save invalid records and reasons
    fs.writeFileSync(
        ERRORS_FILE,
        JSON.stringify(invalidBooks, null, 2),
        "utf-8"
    );

    // Print validation report
    console.log("\n========== STAGE 4 REPORT ==========");
    console.log(`raw_records=${rawBooks.length}`);
    console.log(`valid_records=${validBooks.length}`);
    console.log(`invalid_records=${invalidBooks.length}`);
    console.log(`unique_urls=${seenUrls.size}`);
    console.log(`Saved: ${BOOKS_FILE}`);
    console.log(`Saved: ${ERRORS_FILE}`);
    console.log("====================================");

    // Show a sample clean record
    if (validBooks.length > 0) {
        console.log("\nSAMPLE VALID RECORD:");
        console.log(
            JSON.stringify(validBooks[0], null, 2)
        );
    }
}

// Execute
try {
    validateAndStore();
} catch (error) {
    console.error("VALIDATION ERROR:", error.message);
    process.exitCode = 1;
}