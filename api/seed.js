import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import mysql from "mysql2/promise";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SAMPLE_POSTS = [
  {
    title: "Minimalist Color Fields: Why Quiet Canvases Speak Loudest",
    description:
      "Exploring how negative space, subtle pigment layering, and restrained palettes invite viewers to slow down and notice texture.",
    content: `<p>Contemporary galleries are increasingly embracing silence. Rather than filling every square inch with narrative density, minimalist painters lean on generous margins, mineral pigments, and tactile linen surfaces.</p><p>When an artist limits a composition to two or three deliberate tones, the eye begins to read subtle shifts in brushwork and ambient gallery light. What looks effortless at a distance reveals hours of glazing up close.</p><h2>Designing Space for Attention</h2><p>In both painting and editorial design, restraint creates hierarchy. Whitespace is never empty; it frames the subject and gives the viewer room to breathe.</p>`,
    image: "/images/art.svg",
    category: "art",
  },
  {
    title: "Deep Ocean Bioluminescence and the Chemistry of Living Light",
    description:
      "How marine organisms manufacture cold light below the sunlit zone, and what researchers are learning from luciferin reactions.",
    content: `<p>More than two hundred meters beneath the ocean surface, sunlight fades into indigo twilight. Yet the mesopelagic zone is far from dark: an estimated three-quarters of deep-sea residents produce their own light.</p><p>Through the oxidation of luciferin catalyzed by luciferase enzymes, organisms convert chemical energy into photons with remarkably little wasted heat. Species use flashes for camouflage, communication, and attracting prey.</p><h2>From Reefs to Research Labs</h2><p>Biochemists continue adapting fluorescent proteins and bioluminescent markers to map cellular pathways in real time without invasive imaging.</p>`,
    image: "/images/science.svg",
    category: "science",
  },
  {
    title: "Local-First Web Apps: Syncing Fast Interfaces with Resilient Backends",
    description:
      "Why modern teams pair snappy client-side state with clean REST APIs and relational databases for predictable performance.",
    content: `<p>Users notice latency long before they notice architecture diagrams. Even a 200-millisecond delay between clicking a category filter and seeing updated articles breaks the feeling of direct manipulation.</p><p>Modern full-stack web apps bridge this gap by combining responsive React state, clean REST endpoints, and properly indexed relational tables. When queries stay lean and payload sizes stay small, pages feel instantaneous.</p><h2>Keeping Complexity in Check</h2><p>You rarely need an elaborate distributed queue to ship a reliable editorial platform. Parameterized SQL, HTTP-only JWT cookies, and clear separation between controllers and routes take you remarkably far.</p>`,
    image: "/images/technology.svg",
    category: "technology",
  },
  {
    title: "The Rhythm of Natural Light in Independent Cinema",
    description:
      "How cinematographers shape mood using practical lamps, overcast skies, and unhurried camera movement.",
    content: `<p>Great cinematography rarely calls attention to itself in the middle of a scene. Instead, natural window light and carefully placed practical fixtures ground characters in a believable physical room.</p><p>By shooting during blue hour or embracing soft bounce light, directors preserve skin texture and shadow detail without sterile studio harshness. Every cut feels earned when framing matches the emotional tempo of the script.</p><h2>Framing Quiet Moments</h2><p>Holding a shot two seconds longer than expected lets ambient sound and subtle posture shifts carry dialogue that words alone would flatten.</p>`,
    image: "/images/cinema.svg",
    category: "cinema",
  },
  {
    title: "Editorial Typography and the Architecture of Readable Pages",
    description:
      "Practical ratios for line length, heading contrast, and calm accent colors that make long-form articles effortless to read.",
    content: `<p>Readable editorial interfaces start with measure and rhythm. Keeping body copy between 60 and 72 characters per line prevents eye fatigue, while generous line height gives ascenders and descenders room to clear.</p><p>Pairing crisp dark ink on a pure white canvas with a single soft turquoise accent creates immediate visual warmth without distracting from photography or headlines.</p><h2>Hierarchy Without Clutter</h2><p>Strong typographic scale lets a reader scan a page in seconds—title, lead summary, author metadata, and body prose each occupy an unmistakable tier.</p>`,
    image: "/images/design.svg",
    category: "design",
  },
  {
    title: "Slow-Fermented Sourdough and Seasonal Citrus Table Notes",
    description:
      "Balancing hydration, wild starter timing, and bright winter ingredients for an everyday crusty loaf at home.",
    content: `<p>Baking memorable bread has less to do with specialized equipment than with patience and temperature awareness. A long, cool bulk fermentation unlocks complex lactic sweetness and an open, custardy crumb.</p><p>Serve warm slices alongside whipped ricotta, flaky sea salt, and grated Meyer lemon zest for a bright contrast to caramelized crust notes.</p><h2>Simple Ingredients, Repeatable Craft</h2><p>Keeping hydration around 74% makes dough easy to handle by hand while still rewarding you with blistered crust and lively oven spring.</p>`,
    image: "/images/food.svg",
    category: "food",
  },
];

async function seed() {
  const schemaPath = path.resolve(__dirname, "../database/schema.sql");
  const schemaSql = await fs.readFile(schemaPath, "utf8");

  const useSsl = process.env.DB_SSL === "true";

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD ?? "",
    multipleStatements: true,
    charset: "utf8mb4",
    ...(useSsl
      ? {
          ssl: {
            rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== "false",
          },
        }
      : {}),
  });

  try {
    await connection.query(schemaSql);

    const dbName = process.env.DB_NAME || "lama_blog";
    await connection.query(`USE \`${dbName}\``);

    const [existingUsers] = await connection.query(
      "SELECT id FROM users WHERE email = ? LIMIT 1",
      ["editor@lamablog.dev"]
    );

    let userId;
    if (existingUsers.length > 0) {
      userId = existingUsers[0].id;
    } else {
      const hashed = await bcrypt.hash("Password123!", 10);
      const [userResult] = await connection.query(
        "INSERT INTO users (username, email, password, profile_image) VALUES (?, ?, ?, ?)",
        ["lama_editor", "editor@lamablog.dev", hashed, null]
      );
      userId = userResult.insertId;
    }

    const [postCountRows] = await connection.query("SELECT COUNT(*) AS count FROM posts");
    if (postCountRows[0].count === 0) {
      for (const post of SAMPLE_POSTS) {
        await connection.query(
          "INSERT INTO posts (title, description, content, image, category, user_id) VALUES (?, ?, ?, ?, ?, ?)",
          [post.title, post.description, post.content, post.image, post.category, userId]
        );
      }
      console.log(`Seeded demo author (editor@lamablog.dev / Password123!) and ${SAMPLE_POSTS.length} sample posts.`);
    } else {
      console.log("Posts table already has records; skipping sample post insertion.");
    }
  } finally {
    await connection.end();
  }
}

seed().catch((err) => {
  console.error("Failed to seed database:", err.code || err.message || err);
  process.exit(1);
});
