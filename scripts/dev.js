import { spawn, execSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

const services = [
  { name: "api", cwd: path.join(rootDir, "api"), color: "\x1b[36m" },
  { name: "client", cwd: path.join(rootDir, "client"), color: "\x1b[35m" },
];

const resetColor = "\x1b[0m";
const children = [];
let shuttingDown = false;

function prefixLines(stream, label, color, target) {
  let buffer = "";
  stream.on("data", (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (line.length > 0) {
        target.write(`${color}[${label}]${resetColor} ${line}\n`);
      }
    }
  });
  stream.on("end", () => {
    if (buffer.length > 0) {
      target.write(`${color}[${label}]${resetColor} ${buffer}\n`);
    }
  });
}

function killTree(child) {
  if (!child || child.killed || !child.pid) return;
  if (process.platform === "win32") {
    try {
      execSync(`taskkill /PID ${child.pid} /T /F`, { stdio: "ignore" });
    } catch {
      // Process may already have exited
    }
  } else {
    child.kill("SIGTERM");
  }
}

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    killTree(child);
  }
  process.exit(exitCode);
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

for (const svc of services) {
  const child = spawn("npm", ["run", "dev"], {
    cwd: svc.cwd,
    shell: true,
    stdio: ["ignore", "pipe", "pipe"],
  });

  children.push(child);
  prefixLines(child.stdout, svc.name, svc.color, process.stdout);
  prefixLines(child.stderr, svc.name, svc.color, process.stderr);

  child.on("exit", (code) => {
    if (!shuttingDown && code !== 0 && code !== null) {
      console.error(`[${svc.name}] exited unexpectedly with code ${code}`);
      shutdown(code);
    }
  });
}
