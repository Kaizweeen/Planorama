import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/getUser";
import AppProvider from "@/components/AppProvider";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return <AppProvider user={user}>{children}</AppProvider>;
}
