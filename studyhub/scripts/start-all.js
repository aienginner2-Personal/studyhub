const { spawn } = require('child_process');
const path = require('path');

console.log('========================================================');
console.log('🚀 Starting StudyHub Full-Stack Platform Services...');
console.log('========================================================');

const services = [
  {
    name: 'BACKEND ',
    command: 'npm',
    args: ['run', 'dev'],
    cwd: path.resolve(__dirname, '../backend'),
    color: '\x1b[32m' // Green
  },
  {
    name: 'FRONTEND',
    command: 'npm',
    args: ['run', 'dev'],
    cwd: path.resolve(__dirname, '../frontend'),
    color: '\x1b[36m' // Cyan
  },
  {
    name: 'ADMIN   ',
    command: 'npm',
    args: ['run', 'dev'],
    cwd: path.resolve(__dirname, '../admin'),
    color: '\x1b[35m' // Magenta
  }
];

const processes = [];

services.forEach((service) => {
  const isWindows = process.platform === 'win32';
  const child = spawn(
    isWindows ? `${service.command}.cmd` : service.command,
    service.args,
    {
      cwd: service.cwd,
      stdio: ['inherit', 'pipe', 'pipe'],
      shell: isWindows
    }
  );

  const resetColor = '\x1b[0m';
  const prefix = `${service.color}[${service.name}]${resetColor} `;

  child.stdout.on('data', (data) => {
    process.stdout.write(prefix + data.toString().replace(/\n/g, `\n${prefix}`));
  });

  child.stderr.on('data', (data) => {
    process.stderr.write(prefix + data.toString().replace(/\n/g, `\n${prefix}`));
  });

  child.on('close', (code) => {
    console.log(`${prefix} Process exited with code ${code}`);
  });

  processes.push(child);
});

// Clean shutdown on Ctrl+C
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down all StudyHub processes...');
  processes.forEach((p) => p.kill('SIGINT'));
  process.exit(0);
});
