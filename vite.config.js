import { defineConfig } from 'vite';

// Vite: máy chủ chạy thử (npm run dev). Vitest đọc phần test bên dưới.
export default defineConfig({
  // File trong public/ (ảnh, biểu tượng, manifest) chép nguyên vào dist/
  server: { port: 5179, strictPort: true },
  test: {
    include: ['tests/unit/**/*.test.js'],
    environment: 'node',
  },
});
