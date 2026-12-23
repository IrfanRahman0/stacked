// Stands in for USDA, so the browser test needs no key and no internet.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";

const { banana } = JSON.parse(
  readFileSync("src/food/usda-example.json", "utf8"),
);

const searches = [];
createServer(async (request, response) => {
  if (request.url === "/searches")
    return response.end(JSON.stringify(searches));
  let body = "";
  for await (const chunk of request) body += chunk;
  searches.push(JSON.parse(body).query);
  const foods = body.includes("zzz")
    ? []
    : body.includes("Survey")
      ? banana.survey
      : banana.branded;
  response.setHeader("content-type", "application/json");
  response.end(JSON.stringify({ foods }));
}).listen(3101, "127.0.0.1");
