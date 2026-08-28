import { defineConfig } from "@neon/config/v1";

// Which Neon services Planorama's branches should have.
//
// The app uses exactly one: **Lakebase Postgres**, queried from its own route
// handlers (lib/db.ts). Auth is the app's own — email/password + Google OIDC on
// a signed cookie, see lib/session.ts — so it does not use Neon Auth, and it
// does not read from the Data API, any bucket, a Neon Function, or the AI
// Gateway.
//
// `auth` and `dataApi` are deliberately NOT declared here. This project has the
// Data API enabled, and listing it as `false` would make this file assert it
// should be off — a claim `neon deploy` could act on. Omitting them leaves
// those services alone. Run `neon config plan` (read-only) before `neon deploy`
// and check the diff touches nothing you meant to keep.
//
// `neon deploy` reconciles a branch against this file, and `neon env pull`
// (run for you by `neon link` / `neon checkout`) then pulls the branch's vars.
export default defineConfig({
  branch: (branch) => {
    // Never re-tune a branch that already exists, or the default branch.
    if (branch.exists || branch.isDefault) return {};

    // Short-lived feature branches: cheap, scale-to-zero, self-cleaning.
    return {
      ttl: "7d",
      postgres: {
        computeSettings: {
          autoscalingLimitMinCu: 0.25,
          autoscalingLimitMaxCu: 1,
          suspendTimeout: "5m",
        },
      },
    };
  },
});
