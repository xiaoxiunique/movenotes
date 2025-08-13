// 环境变量适配器，兼容 Node.js 和 Cloudflare Workers

interface Env {
  DATABASE_URL?: string;
  POSTGRES_HOST?: string;
  POSTGRES_PORT?: string;
  POSTGRES_DB?: string;
  POSTGRES_USER?: string;
  POSTGRES_PASSWORD?: string;
  POSTGRES_SSL?: string;
  POSTGRES_MAX_CONNECTIONS?: string;
  POSTGRES_IDLE_TIMEOUT?: string;
  POSTGRES_CONNECT_TIMEOUT?: string;
}

// 在 Cloudflare Workers 中，环境变量通过 env 对象传递
// 在 Node.js 中，使用 process.env
let envVars: Env = {};

// 设置环境变量（用于 Cloudflare Workers）
export function setEnv(env: Env) {
  envVars = env;
}

// 获取环境变量
export function getEnv(key: keyof Env): string | undefined {
  // 优先使用设置的环境变量（Cloudflare Workers）
  if (envVars[key]) {
    return envVars[key];
  }
  
  // 回退到 process.env（Node.js）
  if (typeof globalThis !== 'undefined' && 'process' in globalThis) {
    const process = (globalThis as any).process;
    if (process && process.env) {
      return process.env[key];
    }
  }
  
  return undefined;
}