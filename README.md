# BE-05: The Polite Scraper

A polite web scraping project developed for the **FlyRank Backend AI Engineering Internship – Week 5**.

## Project Overview

This project collects book information from Books to Scrape using Node.js and Cheerio. It discovers catalogue URLs, extracts book details, validates and normalizes records, and generates structured JSON output.

## Target Classification

- **Target:** https://books.toscrape.com/
- **Website type:** Public web scraping practice sandbox
- **Purpose:** Educational web scraping and development testing
- **Scope:** First 3 catalogue pages (60 books)
- **Data collected:** Book title, product URL, price, availability, rating, description, source page and fetch timestamp.

## Technologies Used

- Node.js
- JavaScript
- Cheerio
- Zod
- Git and GitHub
- JSON

## Project Stages

### Stage 0 – Target Classification

Identified the scraping target, checked its robots.txt endpoint and documented the scraping ethics.

### Stage 1 – Fetch and Cache HTML

- Downloaded the catalogue HTML.
- Implemented local HTML caching.
- Avoided unnecessary repeated network requests.

### Stage 2 – Discover Catalogue URLs

- Processed three catalogue pages.
- Extracted product URLs.
- Removed duplicate URLs.
- Saved discovered URLs to `output/discovered-urls.json`.

### Stage 3 – Extract Book Details

- Visited individual book pages.
- Extracted book information using Cheerio.
- Saved raw extracted records to `output/raw-books.json`.

### Stage 4 – Normalize and Validate Records

- Validated extracted records using Zod.
- Converted price text into numeric GBP values.
- Generated valid and invalid record outputs.
- Saved results to JSON files.

### Stage 5 – Retry and Execution Reporting

- Implemented retry and request timeout configuration.
- Added polite request delays.
- Generated an execution report.
- Recorded successful and failed pages.

## Project Structure

```text
BE-05-Polite-Scraper/
│
├── cache/
│   └── Cached HTML files
│
├── output/
│   ├── discovered-urls.json
│   ├── raw-books.json
│   ├── books.json
│   ├── errors.json
│   └── run-report.json
│
├── src/
│   ├── index.js
│   ├── extractor.js
│   └── validate.js
│
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

## Installation

Clone the repository:

```bash
git clone https://github.com/rabbani9826/BE-05-Polite-Scraper.git
```

Navigate to the project:

```bash
cd BE-05-Polite-Scraper
```

Install dependencies:

```bash
npm install
```

## Execution

Run the scraper:

```bash
node src/index.js
```

Run data validation:

```bash
node src/validate.js
```

## Execution Results

Latest recorded Stage 5 execution:

| Metric | Result |
|---|---:|
| Discovered URLs | 60 |
| Successful pages | 60 |
| Failed pages | 0 |
| Raw records | 60 |
| Execution duration | 0.61 seconds |
| Status | SUCCESS |

## Output Files

- `discovered-urls.json` – Discovered product URLs.
- `raw-books.json` – Extracted raw book records.
- `books.json` – Normalized and validated records.
- `errors.json` – Validation error records.
- `run-report.json` – Execution statistics and configuration.

## Repository

GitHub: https://github.com/rabbani9826/BE-05-Polite-Scraper

## Author

**Shaik Rabbani**

FlyRank Backend AI Engineering Internship – Week 5

## Disclaimer

This project is developed for educational purposes using the Books to Scrape practice website. Scraping should always be performed responsibly, with appropriate request delays and respect for website terms and policies.