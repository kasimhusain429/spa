/**
 * Green Day Spa: single source of truth for business content.
 * Everything here was taken from greendayspa.in (Home, Services, About us,
 * Membership, Contact) in December 2026. Do not add treatments, prices,
 * claims or reviews that are not published by the business.
 */

export const brand = {
  name: "Green Day Spa",
  tagline: ["Relax your body.", "Refresh your mind."],
  positioning: "South India's largest chain of affordable day spas",
  mission: "To create a stress-free and healthy India.",
  email: "care@greendayspa.com",
  hours: "Open 10:00 am – 9:30 pm, every day",
  hoursShort: { open: "10:00", close: "21:30" },
  helplineHours: "Reservation helpline 10 am – 6 pm",
  responseOnline: "We try to connect within 2 working hours to confirm an online request.",
  responseEmail: "We try to connect within 24 working hours to confirm an email request.",
  availability: "A confirmed reservation is subject to availability.",
} as const;

export type Branch = {
  id: string;
  name: string;
  address: string;
  phones: string[];
};

export const branches: Branch[] = [
  {
    id: "egmore",
    name: "Egmore",
    address:
      "No 2 Kennet Lane, inside Raj Residency Hotel, opp. Egmore Railway Station, Egmore, Chennai 600008",
    phones: ["+919940508080", "+919962814817"],
  },
  {
    id: "mylapore",
    name: "Mylapore",
    address:
      "108/228 Venkatachallam Street, opp. Yellow Page Office, RK Salai, Mylapore, Chennai 600004",
    phones: ["+919962814814", "+919962814815"],
  },
  {
    id: "kilpauk",
    name: "Kilpauk",
    address: "Hotel Abu Sarovar Portico, 926 Poonamalee High Road, Kilpauk, Chennai 600084",
    phones: ["+919840830361", "+919962093093"],
  },
  {
    id: "puducherry",
    name: "Puducherry",
    address:
      "No 54 Captain Marius Xavier Street, White Town, MG Road area, near Fresh Fram Pizza, Puducherry 605001",
    phones: ["+919790005133", "+919790003514"],
  },
];

export const formatPhone = (p: string) => {
  const d = p.replace(/\D/g, "").replace(/^91/, "");
  return `+91 ${d.slice(0, 5)} ${d.slice(5)}`;
};

export const mapsUrl = (b: Branch) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Green Day Spa ${b.address}`)}`;

export type Treatment = {
  slug: string;
  name: string;
  /** Short name used on the dial when the full name is long */
  short?: string;
  description: string;
  /** Photo of the real spaces; never presented as the treatment itself */
  image: string;
  imageAlt: string;
};

/** "Our Signature Spa Treatments" (Services page) + Red Wine Massage (Home page). */
export const treatments: Treatment[] = [
  {
    slug: "shirodhara",
    name: "Shirodhara",
    description:
      "A continuous stream of warm herbal oil is gently poured over the forehead in a sacred Ayurvedic ritual that quiets the mind.",
    image: "/media/photos/room-petals.jpg",
    imageAlt: "Treatment bed dressed with towels and rose petals in a Green Day Spa room",
  },
  {
    slug: "massage-hammam",
    name: "Massage + Hammam Bath",
    short: "Massage + Hammam",
    description:
      "An exquisite combination of full-body massage followed by a steam-infused Hammam bath for complete rejuvenation.",
    image: "/media/photos/hammam.jpg",
    imageAlt: "Marble hammam table with bowls of scrub in the spa's hammam room",
  },
  {
    slug: "thai",
    name: "Thai Massage",
    description:
      "A traditional dry massage that involves stretching, pressure point work and body alignment techniques.",
    image: "/media/photos/room-elephant.jpg",
    imageAlt: "Low massage bed with an embroidered elephant runner",
  },
  {
    slug: "aromatherapy",
    name: "Aromatherapy Massage",
    short: "Aromatherapy",
    description:
      "A gentle massage using essential oils to awaken the senses and enhance emotional and physical wellness.",
    image: "/media/photos/corridor-candles.jpg",
    imageAlt: "Candle-lit corridor leading to the treatment rooms",
  },
  {
    slug: "full-body-natural",
    name: "Full Body Natural Massage",
    short: "Full Body Natural",
    description:
      "A soothing massage that uses rich, hydrating creams to leave your skin nourished and your body recharged.",
    image: "/media/photos/hands-calf.jpg",
    imageAlt: "Therapist's hands working along a guest's calf",
  },
  {
    slug: "deep-tissue",
    name: "Deep Tissue Massage",
    short: "Deep Tissue",
    description:
      "A powerful massage that works on deeper layers of muscle and connective tissue for a more intense experience.",
    image: "/media/photos/hands-press.jpg",
    imageAlt: "Therapist applying firm pressure with both hands",
  },
  {
    slug: "aphoza-mizra",
    name: "Aphoza Mizra Massage",
    short: "Aphoza Mizra",
    description:
      "Heated herbal poultices are applied to the body in rhythmic movements for a comforting and aromatic therapy session.",
    image: "/media/photos/room-runner.jpg",
    imageAlt: "Wooden massage table with a woven runner and folded towels",
  },
  {
    slug: "trigger-point",
    name: "Trigger Point Therapy",
    short: "Trigger Point",
    description:
      "Focused pressure techniques that target tight, sensitive muscle areas to restore mobility and comfort.",
    image: "/media/photos/hands-therapist.jpg",
    imageAlt: "Therapist at work beside the massage table",
  },
  {
    slug: "balinese",
    name: "Balinese Massage",
    description:
      "A luxurious full-body experience combining acupressure, stretching and oil massage inspired by Balinese traditions.",
    image: "/media/photos/room-swans.jpg",
    imageAlt: "Two beds with towel swans and rose petals",
  },
  {
    slug: "abhyangam",
    name: "Abhyangam Massage",
    short: "Abhyangam",
    description:
      "A traditional Ayurvedic massage using warm herbal oils that envelop the body in healing touch.",
    image: "/media/photos/room-teak.jpg",
    imageAlt: "Teak massage table in a warmly lit room",
  },
  {
    slug: "swedish",
    name: "Swedish Massage",
    description:
      "A classic full-body massage known for its flowing strokes and gentle techniques that ease away stress.",
    image: "/media/photos/hands-glide.jpg",
    imageAlt: "Long gliding strokes along a guest's leg",
  },
  {
    slug: "red-wine",
    name: "Red Wine Massage",
    short: "Red Wine",
    description: "Pampering with red wine magic.",
    image: "/media/photos/room-suite.jpg",
    imageAlt: "Treatment suite with a patterned floor and wicker chair",
  },
];

export type Plan = {
  slug: string;
  name: string;
  sessions: number;
  price: string;
  validity: string;
  description: string;
};

export const plans: Plan[] = [
  {
    slug: "silver",
    name: "Silver",
    sessions: 6,
    price: "12,500",
    validity: "3 months",
    description: "Perfect for new wellness explorers or monthly stress relief seekers.",
  },
  {
    slug: "gold",
    name: "Gold",
    sessions: 12,
    price: "28,000",
    validity: "6 months",
    description: "Ideal for regular self-care and long-term muscle and mind rejuvenation.",
  },
  {
    slug: "diamond",
    name: "Diamond",
    sessions: 25,
    price: "52,000",
    validity: "12 months",
    description: "Great value for wellness enthusiasts who love variety and consistency.",
  },
  {
    slug: "platinum",
    name: "Platinum",
    sessions: 55,
    price: "1,18,000",
    validity: "18 months",
    description: "Designed for ultimate relaxation lovers, couples, or corporate gifting.",
  },
];

export const memberBenefits = [
  { title: "Preferred pricing", text: "Members-only discounts on all treatments" },
  { title: "Priority booking", text: "Reserve your favourite slots before anyone else" },
  { title: "Complimentary services", text: "Free foot massages and upgrades with select plans" },
  { title: "Transferable sessions", text: "Share your package with family or friends" },
  { title: "Exclusive invitations", text: "First to know about wellness events and offers" },
  { title: "Valid at all locations", text: "Use your membership at any Green Day Spa branch in Chennai" },
];

export const visitSteps = [
  {
    title: "Choose your ritual",
    text: "Pick a treatment or a membership, or simply tell us how you feel. Our team guides you based on your body's needs, from stress relief to muscle recovery.",
    image: "/media/photos/room-petals.jpg",
    alt: "Prepared treatment bed with rose petals",
  },
  {
    title: "Send a request",
    text: "Book online, write to care@greendayspa.com or call your branch. A confirmed reservation is subject to availability.",
    image: "/media/photos/reception-green.jpg",
    alt: "Reception lounge with green walls",
  },
  {
    title: "We call to confirm",
    text: "We try to connect within 2 working hours of an online request to confirm your slot.",
    image: "/media/photos/lounge-wicker.jpg",
    alt: "Waiting lounge with wicker chairs",
  },
  {
    title: "Arrive and unwind",
    text: "Private cabins, fresh linens for every guest and single-use disposables. Walk-ins are welcome; appointments get priority slots.",
    image: "/media/photos/room-twin.jpg",
    alt: "Twin treatment room with folded towel swans",
  },
];

/** Published on the Home page, quoted verbatim. */
export const testimonials = [
  { name: "Rohit S.", quote: "Green Day Spa truly is the best spa in Chennai. The ambiance, staff, and service are unmatched." },
  { name: "Divya M.", quote: "I tried their full body massage in Chennai branch and it was absolutely divine. Highly recommend!" },
  { name: "Karan V.", quote: "I always choose Green Day Spa when I want a good massage spa near me. Amazing service!" },
  { name: "Akash M.", quote: "My go-to spot when I want a soothing body massage near me. Their massage centre in Chennai never disappoints." },
];

/** Home page FAQ, answers verbatim. */
export const faqs = [
  { q: "Are your spa treatments safe for women?", a: "Absolutely! We ensure complete privacy, safety, and comfort for all our female clients." },
  { q: "How do I choose the right massage therapy?", a: "Our team will guide you based on your body needs – from stress relief to muscle recovery." },
  { q: "Can I walk in without an appointment?", a: "Walk-ins are welcome, but appointments are recommended for priority slots." },
  { q: "Do you offer couple massage services?", a: "Yes, we have couple's packages that offer a shared relaxing experience in a private setting." },
  { q: "Are your therapists certified?", a: "Yes, all our therapists are trained, certified, and experienced in multiple massage techniques." },
  { q: "Do you use disposable items for hygiene?", a: "Absolutely. We use fresh disposables for every client and follow strict hygiene protocols." },
];

export const story = {
  intro:
    "Welcome to Green Day Spa, a sanctuary of peace, healing and rejuvenation, where ancient Ayurvedic wisdom meets international spa technique.",
  paragraphs: [
    "We go beyond relaxation. We specialise in transforming your stress into serenity through holistic wellness rituals, delivered by expert hands.",
    "From the moment you enter, our calming ambience, soothing aromas and experienced therapists create an environment where your mind unwinds, your body relaxes and your spirit reconnects.",
    "With branches across Chennai and Puducherry, your spa escape is never far away. Our mission: to create a stress-free and healthy India.",
  ],
  why: [
    { title: "Certified expertise", text: "Therapists trained and skilled in Ayurvedic, Thai, Deep Tissue and more." },
    { title: "A peaceful ambience", text: "Warm, calming interiors with gentle music and aromas." },
    { title: "Affordable excellence", text: "Premium care priced so you can return regularly." },
    { title: "Personalised wellness", text: "Treatments tailored to pain relief, stress or rejuvenation." },
  ],
  hygiene: [
    "Daily sanitisation of all rooms",
    "Fresh linens for each client",
    "Single-use disposables",
    "Private cabins",
  ],
};

export const galleryPhotos = [
  { src: "/media/photos/entrance-door.jpg", alt: "Carved wooden entrance door under a Green Day Spa sign" },
  { src: "/media/photos/entrance-buddha.jpg", alt: "Entrance with a green wall, Buddha door and Ganesha statue" },
  { src: "/media/photos/lounge-ornate.jpg", alt: "Lounge with carved sofas" },
  { src: "/media/photos/reception-green.jpg", alt: "Reception with emerald walls and leather seating" },
  { src: "/media/photos/entrance-corridor.jpg", alt: "Corridor with green turf leading to the Green Day Spa logo" },
  { src: "/media/photos/room-couple.jpg", alt: "Couple's room with two beds" },
  { src: "/media/photos/foot-lounge.jpg", alt: "Foot ritual corner with a carved chair and lilies" },
  { src: "/media/photos/exterior-pondy.jpg", alt: "Exterior of the Puducherry branch" },
  { src: "/media/photos/reception-stair.jpg", alt: "Reception hall with a staircase" },
  { src: "/media/photos/room-garden.jpg", alt: "Treatment room with an en-suite shower" },
  { src: "/media/photos/lounge-wicker.jpg", alt: "Lounge with wicker chairs and sheer curtains" },
  { src: "/media/photos/buddha-light.jpg", alt: "Illuminated Buddha column" },
];

/** Options for the booking flow: real treatments plus enquiries the site supports. */
export const enquiryOptions = [
  ...treatments.map((t) => ({ value: t.slug, label: t.name })),
  { value: "couples", label: "Couple's package" },
  { value: "membership", label: "Membership plan" },
  { value: "advise", label: "Not sure yet, advise me" },
];
