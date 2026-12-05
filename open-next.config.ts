import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
import doQueue from "@opennextjs/cloudflare/overrides/queue/do-queue";

// Small site using time-based revalidation (the OpenNext docs' recipe):
// R2 stores the ISR cache, a Durable Object queue coordinates revalidations.
// The only revalidation in this app is the tool-page ratings fetch
// (24h, src/lib/ratings.ts). No tag cache: nothing in the app calls
// revalidateTag or revalidatePath. No regional cache: unnecessary here.
// No cache purge: that is only for on-demand revalidation.
export default defineCloudflareConfig({
  incrementalCache: r2IncrementalCache,
  queue: doQueue,
  enableCacheInterception: true,
});
