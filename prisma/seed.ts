import { readFileSync } from "node:fs";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function seedRegions() {
  if ((await db.province.count()) > 0) {
    console.log("Regions already loaded, skipping.");
    return;
  }
  const { provinces, regencies, districts } = JSON.parse(readFileSync("data/regions.json", "utf8")) as {
    provinces: { id: string; name: string }[];
    regencies: { id: string; provinceId: string; name: string }[];
    districts: { id: string; regencyId: string; name: string }[];
  };
  await db.province.createMany({ data: provinces });
  await db.regency.createMany({ data: regencies });
  const chunk = 2000;
  for (let i = 0; i < districts.length; i += chunk) {
    await db.district.createMany({ data: districts.slice(i, i + chunk) });
  }
  console.log(`Loaded ${provinces.length} provinces, ${regencies.length} regencies, ${districts.length} districts.`);
}

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL?.toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    console.log("ADMIN_EMAIL / ADMIN_PASSWORD not set, skipping admin creation.");
    return;
  }
  if (password.length < 10) throw new Error("ADMIN_PASSWORD must be at least 10 characters.");
  if (await db.user.findUnique({ where: { email } })) {
    console.log(`Admin ${email} already exists, leaving it unchanged.`);
    return;
  }
  await db.user.create({ data: { email, passwordHash: await bcrypt.hash(password, 12), role: "ADMIN" } });
  console.log(`Created admin ${email}.`);
}

async function main() {
  try {
    await seedRegions();
    await seedAdmin();
  } finally {
    await db.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
