import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const holidays2026 = [
  { date: '2026-01-01', name: "New Year's Day" },
  { date: '2026-01-19', name: 'Martin Luther King Jr. Day' },
  { date: '2026-02-16', name: "Presidents' Day" },
  { date: '2026-05-25', name: 'Memorial Day' },
  { date: '2026-07-03', name: 'Independence Day (observed)' },
  { date: '2026-07-04', name: 'Independence Day' },
  { date: '2026-09-07', name: 'Labor Day' },
  { date: '2026-10-12', name: 'Columbus Day' },
  { date: '2026-11-11', name: 'Veterans Day' },
  { date: '2026-11-26', name: 'Thanksgiving Day' },
  { date: '2026-12-25', name: 'Christmas Day' },
]

async function main() {
  console.log('Start seeding 2026 holidays...')

  for (const holiday of holidays2026) {
    await prisma.holiday.upsert({
      where: {
        id: `${holiday.date}-${holiday.name.replace(/\s+/g, '-').toLowerCase()}`,
      },
      update: {},
      create: {
        date: new Date(holiday.date),
        name: holiday.name,
        year: 2026,
      },
    })
  }

  console.log('Seeding finished.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
