import AuthForm from "@/app/auth-form";
import Dashboard from "@/app/dashboard-client";
import { getCurrentAccount } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function Home() {
  try {
    const account = await getCurrentAccount();
    return account ? <Dashboard account={account} /> : <AuthForm />;
  } catch {
    return <AuthForm />;
  }
}