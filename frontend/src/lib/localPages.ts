/**
 * Bangalore supplier pages for buyer searches where the results are mostly
 * directory listings (SERP checks, Dec 2026). Product links are live catalogue
 * slugs; every claim is either from the catalogue or an industry standard.
 */
import type { FaqItem } from "@/components/FaqAccordion";

export interface LocalPage {
  slug: string;
  title: string; // the root layout adds " | The Print Planet"; keep this under 42 characters
  description: string; // under 155 characters
  h1: string;
  lead: string;
  crumb: string;
  serviceType: string;
  productsHeading: string;
  products: { slug: string; name: string }[];
  categories: { href: string; label: string }[];
  guideHeading: string;
  guide: { heading: string; text: string }[];
  faqs: FaqItem[];
  related: { href: string; label: string }[];
  whatsappText: string;
}

export const LOCAL_PAGES: LocalPage[] = [
  {
    slug: "id-card-holder-supplier-bangalore",
    title: "ID Card Holder Supplier in Bangalore",
    description:
      "Wholesale ID card holders in Bangalore: vertical, horizontal, rigid, soft vinyl, waterproof and RFID-blocking holders, badge reels and clips. GST invoice.",
    h1: "ID card holder supplier in Bangalore",
    lead: "Vertical, horizontal, rigid and soft card holders, badge reels and clips for offices, schools, hospitals and events. Ask for a quote with your quantity and collect from Sunkadakatte or have it couriered.",
    crumb: "ID Card Holder Supplier Bangalore",
    serviceType: "Wholesale ID card holders",
    productsHeading: "Card holders and badge accessories we supply",
    products: [
      { slug: "vertical-card-holders", name: "Vertical card holders" },
      { slug: "horizontal-card-holders", name: "Horizontal card holders" },
      { slug: "rigid-plastic-card-holders", name: "Rigid plastic card holders" },
      { slug: "soft-vinyl-card-holders", name: "Soft vinyl card holders" },
      { slug: "transparent-pvc-card-holders", name: "Transparent PVC card holders" },
      { slug: "dual-card-holders", name: "Dual-card holders" },
      { slug: "multi-card-holders", name: "Multi-card holders" },
      { slug: "waterproof-card-holders", name: "Waterproof card holders" },
      { slug: "secure-lock-card-holders", name: "Secure-lock card holders" },
      { slug: "rfid-blocking-card-holders", name: "RFID-blocking card holders" },
      { slug: "custom-branded-card-holders", name: "Custom-branded card holders" },
      { slug: "badge-reels-and-retractable-holders", name: "Badge reels and retractable holders" },
      { slug: "card-clips-and-badge-clips", name: "Card clips and badge clips" },
      { slug: "arm-badge-holders", name: "Arm badge holders" },
      { slug: "wristband-and-event-card-holders", name: "Wristband and event card holders" },
    ],
    categories: [
      { href: "/categories/id-card-holder", label: "All ID card holders" },
      { href: "/categories/id-card-accessories", label: "Hooks, clips and reels" },
    ],
    guideHeading: "How to pick the right holder",
    guide: [
      {
        heading: "Match the holder to how the card is printed",
        text: "A card printed in portrait needs a vertical holder and a landscape card needs a horizontal one. Most staff ID cards are CR-80 size (85.6 × 54 mm), the same as a bank card, so a standard CR-80 holder fits them.",
      },
      {
        heading: "Rigid or soft",
        text: "Rigid plastic holders stop the card from bending and suit cards worn all day. Soft vinyl and transparent PVC holders are lighter and suit events and short-term passes.",
      },
      {
        heading: "Access cards and RFID-blocking holders",
        text: "An ordinary plastic holder lets an RFID access card be read through it. An RFID-blocking holder stops the card from being read, so staff must take the card out at the door. Choose blocking holders only for cards that should not be read in the pocket.",
      },
      {
        heading: "How it will be worn",
        text: "Holders hang from a lanyard hook, a badge clip or a retractable reel. Reels suit staff who swipe often; clips suit uniforms; arm badges and wristbands suit events and sports.",
      },
    ],
    faqs: [
      {
        question: "Do you supply ID card holders in bulk in Bangalore?",
        answer:
          "Yes. Send the holder type and quantity through the quote form or WhatsApp and we reply with a price. Orders can be collected from our Sunkadakatte store or couriered, with a GST invoice.",
      },
      {
        question: "Which holder fits a standard ID card?",
        answer:
          "Standard ID cards are CR-80 size, 85.6 × 54 mm. Pick a vertical or horizontal CR-80 holder to match how your card is printed.",
      },
      {
        question: "Can the holders be printed with our company logo?",
        answer:
          "Yes, we supply custom-branded card holders. Share your logo and quantity when you ask for a quote.",
      },
      {
        question: "Will an access card work inside the holder?",
        answer:
          "Yes in a normal plastic holder. An RFID-blocking holder is made to stop the card being read, so it is not the right choice for cards staff tap at the door every day.",
      },
    ],
    related: [
      { href: "/guides/id-card-holder-types-sizes", label: "Guide: ID card holder types and sizes" },
      { href: "/lanyard-manufacturer-bangalore", label: "Lanyards in Bangalore" },
      { href: "/rfid-card-supplier-bangalore", label: "RFID and access cards in Bangalore" },
    ],
    whatsappText: "Hi, I need a quote for ID card holders in Bangalore.",
  },
  {
    slug: "id-card-printer-supplier-bangalore",
    title: "ID Card Printers and Ribbons in Bangalore",
    description:
      "ID card printers, ribbons, blank cards, cleaning kits, overlays and software in Bangalore, with installation and training. Ask for a quote.",
    h1: "ID card printers, ribbons and consumables in Bangalore",
    lead: "Direct-to-card and retransfer printers, the ribbons and blank cards they run on, and installation and training for your team, from one Bangalore supplier.",
    crumb: "ID Card Printer Supplier Bangalore",
    serviceType: "ID card printers and consumables",
    productsHeading: "Printers, consumables and support",
    products: [
      { slug: "direct-to-card-printers", name: "Direct-to-card printers" },
      { slug: "retransfer-card-printers", name: "Retransfer card printers" },
      { slug: "single-sided-and-dual-sided-id-card-printers", name: "Single-sided and dual-sided printers" },
      { slug: "colour-and-monochrome-card-printers", name: "Colour and monochrome printers" },
      { slug: "rfid-and-smart-card-printers", name: "RFID and smart-card printers" },
      { slug: "card-printer-ribbons-and-consumables", name: "Card printer ribbons" },
      { slug: "blank-printing-cards", name: "Blank printing cards" },
      { slug: "card-printer-cleaning-kits", name: "Printer cleaning kits" },
      { slug: "holographic-overlays", name: "Holographic overlays" },
      { slug: "card-laminators-and-lamination-pouches", name: "Laminators and lamination pouches" },
      { slug: "card-printing-and-design-software", name: "Card design software" },
      { slug: "card-encoding-systems", name: "Card encoding systems" },
      { slug: "usb-card-readers", name: "USB card readers" },
      { slug: "card-printer-installation-training-and-technical-support", name: "Installation, training and support" },
    ],
    categories: [{ href: "/categories/id-card-printers-and-consumables", label: "All printers and consumables" }],
    guideHeading: "What to check before you buy",
    guide: [
      {
        heading: "Direct-to-card or retransfer",
        text: "A direct-to-card printer prints straight onto the card and is the usual choice for staff and student IDs. A retransfer printer prints onto a film and then fuses the film to the card, which covers the card edge to edge and copes better with the uneven surface of chip cards.",
      },
      {
        heading: "Single-sided or dual-sided",
        text: "Print on one side if the back of the card stays blank or is pre-printed. Choose dual-sided if every card carries details on the back, such as an address, blood group or emergency number.",
      },
      {
        heading: "Ribbons and cards",
        text: "Ribbons are made for one printer family, so always quote the printer model when you order. A YMCKO colour ribbon has yellow, magenta and cyan panels for colour, a black panel for text and barcodes, and a clear overlay panel. Card printers take CR-80 PVC cards, usually 0.76 mm (30 mil) thick.",
      },
      {
        heading: "Smart cards and encoding",
        text: "If the card must open doors or store data, the printer needs a matching encoder, or you print on cards that already carry the chip. Tell us your access-control system and we match the card and encoder to it.",
      },
    ],
    faqs: [
      {
        question: "Do you supply ribbons for the printer we already own?",
        answer:
          "Send the printer brand and model with your quote request. Ribbons only fit their own printer family, so the model decides which ribbon we quote.",
      },
      {
        question: "Do you install the printer and train our staff?",
        answer:
          "Yes, we offer card printer installation, training and technical support. Ask for it with your printer quote.",
      },
      {
        question: "Which blank cards work in an ID card printer?",
        answer:
          "Card printers use CR-80 PVC cards, 85.6 × 54 mm, usually 0.76 mm thick. Tell us your printer model and we quote matching blank cards, plain or with a chip.",
      },
      {
        question: "Is a card printer better than printing PVC sheets on an inkjet?",
        answer:
          "A card printer suits printing cards on demand and needs no fusing. Inkjet PVC sheets suit large batches printed in one go. Our guide on inkjet and digital PVC sheets compares the two.",
      },
    ],
    related: [
      { href: "/guides/inkjet-vs-digital-pvc-sheets", label: "Guide: inkjet vs digital PVC sheets" },
      { href: "/guides/start-id-card-printing-business", label: "Guide: starting an ID card business" },
      { href: "/rfid-card-supplier-bangalore", label: "RFID and access cards in Bangalore" },
      { href: "/pvc-card-manufacturer-bangalore", label: "PVC cards in Bangalore" },
    ],
    whatsappText: "Hi, I need a quote for an ID card printer or ribbons in Bangalore.",
  },
  {
    slug: "rfid-card-supplier-bangalore",
    title: "RFID Card Supplier in Bangalore",
    description:
      "RFID, NFC, MIFARE and 125 kHz proximity access cards in Bangalore: plain or printed with your design, plus encoders and readers. GST invoice.",
    h1: "RFID and access card supplier in Bangalore",
    lead: "Proximity, MIFARE and NFC cards for door access, attendance and canteens, plain or printed as your staff or student ID, with the encoders and readers to go with them.",
    crumb: "RFID Card Supplier Bangalore",
    serviceType: "RFID and smart cards",
    productsHeading: "Cards, encoders and readers",
    products: [
      { slug: "rfid-and-nfc-cards", name: "RFID and NFC cards" },
      { slug: "proximity-and-access-control-cards", name: "Proximity and access-control cards" },
      { slug: "custom-designed-smart-cards", name: "Custom-designed smart cards" },
      { slug: "employee-and-student-id-cards", name: "Employee and student ID cards" },
      { slug: "qr-code-and-serial-numbered-cards", name: "QR code and serial-numbered cards" },
      { slug: "rfid-and-smart-card-printers", name: "RFID and smart-card printers" },
      { slug: "card-encoding-systems", name: "Card encoding systems" },
      { slug: "usb-card-readers", name: "USB card readers" },
      { slug: "rfid-blocking-card-holders", name: "RFID-blocking card holders" },
    ],
    categories: [{ href: "/categories/pvc-and-smart-cards", label: "All PVC and smart cards" }],
    guideHeading: "Which card does your reader need?",
    guide: [
      {
        heading: "125 kHz proximity cards",
        text: "Low-frequency proximity cards carry a fixed ID number that the reader checks. They are common on older door and attendance systems and only work with 125 kHz readers.",
      },
      {
        heading: "13.56 MHz MIFARE cards",
        text: "MIFARE Classic 1K and 4K cards run at 13.56 MHz and have memory split into sectors, so one card can hold access, canteen and library data. They need a 13.56 MHz reader.",
      },
      {
        heading: "NFC cards",
        text: "NFC cards also run at 13.56 MHz and can be read by most smartphones, which suits visiting cards, product tags and links to a web page.",
      },
      {
        heading: "Ask your system vendor first",
        text: "A card only works if its frequency and chip match the reader. Check the reader model or ask your access-control vendor, then send us the chip type with your quantity.",
      },
    ],
    faqs: [
      {
        question: "What is the difference between 125 kHz and MIFARE cards?",
        answer:
          "125 kHz proximity cards carry a fixed ID and work with 125 kHz readers. MIFARE cards run at 13.56 MHz and have memory sectors. A reader built for one will not read the other.",
      },
      {
        question: "Can you print our ID design on RFID cards?",
        answer:
          "Yes. RFID and NFC cards can be supplied plain or printed. Tell us the chip type and send your design with the quantity.",
      },
      {
        question: "Do you supply encoders and readers?",
        answer:
          "Yes, card encoding systems and USB card readers are in our range. Tell us the card type so the reader matches it.",
      },
      {
        question: "Do you deliver RFID cards outside Bangalore?",
        answer:
          "Yes, we courier orders across India with a GST invoice. Bangalore buyers can also collect from our Sunkadakatte store.",
      },
    ],
    related: [
      { href: "/guides/mifare-1k-vs-125khz-proximity-cards", label: "Guide: MIFARE 1K vs 125 kHz cards" },
      { href: "/id-card-printer-supplier-bangalore", label: "ID card printers in Bangalore" },
      { href: "/id-card-holder-supplier-bangalore", label: "ID card holders in Bangalore" },
    ],
    whatsappText: "Hi, I need a quote for RFID or access cards in Bangalore.",
  },
  {
    slug: "optical-lens-packaging-supplier-bangalore",
    title: "Optical Lens Packaging Supplier Bangalore",
    description:
      "Lens envelopes, optical bags, pouches, microfiber cloths, lens wipes and cleaning sprays for optical shops in Bangalore. Plain or printed with your name.",
    h1: "Lens packaging and lens cleaning supplies for optical shops in Bangalore",
    lead: "M-fold lens envelopes, optical bags and pouches, branded microfiber cloths, wipes and cleaning sprays for optical stores and labs, plain or printed with your shop name.",
    crumb: "Optical Lens Packaging Bangalore",
    serviceType: "Optical lens packaging and cleaning supplies",
    productsHeading: "Packaging and cleaning products",
    products: [
      { slug: "lens-envelopes-m-fold-customized", name: "Lens envelopes (M fold), customised" },
      { slug: "lens-envelopes-m-fold-plain", name: "Lens envelopes (M fold), plain" },
      { slug: "lens-envelopes-m-fold-with-glassine", name: "Lens envelopes (M fold) with glassine" },
      { slug: "lens-optical-bags-customized", name: "Optical bags, customised" },
      { slug: "lens-storage-and-protection-pouches", name: "Lens storage and protection pouches" },
      { slug: "biodegradable-ziplock-covers", name: "Biodegradable ziplock covers" },
      { slug: "microfiber-cleaning-cloths-custom-branded", name: "Microfiber cloths, custom-branded" },
      { slug: "pre-moistened-lens-wipes", name: "Pre-moistened lens wipes" },
      { slug: "lens-cleaning-sprays", name: "Lens cleaning sprays" },
      { slug: "anti-fog-cleaning-solutions", name: "Anti-fog cleaning solutions" },
      { slug: "optical-cleaning-tissues", name: "Optical cleaning tissues" },
      { slug: "lens-cleaning-kits", name: "Lens cleaning kits" },
      { slug: "cleaning-swabs-and-brushes", name: "Cleaning swabs and brushes" },
    ],
    categories: [
      { href: "/categories/lens-packaging-products", label: "All lens packaging" },
      { href: "/categories/lens-cleaning-solutions", label: "All lens cleaning products" },
    ],
    guideHeading: "Putting a lens order together",
    guide: [
      {
        heading: "Envelopes for the lab-to-shop trip",
        text: "M-fold lens envelopes keep a pair of lenses apart and protected while they travel between the lab and the counter. The glassine version adds a smooth inner layer next to the lens surface.",
      },
      {
        heading: "Branding that goes home with the customer",
        text: "Printed optical bags, pouches and microfiber cloths carry your shop name every time the customer cleans their glasses. Plain versions suit shops that do not need branding.",
      },
      {
        heading: "Cleaning products for the counter and for resale",
        text: "Sprays, anti-fog solutions, wipes and kits can be used at the fitting counter or sold to customers. Ask for a mixed order so one delivery covers both packaging and cleaning stock.",
      },
    ],
    faqs: [
      {
        question: "Can lens envelopes and bags be printed with our shop name?",
        answer:
          "Yes. Customised M-fold lens envelopes, optical bags and custom-branded microfiber cloths are printed with your shop name or logo. Send the artwork with your quote request.",
      },
      {
        question: "Do you sell plain lens envelopes too?",
        answer: "Yes, plain M-fold lens envelopes and envelopes with glassine are available alongside the printed ones.",
      },
      {
        question: "Can we order packaging and cleaning products together?",
        answer:
          "Yes. Add every item and quantity to one quote request and we price it as a single order with one GST invoice.",
      },
    ],
    related: [
      { href: "/categories/lens-packaging-products", label: "Lens packaging range" },
      { href: "/categories/lens-cleaning-solutions", label: "Lens cleaning range" },
      { href: "/quote", label: "Ask for a quote" },
    ],
    whatsappText: "Hi, I need a quote for lens packaging or lens cleaning supplies for my optical shop.",
  },
];

/** Each page has its own route folder named after the slug, so a missing slug is a build-time bug. */
export function getLocalPage(slug: string): LocalPage {
  const page = LOCAL_PAGES.find((p) => p.slug === slug);
  if (!page) throw new Error(`No local page "${slug}" in LOCAL_PAGES`);
  return page;
}
