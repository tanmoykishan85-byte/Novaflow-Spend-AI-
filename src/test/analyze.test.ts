import { describe, expect, it } from "vitest";
import { analyze } from "@/lib/analyze";

const rows = [
  {
    Date: "2026-10-01",
    Vendor: "Om Packers",
    Category: "Packaging",
    Amount: "10,000",
    Balance: "500000",
  },
  { Date: "2026-10-05", Vendor: "Swift Freight", Category: "Logistics", Amount: "18500" },
  { Date: "2026-10-12", Vendor: "Swift Freight", Category: "Logistics", Amount: "18500" },
  { Date: "2026-11-01", Vendor: "Om Packers", Category: "Packaging", Amount: "₹12,000" },
  {
    Date: "2026-11-20",
    Vendor: "GST Dept",
    Category: "GST Late Fee",
    Amount: "9200",
    Balance: "400000",
  },
];

describe("analyze", () => {
  const a = analyze(rows, "t.csv");
  it("totals spend", () => expect(a.spend).toBe(68200));
  it("detects duplicate", () => expect(a.duplicateCount).toBe(1));
  it("wasteful = duplicate + price hike", () => expect(a.wasteful).toBe(18500 + 2000));
  it("detects losses", () => expect(a.losses).toBe(9200));
  it("top category", () => expect(a.categories[0]?.name).toBe("Logistics"));
  it("runway from last balance / monthly spend", () => expect(a.runway).toBe(11.7));
});

it("counts months from US-style dates", () => {
  const a = analyze(
    [
      { Date: "10/5/26", Amount: "100", Balance: "1000" },
      { Date: "10/12/26", Amount: "100" },
      { Date: "11/2/26", Amount: "200", Balance: "800" },
    ],
    "x",
  );
  expect(a.runway).toBe(4);
});
