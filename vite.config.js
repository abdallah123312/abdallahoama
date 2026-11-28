import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { copyFileSync, existsSync } from "fs";
import { resolve } from "path";

// الصور دي موجودة في جذر المشروع على GitHub من الرفع الأصلي،
// فبننسخها لمجلد النشر عشان تتقدم من الجذر زي ما الكود متوقع (/teacher-banner.png)
const rootAssets = ["teacher-banner.png", "icon-192.png", "icon-512.png"];
const copyRootAssets = {
  name: "copy-root-assets",
  closeBundle() {
    for (const f of rootAssets) {
      const from = resolve(process.cwd(), f);
      if (existsSync(from)) copyFileSync(from, resolve(process.cwd(), "dist", f));
    }
  },
};

export default defineConfig({
  plugins: [react(), copyRootAssets],
});
