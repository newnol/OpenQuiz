import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("password123", 12);

  const user = await prisma.user.upsert({
    where: { email: "demo@example.com" },
    update: {},
    create: {
      email: "demo@example.com",
      name: "Demo Student",
      passwordHash,
    },
  });

  const exam = await prisma.exam.upsert({
    where: { id: "demo-exam" },
    update: {},
    create: {
      id: "demo-exam",
      userId: user.id,
      title: "Biology Final",
      subject: "Biology",
      examDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 14),
      dailyStudyMinutes: 90,
      targetScore: 85,
      timezone: "Asia/Ho_Chi_Minh",
    },
  });

  console.log(`Seeded user ${user.email} and exam ${exam.title}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
