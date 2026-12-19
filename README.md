# Internet Dumpster Dive

A responsive React and Material UI treasure-hunting game. Browse free finds, save favorites, claim finds for XP, and change your hunt location and radius.

## Run locally

Requires Node.js 20.12 or later.

~~~sh
npm install
npm run dev
~~~

Open the URL printed by Vite. The initial location is Chicago, Illinois, ZIP 60601. Use the location button to enter a US ZIP code or request browser location access. Common city names also have a default ZIP. Location detection sends coordinates to OpenStreetMap Nominatim for a city lookup.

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



~~~sh
npm run cache:listings -- 60601 10
~~~

Commit the updated JSON files and `index.json` before deploying. Review source permissions before publishing snapshots.

For live searches, deploy the included Node server to a separate HTTPS host and set the repository Actions variable `API_BASE_URL` to its public base URL. The server must allow requests from your Pages origin. Keep provider credentials on the server. The Pages workflow uses the variable only when set.

To preview the static build locally, set `VITE_STATIC_HOST=true` and `VITE_BASE_PATH` to your intended path before running `npm run build`, then run `npm run preview`.
