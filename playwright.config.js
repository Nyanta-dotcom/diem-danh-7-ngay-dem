import { defineConfig } from '@playwright/test';

// BUILD=1: thử bản đã đóng gói (giống trên Vercel) thay cho máy chủ chạy thử
const BUILD = !!process.env.BUILD;
const server = BUILD ? 'npx vite build && npx vite preview --port 5179 --strictPort' : 'npx vite --port 5179 --strictPort';

// Thử trên Chrome có sẵn trong máy (không tải trình duyệt riêng), hai khung: máy tính và điện thoại cầm ngang.
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  // BROWSER=msedge để thử trên Edge có sẵn trong máy
  use: { baseURL: 'http://localhost:5179', channel: process.env.BROWSER || 'chrome', headless: true },
  webServer: { command: server, url: 'http://localhost:5179', reuseExistingServer: !BUILD, timeout: 60_000 },
  projects: [
    { name: 'may-tinh', use: { viewport: { width: 1280, height: 760 } } },
    { name: 'dien-thoai', use: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true } },
  ],
});
