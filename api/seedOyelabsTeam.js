import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import pool from "./config/db.js";

dotenv.config();

const OYELABS_USERS = [
  {
    username: "aarav_oyelabs",
    email: "aarav@oyelabs.com",
    profile_image: "/images/avatars/u1.svg",
    posts: [
      {
        title: "How Oyelabs Architects Scalable Full-Stack Web Platforms",
        category: "technology",
        image: "/images/oyelabs/tech.jpg",
        description:
          "Inside Oyelabs engineering standards for modular Node.js APIs, clean React frontends, and reliable relational schemas.",
        content:
          "<p>At Oyelabs, every client product begins with clear domain boundaries and predictable data flow. Rather than over-engineering microservices on day one, our engineering teams build well-structured REST APIs paired with indexed MySQL schemas.</p><p>By separating routes, controllers, validation middleware, and reusable frontend components, Oyelabs ships products that remain easy for growing teams to maintain years after launch.</p><h2>Built for Real-World Scale</h2><p>Connection pooling, parameterized SQL queries, and HTTP-only cookie authentication form the security baseline for every web application we deliver.</p>",
      },
      {
        title: "Zero-Downtime Cloud Deployments at Oyelabs Engineering",
        category: "science",
        image: "/images/oyelabs/cloud.jpg",
        description:
          "How our DevOps pipelines automate health checks, rolling builds, and resilient database migrations across client launches.",
        content:
          "<p>Shipping fast means nothing without reliability. At Oyelabs, automated health endpoints, pre-deploy schema verification, and stateless container configurations ensure every release lands smoothly.</p><p>Our engineers pair observability metrics with disciplined rollback playbooks so mission-critical startups never lose momentum during high-traffic launches.</p>",
      },
      {
        title: "Minimalist Interface Craft: The Oyelabs Editorial Philosophy",
        category: "design",
        image: "/images/oyelabs/studio.jpg",
        description:
          "Why Oyelabs designers prioritize calm typography, generous whitespace, and purposeful accent colors in digital products.",
        content:
          "<p>Great digital products feel effortless the first time you open them. Across Oyelabs web and SaaS engagements, our studio avoids visual noise in favor of crisp contrast, clear hierarchy, and responsive layouts.</p><p>Every margin, button state, and loading skeleton is crafted to respect user attention.</p>",
      },
    ],
  },
  {
    username: "priya_oyelabs",
    email: "priya@oyelabs.com",
    profile_image: "/images/avatars/u2.svg",
    posts: [
      {
        title: "Inside the Oyelabs Design System for Multi-Platform Apps",
        category: "design",
        image: "/images/oyelabs/design.jpg",
        description:
          "How Oyelabs unifies tokens, spacing scales, and accessible components across web, iOS, and Android experiences.",
        content:
          "<p>Consistency across web and mobile accelerates both design and engineering. At Oyelabs, our shared token library defines typography scales, accessible color pairings, and responsive grid breakpoints before a single screen is coded.</p><p>This system allows product teams to iterate rapidly on new features while preserving brand polish.</p>",
      },
      {
        title: "Sculpting Brand Identity Through Digital Art at Oyelabs",
        category: "art",
        image: "/images/oyelabs/art.jpg",
        description:
          "Exploring how tactile 3D forms, daylight palettes, and custom illustrations give Oyelabs client brands memorable character.",
        content:
          "<p>Software does not need to look sterile. Our visual art team at Oyelabs pairs geometric compositions with warm, editorial lighting to create bespoke brand visuals for emerging tech companies.</p><p>Thoughtful art direction bridges human storytelling and modern product engineering.</p>",
      },
      {
        title: "Designing Frictionless Checkout for Oyelabs Commerce Clients",
        category: "food",
        image: "/images/oyelabs/commerce.jpg",
        description:
          "UX patterns Oyelabs uses to turn complex multi-vendor ordering flows into calm, high-converting mobile journeys.",
        content:
          "<p>Whether a customer is ordering artisan groceries or booking local dining, checkout speed defines retention. Oyelabs product designers strip away redundant form steps and surface real-time order clarity.</p><p>Smart defaults and clear status cues consistently lift repeat order rates across our marketplace deployments.</p>",
      },
    ],
  },
  {
    username: "rohan_oyelabs",
    email: "rohan@oyelabs.com",
    profile_image: "/images/avatars/u3.svg",
    posts: [
      {
        title: "Applied AI Workflows Inside Oyelabs Client Products",
        category: "science",
        image: "/images/oyelabs/science.jpg",
        description:
          "How Oyelabs integrates semantic search, smart recommendations, and structured LLM pipelines into production apps.",
        content:
          "<p>Artificial intelligence creates lasting value when embedded cleanly into everyday workflows. At Oyelabs, our data team builds reliable retrieval pipelines, automated content tagging, and evaluation harnesses before deploying AI features to users.</p><p>Predictable latency and verifiable outputs keep our AI-powered SaaS tools trustworthy in production.</p>",
      },
      {
        title: "Data Modeling Best Practices in Oyelabs MySQL Backends",
        category: "technology",
        image: "/images/oyelabs/cloud.jpg",
        description:
          "Why Oyelabs emphasizes clean foreign keys, composite indexes, and UTF8MB4 schemas for fast analytical and app queries.",
        content:
          "<p>Strong application performance starts at the database layer. Oyelabs backend architects design normalized MySQL schemas with targeted composite indexes for feed queries, category filtering, and recommendation lookups.</p><p>Clean relational integrity eliminates whole classes of subtle synchronization bugs.</p>",
      },
      {
        title: "Generative Visual Systems for Interactive Storytelling",
        category: "art",
        image: "/images/oyelabs/art.jpg",
        description:
          "How Oyelabs creative engineers blend algorithmic patterns with curated editorial taste for modern web experiences.",
        content:
          "<p>Algorithmic geometry opens exciting possibilities for digital brand galleries and interactive landing experiences. Our studio pairs deterministic design rules with human curation so every visual feels intentional.</p>",
      },
    ],
  },
  {
    username: "meera_oyelabs",
    email: "meera@oyelabs.com",
    profile_image: "/images/avatars/u4.svg",
    posts: [
      {
        title: "Building 60fps Cross-Platform Mobile Apps at Oyelabs",
        category: "technology",
        image: "/images/oyelabs/mobile.jpg",
        description:
          "Lessons from Oyelabs mobile engineering teams shipping responsive consumer apps for startups worldwide.",
        content:
          "<p>Mobile users notice jank immediately. At Oyelabs, our mobile engineers profile frame timings, optimize image caching, and keep network payloads lean so apps feel snappy even on mid-tier devices.</p><p>Offline-aware state synchronization ensures travelers and commuters never lose progress.</p>",
      },
      {
        title: "Mobile-First Typography and Touch Ergonomics at Oyelabs",
        category: "design",
        image: "/images/oyelabs/design.jpg",
        description:
          "How our mobile UX specialists calibrate tap targets, thumb zones, and readable contrast across screen sizes.",
        content:
          "<p>Great mobile design respects how people hold their phones. Oyelabs designers place primary actions within natural thumb reach and test every flow across compact and large viewports.</p><p>Readable body scales and clear visual states make complex tasks feel calm on small screens.</p>",
      },
      {
        title: "On-Demand Delivery UX: Oyelabs Case Notes for Food Startups",
        category: "food",
        image: "/images/oyelabs/food.jpg",
        description:
          "Designing live kitchen status, courier tracking, and curated discovery feeds for modern culinary marketplaces.",
        content:
          "<p>Oyelabs has helped launch on-demand food and hyperlocal delivery platforms tailored to independent kitchens. Clear prep timelines, high-resolution dish photography, and one-tap reorders keep hungry customers delighted.</p>",
      },
    ],
  },
  {
    username: "vikram_oyelabs",
    email: "vikram@oyelabs.com",
    profile_image: "/images/avatars/u5.svg",
    posts: [
      {
        title: "Securing JWT Cookies and APIs Across Oyelabs Projects",
        category: "technology",
        image: "/images/oyelabs/tech.jpg",
        description:
          "Why Oyelabs defaults to HTTP-only cookies, strict CORS policies, input sanitization, and ownership checks.",
        content:
          "<p>Security is built into Oyelabs code reviews from the very first pull request. Instead of storing session tokens in vulnerable client scripts, we rely on HTTP-only cookies combined with strict CORS and Helmet headers.</p><p>Every write and delete endpoint verifies resource ownership directly against the database.</p>",
      },
      {
        title: "Observability & Performance Telemetry in Cloud Apps",
        category: "science",
        image: "/images/oyelabs/cloud.jpg",
        description:
          "How Oyelabs monitors API latency, database pool health, and uptime across global cloud regions.",
        content:
          "<p>You cannot improve what you cannot measure. Oyelabs infrastructure engineers instrument `/api/health` checks, structured error logging, and query latency tracking to catch bottlenecks before users ever notice them.</p>",
      },
      {
        title: "Low-Latency Video Delivery for Oyelabs Media Platforms",
        category: "cinema",
        image: "/images/oyelabs/cinema.jpg",
        description:
          "Engineering adaptive bitrate streaming and crisp playback controls for independent film and OTT creators.",
        content:
          "<p>Modern streaming platforms demand instant startup times and seamless resolution switching. Oyelabs media engineers combine edge CDN caching with clean player interfaces so viewers stay immersed in the story.</p>",
      },
    ],
  },
  {
    username: "ananya_oyelabs",
    email: "ananya@oyelabs.com",
    profile_image: "/images/avatars/u6.svg",
    posts: [
      {
        title: "Modern React Architecture Patterns Used at Oyelabs",
        category: "technology",
        image: "/images/oyelabs/studio.jpg",
        description:
          "How Oyelabs frontend developers organize React Router, Context API state, and clean SCSS architecture.",
        content:
          "<p>Maintainable React codebases thrive on simplicity. At Oyelabs, we keep components focused, manage shared authentication cleanly with Context API, and avoid unnecessary state duplication.</p><p>Clean route guards and resilient error boundaries make applications pleasant to extend.</p>",
      },
      {
        title: "Accessible Color Contrast & Motion Guidelines at Oyelabs",
        category: "design",
        image: "/images/oyelabs/design.jpg",
        description:
          "Ensuring every Oyelabs interface pairs brand personality with WCAG-friendly readability and keyboard navigation.",
        content:
          "<p>Inclusive design makes software better for everyone. Oyelabs frontend reviews verify semantic landmarks, keyboard focus indicators, alt attributes, and balanced color contrast across light and accent surfaces.</p>",
      },
      {
        title: "Interactive Gallery Layouts for Digital Art Showcases",
        category: "art",
        image: "/images/oyelabs/art.jpg",
        description:
          "Crafting alternating editorial grids and subtle depth frames that let contemporary artwork shine online.",
        content:
          "<p>When art moves online, the interface should step back and act like a sunlit gallery wall. Oyelabs designers pair crisp white space with soft turquoise backdrop frames to spotlight photography and sculpture.</p>",
      },
    ],
  },
  {
    username: "kabir_oyelabs",
    email: "kabir@oyelabs.com",
    profile_image: "/images/avatars/u7.svg",
    posts: [
      {
        title: "Building Creator-First OTT & Cinema Platforms at Oyelabs",
        category: "cinema",
        image: "/images/oyelabs/cinema.jpg",
        description:
          "How Oyelabs empowers independent filmmakers and studios to launch branded streaming apps with ease.",
        content:
          "<p>Independent cinema deserves dedicated digital homes beyond generic video feeds. At Oyelabs, we build custom streaming portals featuring curated collections, creator bios, and distraction-free screening rooms.</p>",
      },
      {
        title: "Color Grading & Ambient Lighting in Digital Product Films",
        category: "cinema",
        image: "/images/oyelabs/cinema.jpg",
        description:
          "Behind the scenes of how Oyelabs creative teams direct crisp product launch films and motion demos.",
        content:
          "<p>A great product walkthrough communicates clarity in thirty seconds. Our media team pairs natural studio lighting with subtle teal accents to showcase real software interactions without visual clutter.</p>",
      },
      {
        title: "Visual Rhythm in Editorial Photography and Brand Books",
        category: "art",
        image: "/images/oyelabs/art.jpg",
        description:
          "How Oyelabs curates photography direction so web apps feel like thoughtfully printed magazines.",
        content:
          "<p>Consistent visual rhythm separates memorable digital brands from template sites. By harmonizing camera angles, soft shadows, and material textures, Oyelabs builds cohesive storytelling across every page.</p>",
      },
    ],
  },
  {
    username: "neha_oyelabs",
    email: "neha@oyelabs.com",
    profile_image: "/images/avatars/u8.svg",
    posts: [
      {
        title: "Scaling Hyperlocal Food Marketplaces with Oyelabs Tech",
        category: "food",
        image: "/images/oyelabs/food.jpg",
        description:
          "How Oyelabs helps cloud kitchens and farm-to-table brands launch fast ordering apps and merchant dashboards.",
        content:
          "<p>Local culinary brands thrive when they own their customer relationships. Oyelabs builds tailored food ordering platforms with live menu management, neighborhood routing, and loyalty rewards.</p>",
      },
      {
        title: "Kitchen-to-Doorstep Logistics: Routing Science at Oyelabs",
        category: "science",
        image: "/images/oyelabs/science.jpg",
        description:
          "Applying ETA prediction and smart dispatch algorithms to keep hot meals fresh during peak dinner hours.",
        content:
          "<p>Accurate delivery estimates depend on modeling kitchen prep time alongside real-time traffic windows. Oyelabs engineers combine clean telemetry with dispatch heuristics to minimize courier idle time.</p>",
      },
      {
        title: "Menu Photography & Appetite Appeal in Digital Menus",
        category: "food",
        image: "/images/oyelabs/food.jpg",
        description:
          "Why bright natural light, clean stoneware plating, and concise dish notes boost conversion in food apps.",
        content:
          "<p>Before a customer reads an ingredient list, they eat with their eyes. Oyelabs advises food-tech founders on crisp photography standards that pair seamlessly with clean editorial typography.</p>",
      },
    ],
  },
  {
    username: "arjun_oyelabs",
    email: "arjun@oyelabs.com",
    profile_image: "/images/avatars/u9.svg",
    posts: [
      {
        title: "Inside Oyelabs Studio: Where Code Meets Creative Direction",
        category: "art",
        image: "/images/oyelabs/studio.jpg",
        description:
          "A look inside the collaborative culture at Oyelabs uniting product strategists, designers, and engineers.",
        content:
          "<p>Innovation happens when designers and engineers sit at the same table from day one. At Oyelabs, rapid prototyping and thoughtful critique turn ambitious startup concepts into polished software.</p>",
      },
      {
        title: "Sound, Pacing & Interactive Storytelling in Web Cinema",
        category: "cinema",
        image: "/images/oyelabs/cinema.jpg",
        description:
          "How modern web browsers enable rich documentary and short-film experiences built by Oyelabs.",
        content:
          "<p>Interactive documentaries blend editorial prose with subtle motion and crisp video chapters. Oyelabs teams craft lightweight media experiences that load rapidly on desktop and mobile alike.</p>",
      },
      {
        title: "Prototyping Micro-Interactions That Feel Human",
        category: "design",
        image: "/images/oyelabs/commerce.jpg",
        description:
          "How subtle button transitions and responsive feedback loops elevate everyday software at Oyelabs.",
        content:
          "<p>Micro-interactions shouldn't slow anyone down. At Oyelabs, transitions stay crisp and purposeful—confirming saves, highlighting active filters, and making every click feel tactile.</p>",
      },
    ],
  },
  {
    username: "divya_oyelabs",
    email: "divya@oyelabs.com",
    profile_image: "/images/avatars/u10.svg",
    posts: [
      {
        title: "Launching SaaS MVPs in Weeks: The Oyelabs Playbook",
        category: "technology",
        image: "/images/oyelabs/commerce.jpg",
        description:
          "How Oyelabs partners with founders to validate product-market fit with lean, production-ready software.",
        content:
          "<p>Speed to market matters most when validating a new SaaS idea. Oyelabs helps founders prioritize high-impact workflows, ship a resilient MVP, and iterate based on real customer feedback.</p>",
      },
      {
        title: "Sustainable Growth & Experimentation in Product Engineering",
        category: "science",
        image: "/images/oyelabs/science.jpg",
        description:
          "Using clean cohort metrics and hypothesis-driven iteration to grow digital platforms built by Oyelabs.",
        content:
          "<p>Growth engineering works best when grounded in clear metrics. Oyelabs product teams measure activation, retention, and page performance to guide every sprint decision.</p>",
      },
      {
        title: "Remote Culinary & Team Rituals Across Oyelabs",
        category: "food",
        image: "/images/oyelabs/food.jpg",
        description:
          "How distributed engineers and designers at Oyelabs bond over seasonal recipes, coffee rituals, and demo days.",
        content:
          "<p>Building great software together starts with genuine team camaraderie. Across Oyelabs remote hubs, weekly coffee chats, recipe swaps, and Friday show-and-tells keep creativity thriving.</p>",
      },
    ],
  },
];

async function seedOyelabsTeam() {
  const passwordHash = await bcrypt.hash("Oyelabs@2026", 10);
  let usersCreated = 0;
  let postsCreated = 0;

  for (const member of OYELABS_USERS) {
    const [existingUsers] = await pool.query(
      "SELECT id FROM users WHERE email = ? OR username = ? LIMIT 1",
      [member.email, member.username]
    );

    let userId;
    if (existingUsers.length > 0) {
      userId = existingUsers[0].id;
      await pool.query(
        "UPDATE users SET profile_image = COALESCE(profile_image, ?) WHERE id = ?",
        [member.profile_image, userId]
      );
    } else {
      const [res] = await pool.query(
        "INSERT INTO users (username, email, password, profile_image) VALUES (?, ?, ?, ?)",
        [member.username, member.email, passwordHash, member.profile_image]
      );
      userId = res.insertId;
      usersCreated += 1;
    }

    for (const post of member.posts) {
      const [existingPost] = await pool.query(
        "SELECT id FROM posts WHERE title = ? AND user_id = ? LIMIT 1",
        [post.title, userId]
      );

      if (existingPost.length === 0) {
        await pool.query(
          "INSERT INTO posts (title, description, content, image, category, user_id) VALUES (?, ?, ?, ?, ?, ?)",
          [post.title, post.description, post.content, post.image, post.category, userId]
        );
        postsCreated += 1;
      }
    }
  }

  const [[userStats]] = await pool.query("SELECT COUNT(*) AS total_users FROM users");
  const [[postStats]] = await pool.query("SELECT COUNT(*) AS total_posts FROM posts");

  console.log(
    `Oyelabs seed complete: created ${usersCreated} new users and ${postsCreated} new posts. DB totals -> users: ${userStats.total_users}, posts: ${postStats.total_posts}`
  );
  await pool.end();
}

seedOyelabsTeam().catch(async (err) => {
  console.error("Failed to seed Oyelabs team:", err.code || err.message || err);
  await pool.end().catch(() => {});
  process.exit(1);
});
