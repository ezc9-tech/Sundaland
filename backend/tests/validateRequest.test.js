import { describe, expect, jest, test } from "@jest/globals";
import express from "express";
import request from "supertest";
import { validateRequest } from "../middleware/validateRequest.js";

function createApp() {
  const app = express();
  app.post("/items", validateRequest("POST", { jsonBody: true }), (req, res) =>
    res.status(200).json({ body: req.body }),
  );
  return app;
}

describe("validateRequest", () => {
  test("checks the expected HTTP method before continuing", () => {
    const req = { method: "GET" };
    const res = {
      set: jest.fn().mockReturnThis(),
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    const next = jest.fn();

    validateRequest("POST", { jsonBody: true })(req, res, next);

    expect(res.status).toHaveBeenCalledWith(405);
    expect(res.set).toHaveBeenCalledWith("Allow", "POST");
    expect(next).not.toHaveBeenCalled();
  });

  test("rejects a body sent with a non-JSON content type", async () => {
    const res = await request(createApp())
      .post("/items")
      .type("text")
      .send("not json");

    expect(res.status).toBe(415);
  });

  test("rejects invalid JSON and JSON values that are not objects", async () => {
    const app = createApp();
    const invalidJson = await request(app)
      .post("/items")
      .set("Content-Type", "application/json")
      .send('{"item":');
    const jsonArray = await request(app).post("/items").send(["item"]);

    expect(invalidJson.status).toBe(400);
    expect(jsonArray.status).toBe(400);
  });

  test("passes valid JSON objects to the route handler", async () => {
    const res = await request(createApp()).post("/items").send({ name: "item" });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ body: { name: "item" } });
  });
});
