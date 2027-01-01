# NOX Studio: the shop (v1.2)

A complete, independent shop app: an immersive dark "studio" with four ways to browse (Try the look, The rail, The shelf, Gallery), real product pages, a bag that turns your order into a black-and-white PDF, an installable app for every device, and **its own admin panel at `/admin`**. It works on its own and does not need the website to be online.

## Run it
```
npm install
npm run dev        # http://localhost:5173   (admin: http://localhost:5173/admin)
npm run build      # outputs dist/
```

## The admin panel (`/admin`)
Everything in the shop can be changed here. Nothing needs editing in code or a redeploy.

| Area | What you can do |
|---|---|
| **Dashboard** | New orders, orders and sales over 30 days, a 14-day chart, best sellers, what needs attention, a setup checklist |
| **Orders** | Every order with search and status filters. Open one to change its status (new, confirmed, paid, packed, shipped, delivered, cancelled; each change is kept in a history), message the customer on WhatsApp from ready-made templates, call, download the order PDF, add a private note, fix name / phone / location, delete. Add an order by hand (walk-ins, phone calls). Export CSV. |
| **Products** | Add, edit, duplicate, reorder, hide or delete. Name, type, price, old price (shows crossed out as a sale), label (New, Bestseller, Limited, Sale, Back in stock or your own), description, key details, sizes, **sold-out sizes**, **colours** (one colour or two-tone) each with its own photos, sold out per colour, show / hide, in stock. Live preview. |
| **Looks** | Build the outfits on the "Try the look" rack: name, story, pieces, order. |
| **Shop words** | Headlines, slogans, ticker, bundle offer and the other text in the shop. |
| **Delivery & sizes** | Delivery, payment, wrong size, care, the size table and the questions people ask. |
| **Photos** | Upload photos (resized and compressed in the browser), a library of everything uploaded, and the built-in photos. |
| **Store settings** | Take orders on / off (with your own message), the order WhatsApp greeting, an **announcement bar** across the top, the **install pop-up** (on/off, delay, wording), the text search engines show. |
| **Contact & brand** | Phone, WhatsApp, email, location, studio name, website address, developer credit. |
| **Backup** | Download everything, restore a backup, go back to the previous published version, reset one section or everything, export products to a spreadsheet. |
| **Settings & login** | Change the admin login, see whether order emails are on, send a test email, how to connect storage. |

Quick jump: `Ctrl + K` (or `Cmd + K`). On a phone the menu opens from the button at the top left. Changes save on their own a moment after you make them; the pill at the top says when they are live.

### Logging in
The starter login is **username `MyAdminNox`, password `mwangi25`**.
- **On a live shop with storage connected**, the panel makes you choose your own username and password the first time, and the server refuses every admin action until you do. The starter login is public knowledge once it is in a README, so it must not stay.
- **Without storage**, the panel asks you to change it too, but you can skip it ("Not now"). In that case the login is only a screen-lock in that one browser. It does not protect anything on a server, because nothing is on a server.

### Connecting storage (so customers see your edits and every order reaches the panel)
1. In Vercel open the shop project, **Storage**, create an **Upstash Redis** (or KV) database and connect it to the project. Vercel adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` for you.
2. Redeploy once. The admin dashboard then says **Connected**.
3. The shop uses its own keys (all start with `studio:`), so it is safe to connect the same database the website uses. A separate database is still tidier.

What storage gives you: edits published to everyone, a copy of every order in the Orders screen, uploaded photos hosted by the shop, one step back to the previous version. **Without storage** everything in the admin still works, but edits and uploaded photos are saved in that browser only, other people see the shop as shipped, and Orders shows only what was placed on that device. The panel says so at the top of every screen.

## Install as an app (every device)
A pop-up offers the app to every visitor who has not installed it, and there is an **Install app** button in the top bar and in the More menu all the time.
- **Chrome, Edge, Brave, Opera, Samsung Internet (Android and computers):** one tap, the browser's own install prompt.
- **iPhone and iPad (Safari, Chrome, Edge, Firefox):** a guide for Share, Add to Home Screen, Add.
- **Safari on a Mac:** Add to Dock. **Android browsers that hold the prompt back:** menu, Install app.
- **Instagram, Facebook, TikTok, Messenger and other in-app browsers, and Firefox on a computer:** these cannot install apps. The pop-up says so and shows how to open the page in a browser that can, with a Copy link button.
- The guide has tabs for iPhone, Android and Computer, so it also works when a device is detected wrongly.
- You control it in **Store settings**: on / off, how many seconds after opening, the title and the text. **Not now** hides it for 7 days. `/?install=1` previews it at any time.
- Nothing is offered once the app is installed or opened from the home screen, and never inside `/admin`.

## Deploy (Vercel)
1. Create a Vercel project from this folder (Root Directory: `shop`).
2. Connect storage (above). Optional, but this is what makes the admin live.
3. Optional environment variables are listed in `.env.example`: `VITE_SITE_URL` (the website address), `RESEND_API_KEY`, `MAIL_FROM`, `MAIL_TO` (each order PDF is emailed to `MAIL_TO`, else the email in Contact & brand, else `info@noxdigital.co.ke`).
4. Open `/admin`, sign in with the starter login, choose your own.
5. The website does not link to this shop and does not need it. They are separate projects.

## Where things live
- Starting content: `src/merch.js` (catalogue, looks, words, delivery and size info), `src/settings.js` (store settings), `src/brand.js` (contact details, developer credit). Photos: `public/merch/`. The admin stores your edits on top of these; "Reset" in Backup returns to them.
- Storefront: `src/pages/Studio.jsx` (scenes and shell), `src/pages/Detail.jsx` (product page), `src/pages/Pages.jsx` (saved / orders / info), `src/components/Search.jsx`, styles in `src/studio.css` and `src/extras.css`.
- Admin: `src/admin/` (loaded only when someone opens `/admin`, so shoppers never download it). Content engine: `src/lib/content.js`.
- Server: `api/auth.js`, `api/content.js`, `api/orders.js`, `api/media.js`, `api/send.js` (shared code in `api/_lib.js`).
- Order PDF and email: `src/lib/docs.js`, `src/lib/requests.js`, `api/send.js`. App install: `src/lib/pwa.js`, `src/components/StudioInstall.jsx`, `public/manifest.webmanifest`, `public/sw.js`, icons and store screenshots in `public/icons/`.

## Honest notes
- **Prices are placeholders** until you change them in Products. Size-table measurements are generic approximations, marked as such; replace them in Delivery & sizes.
- Delivery cost and time are never invented: the shop says they are confirmed on WhatsApp. The bag does not take payment online: customers pay on delivery or by M-Pesa, as agreed with you on WhatsApp when you confirm the order.
- A web page cannot attach a file to WhatsApp silently. On phones the share sheet opens with the order PDF attached; on computers the PDF downloads and the chat opens.
- Stock is an availability switch (in stock, sold out per size, sold out per colour), not a counted quantity. Orders do not reduce it automatically.
- New product photos look best as clean, front-facing shots on a plain background. Garment photos in the shop carry their own hanger; caps, hats and beanies are shown without one.
- Saved pieces, recently viewed and My orders are stored in the customer's browser, on that device only.
- The server does not trust prices sent by the browser: it recomputes every order total from the catalogue, drops duplicate submissions and rate-limits.
- The shop does not record page visits.
- Tested in Chromium: desktop, tablet and phones from 320 px wide, offline reload, installability, the install pop-up across emulated iPhone, iPad, Android, Samsung, Mac, Windows, Firefox and in-app browsers, and the API against a local Redis-style server. **Not tested:** real Safari and Firefox, real phones, and a live Vercel deployment with your storage. The iPhone and Mac install steps follow Apple's documented behaviour but were not tried on a real device.
