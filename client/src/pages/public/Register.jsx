import { Link } from "react-router-dom";
import {
  ShoppingBag,
  Tag,
  ArrowRight,
  Check,
  ShieldCheck,
  MapPin,
} from "lucide-react";

export default function Register() {
  return (
    <div className="min-h-[calc(100svh-4rem)] flex font-sans">
      {/* ══ LEFT PANEL — dark navy ══════════════════════════════ */}
      <div className="hidden lg:flex lg:w-[42%] bg-[#0f1729] flex-col p-10 relative overflow-hidden justify-between">
        {/* Decorative background glows */}
        <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-[#1a2744] opacity-50" />
        <div className="absolute bottom-20 -left-16 w-56 h-56 rounded-full bg-[#1a2744] opacity-40" />

        {/* Logo & Brand */}
        <div className="relative">
          <Link to="/" className="flex items-center gap-3 mb-12 group">
            <img
              src="/logo.png"
              alt="Rent-A-Way Logo"
              className="w-12 h-12 object-contain drop-shadow-md group-hover:scale-105 transition-transform"
            />

            <div>
              <div className="text-white font-extrabold text-base leading-none">
                Rent-A-Way
              </div>
              <div className="text-amber-400 text-[9px] font-bold tracking-widest uppercase">
                Find better ways to save
              </div>
            </div>
          </Link>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-300 text-xs font-semibold mb-6">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-400" /> Dedicated
            Registration
          </div>

          <h2 className="text-white text-4xl font-extrabold leading-tight mb-6">
            Join Rent-A-Way in Roxas, Oriental Mindoro.
          </h2>

          <div className="space-y-4 text-gray-300 text-sm leading-relaxed">
            {[
              "Dedicated portals for Renters and verified Equipment Suppliers",
              "Permanent role registration: you only need to choose once",
              "Fast access to 20 Roxas barangays with precise GPS mapping",
              "Quick and secure direct account registration",
            ].map((benefit) => (
              <div key={benefit} className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-blue-500/20 border border-blue-400/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Check className="w-3 h-3 text-blue-400" strokeWidth={3} />
                </div>
                <span>{benefit}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Location badge */}
        <div className="relative flex items-center gap-2 text-xs text-amber-400/90 bg-[#1a2744]/60 border border-blue-900/40 rounded-xl p-3">
          <MapPin className="w-4 h-4 text-amber-400 flex-shrink-0" />
          <span>
            Restricted exclusively to Roxas, Oriental Mindoro, Philippines
          </span>
        </div>
      </div>

      <div className="min-w-0 flex-1 bg-[#faf9f6] px-4 py-6 sm:px-6 sm:py-10">
        <section className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[28px]">
            Create an account
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Choose how you’ll use Rent-A-Way. This role stays with your account.
          </p>
          <div className="mt-6 space-y-3">
            {[
              {
                to: "/register-renter",
                title: "Register as a renter",
                description: "Find and rent equipment in Roxas.",
                Icon: ShoppingBag,
                colors: "bg-blue-50 text-blue-800",
              },
              {
                to: "/register-supplier",
                title: "Register as a supplier",
                description: "List your items and manage rental requests.",
                Icon: Tag,
                colors: "bg-amber-50 text-amber-800",
              },
            ].map(({ to, title, description, Icon, colors }) => (
              <Link
                key={to}
                to={to}
                className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-slate-200 p-4 transition hover:border-blue-700 focus-visible:outline-blue-700"
              >
                <span
                  className={`grid h-10 w-10 place-items-center rounded-xl ${colors}`}
                >
                  <Icon size={20} aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-base font-bold leading-tight text-slate-900">
                    {title}
                  </h2>
                  <p className="mt-1 text-sm leading-snug text-slate-600">
                    {description}
                  </p>
                </div>
                <ArrowRight
                  size={16}
                  aria-hidden="true"
                  className="text-slate-500 group-hover:text-blue-800"
                />
              </Link>
            ))}
          </div>
          <p className="mt-5 border-t border-slate-200 pt-3 text-center text-sm text-slate-600">
            Already have an account?{" "}
            <Link
              to="/login"
              className="inline-flex min-h-11 items-center font-semibold text-blue-900 hover:underline"
            >
              Sign in
            </Link>
          </p>
        </section>
        <div className="mt-2 text-center">
          <Link
            to="/help"
            className="inline-flex min-h-11 items-center text-sm text-slate-600 underline underline-offset-4"
          >
            How renting works
          </Link>
        </div>
      </div>
    </div>
  );
}
