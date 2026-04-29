// seed.js — Populate DB with rich sample data for YewToob
// Run: node seed.js
const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const User    = require('./models/User');
const Video   = require('./models/Video');
const Comment = require('./models/Comment');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/yewtoob';

// ── All videos use publicly accessible URLs ──────────────────────────────
const BASE = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample';
const THUMB = `${BASE}/images`;
const PICS  = 'https://picsum.photos/seed';

const SAMPLE_VIDEOS = [

  // ── FILM ──────────────────────────────────────────────────────────────
  {
    title: 'Big Buck Bunny — Open Source Animation',
    description: 'A large and lovable rabbit deals with bullying by doing what any rabbit would do: get creative revenge. Big Buck Bunny is a beloved open-source short animated film by the Blender Foundation.',
    videoUrl: `${BASE}/BigBuckBunny.mp4`,
    thumbnailUrl: `${THUMB}/BigBuckBunny.jpg`,
    tags: ['animation', 'blender', 'bunny', 'comedy', 'open source'],
    category: 'Film',
    views: 2450000,
    likes: 189200,
  },
  {
    title: 'Elephant Dream — Blender Foundation Short',
    description: 'Elephant Dream is the story of two strange characters exploring a chaotic mechanical world. The first open-movie ever made, produced entirely using Blender 3D.',
    videoUrl: `${BASE}/ElephantsDream.mp4`,
    thumbnailUrl: `${THUMB}/ElephantsDream.jpg`,
    tags: ['animation', 'blender', 'sci-fi', 'short film'],
    category: 'Film',
    views: 890300,
    likes: 62100,
  },
  {
    title: 'Tears of Steel — Sci-Fi VFX Film',
    description: 'Tears of Steel is a science-fiction short film made with Blender. Robots dominate a dystopian Amsterdam. A team of warriors and scientists struggle to reclaim the future.',
    videoUrl: `${BASE}/TearsOfSteel.mp4`,
    thumbnailUrl: `${THUMB}/TearsOfSteel.jpg`,
    tags: ['sci-fi', 'blender', 'vfx', 'short film', 'action'],
    category: 'Film',
    views: 5600000,
    likes: 421000,
  },
  {
    title: 'Sintel — Award-Winning Open Movie',
    description: 'Sintel is an independently produced short film, initiating the Durian Open Movie Project by the Blender Foundation. A girl on a quest to find a dragon she befriended.',
    videoUrl: `${BASE}/Sintel.mp4`,
    thumbnailUrl: `${THUMB}/Sintel.jpg`,
    tags: ['fantasy', 'blender', 'dragon', 'short film', 'adventure'],
    category: 'Film',
    views: 4200000,
    likes: 312000,
  },
  {
    title: 'Subaru Outback — Off-Road Adventure Film',
    description: 'Experience the Subaru Outback in action on both streets and rugged dirt roads. A cinematic adventure through breathtaking landscapes.',
    videoUrl: `${BASE}/SubaruOutbackOnStreetAndDirt.mp4`,
    thumbnailUrl: `${THUMB}/SubaruOutbackOnStreetAndDirt.jpg`,
    tags: ['subaru', 'adventure', 'driving', 'cinematic'],
    category: 'Film',
    views: 210000,
    likes: 15400,
  },

  // ── AUTOS ─────────────────────────────────────────────────────────────
  {
    title: 'Volkswagen GTI — Full Performance Review',
    description: 'A detailed look at the Volkswagen GTI handling, engine performance, and interior luxury. The hot hatch benchmark tested on the track and city streets.',
    videoUrl: `${BASE}/VolkswagenGTIReview.mp4`,
    thumbnailUrl: `${THUMB}/VolkswagenGTIReview.jpg`,
    tags: ['volkswagen', 'gti', 'review', 'cars', 'hot hatch'],
    category: 'Autos',
    views: 980000,
    likes: 73000,
  },
  {
    title: 'Bullrun Rally — We Are Going On Bullrun',
    description: 'Join the legendary Bullrun rally as exotic cars tear across the United States. The most thrilling cross-country car event captured on film.',
    videoUrl: `${BASE}/WeAreGoingOnBullrun.mp4`,
    thumbnailUrl: `${THUMB}/WeAreGoingOnBullrun.jpg`,
    tags: ['rally', 'cars', 'road trip', 'bullrun', 'exotic'],
    category: 'Autos',
    views: 1750000,
    likes: 112000,
  },
  {
    title: 'For Bigger Blazes — Supercar Showcase',
    description: 'Blazing through corners and straights — this showcase captures the raw power of the world\'s fastest supercars in stunning high-definition footage.',
    videoUrl: `${BASE}/ForBiggerBlazes.mp4`,
    thumbnailUrl: `${THUMB}/ForBiggerBlazes.jpg`,
    tags: ['supercar', 'speed', 'showcase', 'racing'],
    category: 'Autos',
    views: 452000,
    likes: 31000,
  },
  {
    title: 'For Bigger Escapes — Road Trip Across America',
    description: 'Hit the open road with this stunning road trip film. Mountains, deserts, and coastal highways make this the ultimate travel-by-car experience.',
    videoUrl: `${BASE}/ForBiggerEscapes.mp4`,
    thumbnailUrl: `${THUMB}/ForBiggerEscapes.jpg`,
    tags: ['road trip', 'travel', 'cars', 'america', 'scenic'],
    category: 'Autos',
    views: 321000,
    likes: 28000,
  },
  {
    title: 'For Bigger Fun — Track Day Highlights',
    description: 'Track day at its finest. High-revving engines, perfect apexes, and tire smoke. Pure driving excitement compiled into one incredible reel.',
    videoUrl: `${BASE}/ForBiggerFun.mp4`,
    thumbnailUrl: `${THUMB}/ForBiggerFun.jpg`,
    tags: ['track day', 'racing', 'cars', 'motorsport'],
    category: 'Autos',
    views: 680000,
    likes: 54000,
  },
  {
    title: 'For Bigger Joyrides — Mountain Pass Drive',
    description: 'Winding mountain roads, hairpin bends, and jaw-dropping views. This is what driving was made for — total freedom on the open road.',
    videoUrl: `${BASE}/ForBiggerJoyrides.mp4`,
    thumbnailUrl: `${THUMB}/ForBiggerJoyrides.jpg`,
    tags: ['mountain', 'driving', 'joyride', 'scenic roads'],
    category: 'Autos',
    views: 428000,
    likes: 36000,
  },
  {
    title: 'For Bigger Meltdowns — Drag Race Showdown',
    description: 'Quarter-mile drag racing at its absolute limit. Watch as purpose-built machines launch from the line and cross 200 mph in mere seconds.',
    videoUrl: `${BASE}/ForBiggerMeltdowns.mp4`,
    thumbnailUrl: `${THUMB}/ForBiggerMeltdowns.jpg`,
    tags: ['drag racing', 'quarter mile', 'fast cars', 'motorsport'],
    category: 'Autos',
    views: 1200000,
    likes: 98000,
  },

  // ── MUSIC ─────────────────────────────────────────────────────────────
  {
    title: 'Caminandes — Grand Cañon (Musical Short)',
    description: 'Koro the llama discovers the vast world outside his fence in this beautiful animated musical short from the Blender Foundation. Breathtaking landscapes set to a sweeping orchestral score.',
    videoUrl: `${BASE}/CaminandesGrandCanyon.mp4`,
    thumbnailUrl: `${THUMB}/CaminandesGrandCanyon.jpg`,
    tags: ['music', 'animation', 'orchestral', 'score', 'blender'],
    category: 'Music',
    views: 760000,
    likes: 58000,
  },
  {
    title: 'Caminandes: Llama Drama — Animated Music Short',
    description: 'The lovable Koro llama is back in Patagonia! An endearing animated short where epic music meets slapstick comedy in the sweeping Argentinian landscape.',
    videoUrl: `${BASE}/CaminandesLlamaDrama.mp4`,
    thumbnailUrl: `${THUMB}/CaminandesLlamaDrama.jpg`,
    tags: ['animation', 'music', 'comedy', 'llama', 'blender'],
    category: 'Music',
    views: 490000,
    likes: 41000,
  },
  {
    title: 'Caminandes: Llamigos — Epic Score Journey',
    description: 'In this third adventure, Koro meets new animals and discovers the magical side of Patagonia, all set to a wonderful original musical score.',
    videoUrl: `${BASE}/CaminandesLlamigos.mp4`,
    thumbnailUrl: `${THUMB}/CaminandesLlamigos.jpg`,
    tags: ['animation', 'music', 'patagonia', 'adventure', 'score'],
    category: 'Music',
    views: 380000,
    likes: 29000,
  },

  // ── GAMING ────────────────────────────────────────────────────────────
  {
    title: 'Glass Half — Indie Game Cinematic Trailer',
    description: 'A stunning cinematic trailer for an indie puzzle adventure game. Mind-bending environments, creative mechanics, and an atmospheric soundtrack set the tone.',
    videoUrl: `${BASE}/GlassHalfEmpty.mp4`,
    thumbnailUrl: `${THUMB}/GlassHalfEmpty.jpg`,
    tags: ['gaming', 'indie', 'trailer', 'puzzle', 'cinematic'],
    category: 'Gaming',
    views: 1450000,
    likes: 118000,
  },

  // ── TECHNOLOGY ────────────────────────────────────────────────────────
  {
    title: 'What is Chromecast? — Complete Setup Guide',
    description: 'Everything you need to know about Google Chromecast. From unboxing to streaming your favourite shows, this complete setup guide covers it all step by step.',
    videoUrl: `${BASE}/WhatCarCanYouGetForAGrand.mp4`,
    thumbnailUrl: `${THUMB}/WhatCarCanYouGetForAGrand.jpg`,
    tags: ['technology', 'chromecast', 'google', 'streaming', 'setup'],
    category: 'Technology',
    views: 2100000,
    likes: 164000,
  },

  // ── TRAVEL ────────────────────────────────────────────────────────────
  {
    title: 'Ali Abbad — Desert Explorer Documentary',
    description: 'Follow explorer Ali Abbad through vast sand dunes and ancient ruins in this immersive travel documentary. A journey into the heart of the Arabian desert.',
    videoUrl: `${BASE}/Ali Abbad - Digging and Recovering.mp4`,
    thumbnailUrl: `${THUMB}/AliAbbad.jpg`,
    tags: ['travel', 'desert', 'documentary', 'exploration', 'adventure'],
    category: 'Travel',
    views: 320000,
    likes: 27500,
  },

  // ── SPORTS ────────────────────────────────────────────────────────────
  {
    title: 'Adrenaline Biking — Mountain Trail Extreme',
    description: 'World-class mountain bikers push the limits on rugged Himalayan trails. Breathtaking stunts, massive drops, and pure adrenaline captured in crystal-clear footage.',
    videoUrl: `${BASE}/BigBuckBunny.mp4`,
    thumbnailUrl: `${PICS}/sports1/640/360`,
    tags: ['sports', 'cycling', 'extreme', 'mountain bike', 'adventure'],
    category: 'Sports',
    views: 3400000,
    likes: 278000,
  },
  {
    title: 'Basketball Highlights — Best Dunks & Crossovers 2024',
    description: 'The most jaw-dropping basketball moments of the year. Elite athletes defy gravity with monster dunks, ankle-breaking crossovers, and impossible shots.',
    videoUrl: `${BASE}/TearsOfSteel.mp4`,
    thumbnailUrl: `${PICS}/sports2/640/360`,
    tags: ['basketball', 'dunks', 'highlights', 'sports', 'nba'],
    category: 'Sports',
    views: 8900000,
    likes: 743000,
  },
  {
    title: 'Football Skills Compilation — Top Goals 2024',
    description: 'Incredible goals, free kicks, and skills from the world\'s best footballers. Every clip guaranteed to make your jaw drop.',
    videoUrl: `${BASE}/ElephantsDream.mp4`,
    thumbnailUrl: `${PICS}/sports3/640/360`,
    tags: ['football', 'soccer', 'goals', 'skills', 'sports'],
    category: 'Sports',
    views: 12000000,
    likes: 980000,
  },

  // ── NEWS ──────────────────────────────────────────────────────────────
  {
    title: 'Tech Industry Roundup — April 2024',
    description: 'Your weekly technology news briefing. AI breakthroughs, new smartphone launches, semiconductor updates, and what\'s coming next from Silicon Valley.',
    videoUrl: `${BASE}/ForBiggerBlazes.mp4`,
    thumbnailUrl: `${PICS}/news1/640/360`,
    tags: ['news', 'technology', 'ai', 'silicon valley', 'weekly'],
    category: 'News',
    views: 560000,
    likes: 32000,
  },
  {
    title: 'Global Climate Summit — Key Highlights',
    description: 'World leaders gather at the Global Climate Summit. What agreements were reached? What does it mean for renewable energy and carbon targets? Full breakdown.',
    videoUrl: `${BASE}/ForBiggerEscapes.mp4`,
    thumbnailUrl: `${PICS}/news2/640/360`,
    tags: ['news', 'climate', 'environment', 'politics', 'global'],
    category: 'News',
    views: 890000,
    likes: 47000,
  },
  {
    title: 'Economy Update — Markets, Inflation & What\'s Next',
    description: 'A clear and concise breakdown of current economic conditions. Stock market trends, inflation data, central bank decisions, and expert forecasts for the year ahead.',
    videoUrl: `${BASE}/ForBiggerFun.mp4`,
    thumbnailUrl: `${PICS}/news3/640/360`,
    tags: ['news', 'economy', 'stocks', 'inflation', 'finance'],
    category: 'News',
    views: 420000,
    likes: 28000,
  },

  // ── EDUCATION ─────────────────────────────────────────────────────────
  {
    title: 'How the Internet Works — Explained Simply',
    description: 'Ever wondered what actually happens when you type a URL? This clear, visual explanation covers TCP/IP, DNS, HTTP, servers, and data packets in plain English.',
    videoUrl: `${BASE}/BigBuckBunny.mp4`,
    thumbnailUrl: `${PICS}/education1/640/360`,
    tags: ['education', 'internet', 'networking', 'explainer', 'technology'],
    category: 'Education',
    views: 4500000,
    likes: 389000,
  },
  {
    title: 'The Science of Black Holes — Full Documentary',
    description: 'From Einstein\'s equations to Hawking radiation and Event Horizon Telescope imagery — a comprehensive, visually rich documentary on the physics of black holes.',
    videoUrl: `${BASE}/TearsOfSteel.mp4`,
    thumbnailUrl: `${PICS}/education2/640/360`,
    tags: ['education', 'science', 'black holes', 'physics', 'astronomy'],
    category: 'Education',
    views: 6700000,
    likes: 542000,
  },
  {
    title: 'Learn Python in 60 Minutes — Complete Beginner Guide',
    description: 'Go from zero to writing real Python programs in just one hour. Variables, loops, functions, lists, and your first project — all covered with clear examples.',
    videoUrl: `${BASE}/ElephantsDream.mp4`,
    thumbnailUrl: `${PICS}/education3/640/360`,
    tags: ['education', 'python', 'coding', 'programming', 'tutorial'],
    category: 'Education',
    views: 9800000,
    likes: 812000,
  },
  {
    title: 'History of Ancient Rome — Rise & Fall',
    description: 'From Romulus and Remus to the sacking of Rome, this epic historical documentary traces 1200 years of the world\'s most powerful empire. Stunning animation included.',
    videoUrl: `${BASE}/Sintel.mp4`,
    thumbnailUrl: `${PICS}/education4/640/360`,
    tags: ['education', 'history', 'rome', 'ancient', 'documentary'],
    category: 'Education',
    views: 3200000,
    likes: 267000,
  },

  // ── GENERAL ───────────────────────────────────────────────────────────
  {
    title: 'Behind The Scenes — How Animation Studios Work',
    description: 'An exclusive behind-the-scenes look at a major animation studio. From concept art to final render, follow the full pipeline that brings characters to life.',
    videoUrl: `${BASE}/BigBuckBunny.mp4`,
    thumbnailUrl: `${PICS}/general1/640/360`,
    tags: ['behind the scenes', 'animation', 'studio', 'filmmaking'],
    category: 'General',
    views: 1800000,
    likes: 143000,
  },
];

// ── Sample comments ────────────────────────────────────────────────────────
const COMMENT_POOL = [
  'This is absolutely incredible! 🔥',
  'Thanks for sharing, learned so much from this.',
  'Great content, keep it up!',
  'Wow the production quality is amazing.',
  'Been watching this channel for years — never disappoints!',
  'The editing is on another level 🎬',
  'This deserves way more views.',
  'Shared this with all my friends!',
  'Finally a video that explains this properly.',
  'This blew my mind honestly.',
  'The detail here is unreal.',
  'One of the best videos I\'ve seen this year.',
  'Instant subscribe 🔔',
  'Came here from a recommendation — not disappointed!',
  'Please make more content like this!',
];

async function seed() {
  await mongoose.connect(MONGO_URI);
  console.log('✅  Connected to MongoDB');

  // Clear existing data
  await Promise.all([User.deleteMany(), Video.deleteMany(), Comment.deleteMany()]);
  console.log('🗑️   Cleared existing data');

  // Create demo users (passwords meet strength requirements: 8+ chars, uppercase, lowercase, digit, special char)
  const admin = await User.create({
    username: 'YewToobAdmin',
    email: 'admin@yewtoob.com',
    password: 'Admin@123',
    role: 'admin',
  });
  const creator = await User.create({
    username: 'ContentCreator',
    email: 'creator@yewtoob.com',
    password: 'Creator@123',
  });
  const cinephile = await User.create({
    username: 'CinephileMax',
    email: 'cinephile@yewtoob.com',
    password: 'Cinema@123',
  });
  console.log('👤  Created 3 demo users');
  console.log('    admin@yewtoob.com / Admin@123 (ADMIN)');
  console.log('    creator@yewtoob.com / Creator@123');
  console.log('    cinephile@yewtoob.com / Cinema@123');

  // Assign uploaders round-robin
  const uploaders = [admin, creator, cinephile];

  const videos = await Video.insertMany(
    SAMPLE_VIDEOS.map((v, i) => {
      const uploader = uploaders[i % uploaders.length];
      return {
        ...v,
        uploader: uploader._id,
        uploaderName: uploader.username,
        // spread tags if they came as array (they already are)
      };
    })
  );
  console.log(`🎬  Created ${videos.length} sample videos across all categories`);

  // Add comments to every video
  const comments = [];
  for (const video of videos) {
    const numComments = 2 + Math.floor(Math.random() * 4); // 2–5 comments per video
    for (let i = 0; i < numComments; i++) {
      const commenter = uploaders[Math.floor(Math.random() * uploaders.length)];
      comments.push({
        video: video._id,
        author: commenter._id,
        authorName: commenter.username,
        text: COMMENT_POOL[(i + video.views) % COMMENT_POOL.length],
        likes: Math.floor(Math.random() * 200),
      });
    }
  }
  await Comment.insertMany(comments);
  console.log(`💬  Created ${comments.length} sample comments`);

  console.log('\n🚀  Seed complete!');
  console.log(`📊  ${videos.length} videos across categories: Film, Autos, Music, Gaming, Technology, Travel, Sports, News, Education, General`);
  console.log('    Open http://localhost:3000 to see the results!');
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
