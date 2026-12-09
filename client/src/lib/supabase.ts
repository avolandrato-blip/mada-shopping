import { createClient } from "@supabase/supabase-js";
import { appPath } from "@/lib/paths";

// These values are publishable browser configuration. Keep the service-role key out of the client.
const projectUrl = import.meta.env.VITE_SUPABASE_URL || "https://lympeprohmsvywhfwqsz.supabase.co";
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_013U6RvX1i-B04mmQAXoXQ_y0dlz55C";

export const supabase = createClient(projectUrl, publishableKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export function productImageUrl(path: string | null | undefined) {
  if (!path) return appPath("/images/colorful-bags.jpg");
  if (/^(https?:)?\/\//i.test(path)) return path;
  if (path.startsWith("/")) return appPath(path);
  return supabase.storage.from("product-images").getPublicUrl(path).data.publicUrl;
}
