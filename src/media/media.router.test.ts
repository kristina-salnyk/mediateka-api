import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { prisma } from "../db/prisma.ts";

// An agent keeps the session cookie between requests, like a browser.
let agent = request.agent(app);

beforeEach(async () => {
  // Sessions and media items are deleted together with their user.
  await prisma.user.deleteMany();

  agent = request.agent(app);
  await agent
    .post("/auth/register")
    .send({ email: "user@example.com", password: "password123" });
});

describe("POST /media", () => {
  it("creates an item with the planned status by default", async () => {
    const res = await agent
      .post("/media")
      .send({ title: "Dune", type: "book" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "Dune",
      type: "book",
      status: "planned",
      rating: null,
      completedAt: null,
    });
  });

  it("sets the completion date when creating a completed item", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed", rating: 5 });

    const item = await prisma.mediaItem.findFirstOrThrow();
    expect(item.completedAt).toBeInstanceOf(Date);
  });

  it("rejects an item without a title", async () => {
    const res = await agent.post("/media").send({ type: "book" });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.title");
  });
});

describe("GET /media/:id", () => {
  it("returns an item by id", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: item.id, title: "Dune" });
  });

  it("returns 404 for an item that does not exist", async () => {
    const res = await agent.get("/media/999999");

    expect(res.status).toBe(404);
  });
});

describe("PATCH /media/:id", () => {
  it("updates the title of an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent
      .patch(`/media/${item.id}`)
      .send({ title: "Dune Messiah" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: "Dune Messiah", type: "book" });
  });

  it("rejects an empty update", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({});

    expect(res.status).toBe(400);
  });
});

describe("DELETE /media/:id", () => {
  it("deletes an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(204);
    expect(await prisma.mediaItem.count()).toBe(0);
  });
});

describe("GET /media", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/media");

    expect(res.status).toBe(401);
  });

  it("lists the newest items first by default", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Third" }, { title: "Second" }, { title: "First" }],
    });
  });

  it("filters items by status", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed" });
    await agent
      .post("/media")
      .send({ title: "Hades", type: "game", status: "planned" });

    const res = await agent.get("/media?status=completed");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("returns the requested page with the totals", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media?page=2&perPage=2");

    expect(res.body).toMatchObject({
      items: [{ title: "First" }],
      page: 2,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("rejects an invalid page number", async () => {
    const res = await agent.get("/media?page=0");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.page");
  });
});

describe("GET /media sorted by rating", () => {
  // Oldest first. Ratings are mixed, so insertion order matches no sort order.
  const items = [
    { title: "Four, older", status: "completed", rating: 4 },
    { title: "Planned", status: "planned" },
    { title: "One", status: "completed", rating: 1 },
    { title: "Five", status: "completed", rating: 5 },
    { title: "Completed, no rating", status: "completed" },
    { title: "Four, newer", status: "completed", rating: 4 },
    { title: "In progress", status: "in_progress" },
  ];

  async function listTitles(query: string): Promise<string[]> {
    const res = await agent.get(`/media?${query}`);
    expect(res.status).toBe(200);
    const body = res.body as { items: { title: string }[] };
    return body.items.map(({ title }) => title);
  }

  beforeEach(async () => {
    for (const item of items) {
      await agent.post("/media").send({ type: "book", ...item });
    }
  });

  it("sorts from 5 to 1 with unrated items last and ties newest first", async () => {
    expect(await listTitles("sort=rating_desc")).toEqual([
      "Five",
      "Four, newer",
      "Four, older",
      "One",
      "In progress",
      "Completed, no rating",
      "Planned",
    ]);
  });

  it("sorts from 1 to 5 with unrated items last and ties newest first", async () => {
    expect(await listTitles("sort=rating_asc")).toEqual([
      "One",
      "Four, newer",
      "Four, older",
      "Five",
      "In progress",
      "Completed, no rating",
      "Planned",
    ]);
  });

  it("filters, then sorts, then splits into pages", async () => {
    const query = "status=completed&sort=rating_asc&perPage=2";

    expect(await listTitles(`${query}&page=1`)).toEqual(["One", "Four, newer"]);
    expect(await listTitles(`${query}&page=2`)).toEqual([
      "Four, older",
      "Five",
    ]);
    expect(await listTitles(`${query}&page=3`)).toEqual([
      "Completed, no rating",
    ]);
  });

  it("does not change the totals", async () => {
    const res = await agent.get("/media?sort=rating_desc&perPage=2");

    expect(res.body).toMatchObject({ totalItems: 7, totalPages: 4 });
  });

  it("lists the newest items first when no item has a rating", async () => {
    await agent.post("/media").send({ title: "Planned later", type: "book" });

    expect(await listTitles("status=planned&sort=rating_desc")).toEqual([
      "Planned later",
      "Planned",
    ]);
  });

  it.each([
    ["an unknown field", "sort=title_desc"],
    ["an unknown direction", "sort=rating_up"],
    ["a field without a direction", "sort=rating"],
    ["an empty value", "sort="],
    ["the same value twice", "sort=rating_desc&sort=rating_desc"],
    ["two different values", "sort=rating_desc&sort=rating_asc"],
  ])("rejects %s", async (_case, query) => {
    const res = await agent.get(`/media?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.sort");
  });
});

describe("GET /media filtered by type", () => {
  // Oldest first. Types and ratings are mixed, so the filtered order matches
  // neither the insertion order nor a sort order by accident.
  const items = [
    {
      title: "Book, four, older",
      type: "book",
      status: "completed",
      rating: 4,
    },
    { title: "Movie, five", type: "movie", status: "completed", rating: 5 },
    { title: "Book, planned", type: "book", status: "planned" },
    { title: "Book, five", type: "book", status: "completed", rating: 5 },
    { title: "Series, planned", type: "series", status: "planned" },
    {
      title: "Book, four, newer",
      type: "book",
      status: "completed",
      rating: 4,
    },
    { title: "Movie, one", type: "movie", status: "completed", rating: 1 },
  ];

  async function getList(query: string) {
    const res = await agent.get(`/media?${query}`);
    expect(res.status).toBe(200);
    const body = res.body as {
      items: { title: string }[];
      totalItems: number;
      totalPages: number;
    };
    return {
      titles: body.items.map(({ title }) => title),
      totalItems: body.totalItems,
      totalPages: body.totalPages,
    };
  }

  beforeEach(async () => {
    for (const item of items) {
      await agent.post("/media").send(item);
    }
  });

  it.each(["book", "movie", "series", "game"])(
    "returns only items of the type %s",
    async (type) => {
      await agent.post("/media").send({ title: "Hades", type: "game" });
      const expected = [...items, { title: "Hades", type: "game" }]
        .filter((item) => item.type === type)
        .map(({ title }) => title)
        .reverse();

      const { titles, totalItems } = await getList(`type=${type}`);

      expect(titles).toEqual(expected);
      expect(totalItems).toBe(expected.length);
    },
  );

  it("returns all types without the filter", async () => {
    expect((await getList("")).totalItems).toBe(7);
  });

  it("returns only items that match both the type and the status", async () => {
    expect(await getList("type=book&status=completed")).toEqual({
      titles: ["Book, four, newer", "Book, five", "Book, four, older"],
      totalItems: 3,
      totalPages: 1,
    });
  });

  it("filters, then sorts, then splits into pages", async () => {
    const query = "type=book&sort=rating_desc&perPage=2";
    const totals = { totalItems: 4, totalPages: 2 };

    expect(await getList(`${query}&page=1`)).toEqual({
      titles: ["Book, five", "Book, four, newer"],
      ...totals,
    });
    expect(await getList(`${query}&page=2`)).toEqual({
      titles: ["Book, four, older", "Book, planned"],
      ...totals,
    });
  });

  it("returns an empty list and zero totals when nothing matches", async () => {
    expect(await getList("type=game")).toEqual({
      titles: [],
      totalItems: 0,
      totalPages: 0,
    });
  });

  it("keeps the totals on a page after the last one", async () => {
    expect(await getList("type=book&perPage=2&page=3")).toEqual({
      titles: [],
      totalItems: 4,
      totalPages: 2,
    });
  });

  it("ignores an unknown parameter name", async () => {
    expect((await getList("types=book")).totalItems).toBe(7);
  });

  it.each([
    ["an unknown type", "type=podcast"],
    ["different letter case", "type=Book"],
    ["an empty value", "type="],
    ["the same value twice", "type=book&type=book"],
    ["two different values", "type=book&type=movie"],
  ])("rejects %s", async (_case, query) => {
    const res = await agent.get(`/media?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.type");
  });
});

describe("another user's items", () => {
  beforeEach(async () => {
    const otherAgent = request.agent(app);
    await otherAgent
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await otherAgent.post("/media").send({ title: "Hades", type: "game" });
  });

  it("returns 404 when reading another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(404);
  });

  it("returns 404 and changes nothing when updating another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({ title: "Mine" });

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.findFirstOrThrow()).toEqual(item);
  });

  it("returns 404 and keeps the item when deleting another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.count()).toBe(1);
  });

  it("lists only the user's own items", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("lists only the user's own items when filtering by type", async () => {
    await agent.post("/media").send({ title: "Celeste", type: "game" });

    const res = await agent.get("/media?type=game");

    expect(res.body).toMatchObject({
      items: [{ title: "Celeste" }],
      totalItems: 1,
    });
  });

  it("lists only the user's own items when sorting by rating", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media?sort=rating_desc");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });
});
