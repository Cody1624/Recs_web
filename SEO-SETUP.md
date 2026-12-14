# Recs search and AI discovery

## What readers can find

Recs serves the same initial HTML to visitors and search crawlers. The public website then enhances this content with the map, photos, review scores and location controls. Server rendering uses public restaurant facts and photo captions. The browser fetches reviewer details separately. No browser coordinates are required to render a page.

On December 14, 2026 the prior sitemap had 130 URLs. The revised sitemap contained 4,237 URLs, including 3,777 geocoded, rated restaurants and 329 directory pages. Counts vary with the public API. The sitemap prioritizes the discovery shortlist and does not represent every restaurant in the database.

## Questions to monitor

These are proposed searches for testing relevance. They are not measured search queries or volume estimates.

| Search intent | Example queries | Recs destination |
| --- | --- | --- |
| Local dining | Where to eat in Makati? Where to eat in Quezon City? Restaurants in Binondo? | [Makati](https://recs.ph/?city=Makati), [Quezon City](https://recs.ph/?city=Quezon+City), [Binondo](https://recs.ph/?area=Binondo) |
| Mall comparisons | Where to eat in Greenbelt? Lunch in Glorietta? Power Plant Mall restaurants? | [Greenbelt](https://recs.ph/?mall=Greenbelt), [Glorietta](https://recs.ph/?mall=Glorietta), [Power Plant](https://recs.ph/?mall=Power+Plant+Mall) |
| Cuisine | Japanese food in Metro Manila? Where to eat Filipino food? Ramen shops in Manila? | [Japanese](https://recs.ph/?cuisine=Japanese), [Filipino](https://recs.ph/?cuisine=Filipino), [Ramen](https://recs.ph/?cuisine=Ramen) |
| Budget | Where can I eat for under ₱200? Restaurants around ₱500? What does Kodawari cost? | [Under ₱200](https://recs.ph/?budget=%3C200), [₱200–500](https://recs.ph/?budget=200-500), [Kodawari](https://recs.ph/restaurant/kodawari) |
| Decisions | What to order at Tomo? Which Kodawari branches are there? What opened at T:28? | [Tomo](https://recs.ph/restaurant/tomo-japanese-dining), [Kodawari locations](https://recs.ph/?brand=Kodawari), [T:28](https://recs.ph/articles/t28-greenbelt-2-makati-project-vino-bistro) |

## Maintenance

- Run `npm run lint`, `node --test tests/*.test.js` and `npm run build`. Use `node server.mjs` to test the actual server and verify HTML without JavaScript. Vite alone does not render the server responses.
- Inspect [robots.txt](https://recs.ph/robots.txt) and [the sitemap](https://recs.ph/sitemap.xml). The Node service refreshes it hourly on request and retains the last working result on refresh failures. Public search bots share the general allow rule. Keep required scripts, styles and read-only fetches accessible. Search results, administrative pages and arbitrary filter combinations are excluded from indexing.
- Check a sample of canonical URLs, redirects and structured data after major imports. Revisit empty mall and occasion coverage using verified editorial selections. Link a story to the correct branch when publishing it. Do not describe a diner caption as an official menu item or a vote percentage as a star rating.
- When verified access is available, submit the sitemap in [Google Search Console](https://search.google.com/search-console) and [Bing Webmaster Tools](https://www.bing.com/webmasters). Inspect the rendered homepage, a mall, an article and a branch. Monitor indexed URLs, crawl failures, response times and HTTP 429 and 503 rates.
- Compare equal 28-day windows before and after indexing. Separate brand searches from discovery terms, group results by landing page, and record clicks, impressions, click-through rate and average position. Watch for multiple URLs competing for the same query. Check AI referrals separately from organic search. Record date, location, provider and cited URLs when testing prompts.

The [Claude SEO skills](https://github.com/Monster-Endeavors/claude-seo-skills) informed the query, metadata and linking checks. See [Google guidance](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) and [OpenAI crawler documentation](https://developers.openai.com/api/docs/bots/). Eligibility does not guarantee a ranking or citation.
