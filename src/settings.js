// ─────────────────────────────────────────────────────────────
//  Store settings. Everything here can be changed in the admin
//  panel (Settings -> Store). These are the starting values.
// ─────────────────────────────────────────────────────────────
export const settings = {
  // Orders
  storeOpen: true, // false = browsing still works, but "Place order" is switched off and the message below is shown
  pausedMessage: 'We are not taking new orders right now. You can still look around and save your favourites. Message us on WhatsApp if you need something sooner.',
  waGreeting: 'Hi NOX Studio! I have just placed order {id}. Sending the PDF now.', // {id} becomes the order number
  orderNoteHint: 'Anything we should know?',
  // Announcement bar (a slim line across the top of the shop)
  announcementOn: false,
  announcement: '',
  announcementLink: '',
  announcementLinkLabel: 'Details',
  // Install pop-up
  installPopup: true,
  installDelay: 6, // seconds after the shop opens
  installTitle: 'Get NOX Studio as an app',
  installText: 'Opens straight to the merch, full screen, one tap from your home screen.',
  // Search engines and link previews
  seoDescription: 'NOX Studio is the merch shop by NOX Digital in Eldoret, Kenya. Browse hoodies, tees, caps and beanies on the rail, the shelf and in styled looks, then order on WhatsApp.',
}
