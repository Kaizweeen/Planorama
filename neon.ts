import { defineConfig } from "@neon/config/v1";

// Which Neon services Planorama's branches should have.
//
// Planorama uses exactly one: **Lakebase Postgres**. Auth is the app's own
// (email/password + Google OIDC, signed cookie via `jose`, see lib/session.ts),
// so Neon Auth stays off; the app talks to the database from its own route
// handlers rather than over the Data API, and it has no buckets, no Neon
// Functions, and makes no AI Gateway calls.
//
// `neon deploy` reconciles a branch against this file, and `neon env pull`
// (run for you by `neon link` / `neon checkout`) then pulls only these vars.
export default defineConfig({
  auth: false,
  dataApi: false,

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
