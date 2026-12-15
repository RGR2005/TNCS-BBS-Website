import { saveQuote, listQuotes } from "../src/lib/quote-store.ts";

const seed = [
  {
    name: "Priya Raghavan",
    company: "Vantage Structures",
    email: "priya@vantagestruct.com",
    phone: "+91 98490 22114",    scope: "Full package — drawings, BBS, take-off",
    tonnage: "2,500 – 10,000 tons",
    message:
      "Nine-storey commercial frame in Phoenix, AZ. Need placing drawings and a BBS against ACI 315 for the first two parking levels.",
  },
  {
    name: "Daniel Okoye",
    company: "",
    email: "d.okoye@meridianbuild.ca",
    phone: "+1 416 555 0148",
    scope: "Bar bending schedule",
    tonnage: "100 – 500 tons",
    message: "Two RC cores in Toronto, CSA A23.3. Can you turn a schedule round in three weeks?",
  },
  {
    name: "Marcus Feld",
    company: "Harbour Point Contractors",
    email: "mfeld@harbourpoint.com",
    phone: "+1 307 555 0142",
    scope: "Rebar take-off / estimation",
    tonnage: "500 – 2,500 tons",
    message: "Tender next month for a data centre shell in Texas. Need quantities from the structural set.",
  },
];

for (const record of seed) {
  await saveQuote(record);
}

console.log(`Seeded ${(await listQuotes(200)).length} quote requests.`);
