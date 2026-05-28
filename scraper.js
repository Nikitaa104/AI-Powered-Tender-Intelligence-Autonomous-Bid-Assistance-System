
import puppeteer from "puppeteer";
import * as cheerio from "cheerio";
import * as readline from "readline";
import { PrismaClient } from "@prisma/client";
import fs from "fs";

const prisma = new PrismaClient();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function waitForEnter(prompt) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    rl.question(prompt, () => {
      rl.close();
      resolve();
    });
  });
}

function cleanText(text) {
  return text.replace(/\s+/g, " ").trim();
}

function parseTenderCell(text) {
  const cleaned = cleanText(text);
  const parts = cleaned.match(/\[([^\]]+)\]/g);
  if (parts && parts.length >= 3) {
    return {
      title:    parts[0].replace(/^\[|\]$/g, "").trim(),
      refNo:    parts[1].replace(/^\[|\]$/g, "").trim(),
      tenderID: parts[2].replace(/^\[|\]$/g, "").trim(),
    };
  }
  return { title: cleaned, refNo: "", tenderID: "" };
}

// Parse "28-May-2026 11:30 AM" → valid JS Date
function parseIndianDate(str) {
  if (!str) return null;
  try {
    const cleaned = str.replace(/\s+/g, " ").trim();
    return new Date(cleaned);
  } catch {
    return null;
  }
}

// Split "Org||Dept||Division" → use first part as org_name, full string as department
function parseOrganisation(str) {
  const parts = str.split("||").map(s => s.trim()).filter(Boolean);
  return {
    organization_name: parts[0] || "",
    department_name:   parts.slice(1).join(" | ") || parts[0] || "",
  };
}

async function scrapeTenders() {
  const browser = await puppeteer.launch({
    headless: false,
    defaultViewport: null,
    args: ["--start-maximized"],
  });

  const page = await browser.newPage();
  page.on("pageerror", () => {});

  console.log("Loading portal...");
  await page.goto("https://eprocure.gov.in/eprocure/app", {
    waitUntil: "networkidle2",
    timeout: 30000,
  });

  console.log("Navigating to Active Tenders...");
  await page.waitForSelector('a[href*="ActiveTenders"]', { timeout: 10000 });
  await Promise.all([
    page.waitForNavigation({ waitUntil: "networkidle2", timeout: 30000 }),
    page.click('a[href*="ActiveTenders"]'),
  ]);

  console.log("Active Tenders page loaded.");
  await waitForEnter(
    "\n>>> Solve the CAPTCHA and click Search.\n>>> Once results are visible, press Enter here...\n"
  );

  await sleep(2000);

  let totalScraped = 0;
  let totalNew = 0;
  let totalUpdated = 0;
  let pageNum = 1;

  while (true) {
    console.log(`\nScraping page ${pageNum}...`);
    const pageHtml = await page.content();
    const $ = cheerio.load(pageHtml);

    const tenderTable = $("table").eq(17);
    let rowsOnPage = 0;

    const rows = tenderTable.find("tr").toArray();

    for (const row of rows) {
      const cols = $(row).find("td");
      if (cols.length < 5) continue;

      const firstCol = cleanText($(cols[0]).text());
      if (!firstCol || firstCol.toLowerCase() === "s.no") continue;

      const { title, refNo, tenderID } = parseTenderCell($(cols[4]).text());
      if (!tenderID) continue;

      const orgRaw = cleanText($(cols[5])?.text() || "");
      const { organization_name, department_name } = parseOrganisation(orgRaw);

      const data = {
        title,
        organization_name,
        department_name,
        source_portal:      "eprocure.gov.in",
        published_date:     parseIndianDate(cleanText($(cols[1]).text())),
        submission_deadline: parseIndianDate(cleanText($(cols[2]).text())),
        opening_date:       parseIndianDate(cleanText($(cols[3]).text())),
        tender_status:      "active",
        scraped_at:         new Date(),
        last_updated:       new Date(),
      };

      const existing = await prisma.tenders.findUnique({
        where: { tender_reference_number: tenderID },
      });

      if (existing) {
        await prisma.tenders.update({
          where: { tender_reference_number: tenderID },
          data,
        });
        totalUpdated++;
      } else {
        await prisma.tenders.create({
          data: {
            ...data,
            tender_reference_number: tenderID,
          },
        });
        totalNew++;
      }

      rowsOnPage++;
      totalScraped++;
    }

    console.log(`  Processed ${rowsOnPage} tenders on page ${pageNum}`);

    const nextBtn = await page.$('a[title="Next Page"], a[title="next"]');
    if (!nextBtn) {
      console.log("No more pages.");
      break;
    }

    await Promise.all([
      page.waitForNavigation({ waitUntil: "networkidle2", timeout: 15000 }),
      nextBtn.click(),
    ]).catch(() => sleep(3000));

    pageNum++;
    if (pageNum > 100) break;
  }

  await browser.close();
  await prisma.$disconnect();

  console.log("\n=============================");
  console.log(`Total processed : ${totalScraped}`);
  console.log(`New inserted    : ${totalNew}`);
  console.log(`Updated         : ${totalUpdated}`);
  console.log("=============================");

  const allTenders = await prisma.tenders.findMany({
    orderBy: { submission_deadline: "asc" },
  });
  fs.writeFileSync("tenders.json", JSON.stringify(allTenders, null, 2));
  console.log(`\nBackup saved to tenders.json (${allTenders.length} total in DB)`);
}

scrapeTenders().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});


