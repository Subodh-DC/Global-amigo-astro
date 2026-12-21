// Add a new event object to this array, then put its photographs in
// public/assets/img/gallery/<slug>/. The gallery discovers the photos at build time.
export const galleryEvents = [
  {
    slug: "isam-2026",
    title: "Global Amigo Showcases Advanced Human Performance & Research Technologies at ISAM Conference 2026",
    date: "26–27 November 2026",
    startDate: "2026-11-26",
    endDate: "2026-11-27",
    location: "Institute of Aerospace Medicine (IAM), Bengaluru",
    description: [
      "Global Amigo was proud to participate in the 65th Annual Conference of the Indian Society of Aerospace Medicine (ISAM 2026), held at the Institute of Aerospace Medicine (IAM), Bengaluru, on 26–27 November 2026.",
      "During the event, Global Amigo showcased its portfolio of advanced technologies and innovative solutions designed for human performance assessment, physiological monitoring, biomechanics, neuroscience, rehabilitation, and immersive training applications and other specialized research equipment.",
      "The event provided an excellent opportunity to interact with aerospace medicine specialists, defence professionals, scientists, and researchers.",
      "We were honoured to welcome the Air Chief Marshal and DGMS (Air) to our exhibition stall",
      "We sincerely thank IAM and the ISAM organizing team for this valuable opportunity."
    ],
    // Descriptive filenames for the eight photographs supplied by the client. Optional metadata for
    // images. Additional photographs in the same folder are picked up too.
    photos: [
      { file: "equipment-demonstration.jpeg", alt: "Visitors viewing research equipment at the Global Amigo stall", caption: "Equipment demonstration at the exhibition stall" },
      { file: "global-amigo-stall.jpeg", alt: "Global Amigo team at the exhibition stall", caption: "Global Amigo's exhibition setup" },
      { file: "visitor-demonstration.jpeg", alt: "A research equipment demonstration at the exhibition", caption: "Technology demonstration for conference visitors" },
      { file: "technology-exhibition.jpeg", alt: "Global Amigo stall with research technology displays", caption: "Research technologies on display" },
      { file: "exhibition-setup.jpeg", alt: "Global Amigo exhibition stall and display screens", caption: "Inside the exhibition stall" },
      { file: "conference-interaction.jpeg", alt: "Visitors interacting at the Global Amigo exhibition", caption: "Engaging with conference attendees" },
      { file: "isam-conference-banner.jpeg", alt: "Conference attendee beside the 65th ISAM banner", caption: "At the 65th ISAM Conference" },
      { file: "isam-welcome-display.jpeg", alt: "ISAM 2026 conference welcome display at Bengaluru", caption: "ISAM 2026, Bengaluru" },
    ],
  },
];
