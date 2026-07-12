import { redirect } from "next/navigation";

// The proxy redirects "/" based on auth; this is the fallback.
export default function Home() {
  redirect("/login");
}
