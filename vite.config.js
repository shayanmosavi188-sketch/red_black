import { defineConfig } from "vite";
import { resolve } from "path";
import { fileURLToPath } from "url";
const rootDir = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(rootDir, "index.html"),
        login: resolve(rootDir, "login.html"),
        users: resolve(rootDir, "users.html"),
        chat: resolve(rootDir, "chat.html"),
        preferences: resolve(rootDir, "preferences.html"),
        profile: resolve(rootDir, "profile.html"),
        typeUsers: resolve(rootDir, "type-users.html"),
        challenge: resolve(rootDir, "challenge.html"),
        challengeRoom: resolve(rootDir, "challenge-room.html"),
        challengeResult: resolve(rootDir, "challenge-result.html"),
        invite: resolve(rootDir, "invite.html"),
        inviteCreate: resolve(rootDir, "invite-create.html"),
        inviteCard: resolve(rootDir, "invite-card.html"),
        inviteIntro: resolve(rootDir, "invite-intro.html")
      }
    }
  }
});
