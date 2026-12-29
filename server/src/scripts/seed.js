import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Task } from '../models/Task.js';
import { StudySession } from '../models/StudySession.js';
import { Distraction } from '../models/Distraction.js';

dotenv.config();

function atDay(daysAgo, hour, minute = 0) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hour, minute, 0, 0);
  return date;
}

const subjects = ['Mathematics', 'Physics', 'Computer Science', 'English'];
const plans = [25, 25, 50, 40, 25];

async function seed() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is missing. Add it to server/.env before seeding.');
  }
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is missing. Add it to server/.env before seeding.');
  }

  await mongoose.connect(process.env.MONGODB_URI);

  const email = 'demo@focusflow.app';
  let user = await User.findOne({ email });
  if (!user) user = new User({ email });
  user.name = 'Alex Morgan';
  user.password = 'Demo1234!';
  user.dailyGoalMinutes = 120;
  user.weeklyGoalMinutes = 600;
  user.preferences = {
    focusMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    longBreakInterval: 4,
  };
  await user.save();

  await Promise.all([
    Task.deleteMany({ user: user._id }),
    StudySession.deleteMany({ user: user._id }),
    Distraction.deleteMany({ user: user._id }),
  ]);

  const tasks = await Task.insertMany([
    {
      user: user._id,
      title: 'Finish calculus problem set',
      description: 'Problems 12–28, show working for integration by parts.',
      subject: 'Mathematics',
      priority: 'high',
      status: 'pending',
      deadline: atDay(-1, 18),
      estimatedMinutes: 90,
    },
    {
      user: user._id,
      title: 'Review kinematics notes',
      description: 'Summarize the chapter before Friday’s quiz.',
      subject: 'Physics',
      priority: 'medium',
      status: 'in_progress',
      deadline: atDay(-2, 17),
      estimatedMinutes: 45,
    },
    {
      user: user._id,
      title: 'Practice binary search problems',
      subject: 'Computer Science',
      priority: 'high',
      status: 'pending',
      deadline: atDay(0, 21),
      estimatedMinutes: 60,
    },
    {
      user: user._id,
      title: 'Outline comparative essay',
      subject: 'English',
      priority: 'low',
      status: 'completed',
      deadline: atDay(3, 12),
      estimatedMinutes: 40,
    },
    {
      user: user._id,
      title: 'Redo last week’s physics worksheet',
      subject: 'Physics',
      priority: 'medium',
      status: 'completed',
      deadline: atDay(4, 16),
      estimatedMinutes: 30,
    },
  ]);

  const sessions = [];
  for (let daysAgo = 13; daysAgo >= 0; daysAgo -= 1) {
    if (daysAgo === 8 || daysAgo === 9) continue;
    const blocks = daysAgo % 3 === 0 ? 2 : 1;
    for (let block = 0; block < blocks; block += 1) {
      const hour = block === 0 ? 18 : 19;
      const minutes = plans[(daysAgo + block) % plans.length];
      const startedAt = atDay(daysAgo, hour, block * 10);
      const endedAt = new Date(startedAt.getTime() + minutes * 60000);
      sessions.push({
        user: user._id,
        task: daysAgo % 2 === 0 ? tasks[block % tasks.length]._id : null,
        type: 'focus',
        subject: subjects[(daysAgo + block) % subjects.length],
        plannedDurationSeconds: minutes * 60,
        actualDurationSeconds: minutes * 60,
        startedAt,
        endedAt,
        status: 'completed',
        concentrationRating: [4, 5, 3, 4, 2, 5][(daysAgo + block) % 6],
      });
    }
  }

  const savedSessions = await StudySession.insertMany(sessions);
  const distractions = [];
  savedSessions.forEach((session, index) => {
    if (index % 2 !== 0) return;
    const categories = ['social_media', 'social_media', 'notifications', 'noise', 'personal', 'other'];
    distractions.push({
      user: user._id,
      session: session._id,
      category: categories[index % categories.length],
      description: index % 4 === 0 ? 'Checked a message and lost the thread of the problem.' : '',
      occurredAt: new Date(session.startedAt.getTime() + 8 * 60000),
    });
  });
  await Distraction.insertMany(distractions);

  console.log('Seeded demo account');
  console.log('Email: demo@focusflow.app');
  console.log('Password: Demo1234!');
  console.log(`Sessions: ${savedSessions.length}, distractions: ${distractions.length}, tasks: ${tasks.length}`);
  await mongoose.disconnect();
}

seed().catch(async (error) => {
  console.error(error.message || error);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
