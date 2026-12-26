import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Run with:  npm run db:setup   (it runs "prisma db push" first, then this file)
async function addDatabaseRules() {
  // Rule 1: seats can never go below 0 or above the total, even if our code has a bug.
  await prisma.$executeRawUnsafe(`ALTER TABLE "Event" DROP CONSTRAINT IF EXISTS "event_available_seats_check"`);
  await prisma.$executeRawUnsafe(
    `ALTER TABLE "Event" ADD CONSTRAINT "event_available_seats_check" CHECK ("availableSeats" >= 0 AND "availableSeats" <= "totalSeats")`,
  );
  // Rule 2: a user can have only ONE active (PENDING/CONFIRMED) booking per event.
  await prisma.$executeRawUnsafe(
    `CREATE UNIQUE INDEX IF NOT EXISTS "Booking_one_active_per_user_event" ON "Booking" ("eventId", "userId") WHERE "status" IN ('PENDING', 'CONFIRMED')`,
  );
}

const daysFromNow = (days: number, hour = 18) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d;
};

async function main() {
  await addDatabaseRules();

  const passwordHash = await bcrypt.hash("Password123!", 10);

  const organizer = await prisma.user.upsert({
    where: { email: "organizer@demo.com" },
    update: {},
    create: { email: "organizer@demo.com", name: "Demo Organizer", passwordHash, role: "ORGANIZER" },
  });
  await prisma.user.upsert({
    where: { email: "attendee@demo.com" },
    update: {},
    create: { email: "attendee@demo.com", name: "Demo Attendee", passwordHash, role: "ATTENDEE" },
  });

  if ((await prisma.event.count()) === 0) {
    const samples = [
      { title: "Intro to Data Analytics Workshop", description: "A hands-on session covering SQL basics, Power BI dashboards and how to present insights.", category: "Workshop", location: "Mangaluru Tech Hub", price: 0, totalSeats: 40, days: 3 },
      { title: "Indie Music Night", description: "Live performances from local bands. Doors open one hour before the first act.", category: "Music", location: "Town Hall, Puttur", price: 300, totalSeats: 100, days: 6 },
      { title: "Stand-up Comedy Evening", description: "Five comedians, one stage. Seating is limited so book early.", category: "Comedy", location: "City Auditorium", price: 500, totalSeats: 8, days: 9 },
      { title: "Hackathon Finals Demo Day", description: "Watch student teams present their projects to a panel of engineers.", category: "Tech", location: "College Seminar Hall", price: 0, totalSeats: 60, days: 12 },
      { title: "Sunday Football Meetup", description: "Friendly 7-a-side matches. All skill levels welcome.", category: "Sports", location: "Municipal Ground", price: 100, totalSeats: 3, days: 4 },
    ];
    for (const s of samples) {
      await prisma.event.create({
        data: {
          title: s.title,
          description: s.description,
          category: s.category,
          location: s.location,
          price: s.price,
          totalSeats: s.totalSeats,
          availableSeats: s.totalSeats,
          startsAt: daysFromNow(s.days),
          organizerId: organizer.id,
        },
      });
    }
  }

  console.log("Database ready. Demo logins (password: Password123!):");
  console.log("  organizer@demo.com   (organizer)");
  console.log("  attendee@demo.com    (attendee)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
