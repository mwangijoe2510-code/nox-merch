# NOX Studio: the shop (v1.1)

A complete, independent shop app: an immersive dark "studio" with four ways to browse (Try the look, The rail, The shelf, Gallery), real product pages, a bag that turns your order into a black-and-white PDF, and an installable app (PWA). It works on its own and does not need the website to be online.

## Run it
```
npm install
npm run dev        # http://localhost:5173
npm run build      # outputs dist/
```

## New in this version
- **Search and filter** (press `/` or Ctrl/Cmd + K): words, type, colour, sort by price or name.
- **Saved pieces**: a heart on every piece, a Saved page, share the list.
- **Product page**: tap the photo for full-screen zoom, a size guide, share, delivery / wrong-size / care notes, recently viewed, previous and next, and on phones a sticky "Add to bag" bar once the button scrolls away.
- **My orders** (`/orders`): orders placed on this device, with Send PDF on WhatsApp, Download PDF and Order again.
- **Info** (`/info`): delivery, payment, wrong size, care, size guide and questions.
- **Phone layout**: the four views are a thumb-reach dock at the bottom of the screen; the top bar has search, saved, more and bag.
- **Keyboard**: `/` search, `b` bag, `s` saved, `1` to `4` switch view, arrows on a product page.
- Messages ("Saved", "Link copied", "Added to your bag - View bag") slide up from the bottom, with Undo where it matters.
- **Developer credit** ("Designed & built by NOX Digital") on the Info page (with a link to the website and a Start a project button), in the More menu, and at the foot of Saved and My orders. The wording is `devCredit` in `src/brand.js`, editable in the website admin under Brand & contact.
- Header overlap fixed; the "NOX Digital" link takes people back to the website.

## Deploy (Vercel)
1. Create a Vercel project from this folder (Root Directory: `shop`).
2. Optional environment variable: `VITE_SITE_URL` = the website address (the "NOX Digital" link goes there; the default is `https://nox-digital-woad.vercel.app`).
3. To share orders and live edits with the website admin, give this project the **same** storage and mail variables as the website project (see the root README): `KV_REST_API_URL`, `KV_REST_API_TOKEN` (or the `UPSTASH_REDIS_REST_*` pair), `RESEND_API_KEY`, `MAIL_FROM`, `MAIL_TO`.
4. In the website project, set `VITE_SHOP_URL` to this project's address so the website links here.

## Where things live
- Catalogue, looks, text, delivery and size info: `src/merch.js` (all editable from the website admin once storage is connected). Photos: `public/merch/`.
- Scenes and shell: `src/pages/Studio.jsx`; product page: `src/pages/Detail.jsx`; saved / orders / info: `src/pages/Pages.jsx`; search: `src/components/Search.jsx`; styles: `src/studio.css` and `src/extras.css`.
- Order PDF and email: `src/lib/docs.js`, `src/lib/requests.js`, `api/send.js`.
- App install: `public/manifest.webmanifest`, `public/sw.js`, icons in `public/icons/`.

## Honest notes
- Prices are placeholders. Size-guide measurements are generic approximations, marked as such on the page; replace them with your real garment measurements in the admin (Shop info).
- Delivery cost and time are never invented: the shop says they are confirmed on WhatsApp.
- A web page cannot attach a file to WhatsApp silently. On phones the share sheet opens with the PDF attached; on computers the PDF downloads and the chat opens.
- Saved pieces, recently viewed and My orders are stored in the browser on that device only.
- Without storage connected, an order is still saved on the device and the PDF still works; the email to you only happens once the mail variables are set.
- Tested in Chromium (desktop, tablet, phones from 320 px wide, offline reload, installability). Real Safari and Firefox were not available.
