import { execSync } from 'child_process';
import path from 'path';

export default function globalSetup(): void {
  const backendDir = path.resolve(__dirname, '..');
  execSync('npx prisma db push --skip-generate', {
    cwd: backendDir,
    stdio: 'inherit',
    env: {
      ...process.env,
      DATABASE_URL: 'file:./test.db',
    },
  });
}
