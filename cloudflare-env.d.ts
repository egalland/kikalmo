declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    KIKALMO_ADMIN_PASSWORD?: string;
    KIKALMO_ADMIN_SESSION_SECRET?: string;
    KIKALMO_RECOVERY_SECRET?: string;
    KIKALMO_PUSH_PUBLIC_KEY?: string;
    KIKALMO_PUSH_PRIVATE_KEY?: string;
    BUCKET?: R2Bucket;
  }
}
