import { Link } from "react-router-dom";
import { ArrowRight, MapPin, ShoppingBag, Tag } from "lucide-react";
import "./Register.css";

const roles = [
  {
    to: "/register-renter",
    title: "Register as a renter",
    description: "Find and rent equipment in Roxas.",
    Icon: ShoppingBag,
    colors: "bg-blue-50 text-blue-800",
    photoClass: "register-equipment-photo",
  },
  {
    to: "/register-supplier",
    title: "Register as a supplier",
    description: "List your items and manage rental requests.",
    Icon: Tag,
    colors: "bg-amber-50 text-amber-800",
    photoClass: "register-supplier-photo",
  },
];

export default function Register() {
  return (
    <div className="min-h-[calc(100svh-4rem)] bg-[#faf9f6] px-4 py-6 sm:px-6 sm:py-10 lg:grid lg:content-center lg:px-10">
      <section
        aria-labelledby="register-heading"
        className="mx-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7 lg:max-w-[960px] lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none"
      >
        <div className="mb-3 hidden items-center gap-2 text-sm font-semibold text-slate-600 lg:flex">
          <MapPin size={16} aria-hidden="true" /> Roxas, Oriental Mindoro
        </div>
        <h1
          id="register-heading"
          className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[28px] lg:text-4xl"
        >
          Create an account
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 lg:text-base">
          Choose how you’ll use Rent-A-Way. This role stays with your account.
        </p>
        <div className="mt-6 grid gap-3 lg:mt-7 lg:grid-cols-2 lg:gap-6">
          {roles.map(({ to, title, description, Icon, colors, photoClass }) => (
            <Link
              key={to}
              to={to}
              className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700 lg:rounded-2xl lg:shadow-sm lg:hover:shadow-md"
            >
              <div
                aria-hidden="true"
                className={`register-role-photo ${photoClass}`}
              />
              <div className="grid flex-1 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-4 lg:gap-4 lg:p-6">
                <span
                  className={`grid h-10 w-10 place-items-center rounded-xl ${colors}`}
                >
                  <Icon size={20} aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-base font-bold leading-tight text-slate-900 lg:text-xl">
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
        <div className="mt-5 border-t border-slate-200 pt-3 text-center text-sm text-slate-600 lg:flex lg:items-center lg:justify-between lg:text-left">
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
