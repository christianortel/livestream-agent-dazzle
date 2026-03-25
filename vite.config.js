import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import { VitePWA } from "vite-plugin-pwa";
import { fileURLToPath, URL } from "node:url";
export default defineConfig({
    build: {
        chunkSizeWarningLimit: 550,
        rollupOptions: {
            output: {
                manualChunks: function (id) {
                    var normalizedId = id.replace(/\\/g, "/");
                    if (normalizedId.includes("/node_modules/")) {
                        if (normalizedId.includes("/react/") ||
                            normalizedId.includes("/react-dom/") ||
                            normalizedId.includes("/scheduler/")) {
                            return "react-vendor";
                        }
                        if (normalizedId.includes("/react-router/") ||
                            normalizedId.includes("/react-router-dom/")) {
                            return "router-vendor";
                        }
                        if (normalizedId.includes("/dexie/") ||
                            normalizedId.includes("/dexie-react-hooks/") ||
                            normalizedId.includes("/zustand/")) {
                            return "state-vendor";
                        }
                        if (normalizedId.includes("/framer-motion/")) {
                            return "motion-vendor";
                        }
                        if (normalizedId.includes("/lucide-react/")) {
                            return "icons-vendor";
                        }
                        if (normalizedId.includes("/pdfjs-dist/")) {
                            return "pdf-vendor";
                        }
                        if (normalizedId.includes("/mammoth/")) {
                            return "docx-vendor";
                        }
                        if (normalizedId.includes("/fuse.js/")) {
                            return "search-vendor";
                        }
                    }
                    if (normalizedId.includes("/src/data/generated/")) {
                        return "pepti-generated";
                    }
                    if (normalizedId.includes("/src/data/seed.")) {
                        return "seed-data";
                    }
                    if (normalizedId.includes("/src/lib/catalog.") ||
                        normalizedId.includes("/src/lib/retrieval.")) {
                        return "vault-logic";
                    }
                    if (normalizedId.includes("/src/hooks/use-vault-data.") ||
                        normalizedId.includes("/src/lib/db.")) {
                        return "vault-state";
                    }
                },
            },
        },
    },
    plugins: [
        react(),
        VitePWA({
            registerType: "autoUpdate",
            includeAssets: ["favicon.svg"],
            devOptions: {
                enabled: false,
            },
            manifest: {
                name: "Research Vault",
                short_name: "Vault",
                description: "Offline-first research workstation for compounds, sources, notes, documents, and AI-grounded retrieval.",
                theme_color: "#0a0f1a",
                background_color: "#070b12",
                display: "standalone",
                start_url: "/",
                icons: [
                    {
                        src: "/icon-192.svg",
                        sizes: "192x192",
                        type: "image/svg+xml",
                        purpose: "any",
                    },
                    {
                        src: "/icon-512.svg",
                        sizes: "512x512",
                        type: "image/svg+xml",
                        purpose: "any maskable",
                    },
                ],
            },
            workbox: {
                globPatterns: ["**/*.{js,css,html,ico,png,svg,json}"],
                globIgnores: [
                    "**/import-presets/generated/*.json",
                    "**/assets/pepti-catalog-*.json",
                    "**/assets/pdf-vendor-*.js",
                    "**/assets/docx-vendor-*.js",
                    "**/assets/pdf.worker.min-*.mjs",
                    "**/assets/upload-import-panel-*.js",
                    "**/assets/ingestion-pipeline-panel-*.js",
                ],
                maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
                navigateFallbackDenylist: [/^\/api\//],
            },
        }),
    ],
    resolve: {
        alias: {
            "@": fileURLToPath(new URL("./src", import.meta.url)),
        },
    },
    server: {
        proxy: {
            "/api": {
                target: "http://127.0.0.1:8787",
                changeOrigin: true,
            },
        },
    },
});
