import { defineConfig } from 'vitest/config';
import { resolve } from 'node:path';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts'],
    // O motor de slots é puro: sem setup, sem banco, sem mocks de relógio.
    // "Agora" é sempre um parâmetro explícito nos testes.
  },
  resolve: {
    alias: { '@': resolve(__dirname, './src') },
  },
});
