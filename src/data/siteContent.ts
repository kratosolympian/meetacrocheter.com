import {
  communityMedia,
  featuredImages,
  heroImages,
  makerImages,
  showcaseImages,
} from "./communityMedia";

export type PhotoCategory = "People" | "Objects" | "Places";

export interface SitePhoto {
  id: number;
  title: string;
  category: PhotoCategory;
  description: string;
  src: string;
}

export interface SiteActivity {
  title: string;
  description: string;
}

export interface SiteInitiative {
  id: string;
  title: string;
  tagline: string;
  summary: string;
  about: string;
  doing: string;
  participate: string;
  imageUrl: string;
  isMap: boolean;
}

export interface SiteContent {
  memberCount: number;
  communityUrl: string;
  contactEmail: string;
  hero: {
    titleLine1: string;
    titleAccent: string;
    description: string;
    ctaLabel: string;
    counterLabel: string;
    footNote: string;
    exploreLabel: string;
  };
  community: {
    eyebrow: string;
    titleLine1: string;
    titleAccent: string;
    paragraph1: string;
    paragraph2: string;
    ctaLabel: string;
    activities: SiteActivity[];
  };
  initiatives: {
    eyebrow: string;
    titleLine1: string;
    titleAccent: string;
    description: string;
    ctaLabel: string;
    items: SiteInitiative[];
  };
  showcase: {
    titleLine1: string;
    titleAccent: string;
    description: string;
    footerNote: string;
  };
  about: {
    eyebrow: string;
    titleLine1: string;
    titleAccent: string;
    paragraph1: string;
    paragraph2Lead: string;
    paragraph2Body: string;
    ctaLabel: string;
    caption: string;
    milestoneLabel: string;
    trust1: string;
    trust2: string;
    trust3: string;
  };
  people: {
    titleLine1: string;
    titleAccent: string;
    description: string;
  };
  finalCta: {
    titleLine1: string;
    titleAccent: string;
    description: string;
    ctaLabel: string;
  };
  footer: {
    tagline: string;
    creditName: string;
    creditUrl: string;
  };
  heroPhotos: string[];
  showcasePhotos: SitePhoto[];
  featuredPhoto: SitePhoto;
  milestonePhoto: SitePhoto;
  makerPhotos: string[];
  photos: SitePhoto[];
}

const defaultPhotoNotes: Omit<SitePhoto, "id" | "src">[] = [
  { title: "Community Hangout", category: "People", description: "Crocheters connecting and sharing their handmade pieces at the Meet a Crocheter hangout" },
  { title: "Hangout Moments", category: "People", description: "Smiles, yarn, and good company with fellow Nigerian crocheters" },
  { title: "Handmade Showcase", category: "People", description: "Members showing off their original crochet outfits and accessories" },
  { title: "Stitch & Connect", category: "People", description: "Bringing Africa's crochet community together in person" },
  { title: "Burgundy crochet gown", category: "People", description: "Handmade wine-red crochet dress with sheer ruffled organza sleeves" },
  { title: "Crocheters Together", category: "People", description: "A vibrant gathering of makers from the Meet a Crocheter Facebook community" },
  { title: "Craft & Style", category: "People", description: "Celebrating creativity and handmade fashion at the community hangout" },
  { title: "Community Spotlight", category: "People", description: "Fellow crocheters posing together in their handmade designs" },
  { title: "Makers in Motion", category: "People", description: "Sharing techniques, inspiration, and friendship at the meetup" },
  { title: "Crochet Pride", category: "People", description: "Members modeling their custom crochet looks at the hangout" },
  { title: "Hangout Vibes", category: "People", description: "Warm moments from the Meet a Crocheter community gathering" },
  { title: "Stitched with Love", category: "People", description: "Showcasing the talent and passion of 150,000+ crocheters" },
  { title: "Meet a Crocheter Hangout", category: "People", description: "Our community coming together to celebrate crochet around the world" },
];

export const defaultSiteContent: SiteContent = {
  memberCount: 150000,
  communityUrl: "https://www.facebook.com/groups/meetacrocheter",
  contactEmail: "hello@meetacrocheter.com",
  hero: {
    titleLine1: "A world connected",
    titleAccent: "through crochet.",
    description:
      "Meet a Crocheter is a growing global community bringing crocheters, businesses and people who love the craft together to connect, share ideas, learn and find new opportunities.",
    ctaLabel: "Join Our Community",
    counterLabel: "Members in our Facebook community & growing",
    footNote: "Connected across borders.",
    exploreLabel: "Explore the community",
  },
  community: {
    eyebrow: "Community",
    titleLine1: "A global community,",
    titleAccent: "connected by crochet.",
    paragraph1:
      "Meet a Crocheter brings people who love crochet together. Through our online groups, community activities and shared projects, we give people more ways to meet, learn from one another and stay connected.",
    paragraph2:
      "With over 150,000+ members in our Facebook community and growing connections in different countries, we are bringing crocheters closer and helping them feel part of a wider community.",
    ctaLabel: "Explore the Community",
    activities: [
      {
        title: "Community Connections",
        description:
          "A place where crocheters share what they are making, ask questions, exchange ideas and celebrate their finished work.",
      },
      {
        title: "Community Hangouts & Meetups",
        description:
          "Bringing crocheters together beyond the screen through hangouts, stitch-alongs and creative gatherings where people can meet, chat and enjoy crochet together.",
      },
      {
        title: "Business & Creative Opportunities",
        description:
          "Helping crocheters, businesses and others in the crochet world connect, share what they do and find new ways to grow.",
      },
      {
        title: "Learning & Sharing",
        description:
          "Creating more ways for crocheters to learn from one another, share their knowledge, discover new ideas and improve their skills.",
      },
    ],
  },
  initiatives: {
    eyebrow: "Our Initiatives",
    titleLine1: "Bringing the crochet",
    titleAccent: "world closer.",
    description:
      "We are building projects that give crocheters more ways to connect, discover one another and be part of something bigger.",
    ctaLabel: "Explore Our Initiatives",
    items: [
      {
        id: "open-day",
        title: "World Crochet Open Day",
        tagline: "ONE WORLD. ONE DAY. CROCHET.",
        summary:
          "A global celebration bringing crocheters and crochet communities together to share their love for the craft.",
        about:
          "World Crochet Open Day is our flagship annual celebration uniting crocheters, local circles, designers, and yarn lovers on one shared day of creativity.",
        doing:
          "We coordinate community-led stitch-alongs, open studio gatherings, beginner-friendly workshops, and global photo showcases so makers everywhere can celebrate together.",
        participate:
          "Join our community to host or attend a local gathering, share your Open Day piece online, or collaborate with fellow crocheters in your city.",
        imageUrl: communityMedia["./assets/daytake-01.webp"],
        isMap: false,
      },
      {
        id: "crochet-map",
        title: "World Crochet Map",
        tagline: "DISCOVERING CROCHET AROUND THE WORLD.",
        summary:
          "A growing map that helps us discover where crocheters are, find local communities and connect with people across different countries.",
        about:
          "The World Crochet Map puts individual makers, local yarn spaces, and crochet circles on one shared global map so no crocheter has to craft in isolation.",
        doing:
          "We are mapping crocheters and communities across borders—helping members locate nearby makers, meetups, and regional craft hubs.",
        participate:
          "Add your presence to the growing global network, discover crocheters near you, and help connect your local crochet scene to the wider world.",
        imageUrl: communityMedia["./assets/daytake-13.webp"],
        isMap: true,
      },
      {
        id: "country-pioneer",
        title: "Country Pioneer Programme",
        tagline: "GROWING THE COMMUNITY, ONE COUNTRY AT A TIME.",
        summary:
          "A programme that brings people together to help introduce, build and grow Meet a Crocheter communities in their own countries.",
        about:
          "The Country Pioneer Programme empowers dedicated crocheters and community builders to nurture local Meet a Crocheter chapters in their own countries.",
        doing:
          "Pioneers help welcome new members, organize regional hangouts, spotlight local talent, and bridge local crochet culture with our global community.",
        participate:
          "Reach out to us at hello@meetacrocheter.com or connect inside the community if you are passionate about growing crochet connections in your country.",
        imageUrl: communityMedia["./assets/daytake-05.webp"],
        isMap: false,
      },
    ],
  },
  showcase: {
    titleLine1: "Every stitch",
    titleAccent: "tells a story.",
    description:
      "Every crocheter has something to share. From finished projects to everyday crochet moments, discover the people and stories behind the work.",
    footerNote: "Every stitch tells a story.",
  },
  about: {
    eyebrow: "Meet a Crocheter",
    titleLine1: "Creating more opportunities",
    titleAccent: "around crochet.",
    paragraph1:
      "We believe there is room for crochet to grow in many different ways. Through business, products, tools and other opportunities, we want to support the people and businesses that are part of the crochet world.",
    paragraph2Lead: "Connected across borders.",
    paragraph2Body:
      "We are bringing crocheters and crochet communities closer across different countries—making it easier for people to connect, wherever they are.",
    ctaLabel: "Explore Initiatives",
    caption: "Meet a Crocheter. Community, projects, and opportunities.",
    milestoneLabel: "150,000+ makers strong.",
    trust1: "150,000+\nFacebook members",
    trust2: "Connected\nacross borders",
    trust3: "Growing global\nopportunities",
  },
  people: {
    titleLine1: "The people who make",
    titleAccent: "our community.",
    description:
      "Crocheters and creative communities sharing their work and stories around the world.",
  },
  finalCta: {
    titleLine1: "Be part of a world connected",
    titleAccent: "through crochet.",
    description:
      "Whether you crochet, run a crochet business, teach, design or simply enjoy the craft, you are welcome in the Meet a Crocheter community.",
    ctaLabel: "Join Meet a Crocheter",
  },
  footer: {
    tagline: "Empowering Crocheters.",
    creditName: "KratosNG",
    creditUrl: "https://kratos.ng",
  },
  heroPhotos: heroImages.length > 0 ? heroImages : defaultPhotoNotes.slice(0, 7).map((_, i) => communityMedia["./assets/daytake-" + String(i + 1).padStart(2, "0") + ".webp"]),
  showcasePhotos: (showcaseImages.length > 0 ? showcaseImages : defaultPhotoNotes.slice(0, 9).map((_, i) => communityMedia["./assets/daytake-" + String(i + 1).padStart(2, "0") + ".webp"])).map((src, i) => ({
    ...(defaultPhotoNotes[i % defaultPhotoNotes.length]),
    id: i + 1,
    src,
  })),
  featuredPhoto: {
    title: "Meet a Crocheter Hangout",
    category: "People",
    description: "Our community coming together to celebrate crochet around the world",
    id: 100,
    src: featuredImages[0] ?? communityMedia["./assets/daytake-13.webp"],
  },
  milestonePhoto: {
    title: "150,000+ Makers Strong",
    category: "People",
    description: "A growing global community connected through crochet",
    id: 101,
    src: featuredImages[1] ?? communityMedia["./assets/daytake-05.webp"],
  },
  makerPhotos: (makerImages.length >= 4
    ? makerImages.slice(0, 4)
    : [0, 1, 2, 3].map((i) => makerImages[i % Math.max(1, makerImages.length)] ?? communityMedia["./assets/daytake-" + String(i + 1).padStart(2, "0") + ".webp"])),
  photos: defaultPhotoNotes.map((note, index) => ({
    ...note,
    id: index + 1,
    src: communityMedia["./assets/daytake-" + String(index + 1).padStart(2, "0") + ".webp"],
  })),
};

export function mergeSiteContent(remote: Partial<SiteContent> | null | undefined): SiteContent {
  if (!remote) return defaultSiteContent;
  return {
    ...defaultSiteContent,
    ...remote,
    hero: { ...defaultSiteContent.hero, ...remote.hero },
    community: {
      ...defaultSiteContent.community,
      ...remote.community,
      activities:
        Array.isArray(remote.community?.activities) && remote.community.activities.length > 0
          ? remote.community.activities
          : defaultSiteContent.community.activities,
    },
    initiatives: {
      ...defaultSiteContent.initiatives,
      ...remote.initiatives,
      items:
        Array.isArray(remote.initiatives?.items) && remote.initiatives.items.length > 0
          ? remote.initiatives.items
          : defaultSiteContent.initiatives.items,
    },
    showcase: { ...defaultSiteContent.showcase, ...remote.showcase },
    about: { ...defaultSiteContent.about, ...remote.about },
    people: { ...defaultSiteContent.people, ...remote.people },
    finalCta: { ...defaultSiteContent.finalCta, ...remote.finalCta },
    footer: { ...defaultSiteContent.footer, ...remote.footer },
    heroPhotos:
      Array.isArray(remote.heroPhotos) && remote.heroPhotos.length > 0
        ? remote.heroPhotos
        : defaultSiteContent.heroPhotos,
    showcasePhotos:
      Array.isArray(remote.showcasePhotos) && remote.showcasePhotos.length > 0
        ? remote.showcasePhotos
        : defaultSiteContent.showcasePhotos,
    featuredPhoto: remote.featuredPhoto?.src ? { ...defaultSiteContent.featuredPhoto, ...remote.featuredPhoto } : defaultSiteContent.featuredPhoto,
    milestonePhoto: remote.milestonePhoto?.src ? { ...defaultSiteContent.milestonePhoto, ...remote.milestonePhoto } : defaultSiteContent.milestonePhoto,
    makerPhotos:
      Array.isArray(remote.makerPhotos) && remote.makerPhotos.length >= 4
        ? remote.makerPhotos
        : defaultSiteContent.makerPhotos,
    photos:
      Array.isArray(remote.photos) && remote.photos.length === defaultSiteContent.photos.length
        ? remote.photos
        : defaultSiteContent.photos,
  };
}
