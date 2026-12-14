# Recs website and Remy publishing

The website is browse-only for visitors. Discover shows four community favorites, then shortcuts and a map of up to twelve places. Near me asks for browser permission on tap. Clearing the location or reloading returns to Metro Manila. Guide links and filters are shareable without a login.

## Publishing from Django

1. Apply network migrations 0222 and 0223 with the companion backend release. Existing Guide records stay off the public website by default.
2. In Django admin, choose a Guide. Give it a stable slug, category, image and byline. Record hosted visits or paid partnerships in Disclosure. Reserve “Remy’s Top Picks” for a named editor’s selections.
3. Link each entry to the exact restaurant branch. Add the reason to visit and the dishes to order. Confirm entry order before enabling Web published. The API uses entry ID order, skips closed or unlinked branches and keeps the first entry per branch.
4. Use DiningProfile to record a checked meal price, floor, occasion and order. The search checks expire after 90 days. Only link a recipe article belonging to the same restaurant.
5. Attach articles to a branch for reciprocal links. Older unlinked opening stories can offer a restaurant search. Search suggestions do not assert branch identity.
6. Check the public guide, branch, article and map in a signed-out browser. Disable Web published to withdraw a guide. Regular directory and article responses can remain cached for five minutes.

## API and rollout checks

The Node service and Vite forward /content-api/ requests to the Remy /api/ routes. Run npm ci, npm run lint and npm run build. Run node server.mjs to test the production server.

| Website | API | Expected result |
| --- | --- | --- |
| / | public/shortlist/ | City-balanced scored restaurants ranked on the device. |
| /?mall=Greenbelt | discovery/?mall=Greenbelt&sort=discovery | Checked recommendations first, then unique diners who publicly recommended each restaurant in the last 90 days. No paid ranking. |
| /guides | discovery/ and public/guides/ | Live counts by mall, neighborhood, budget, city and cuisine. Occasions and floors appear when populated. |
| /guides/{slug} | public/guides/{slug}/ | Published entries, editorial notes, disclosure and map |
| /restaurant/{slug} | public/restaurants/{slug}/ and public/reading/{slug}/ | Directions, branch facts, related guides, articles, optional recipe and secondary public feedback |
| /articles | articles/?search=ramen | Search all published stories and paginate |
| /articles/{slug} | articles/{slug}/ | Sanitized article, share link, connected restaurant and further reading |

The existing production API supports core discovery, public summaries and articles independently. The companion backend supplies published guides, verified branch groups, photo captions and diner feedback. A release does not publish the private guide archive or populate missing prices. Run the data quality refresh described in the backend discovery runbook after imports.

Before a high-traffic launch, provision a suitable production map tile service. The current preview uses public OpenStreetMap tiles with attribution and a bundled central Manila fallback. Check the map, filters, story search and restaurant directions at phone and desktop widths. Keep the prototype at /preview separate from public navigation.

## Location and branches

The browser ranks using the score weighted toward 7.5 with 15 prior votes, diner volume, editorial notes, availability of photos and budget, and distance after consent. Near me uses a strict 2 km straight-line radius. Without location, ranking uses 5 km around Ayala Triangle in Makati. Coordinates stay in the browser. Empty searches remain empty until the reader clears location. Browse brands at /guides?browse=brand. Showing different brands first preserves variety. Review counts and average scores remain unmodified.

When the new endpoint is unavailable, restaurants/map-search/ supplies live scores and coordinates. The older endpoint lacks open status, slugs, photos and budgets. A transitional public discovery snapshot in src/mobile/branchIndex.json provides metadata for 36 matching IDs and names. Other legacy results link to a name search. Retire the snapshot after Django deployment. The new endpoint excludes closed locations and supplies current branch-level data.

Use node --test tests/ranking.test.js for ranking checks. Verify permission denial, out-of-area fallback, clearing location and two simulated neighborhoods. The private Django branch review tool is documented in web/BRANCH_REVIEW.md in the backend repository.

## Recommendation rotation

Discover, Near me and single-mall landing pages show up to four community favorites. The browser keeps the last 12 displayed restaurant IDs under recs:shown:v1. It does not store GPS coordinates. Eligible unseen places appear before repeats, followed by the least recently displayed places. The button cycles locally. A new visit reads the prior impressions. Private browsing with storage disabled supports the button only. Published guide order and paginated directory results stay stable.

The public shortlist accepts a mall parameter and applies it before the per-city cap. During rollout only the legacy ID matches with known mall metadata are eligible for mall highlights. The full directory remains available below the carousel.

## Map options

With no keys the site uses Leaflet and links to Google Maps for individual restaurants and directions. Google keys are optional public build settings. Restrict each browser key to the exact website origins and its API. Never use backend credentials in a browser build. Set the corresponding Vite variables before building or pass the same names as Docker build arguments.

- VITE_GOOGLE_MAPS_EMBED_KEY enables the Google Maps Embed API on restaurant pages. It uses the restaurant coordinates when available and otherwise searches by name and address.
- VITE_GOOGLE_MAPS_JS_KEY and VITE_GOOGLE_MAPS_MAP_ID together enable interactive Google Maps JavaScript API maps with numbered pins and clusters. Configure a JavaScript map ID with a light, reduced-POI style in Google Cloud. This option can incur charges. Set usage limits before enabling it. Leaving either field blank keeps the Leaflet overview.
- Verify the branch, full map, pin clusters and restricted-key fallback on the deployed origin. Check the [Google price list](https://developers.google.com/maps/billing-and-pricing/pricing) before activation.
