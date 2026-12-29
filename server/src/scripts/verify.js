import { existsSync } from 'node:fs';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'focusflow-test-secret';
process.env.JWT_EXPIRES_IN = '7d';
process.env.CLIENT_URL = 'http://localhost:5173';

function systemMongod() {
  if (process.env.MONGOMS_SYSTEM_BINARY && existsSync(process.env.MONGOMS_SYSTEM_BINARY)) {
    return process.env.MONGOMS_SYSTEM_BINARY;
  }
  const versions = ['8.0', '7.0', '6.0', '5.0'];
  for (const version of versions) {
    const path = `C:\\Program Files\\MongoDB\\Server\\${version}\\bin\\mongod.exe`;
    if (existsSync(path)) return path;
  }
  return undefined;
}

const { MongoMemoryServer } = await import('mongodb-memory-server');
const mongoose = (await import('mongoose')).default;
const request = (await import('supertest')).default;
const { app } = await import('../app.js');
const { startOfLocalWeek, addDays } = await import('../utils/dates.js');

const failures = [];

function assert(condition, message) {
  if (!condition) failures.push(message);
  else console.log(`  ok  ${message}`);
}

function cookieToken(setCookie) {
  const raw = Array.isArray(setCookie) ? setCookie.find((item) => item.startsWith('token=')) : '';
  return raw?.split(';')[0].split('=')[1];
}

function sessionBody(start, seconds, extra = {}) {
  const end = new Date(start.getTime() + seconds * 1000);
  return {
    type: 'focus',
    subject: 'Mathematics',
    plannedDurationSeconds: seconds,
    actualDurationSeconds: seconds,
    startedAt: start.toISOString(),
    endedAt: end.toISOString(),
    concentrationRating: 5,
    ...extra,
  };
}

const systemBinary = systemMongod();
const memory = await MongoMemoryServer.create(systemBinary ? { binary: { systemBinary } } : {});
await mongoose.connect(memory.getUri());

try {
  const health = await request(app).get('/api/health');
  assert(health.status === 200 && health.body.success, 'health check');

  const invalid = await request(app).post('/api/auth/register').send({ name: 'A', email: 'nope', password: 'short' });
  assert(invalid.status === 422, 'register validation');

  const agent = request.agent(app);
  const registered = await agent.post('/api/auth/register').send({
    name: 'Ada Lovelace',
    email: 'ada@focusflow.app',
    password: 'Study1234',
  });
  assert(registered.status === 201 && registered.body.user.email === 'ada@focusflow.app', 'register');
  assert(!registered.body.token, 'token stays out of the JSON body');
  assert(String(registered.headers['set-cookie']).includes('HttpOnly'), 'auth cookie is httpOnly');

  const me = await agent.get('/api/auth/me');
  assert(me.status === 200 && me.body.user.name === 'Ada Lovelace', 'persistent session via cookie');

  const anon = await request(app).get('/api/auth/me');
  assert(anon.status === 401, 'me requires auth');

  const duplicate = await request(app).post('/api/auth/register').send({
    name: 'Ada Two',
    email: 'ada@focusflow.app',
    password: 'Study1234',
  });
  assert(duplicate.status === 409, 'duplicate email');

  const badLogin = await request(app).post('/api/auth/login').send({ email: 'ada@focusflow.app', password: 'wrongpass1' });
  assert(badLogin.status === 401, 'bad password');

  const login = await request(app).post('/api/auth/login').send({ email: 'ada@focusflow.app', password: 'Study1234' });
  const bearer = cookieToken(login.headers['set-cookie']);
  const bearerMe = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${bearer}`);
  assert(bearerMe.status === 200, 'bearer token accepted for API clients');

  const other = await request(app).post('/api/auth/register').send({
    name: 'Grace Hopper',
    email: 'grace@focusflow.app',
    password: 'Compile1',
  });
  const otherToken = cookieToken(other.headers['set-cookie']);

  const badTask = await agent.post('/api/tasks').send({ title: 'x' });
  assert(badTask.status === 422, 'task validation');

  const task = await agent.post('/api/tasks').send({
    title: 'Read chapter 3',
    subject: 'Physics',
    priority: 'high',
    deadline: new Date(Date.now() + 86400000).toISOString(),
    estimatedMinutes: 40,
  });
  assert(task.status === 201 && task.body.data.priority === 'high', 'create task');

  const listed = await agent.get('/api/tasks');
  assert(listed.body.data.length === 1, 'list own tasks');

  const stolen = await request(app)
    .put(`/api/tasks/${task.body.data.id}`)
    .set('Authorization', `Bearer ${otherToken}`)
    .send({ title: 'Hijacked title' });
  assert(stolen.status === 404, 'cannot edit another user task');

  const updated = await agent.put(`/api/tasks/${task.body.data.id}`).send({ status: 'completed' });
  assert(updated.body.data.status === 'completed', 'update task');

  const weekStart = startOfLocalWeek(new Date(), 0);
  const lastWeek = addDays(weekStart, -7);
  const created = [];
  const plan = [
    { start: new Date(weekStart.getTime() + 18 * 3600000), seconds: 50 * 60, subject: 'Mathematics' },
    { start: new Date(weekStart.getTime() + 24 * 3600000 + 19 * 3600000), seconds: 50 * 60, subject: 'Physics' },
    { start: new Date(lastWeek.getTime() + 10 * 3600000), seconds: 40 * 60, subject: 'English' },
  ];

  for (const item of plan) {
    const response = await agent.post('/api/sessions').send(sessionBody(item.start, item.seconds, {
      subject: item.subject,
      task: item.subject === 'Physics' ? task.body.data.id : undefined,
    }));
    assert(response.status === 201, `create session ${item.subject}`);
    created.push(response.body.data);
  }

  const foreignTask = await agent.post('/api/sessions').send(sessionBody(new Date(), 25 * 60, {
    task: '64b000000000000000000099',
  }));
  assert(foreignTask.status === 404, 'session cannot attach a missing task');

  const sessions = await agent.get('/api/sessions').query({ includeDistractions: 'true', subject: 'Math' });
  assert(sessions.body.data.length >= 1 && sessions.body.data[0].distractions, 'filter sessions and include distractions');

  for (let i = 0; i < 3; i += 1) {
    const distraction = await agent.post('/api/distractions').send({
      category: 'social_media',
      description: i === 0 ? 'Opened a feed' : '',
      session: created[0].id,
      occurredAt: new Date().toISOString(),
    });
    assert(distraction.status === 201, `log distraction ${i + 1}`);
  }

  const stats = await agent.get('/api/distractions');
  assert(stats.body.stats.mostCommon.category === 'social_media', 'distraction stats');

  const removed = await agent.delete(`/api/distractions/${stats.body.data[0].id}`);
  assert(removed.status === 200, 'delete own distraction');

  const cannot = await request(app)
    .delete(`/api/distractions/${stats.body.data[1].id}`)
    .set('Authorization', `Bearer ${otherToken}`);
  assert(cannot.status === 404, 'cannot delete another user distraction');

  await agent.put('/api/users/profile').send({ weeklyGoalMinutes: 120, dailyGoalMinutes: 60 });

  const summary = await agent.get('/api/dashboard/summary').query({ tzOffset: 0 });
  assert(summary.status === 200, 'dashboard summary');
  assert(summary.body.data.weeklyChart.length === 7, 'weekly chart has 7 days');
  assert(summary.body.data.focusScore.score > 0 && summary.body.data.focusScore.score <= 100, 'focus score in range');
  assert(summary.body.data.todayCompletedSessions >= 0, 'today count comes from records');
  assert(summary.body.data.focusScore.note.toLowerCase().includes('not a scientifically'), 'score disclaimer');

  const insightRes = await agent.get('/api/dashboard/insights').query({ tzOffset: 0 });
  const texts = insightRes.body.data.map((item) => item.text).join(' ');
  assert(/evening/i.test(texts), 'insight uses evening study pattern');
  assert(/more this week/i.test(texts), 'insight compares this week with last week');
  assert(/Social media is your most frequently reported distraction/.test(texts), 'insight names the top distraction');
  assert(/close to completing your weekly study goal/i.test(texts), 'insight notices the weekly goal');

  const analytics = await agent.get('/api/sessions/analytics').query({ tzOffset: 0 });
  assert(analytics.body.data.daily.length === 30, '30 day series');
  assert(analytics.body.data.weekly.length === 8, '8 week series');
  assert(analytics.body.data.bySubject.some((row) => row.subject === 'Mathematics'), 'subject breakdown');
  assert(analytics.body.data.tasks.completed >= 1, 'task completion aggregate');
  assert(analytics.body.data.distractions[0].category === 'social_media', 'analytics distraction breakdown');

  const deleted = await agent.delete(`/api/tasks/${task.body.data.id}`);
  assert(deleted.status === 200, 'delete task');

  const oldCookie = registered.headers['set-cookie'];
  await new Promise((resolve) => setTimeout(resolve, 1100));
  const changed = await agent.put('/api/users/change-password').send({
    currentPassword: 'Study1234',
    newPassword: 'Study5678',
  });
  assert(changed.status === 200, 'change password');

  const stale = await request(app).get('/api/auth/me').set('Cookie', oldCookie);
  assert(stale.status === 401, 'old session rejected after password change');

  const relogin = await request(app).post('/api/auth/login').send({
    email: 'ada@focusflow.app',
    password: 'Study5678',
  });
  assert(relogin.status === 200, 'login with new password');

  const loggedOut = await request(app).post('/api/auth/logout').set('Cookie', relogin.headers['set-cookie']);
  assert(loggedOut.status === 200, 'logout');
} catch (error) {
  failures.push(error.stack || error.message);
} finally {
  await mongoose.disconnect();
  await memory.stop();
}

if (failures.length) {
  console.error(`\n${failures.length} check(s) failed:`);
  failures.forEach((failure) => console.error(`  - ${failure}`));
  process.exit(1);
}

console.log('\nAll API checks passed.');
