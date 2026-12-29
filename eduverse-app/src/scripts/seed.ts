import { hashPassword, isDemoPassword } from "../lib/password";
import mongoose from 'mongoose';
import { Course } from '../models/Course';
import { User } from '../models/User';
import { coursesData } from '../lib/data';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/eduverse';

async function seed() {
  try {
    const password = process.env.SEED_ADMIN_PASSWORD;
    if (!password || password.length < 16 || isDemoPassword(password)) {
      throw new Error("Provide SEED_ADMIN_PASSWORD with at least 16 characters");
    }
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing data
    await Course.deleteMany({});
    console.log('Cleared existing courses');

    // Seed Courses
    const coursesToInsert = coursesData.map(c => ({
      title: c.title,
      description: c.desc,
      tag: c.tag,
      price: Number(c.price.replace(/[^0-9.]/g,'')),
      rating: c.rating,
      reviews: c.reviews,
      hours: c.hours,
      instructorName: c.instructor,
      instructorRole: c.role,
      instructorInitials: c.initials,
      image: c.img,
    }));

    await Course.insertMany(coursesToInsert);
    console.log(`Successfully seeded ${coursesToInsert.length} courses!`);

    // Ensure Admin User Exists
    const adminEmail = 'admin@eduverse.com';
    let admin = await User.findOne({ email: adminEmail });
    if (!admin) {
      await User.create({
        name: 'Admin',
        email: adminEmail,
        passwordHash: await hashPassword(password),
        role: 'admin'
      });
      console.log('Created default admin user (admin@eduverse.com)');
    } else {
      console.log('Admin user already exists.');
    }

    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
}

seed();
