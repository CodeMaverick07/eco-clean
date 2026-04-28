import { PrismaClient, Role, EventStatus, GalleryType } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
    console.log('Starting DB seed...');

    const hashedPassword = bcrypt.hashSync('password123', 10);

    // 1. Create Users
    const admin = await prisma.user.upsert({
        where: { email: 'admin@ecoclean.com' },
        update: {},
        create: {
            name: 'Admin User',
            email: 'admin@ecoclean.com',
            password: hashedPassword,
            role: Role.ADMIN,
        },
    });

    const organizer = await prisma.user.upsert({
        where: { email: 'organizer@ecoclean.com' },
        update: {},
        create: {
            name: 'Eco Organizer',
            email: 'organizer@ecoclean.com',
            password: hashedPassword,
            role: Role.ORGANIZER,
            points: 150,
            badges: ['First Event'],
            organizerProfile: {
                create: {
                    bio: 'Passionate about keeping our communities clean.',
                    totalEventsOrganized: 1,
                    isVerified: true,
                }
            }
        }
    });

    const volunteer = await prisma.user.upsert({
        where: { email: 'volunteer@ecoclean.com' },
        update: {},
        create: {
            name: 'Active Volunteer',
            email: 'volunteer@ecoclean.com',
            password: hashedPassword,
            role: Role.VOLUNTEER,
            points: 50,
            trainingCompleted: true,
            leaderboard: {
                create: {
                    totalPoints: 50,
                    totalEventsAttended: 1,
                    totalWasteKg: 5.5,
                    rank: 1
                }
            }
        }
    });

    // 2. Create Event (Checking if any event exists first, for idempotency on re-seeds we might not upsert to avoid duplicate events but let's just create one if none exist)
    const existingEvent = await prisma.event.findFirst({
        where: { title: 'City Park Cleanup' }
    });

    let eventId = existingEvent?.id;

    if (!existingEvent) {
        const event = await prisma.event.create({
            data: {
                title: 'City Park Cleanup',
                description: 'Join us to clean the central city park. Tools provided!',
                location: 'Central City Park',
                latitude: 40.785091,
                longitude: -73.968285,
                date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
                status: EventStatus.UPCOMING,
                wasteGoalKg: 100,
                organizerId: organizer.id,
            }
        });
        eventId = event.id;
    }

    // 3. Create Event Participation
    if (eventId) {
        await prisma.eventParticipation.upsert({
            where: {
                userId_eventId: {
                    userId: volunteer.id,
                    eventId: eventId,
                }
            },
            update: {},
            create: {
                userId: volunteer.id,
                eventId: eventId,
            }
        });

        // 4. Create dummy waste report if none exist for this volunteer
        const existingReport = await prisma.wasteReport.findFirst({
            where: { userId: volunteer.id }
        });

        if (!existingReport) {
            await prisma.wasteReport.create({
                data: {
                    imageUrl: 'https://example.com/waste1.jpg',
                    detectedWasteTypes: ['plastic', 'glass'],
                    weightKg: 5.5,
                    isValid: true,
                    validatedAt: new Date(),
                    eventId: eventId,
                    userId: volunteer.id,
                }
            });
        }
    }

    const existingLog = await prisma.pointsLog.findFirst({
        where: { userId: volunteer.id }
    });

    if (!existingLog) {
        // 5. Create Points Log for volunteer
        await prisma.pointsLog.create({
            data: {
                points: 50,
                reason: 'Waste report validated for City Park Cleanup',
                userId: volunteer.id,
            }
        });
    }

    console.log('Seeding completed successfully!');
    console.log('Admin:', admin.email, '/ password123');
    console.log('Organizer:', organizer.email, '/ password123');
    console.log('Volunteer:', volunteer.email, '/ password123');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
