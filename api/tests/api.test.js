import { after, before, describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import bcrypt from "bcryptjs";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test_jwt_secret_for_lama_blog_suite";

const { default: app } = await import("../index.js");
const { default: pool } = await import("../config/db.js");

let server;
let baseUrl;

before(async () => {
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  mock.restoreAll();
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

describe("Oyelabs Blog API routes & authorization", () => {
  it("GET /api/posts returns posts from DB", async () => {
    const sampleRows = [
      {
        id: 1,
        title: "Minimalist Art",
        description: "Exploring quiet canvases and negative space.",
        content: "<p>Full article</p>",
        image: "/images/art.svg",
        category: "art",
        user_id: 1,
        author: "lama_editor",
      },
    ];

    const queryMock = mock.method(pool, "query", async (sql) => {
      assert.match(sql, /FROM posts p/i);
      return [sampleRows];
    });

    const res = await fetch(`${baseUrl}/api/posts?cat=art`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.length, 1);
    assert.equal(data[0].title, "Minimalist Art");
    queryMock.mock.restore();
  });

  it("POST /api/auth/register validates input and hashes password", async () => {
    let insertedHash = "";
    const queryMock = mock.method(pool, "query", async (sql, params) => {
      if (sql.includes("SELECT id, email")) {
        return [[]];
      }
      if (sql.includes("INSERT INTO users")) {
        insertedHash = params[2];
        return [{ insertId: 42 }];
      }
      return [[]];
    });

    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "test_author",
        email: "author@example.com",
        password: "Password123!",
      }),
    });

    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.user.id, 42);
    assert.equal(body.user.username, "test_author");
    assert.ok(insertedHash.startsWith("$2"));
    assert.equal(await bcrypt.compare("Password123!", insertedHash), true);
    queryMock.mock.restore();
  });

  it("POST /api/auth/register accepts multipart profile_image upload", async () => {
    let savedProfileImage = null;
    const queryMock = mock.method(pool, "query", async (sql, params) => {
      if (sql.includes("SELECT id, email")) {
        return [[]];
      }
      if (sql.includes("INSERT INTO users")) {
        savedProfileImage = params[3];
        return [{ insertId: 43 }];
      }
      return [[]];
    });

    const pngBytes = Buffer.from(
      "89504e470d0a1a0a0000000d4948445200000001000000010802000000907753de0000000c4944415408d763f8ffff3f0005fe02fea7d6d5a80000000049454e44ae426082",
      "hex"
    );
    const formData = new FormData();
    formData.append("username", "avatar_user");
    formData.append("email", "avatar@example.com");
    formData.append("password", "Password123!");
    formData.append("profile_image", new Blob([pngBytes], { type: "image/png" }), "avatar.png");

    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      body: formData,
    });

    assert.equal(res.status, 201);
    const body = await res.json();
    assert.ok(savedProfileImage && savedProfileImage.startsWith("/uploads/"));
    assert.equal(body.user.profile_image, savedProfileImage);

    const uploadedFile = path.resolve(process.cwd(), "uploads", path.basename(savedProfileImage));
    await fs.unlink(uploadedFile);
    queryMock.mock.restore();
  });

  it("POST /api/auth/login sets HTTP-only cookie and allows protected write/edit/delete", async () => {
    const hashed = await bcrypt.hash("Password123!", 4);
    const queryMock = mock.method(pool, "query", async (sql, params) => {
      if (sql.includes("FROM users WHERE email")) {
        return [
          [
            {
              id: 7,
              username: "jane_writer",
              email: "jane@example.com",
              password: hashed,
              profile_image: null,
              created_at: new Date().toISOString(),
            },
          ],
        ];
      }
      if (sql.includes("INSERT INTO posts")) {
        assert.equal(params[2].includes("<script>"), false);
        return [{ insertId: 101 }];
      }
      if (sql.includes("SELECT id, user_id, image FROM posts")) {
        return [[{ id: 101, user_id: 7, image: null }]];
      }
      if (sql.includes("UPDATE posts")) {
        return [{ affectedRows: 1 }];
      }
      if (sql.includes("DELETE FROM posts")) {
        return [{ affectedRows: 1 }];
      }
      if (sql.includes("WHERE p.id = ?")) {
        return [
          [
            {
              id: params[0],
              title: "New Design Essay",
              description: "Editorial typography and whitespace notes.",
              content: "<p>Sanitized article body</p>",
              image: null,
              category: "design",
              user_id: 7,
              author: "jane_writer",
            },
          ],
        ];
      }
      return [[]];
    });

    // Unauthenticated post creation should be rejected
    const unauthRes = await fetch(`${baseUrl}/api/posts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Blocked",
        description: "Should fail without cookie",
        content: "<p>Blocked content here</p>",
        category: "design",
      }),
    });
    assert.equal(unauthRes.status, 401);

    // Login and capture HTTP-only cookie
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "jane@example.com", password: "Password123!" }),
    });
    assert.equal(loginRes.status, 200);
    const setCookie = loginRes.headers.get("set-cookie");
    assert.ok(setCookie && setCookie.includes("access_token="));
    assert.match(setCookie, /HttpOnly/i);
    const cookieHeader = setCookie.split(";")[0];

    // Create post with cookie (and verify script tag stripping)
    const createRes = await fetch(`${baseUrl}/api/posts`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      body: JSON.stringify({
        title: "New Design Essay",
        description: "Editorial typography and whitespace notes.",
        content: "<p>Safe editorial body</p><script>alert('xss')</script>",
        category: "design",
      }),
    });
    assert.equal(createRes.status, 201);

    // Update own post
    const updateRes = await fetch(`${baseUrl}/api/posts/101`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      body: JSON.stringify({
        title: "Updated Design Essay",
        description: "Updated typography and whitespace notes.",
        content: "<p>Updated article body</p>",
        category: "design",
      }),
    });
    assert.equal(updateRes.status, 200);

    // Delete own post
    const deleteRes = await fetch(`${baseUrl}/api/posts/101`, {
      method: "DELETE",
      headers: { Cookie: cookieHeader },
    });
    assert.equal(deleteRes.status, 200);

    // Logout clears cookie
    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: "POST",
      headers: { Cookie: cookieHeader },
    });
    assert.equal(logoutRes.status, 200);
    const clearCookie = logoutRes.headers.get("set-cookie");
    assert.ok(clearCookie && clearCookie.includes("access_token=;"));

    queryMock.mock.restore();
  });

  it("PUT /api/posts/:id rejects non-owner with 403", async () => {
    const hashed = await bcrypt.hash("Password123!", 4);
    const queryMock = mock.method(pool, "query", async (sql) => {
      if (sql.includes("FROM users WHERE email")) {
        return [[{ id: 9, username: "other_user", email: "other@example.com", password: hashed }]];
      }
      if (sql.includes("SELECT id, user_id, image FROM posts")) {
        return [[{ id: 55, user_id: 1, image: null }]];
      }
      return [[]];
    });

    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "other@example.com", password: "Password123!" }),
    });
    const cookieHeader = loginRes.headers.get("set-cookie").split(";")[0];

    const updateRes = await fetch(`${baseUrl}/api/posts/55`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      body: JSON.stringify({
        title: "Hijack Attempt",
        description: "Attempting to update another user's post",
        content: "<p>Should be forbidden</p>",
        category: "art",
      }),
    });
    assert.equal(updateRes.status, 403);
    queryMock.mock.restore();
  });

  it("POST /api/upload uploads valid PNG for authenticated user and cleans up", async () => {
    const hashed = await bcrypt.hash("Password123!", 4);
    const queryMock = mock.method(pool, "query", async (sql) => {
      if (sql.includes("FROM users WHERE email")) {
        return [[{ id: 7, username: "jane_writer", email: "jane@example.com", password: hashed }]];
      }
      return [[]];
    });

    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "jane@example.com", password: "Password123!" }),
    });
    const cookieHeader = loginRes.headers.get("set-cookie").split(";")[0];

    const pngBytes = Buffer.from(
      "89504e470d0a1a0a0000000d4948445200000001000000010802000000907753de0000000c4944415408d763f8ffff3f0005fe02fea7d6d5a80000000049454e44ae426082",
      "hex"
    );
    const formData = new FormData();
    formData.append("file", new Blob([pngBytes], { type: "image/png" }), "sample.png");

    const uploadRes = await fetch(`${baseUrl}/api/upload`, {
      method: "POST",
      headers: { Cookie: cookieHeader },
      body: formData,
    });
    assert.equal(uploadRes.status, 200);
    const uploaded = await uploadRes.json();
    assert.ok(uploaded.url.startsWith("/uploads/"));

    const uploadedPath = path.resolve(process.cwd(), "uploads", uploaded.filename);
    await fs.unlink(uploadedPath);
    queryMock.mock.restore();
  });

  it("GET /api/posts/recommended and GET /api/posts/:id return expected responses", async () => {
    const queryMock = mock.method(pool, "query", async (sql, params) => {
      if (sql.includes("WHERE p.category = ? AND p.id != ?")) {
        return [[{ id: 2, title: "Related Science Story", category: "science", author: "lama_editor" }]];
      }
      if (sql.includes("WHERE p.id NOT IN")) {
        return [[{ id: 3, title: "Other Tech Story", category: "technology", author: "lama_editor" }]];
      }
      if (sql.includes("WHERE p.id = ?")) {
        if (params[0] === 999) return [[]];
        return [[{ id: params[0], title: "Single Post", category: "science", user_id: 1, author: "lama_editor" }]];
      }
      return [[]];
    });

    const recRes = await fetch(`${baseUrl}/api/posts/recommended?cat=science&excludeId=1&limit=2`);
    assert.equal(recRes.status, 200);
    const recData = await recRes.json();
    assert.equal(recData.length, 2);

    const singleRes = await fetch(`${baseUrl}/api/posts/1`);
    assert.equal(singleRes.status, 200);
    const singleData = await singleRes.json();
    assert.equal(singleData.title, "Single Post");

    const missingRes = await fetch(`${baseUrl}/api/posts/999`);
    assert.equal(missingRes.status, 404);

    queryMock.mock.restore();
  });

  it("POST /api/posts auto-derives description from content when omitted", async () => {
    const hashed = await bcrypt.hash("Password123!", 4);
    let derivedDesc = "";
    const queryMock = mock.method(pool, "query", async (sql, params) => {
      if (sql.includes("FROM users WHERE email")) {
        return [[{ id: 7, username: "jane_writer", email: "jane@example.com", password: hashed }]];
      }
      if (sql.includes("INSERT INTO posts")) {
        derivedDesc = params[1];
        return [{ insertId: 102 }];
      }
      if (sql.includes("WHERE p.id = ?")) {
        return [[{ id: 102, title: "Title Only", description: derivedDesc, category: "art", user_id: 7 }]];
      }
      return [[]];
    });

    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "jane@example.com", password: "Password123!" }),
    });
    const cookieHeader = loginRes.headers.get("set-cookie").split(";")[0];

    const createRes = await fetch(`${baseUrl}/api/posts`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookieHeader },
      body: JSON.stringify({
        title: "Title Only",
        content: "<p>This is a full article paragraph written in the rich editor.</p>",
        category: "art",
      }),
    });

    assert.equal(createRes.status, 201);
    assert.equal(derivedDesc, "This is a full article paragraph written in the rich editor.");
    queryMock.mock.restore();
  });
});
