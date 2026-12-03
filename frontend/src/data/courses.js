// Course content for the masterclass on this site.
// RegisterPage renders from this data (plus its backend price in
// backend/src/services/registrationService.js).
import posterWebsiteImage from './posterWebsiteImage.js';
import communityQrImage from './communityQrImage.js';

export const COURSES = {
  'ai-website-development-masterclass': {
    id: 'ai-website-development-masterclass',
    path: '/',
    title: 'AI Website Development Masterclass',
    tagline: 'Build Professional Websites Using AI – No Coding Required!',
    price: 29,
    buttonText: 'REGISTER NOW AT ₹29',
    formLabels: { name: 'Full Name', email: 'Email Address', whatsapp: 'WhatsApp Number' },
    organizer: 'Navnit Kumar',
    organizerBio: 'Founder – PadhaiXpress.in | B.Tech (CSE & IT), KL University | Startup Founder | Tech Creator | Youtuber',
    organizerInitials: 'NK',
    // Poster is the organizer's poster image (supplied by the user),
    // embedded as a data URI — see posterWebsiteImage.js.
    posterImage: posterWebsiteImage,
    posterAlt: 'AI Website Development Masterclass poster — Build Professional Websites Using AI, No Coding Required, Register Now at Just ₹29',
    details: [
      {
        label: 'Masterclass Details',
        lines: [
          '⏱️ Duration: 3 Hours',
          '💻 Mode: Live Online Masterclass',
          '🎓 Level: Beginner Friendly',
          '👥 Suitable For: IT & Non-IT Students, Beginners, Business Owners and Working Professionals.',
        ],
      },
    ],
    learnHeading: "What You'll Learn",
    learnItems: [
      'Create professional websites using AI.',
      'Build Portfolio Websites.',
      'Create Business Websites.',
      'Build E-commerce Websites.',
      'Learn AI website builder tools.',
      'Customize and publish websites.',
      'Create responsive websites without coding.',
      'Understand the complete AI website development workflow.',
    ],
    whyJoin: {
      heading: 'Why Join This Masterclass?',
      items: [
        'No prior coding knowledge required.',
        'Practical, step-by-step learning.',
        'Suitable for everyone.',
        'Learn by building an actual website.',
      ],
    },
    processSteps: {
      heading: 'Registration Process',
      items: [
        'Enter your name, email and WhatsApp number.',
        'Click Register Now at ₹29.',
        'Complete payment through Razorpay.',
        'Receive registration confirmation.',
        'Join the WhatsApp community for workshop updates.',
      ],
    },
    finalCta: {
      heading: 'Ready to build your first website using AI?',
      text: "Don't wait! Start your website-building journey today.",
      priceLine: 'ONLY ₹29',
      buttonText: 'REGISTER NOW!',
    },
    // Community QR — Telegram @STUDENT_HELP_POINT_2022. The QR image
    // is embedded as a data URI (see communityQrImage.js); the code
    // was decoded and verified to open https://t.me/student_help_point_2022.
    community: {
      heading: 'Join Our Community',
      text: 'Scan the QR code to join our Telegram community for workshop updates and doubt-clearing.',
      handle: '@STUDENT_HELP_POINT_2022',
      link: 'https://t.me/student_help_point_2022',
      qrImage: communityQrImage,
    },
    successNote: 'the live online masterclass (3 hours, beginner friendly)',
  },
};
