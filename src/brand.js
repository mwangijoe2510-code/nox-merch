import { siteHost } from './config.js'

// Contact details shown in the Studio and printed on every order PDF.
// If the NOX admin panel is connected, edits made under "Brand & contact" replace these automatically.
export const brand = {
  name: 'NOX Digital',
  studioName: 'NOX Studio',
  phone: '+254 789 716 065',
  whatsapp: '254789716065',
  email: 'info@noxdigital.co.ke',
  location: 'Eldoret, Kenya',
  siteUrl: siteHost,
  // Shown as the developer credit in the shop (Info page, menu, Saved and Orders). Editable in the admin under Brand & contact.
  devCredit: 'Designed & built by NOX Digital',
}
