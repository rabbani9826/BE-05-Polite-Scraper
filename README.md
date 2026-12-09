# BE-05: The Polite Scraper

## Project Overview

A polite web scraping project developed for the FlyRank Backend AI Engineering Internship – Week 5.

The project collects book information from Books to Scrape, normalizes the extracted data, validates records and stores clean JSON output.

## Target Classification

- **Target:** https://books.toscrape.com/
- **Website type:** Public web scraping practice sandbox.
- **Purpose:** Educational web scraping and development testing.
- **Scope:** First 3 catalogue pages only (60 books).
- **Data collected:** Book title, product URL, price, availability, rating, description, source page and fetch timestamp.

### Why is this appropriate?

Books to Scrape is a fictional bookstore explicitly designed for people to practise web scraping.

### Robots.txt Check

URL: https://books.toscrape.com/robots.txt

Result: HTTP 404 Not Found.

No robots file found.

The website returned a 404 response when requesting
robots.txt. This result is documented as part of the
target classification.

### Scraping Ethics

I will not reuse this code on another site without checking its rules and terms first.

I will use an identifying User-Agent, respect request delays, implement timeouts and collect only the required data.