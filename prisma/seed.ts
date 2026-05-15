import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("Password123!", 12);

  await prisma.user.upsert({
    where: { email: "coordinator@example.com" },
    update: {},
    create: {
      name: "Casey Coordinator",
      email: "coordinator@example.com",
      passwordHash,
      isCoordinator: true
    }
  });

  await prisma.user.upsert({
    where: { email: "interviewer@example.com" },
    update: {},
    create: {
      name: "Ira Interviewer",
      email: "interviewer@example.com",
      passwordHash,
      isInterviewer: true
    }
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
