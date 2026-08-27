import "dotenv/config";
import { connectToDB } from "@/lib/db";
import Timeslot from "@/lib/models/Timeslot";

const LOCATIONS = [
  "Godaif Village",
  "Eko Club",
] as const;

const DAYS = [
  { name: "Sunday", dayOfWeek: 0 },
  { name: "Monday", dayOfWeek: 1 },
  { name: "Tuesday", dayOfWeek: 2 },
  { name: "Wednesday", dayOfWeek: 3 },
  { name: "Thursday", dayOfWeek: 4 },
  { name: "Friday", dayOfWeek: 5 },
  { name: "Saturday", dayOfWeek: 6 },
];

const TIMES = [
  { startTime: "09:00", endTime: "10:00" },
  { startTime: "10:00", endTime: "11:00" },
  { startTime: "11:00", endTime: "12:00" },
  { startTime: "12:00", endTime: "13:00" },
  { startTime: "13:00", endTime: "14:00" },
  { startTime: "14:00", endTime: "15:00" },
  { startTime: "15:00", endTime: "16:00" },
  { startTime: "16:00", endTime: "17:00" },
  { startTime: "17:00", endTime: "18:00" },
];

async function seedTimeslots() {
  try {
    await connectToDB();

    console.log("🌱 Seeding recurring timeslots...");

    let created = 0;
    let skipped = 0;

    for (const location of LOCATIONS) {
      for (const day of DAYS) {
        for (const time of TIMES) {
          const existing = await Timeslot.findOne({
            dayOfWeek: day.dayOfWeek,
            startTime: time.startTime,
            endTime: time.endTime,
            location,
          });

          if (existing) {
            skipped++;
            continue;
          }

          await Timeslot.create({
            dayOfWeek: day.dayOfWeek,
            startTime: time.startTime,
            endTime: time.endTime,
            location,
            isAvailable: true,
          });

          created++;

          console.log(
            `✅ ${day.name} | ${time.startTime}-${time.endTime} | ${location}`
          );
        }
      }
    }

    console.log("");
    console.log("🎉 Timeslot seeding complete!");
    console.log(`Created: ${created}`);
    console.log(`Skipped existing: ${skipped}`);
    console.log(`Total locations: ${LOCATIONS.length}`);
    console.log(`Total days: ${DAYS.length}`);
    console.log(`Total times per day: ${TIMES.length}`);
  } catch (error) {
    console.error("❌ Failed to seed timeslots:", error);
    process.exit(1);
  }

  process.exit(0);
}

seedTimeslots();