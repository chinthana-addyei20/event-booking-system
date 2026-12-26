import AuthForm from "@/components/AuthForm";
import { DEMO_ACCOUNTS, DEMO_PASSWORD, demoEnabled } from "@/lib/demo";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ demo?: string }> }) {
  const { demo } = await searchParams;
  const account = demoEnabled() && (demo === "attendee" || demo === "organizer") ? DEMO_ACCOUNTS[demo] : null;
  // key: remount the form so the prefilled values update when the demo account changes
  return <AuthForm key={demo} mode="login" defaultEmail={account?.email} defaultPassword={account && DEMO_PASSWORD} />;
}
