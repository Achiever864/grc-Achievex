import { useState } from "react";
import { useLocation } from "wouter";
import {
  Check,
  ArrowRight,
  AlertCircle,
  Users,
  BookOpen,
  Award,
  Globe,
} from "lucide-react";
import Footer from "../layout/footer";
import { Header } from "../layout/header";

type Billing = "monthly" | "yearly";
type PlanId = "free" | "member" | "plus" | "founding" | "patron";
type TierId = Exclude<PlanId, "patron">;

interface Plan {
  id: TierId;
  name: string;
  tagline: string;
  monthly: number;
  yearly: number;
  features: string[];
}

const PATRON_MIN = 10000;
const PATRON_PRESETS = [10000, 25000, 50000, 100000];

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

// PLACEHOLDER benefits: swap in the exact wording from the board's template.
const plans: Plan[] = [
  {
    id: "free",
    name: "Free",
    tagline: "Join the community",
    monthly: 0,
    yearly: 0,
    features: [
      "GRC newsletter and public events",
      "Member WhatsApp group",
      "Your profile on the GRC member map",
    ],
  },
  {
    id: "member",
    name: "Member",
    tagline: "Build your research skills",
    monthly: 1000,
    yearly: 10000,
    features: [
      "Everything in Free",
      "Member-only workshops",
      "Resource library access",
      "Discounted event tickets",
    ],
  },
  {
    id: "plus",
    name: "Member Plus",
    tagline: "Get hands-on support",
    monthly: 2500,
    yearly: 25000,
    features: [
      "Everything in Member",
      "One-on-one mentorship session",
      "Priority event registration",
      "Feedback on a proposal or draft",
    ],
  },
  {
    id: "founding",
    name: "Founding Member",
    tagline: "Help shape the GRC",
    monthly: 12500,
    yearly: 100000,
    features: [
      "Everything in Member Plus",
      "Listed as a founding member",
      "A voice in programme planning",
      "First access to new programmes",
    ],
  },
];

const pillars = [
  {
    icon: Users,
    title: "Scholar Community",
    description:
      "Connect with graduate researchers and academics across Africa and the diaspora",
  },
  {
    icon: BookOpen,
    title: "Practical Training",
    description:
      "Access workshops, resources, and feedback on proposals and drafts",
  },
  {
    icon: Award,
    title: "Mentorship & Growth",
    description:
      "Build research, publishing, and career readiness at your own pace",
  },
  {
    icon: Globe,
    title: "Lasting Impact",
    description:
      "Support programmes and scholarships advancing African scholarship",
  },
];

const savingPct = (p: Plan) =>
  p.monthly > 0 ? Math.round((1 - p.yearly / (p.monthly * 12)) * 100) : 0;
const savingAmt = (p: Plan) => p.monthly * 12 - p.yearly;
const MAX_SAVING = Math.max(...plans.map(savingPct));

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#95111c] focus-visible:ring-offset-2";

const Membership = () => {
  const [, navigate] = useLocation();
  const [billing, setBilling] = useState<Billing>("yearly");
  const [selectedPlan, setSelectedPlan] = useState<TierId>("member");
  const [patronInput, setPatronInput] = useState(String(PATRON_MIN));

  const patronValue = Number(patronInput) || 0;
  const patronValid = patronValue >= PATRON_MIN;

  const selectPlan = (planId: TierId) => {
    setSelectedPlan(planId);
    const params = new URLSearchParams({ plan: planId, billing });
    // TODO: hand off to payment (Paga) once it is wired for memberships.
    navigate(`/join-grc?${params.toString()}`);
  };

  const handlePatronContinue = () => {
    if (!patronValid) return;
    const params = new URLSearchParams({
      plan: "patron",
      amount: String(patronValue),
    });
    // TODO: hand off to payment (Paga) once it is wired for memberships.
    navigate(`/join-grc?${params.toString()}`);
  };

  return (
    <div className="min-h-screen bg-linear-to-b from-purple-50 via-white to-blue-50 font-montserrat">
      <Header />

      {/* Hero Intro Section */}
      <section className="relative py-16 lg:py-24 px-4 sm:px-6 lg:px-8 overflow-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -right-20 w-64 h-64 bg-yellow-200 rounded-full opacity-20 blur-3xl" />
          <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-purple-200 rounded-full opacity-20 blur-3xl" />
        </div>

        <div className="max-w-4xl mx-auto text-center relative z-10">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-linear-to-br from-[#95111c] to-[#7a0e16] rounded-full mb-6">
            <Users className="w-10 h-10 text-white" />
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-[#95111c] mb-6">
            Choose Your GRC Membership
          </h1>

          <p className="text-xl lg:text-2xl text-gray-600 mb-8 leading-relaxed">
            Every tier supports African graduate students and early-career
            researchers. Pick the level that fits where you are, and change it
            whenever you need to.
          </p>

          <div className="flex flex-wrap justify-center gap-8 text-sm text-gray-600">
            <div className="flex items-center gap-2">
              <Check className="w-5 h-5 text-green-600" />
              <span>Free tier included</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="w-5 h-5 text-green-600" />
              <span>Monthly or yearly billing</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="w-5 h-5 text-green-600" />
              <span>Switch plans anytime</span>
            </div>
          </div>
        </div>
      </section>

      {/* Value Pillars Band */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl lg:text-4xl font-bold text-[#95111c] mb-4">
              Built for African Scholars
            </h2>
            <p className="text-lg text-gray-600">
              Structured support from early research design to publication and
              career growth
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {pillars.map((pillar) => (
              <div
                key={pillar.title}
                className="bg-linear-to-br from-purple-50 to-blue-50 rounded-xl p-6 text-center shadow-lg hover:shadow-xl transition-all"
              >
                <div className="inline-flex items-center justify-center w-16 h-16 bg-white rounded-full mb-4 shadow-md">
                  <pillar.icon className="w-8 h-8 text-[#95111c]" />
                </div>
                <h3 className="text-lg font-bold text-[#95111c] mb-2">
                  {pillar.title}
                </h3>
                <p className="text-gray-600 text-sm">{pillar.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Plans & Patron Section */}
      <section className="py-16 lg:py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
            <div>
              <h2 className="text-3xl lg:text-4xl font-bold text-[#95111c] mb-2">
                Membership Plans
              </h2>
              <p className="text-gray-600">
                Compare individual and founding tiers across monthly or annual
                billing
              </p>
            </div>

            <div className="flex flex-col sm:items-end gap-2">
              <div
                role="radiogroup"
                aria-label="Billing period"
                className="inline-flex rounded-xl bg-white p-1 shadow-md border border-gray-100"
              >
                {(["monthly", "yearly"] as Billing[]).map((b) => (
                  <button
                    key={b}
                    type="button"
                    role="radio"
                    aria-checked={billing === b}
                    onClick={() => setBilling(b)}
                    className={`px-5 py-2 rounded-lg text-sm font-semibold capitalize transition-all ${focusRing} ${
                      billing === b
                        ? "bg-linear-to-r from-[#95111c] to-[#7a0e16] text-white shadow"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
              <span className="text-xs font-semibold text-green-700">
                Save up to {MAX_SAVING}% with yearly billing
              </span>
            </div>
          </div>

          {/* 4-Column Plan Grid */}
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4 items-stretch">
            {plans.map((p) => {
              const isSelected = selectedPlan === p.id;
              const paid = p.yearly > 0;
              const pct = savingPct(p);
              const price = billing === "yearly" || !paid ? p.yearly : p.monthly;

              return (
                <div
                  key={p.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedPlan(p.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedPlan(p.id);
                    }
                  }}
                  className={`flex flex-col rounded-2xl bg-white p-6 transition-all cursor-pointer ${focusRing} ${
                    isSelected
                      ? "border-2 border-[#95111c] shadow-2xl"
                      : "border border-gray-100 shadow-xl hover:shadow-2xl hover:border-[#95111c]/40"
                  }`}
                >
                  <h3 className="text-xl font-bold text-[#95111c]">{p.name}</h3>
                  <p className="mt-1 text-sm text-gray-600">{p.tagline}</p>

                  <div className="mt-6 pb-6 border-b border-gray-100">
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-bold text-gray-900">
                        {paid ? naira(price) : "Free"}
                      </span>
                      {paid && (
                        <span className="text-sm font-medium text-gray-500">
                          /{billing === "yearly" ? "year" : "month"}
                        </span>
                      )}
                    </div>

                    <p className="mt-1.5 min-h-[20px] text-xs font-medium text-green-700">
                      {paid &&
                        (billing === "yearly"
                          ? `Save ${naira(savingAmt(p))} (${pct}%) vs monthly`
                          : `${naira(p.yearly)}/year saves ${pct}%`)}
                    </p>
                  </div>

                  <ul className="mt-6 space-y-3 flex-1">
                    {p.features.map((f) => (
                      <li
                        key={f}
                        className="flex items-start gap-2.5 text-sm text-gray-700"
                      >
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      selectPlan(p.id);
                    }}
                    className={`mt-8 w-full rounded-lg py-3.5 px-4 text-sm font-bold transition-all flex items-center justify-center gap-2 ${focusRing} ${
                      isSelected
                        ? "bg-linear-to-r from-[#95111c] to-[#7a0e16] hover:from-[#7a0e16] hover:to-[#95111c] text-white shadow-lg"
                        : "border-2 border-[#95111c] text-[#95111c] hover:bg-[#95111c] hover:text-white"
                    }`}
                  >
                    <span>{paid ? `Select ${p.name}` : "Join for Free"}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Patron / Donor Card */}
          <div className="mt-10 rounded-2xl bg-white shadow-2xl border border-gray-100 p-8 lg:p-10 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-linear-to-br from-yellow-200 to-orange-200 rounded-full opacity-10 blur-3xl pointer-events-none" />

            <div className="relative z-10 grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
              <div className="max-w-xl">
                <h3 className="text-2xl font-bold text-[#95111c] mb-2">
                  Patron / Donor
                </h3>
                <p className="text-gray-600 leading-relaxed">
                  Fund scholarships, workshops, and programmes for African
                  graduate students and early-career researchers. Minimum is{" "}
                  <strong className="text-gray-900">{naira(PATRON_MIN)}</strong>.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-end gap-4">
                <div>
                  <label
                    htmlFor="patron-amount"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    Choose or enter amount (₦)
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    {PATRON_PRESETS.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setPatronInput(String(amt))}
                        className={`rounded-lg border-2 px-4 py-2.5 text-sm font-medium transition-all ${focusRing} ${
                          patronValue === amt
                            ? "border-[#95111c] bg-[#95111c] text-white"
                            : "border-gray-200 hover:border-[#95111c] bg-white text-gray-800"
                        }`}
                      >
                        {naira(amt)}
                      </button>
                    ))}

                    <input
                      id="patron-amount"
                      type="text"
                      inputMode="numeric"
                      aria-label="Custom patron amount in Naira"
                      value={
                        patronInput
                          ? Number(patronInput).toLocaleString("en-NG")
                          : ""
                      }
                      onChange={(e) =>
                        setPatronInput(
                          e.target.value.replace(/\D/g, "").slice(0, 10)
                        )
                      }
                      className={`w-36 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-900 focus:ring-2 focus:ring-[#95111c] focus:border-transparent ${focusRing}`}
                    />
                  </div>

                  {!patronValid && (
                    <p className="mt-2 flex items-center gap-1.5 text-sm text-red-700">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      Enter at least {naira(PATRON_MIN)} to continue.
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handlePatronContinue}
                  disabled={!patronValid}
                  className={`rounded-lg bg-linear-to-r from-[#95111c] to-[#7a0e16] hover:from-[#7a0e16] hover:to-[#95111c] px-6 py-3 text-sm font-bold text-white shadow-lg transition-all flex items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`}
                >
                  <span>Continue as Patron</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <p className="text-xs text-gray-500 text-center mt-8">
            You will complete your membership profile next. Questions? Email{" "}
            <a
              href="mailto:graduateresearchclinic@gmail.com"
              className="text-[#95111c] underline"
            >
              graduateresearchclinic@gmail.com
            </a>
            .
          </p>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Membership;