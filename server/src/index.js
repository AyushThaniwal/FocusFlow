import { app } from './app.js';
import { connectDB } from './config/db.js';
import { assertRuntimeEnv, env } from './config/env.js';

assertRuntimeEnv();
await connectDB(env.mongoUri);

app.listen(env.port, () => {
  console.log(`FocusFlow API listening on port ${env.port}`);
});
