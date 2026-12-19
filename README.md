# Internet Dumpster Dive

A responsive React and Material UI treasure-hunting game. Browse free finds, save favorites, claim finds for XP, and change your hunt location and radius.

## Run locally

Requires Node.js 20.12 or later.

~~~sh
npm install
npm run dev
~~~

Open the URL printed by Vite. The initial location is Chicago, Illinois, ZIP 60601. Use the location button to enter a US ZIP code or request browser location access. Common city names also have a default ZIP. Location detection sends coordinates to OpenStreetMap Nominatim for a city lookup.

The location picker suggests US cities and fills the city, state and ZIP from a selected result. Five-digit ZIPs are looked up using Zippopotamus. City suggestions use Open-Meteo geocoding. The public Open-Meteo endpoint is intended for non-commercial use within its usage limits. For commercial use, configure `LOCATION_GEOCODING_URL` and `LOCATION_GEOCODING_KEY` for your licensed endpoint.

The app requests live Craigslist free-stuff search results on load and when the ZIP or radius changes. Refresh requests results again, with a five-minute server cache. Listing photos and descriptions are loaded lazily from the original listing pages and cached for an hour. Cards show a description preview, and the listing dialog shows the full text. Labeled illustrations appear when a photo is unavailable. Listings link to their original pages. Demo finds are available separately from the empty state. Saved finds, claims, location and radius are stored in the browser.

If the server cannot reach Craigslist, the app can display a dated snapshot for the matching ZIP. Chicago and Portland snapshots are included. Static hosting can also display these snapshots. They are labeled cached and availability may have changed. With network access and the required permission, run `npm run cache:listings -- 60601 10` to refresh a snapshot or substitute your ZIP and radius. The first 24 listings are checked for photos and descriptions. Supported snapshot radii are 3, 5, 10, 25 and 50 miles.

### Craigslist permission

The public-page parser is enabled by default. [Craigslist’s terms](https://geo.craigslist.org/about/terms.of.use/en) require a separate license for automated collection. Obtain the required permission before operating this integration. Set `CRAIGSLIST_ENABLED=false` in `.env` to disable it. The parser does not sign in or bypass access challenges. Craigslist can change or block its page format.

## Live listings

Copy `.env.example` to `.env` to configure additional integrations. Restart the server after editing the file.

### eBay

Set `EBAY_CLIENT_ID` and `EBAY_CLIENT_SECRET` to production application credentials for the eBay Browse API. The adapter searches US local pickup listings using a five-digit ZIP code and the selected radius. It only displays results with a zero item price. Availability depends on eBay's API and inventory. Enter a ZIP code to use this adapter.

### Authorized marketplace feed

Set `MARKETPLACE_FEED_URL` to a trusted JSON endpoint that you are authorized to use. Optionally set `MARKETPLACE_FEED_TOKEN` for bearer authentication. The server adds `city`, `postalCode`, and `radius` query parameters. Return an array or an object containing an `items` array with records in this format.

~~~json
{
  "title": "Wooden chair",
  "source": "Craigslist",
  "url": "https://example.com/listing/123",
  "image": "https://example.com/chair.jpg",
  "price": 0,
  "distance": 2.4,
  "listedAt": "2026-12-18T12:00:00Z"
}
~~~

Supported source names are `Facebook`, `Craigslist`, `eBay`, and `Other`. Distance is in miles from the requested location. Image and listedAt are optional. Only zero-price results within the radius are accepted. The provider must enforce the requested location. Facebook Marketplace requires authorized access for automated retrieval. The app provides a search link until an authorized feed is configured.

Credentials stay on the server. The Vite development and preview servers both expose the feed endpoint.

## Build

~~~sh
npm run build
npm run preview
~~~

The preview server supports the feed adapters. To serve the built app with the included Node server, run `npm start` after building. It listens on port 3000 by default and accepts a `PORT` environment variable. Static-only hosting displays demo data and search links because it cannot run the server-side adapters.

Run `npm test` to check parsing, feed filtering and failure handling.

## GitHub Pages

GitHub Pages cannot run the Node server or fetch listings on demand. A refresh on Pages rereads the deployed snapshot unless a separately hosted listing API is available. Snapshots retain their original timestamp until a new build includes updated data.

### Host the complete app with live listings

The included `render.yaml` defines a Node web service for Render. In Render, create a Blueprint from your GitHub repository and deploy it. The service builds the React app and serves its listing endpoints from the same host. Open the service URL to use the full app. No GitHub Pages deployment is needed for this option.

Configure any authorized marketplace credentials in the service environment. Live results depend on source availability and permission. Craigslist requires a separate license for automated collection. See the permission note above before enabling it.

For a Pages frontend with a separately hosted API, the API must support requests from the Pages origin. The Pages workflow can use the repository Actions variable `API_BASE_URL` when that service is ready. The included Node server currently serves its API from its own origin, so deploying it alone does not make the Pages frontend use live data.

The included `.github/workflows/pages.yml` builds and deploys the site on pushes to `main` or `master`. It also supports manual runs.

1. Push the project to a GitHub repository.
2. In **Settings → Pages → Build and deployment**, select **GitHub Actions**.
3. Run **Deploy to GitHub Pages** from the Actions tab, or push to the default deployment branch.
4. Open the deployment URL shown by the workflow.

The workflow sets the Vite base path from the Pages configuration, including for user sites and custom domains.

### Listing data on Pages

GitHub Pages serves static files. Without a separate server, the site displays dated snapshots from `public/listing-cache/`. The included snapshots cover Chicago and Portland at a 10-mile radius. Other locations show a link to search the original marketplace. Pictures and descriptions are available when included in the snapshot.

With the required source permission and network access, refresh or add a snapshot locally:

~~~sh
npm run cache:listings -- 60601 10
~~~

Commit the updated JSON files and `index.json` before deploying. Review source permissions before publishing snapshots.

For live searches, deploy the included Node server to a separate HTTPS host and set the repository Actions variable `API_BASE_URL` to its public base URL. The server must allow requests from your Pages origin. Keep provider credentials on the server. The Pages workflow uses the variable only when set.

To preview the static build locally, set `VITE_STATIC_HOST=true` and `VITE_BASE_PATH` to your intended path before running `npm run build`, then run `npm run preview`.
