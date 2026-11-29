import { Link } from "react-router-dom";
import { ArrowRight, ShoppingBag, Tag } from "lucide-react";

const roles = [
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
];

export default function Register() {
  return (
    <div className="flex min-h-[calc(100dvh-4rem-1px)] flex-col bg-[#faf9f6] px-4 py-6">
      <section
        aria-labelledby="register-heading"
        className="m-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <h1
          id="register-heading"
          className="font-serif text-2xl font-bold tracking-tight text-slate-900"
        >
          Create an account
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Choose how you’ll use Rent-A-Way. This role stays with your account.
        </p>
        <div className="mt-6 grid gap-3">
          {roles.map(({ to, title, description, Icon, colors }) => (
            <Link
              key={to}
              to={to}
              className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700"
            >
              <div className="grid flex-1 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-4">
                <span
                  className={`grid h-10 w-10 place-items-center rounded-xl ${colors}`}
                >
                  <Icon size={20} aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-serif text-base font-bold leading-tight text-slate-900">
                    {title}
                  </h2>
                  <p className="mt-1 text-sm leading-snug text-slate-600">
                    {description}
                  </p>
                </div>
                <ArrowRight
                  size={18}
                  aria-hidden="true"
                  className="text-slate-500 group-hover:text-blue-800"
                />
              </div>
            </Link>
          ))}
        </div>
        <div className="mt-5 border-t border-slate-200 pt-3 text-center text-sm text-slate-600">
          <p>
            Already have an account?{" "}
            <Link
              to="/login"
              className="inline-flex min-h-11 items-center font-semibold text-blue-900 hover:underline"
            >
              Sign in
            </Link>
          </p>
          <Link
            to="/help"
            className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-blue-900"
          >
            How renting works
          </Link>
        </div>
      </section>
    </div>
  );
}
