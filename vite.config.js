import { defineConfig } from "vite";
import { resolve } from "path";

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
        login: resolve(__dirname, "login.html"),
        users: resolve(__dirname, "users.html"),
        chat: resolve(__dirname, "chat.html")
      }
    }
  }
});
