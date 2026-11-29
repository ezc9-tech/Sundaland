import express from "express";

const parseJson = express.json();

export function validateRequest(method, { jsonBody = false } = {}) {
  return (req, res, next) => {
    if (req.method !== method) {
      return res
        .set("Allow", method)
        .status(405)
        .json({ error: `Method ${req.method} is not allowed` });
    }

    const hasBody =
      Number(req.get("content-length")) > 0 ||
      req.get("transfer-encoding") !== undefined;
    const contentType = req.get("content-type")?.split(";")[0].trim().toLowerCase();
    if (jsonBody && hasBody && contentType !== "application/json") {
      return res.status(415).json({ error: "Content-Type must be application/json" });
    }

    if (!hasBody) {
      return next();
    }

    return parseJson(req, res, (error) => {
      if (error) {
        return res
          .status(error.status ?? 400)
          .json({ error: "Request body must contain valid JSON" });
      }

      if (
        jsonBody &&
        (req.body === null ||
          typeof req.body !== "object" ||
          Array.isArray(req.body))
      ) {
        return res.status(400).json({ error: "Request body must be a JSON object" });
      }

      return next();
    });
  };
}
