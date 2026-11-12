/**
 * Leadership profiles for /about. Text and photographs were supplied by the owner (T09 brief) and the owner accepted
 * every career detail below as a public claim (T09 Stage 1 answers). Company name on this site is "Webly Tech".
 * Approved public spelling is "Aaryan" (never "Aryan"): tests/about.test.ts enforces it.
 */
export type LeaderProfile = {
  id: "vaibhav" | "aaryan" | "aayush";
  name: string;
  designation: string;
  /** One-line positioning supplied with the profile. */
  positioning?: string;
  photo: { src: string; width: number; height: number; alt: string; objectPosition: string };
  bio: string[];
  /** Titled bullet groups (experience, ventures). */
  groups?: { title: string; items: string[] }[];
  expertise?: string[];
  industries?: string[];
  vision?: string;
  quote: string;
};

export const leaders: LeaderProfile[] = [
  {
    id: "vaibhav",
    name: "Vaibhav Dhanuka",
    designation: "Co-Founder & CEO, Webly Technologies",
    photo: {
      src: "/images/leadership/vaibhav-dhanuka.webp",
      width: 1033,
      height: 1210,
      alt: "Portrait of Vaibhav Dhanuka, Co-Founder & CEO",
      objectPosition: "50% 30%",
    },
    bio: [
      "Vaibhav Dhanuka is the Co-Founder of Webly Tech, driven by a passion for entrepreneurship, creativity, technology, and building businesses with a strong vision.",
      "With a forward-thinking mindset and a hands-on approach, he focuses on transforming ideas into meaningful business solutions. His work revolves around brand building, digital strategy, creative direction, marketing, and business development.",
      "At Webly Tech, Vaibhav plays an integral role in shaping the company's vision, developing client relationships, driving creative and strategic initiatives, and building solutions that help brands establish their presence and grow in an increasingly digital world.",
      "He believes that successful businesses are built through a combination of clear vision, consistent execution, innovation, and the courage to think beyond conventional boundaries.",
      "For Vaibhav, Webly Tech is more than a company: it is a vision to create, innovate, and build something that makes a lasting impact.",
    ],
    quote: "Think Beyond Limits. Build Beyond Expectations.",
  },
  {
    id: "aaryan",
    name: "Aaryan Goyal",
    designation: "Co-Founder & Director, Webly Technologies",
    positioning: "Entrepreneur | Business Strategist | Marketing & Technology Enthusiast",
    photo: {
      src: "/images/leadership/aaryan-goyal.webp",
      width: 853,
      height: 1280,
      alt: "Portrait of Aaryan Goyal, Co-Founder & Director",
      objectPosition: "50% 20%",
    },
    bio: [
      "Aaryan Goyal is an entrepreneur, business strategist and the Co-Founder & Director of Webly Tech, with over 6 years of experience spanning entrepreneurship, business development, marketing, brand management, sales and technology.",
      "His professional journey is driven by an entrepreneurial mindset and a constant desire to explore new industries, identify opportunities and build businesses with long-term potential.",
    ],
    groups: [
      {
        title: "Entrepreneurial experience",
        items: [
          "SyncFit: founded and developed a streetwear fashion brand, gaining hands-on experience in brand positioning, product development, marketing, customer acquisition and e-commerce.",
          "Pan World: involved in the oil and lubricants industry, gaining exposure to business operations, trading, market competition, customer relationships and commercial management.",
          "Webly Tech: established a digital and technology venture focused on helping businesses grow through strategic marketing, creative solutions and technology-driven services.",
        ],
      },
      {
        title: "Professional experience",
        items: [
          "Media Head at Manav Rachna International Institute of Research and Studies.",
          "Marketing and sales experience at Sai Enterprises, a Bharat Petroleum distributor in the Delhi NCR region.",
        ],
      },
    ],
    expertise: [
      "Business strategy and development",
      "Digital marketing",
      "Brand development",
      "Media and creative management",
      "Technology and digital solutions",
      "Sales and client management",
      "Entrepreneurship and operations",
    ],
    industries: ["Real Estate", "Healthcare", "Hospitality", "Education", "Fashion & Retail", "Oil & Lubricants", "E-commerce", "Technology"],
    vision:
      "Aaryan aims to build Webly into an organisation that goes beyond conventional agency services by combining strategic consulting, creative execution, advanced technology and intelligent automation.",
    quote: "Think like an entrepreneur. Strategise like a business leader. Innovate like a technologist. Build for the future.",
  },
  {
    id: "aayush",
    name: "Aayush Goyal",
    designation: "Co-Founder & CEO, Webly Tech",
    positioning: "Building Ideas. Empowering Brands. Creating a Legacy.",
    photo: {
      src: "/images/leadership/aayush-goyal.webp",
      width: 1169,
      height: 1280,
      alt: "Aayush Goyal, Co-Founder & CEO, seated in the Webly Tech office in front of the company sign",
      objectPosition: "60% 40%",
    },
    bio: [
      "Aayush Goyal is a Co-Founder & CEO of Webly Tech, with an academic background in Bachelor of Commerce (Honours) and professional training in Marketing.",
      "Driven by an entrepreneurial mindset and a passion for business, branding, technology, and digital innovation, he believes in transforming ambitious ideas into meaningful realities.",
      "For Aayush, Webly Tech is not just a company, a business venture, or a professional achievement; it is a dream, a vision, and a legacy he is determined to build.",
      "What began as a personal ambition to create something meaningful has evolved into a mission to help businesses unlock their true potential in the digital world.",
      "He envisioned building more than just a marketing agency: a platform where creativity meets strategy, innovation drives growth, and every brand gets the opportunity to stand out.",
      "His approach revolves around strategic thinking, creative problem-solving, innovative marketing, and a results-driven mindset.",
      "His ambition is to establish Webly Tech as a respected name in the digital industry through commitment, professionalism, innovation and trust.",
    ],
    quote: "Dream Big. Think Strategically. Build Fearlessly.",
  },
];
