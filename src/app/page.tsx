import { HomeClient } from "@/components/hey/HomeClient";

// The page is now fully client-rendered to prevent server OOM crashes.
// The server sends only a minimal HTML shell; all data is fetched via API routes
// and all sections are rendered on the client side.
export default function Home() {
  return <HomeClient />;
}
