import { defineConfig } from 'vite';
import {previewApi} from './scripts/preview-api.mjs';
export default defineConfig({ root: 'static', base: './', plugins:[previewApi()], build: { outDir: 'dist', emptyOutDir: true } });
