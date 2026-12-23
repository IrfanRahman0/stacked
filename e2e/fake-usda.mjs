// Stands in for USDA, so the browser test needs no key and no internet.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";

const { banana } = JSON.parse(readFileSync("src/food/usda-example.json", "utf8"));

createServer(async (request, response) => {
  let body = "";
  for await (const chunk of request) body += chunk;
  const foods = body.includes("Survey") ? banana.survey : banana.branded;
  response.setHeader("content-type", "application/json");
  response.end(JSON.stringify({ foods }));
}).listen(3101, "127.0.0.1");
