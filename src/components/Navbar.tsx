import Link from "next/link";
import { getSession } from "@/lib/auth";
import LogoutButton from "./LogoutButton";

export default async function Navbar() {
  const session = await getSession();
  return (
    <header className="border-b border-white/10 bg-[#0c1020] text-slate-300">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 text-sm">
        <Link href="/" className="font-display mr-2 text-xl font-extrabold text-white">
          SeatHold
        </Link>
        <Link href="/" className="text-slate-300 hover:text-white">
          Home
        </Link>
        <Link href="/events" className="text-slate-300 hover:text-white">
          Explore Events
        </Link>
        {session && (
          <Link href="/bookings" className="text-slate-300 hover:text-white">
            My bookings
          </Link>
        )}
        {session?.role === "ORGANIZER" && (
          <Link href="/organizer" className="text-slate-300 hover:text-white">
            Organizer dashboard
          </Link>
        )}
        <div className="ml-auto flex items-center gap-4">
          {session ? (
            <>
              <span className="text-slate-400">{session.name}</span>
              <LogoutButton />
            </>
          ) : (
            <>
              <Link href="/login" className="text-slate-300 hover:text-white">
                Log in
              </Link>
              <Link href="/signup" className="rounded-md bg-violet-700 px-3 py-1.5 font-medium text-white hover:bg-violet-800">
                Sign up
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
