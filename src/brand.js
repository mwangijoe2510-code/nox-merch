import { siteHost } from './config.js'

// Contact details shown in the Studio and printed on every order PDF.
// Edit these here and redeploy. (If the shop shares storage with another NOX project, contact details saved there are used instead,
// and any field missing from them keeps the value below.)
export const brand = {
  name: 'NOX Digital',
  studioName: 'NOX Studio',
  phone: '+254 789 716 065',
  whatsapp: '254789716065',
  email: 'info@noxdigital.co.ke',
  location: 'Eldoret, Kenya',
  siteUrl: siteHost,
  // Shown as the developer credit in the shop (Info page, menu, Saved and Orders).
  devCredit: 'Designed & built by NOX Digital',
}
