import http from "k6/http";
import { check, sleep } from "k6";

const baseUrl = __ENV.BASE_URL || "http://localhost:3000";

export const options = {
  scenarios: {
    catalog_burst: {
      executor: "ramping-arrival-rate",
      preAllocatedVUs: 40,
      maxVUs: 150,
      startRate: 5,
      timeUnit: "1s",
      stages: [
        { duration: "20s", target: 25 },
        { duration: "40s", target: 100 },
        { duration: "20s", target: 100 },
        { duration: "20s", target: 0 },
      ],
    },
  },
  thresholds: {
    checks: ["rate>0.995"],
    http_req_failed: ["rate<0.005"],
    http_req_duration: ["p(95)<800", "p(99)<1500"],
  },
};

const queries = [
  "mode=all&limit=24",
  "mode=ready&limit=24",
  "mode=preorder&limit=24",
  "mode=specials&limit=24",
  "mode=all&limit=24&q=one%20piece",
];

export default function catalogV2Scenario() {
  const query = queries[Math.floor(Math.random() * queries.length)];
  const response = http.get(`${baseUrl}/api/v2/public/products?${query}`, {
    tags: { endpoint: "catalog-v2" },
  });

  check(response, {
    "catalog responds 200": (result) => result.status === 200,
    "catalog exposes cursor metadata": (result) => {
      try {
        const body = result.json();
        return Array.isArray(body.data) && typeof body.meta?.hasMore === "boolean";
      } catch {
        return false;
      }
    },
  });

  sleep(0.2);
}
