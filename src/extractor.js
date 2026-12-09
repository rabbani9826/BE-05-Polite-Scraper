const cheerio = require("cheerio");

function extractBookDetails(html, productUrl, sourcePage) {
    const $ = cheerio.load(html);

    const title = $("div.product_main h1").text().trim();

    const priceText = $("p.price_color").first().text().trim();

    const availabilityText = $("p.instock.availability")
        .text()
        .replace(/\s+/g, " ")
        .trim();

    const ratingClasses = $("p.star-rating").attr("class") || "";
    const ratingText = ratingClasses.split(" ")[1] || null;

    const descriptionText = $("#product_description")
        .nextAll("p")
        .first()
        .text()
        .trim();

    const description = descriptionText || null;

    return {
        title: title || null,
        product_url: productUrl,
        price_text: priceText || null,
        availability_text: availabilityText || null,
        rating_text: ratingText,
        description: description,
        source_page: sourcePage,
        fetched_at: new Date().toISOString()
    };
}

module.exports = { extractBookDetails };