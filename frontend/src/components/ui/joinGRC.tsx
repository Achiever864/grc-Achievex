import { useState } from "react";
import {
  UserPlus,
  CheckCircle2,
  Sparkles,
  Users,
  BookOpen,
  Globe,
  Handshake,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  X,
  MessageCircle,
} from "lucide-react";
import Footer from "../layout/footer";
import { Header } from "../layout/header";
import { API_ENDPOINTS } from "@/config/api";

// TODO: replace with the real GRC WhatsApp group invite link
const WHATSAPP_GROUP_LINK = "https://chat.whatsapp.com/REPLACE_WITH_GROUP_LINK";

const titleOptions = ["Prof.", "Dr.", "Mr.", "Mrs.", "Ms."];

const membershipOptions = [
  "Senior Academic/Research Fellow",
  "Post-doctoral Fellow",
  "Doctoral Student",
  "Pre-doctoral Candidate",
  "Masters Student",
  "Postgraduate Researcher",
  "Undergraduate Student",
  "Freelance Researcher",
];

const developmentNeeds = [
  "Professional Mentorship; Developing high level research and publishing skills",
  "Writing/Editing a Long Essay, Dissertation or Thesis",
  "Using soft digital tools for research",
  "Strategies for achieving tenure",
  "How to enter the job market after your postgraduate degree",
  "Facilitation and Presentation Skills",
  "Study and Learning Tips",
  "Maintaining a healthy work-study balance",
  "Building an online research/professional profile",
  "Consulting and Academic Enterprise Management",
];

const benefits = [
  {
    icon: Users,
    title: "Vibrant Community",
    description: "Connect with graduate students and researchers across Africa and the diaspora",
  },
  {
    icon: BookOpen,
    title: "Research Development",
    description: "Get support with publishing, thesis writing, and digital research tools",
  },
  {
    icon: Handshake,
    title: "Collaboration",
    description: "Find partners and collaborators who share your research interests",
  },
  {
    icon: Globe,
    title: "Continental Reach",
    description: "Be part of a network mapping and amplifying African scholarship",
  },
];

const inputClass =
  "w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#95111c] focus:border-transparent disabled:opacity-50";

const JoinGRC = () => {
  const [step, setStep] = useState(1);

  // Step 1
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [title, setTitle] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [institution, setInstitution] = useState("");
  const [discipline, setDiscipline] = useState("");
  const [researchInterests, setResearchInterests] = useState("");
  const [currentResearch, setCurrentResearch] = useState("");
  const [orcid, setOrcid] = useState("");
  const [membership, setMembership] = useState("");
  const [membershipOther, setMembershipOther] = useState("");
  const [needs, setNeeds] = useState<string[]>([]);
  const [needsOther, setNeedsOther] = useState("");
  const [needsOtherChecked, setNeedsOtherChecked] = useState(false);

  // Step 2
  const [heardAbout, setHeardAbout] = useState("");
  const [collaboration, setCollaboration] = useState("");
  const [outreach, setOutreach] = useState("");

  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleNeed = (need: string) => {
    setNeeds((prev) =>
      prev.includes(need) ? prev.filter((n) => n !== need) : [...prev, need],
    );
  };

  const validateStep1 = () => {
    if (
      !email.trim() ||
      !mobile.trim() ||
      !title ||
      !firstName.trim() ||
      !lastName.trim() ||
      !institution.trim() ||
      !discipline.trim() ||
      !researchInterests.trim() ||
      !currentResearch.trim() ||
      !membership
    ) {
      return "Please fill in all required fields";
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      return "Please enter a valid email address";
    }
    if (membership === "Other" && !membershipOther.trim()) {
      return "Please specify your preferred membership denotation";
    }
    if (needs.length === 0 && !(needsOtherChecked && needsOther.trim())) {
      return "Please select at least one research/career development need";
    }
    if (needsOtherChecked && !needsOther.trim()) {
      return "Please specify your other development need";
    }
    return null;
  };

  const validateStep2 = () => {
    if (!heardAbout.trim() || !outreach.trim()) {
      return "Please fill in all required fields";
    }
    return null;
  };

  const handleNext = () => {
    const validationError = validateStep1();
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    setStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleBack = () => {
    setError(null);
    setStep(1);
  };

  const handleSubmit = async () => {
    const validationError = validateStep2();
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const finalNeeds = [
      ...needs,
      ...(needsOtherChecked && needsOther.trim()
        ? [`Other: ${needsOther.trim()}`]
        : []),
    ];

    try {
      const response = await fetch(API_ENDPOINTS.JOIN_GRC, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          mobile: mobile.trim(),
          title,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          institution: institution.trim(),
          discipline: discipline.trim(),
          researchInterests: researchInterests.trim(),
          currentResearch: currentResearch.trim(),
          orcid: orcid.trim() || undefined,
          membership:
            membership === "Other"
              ? `Other: ${membershipOther.trim()}`
              : membership,
          developmentNeeds: finalNeeds,
          heardAbout: heardAbout.trim(),
          collaboration: collaboration.trim() || undefined,
          outreach: outreach.trim(),
        }),
      });

      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        throw new Error("Server returned non-JSON response");
      }

      const data = await response.json();

      if (data.success) {
        setIsSubmitted(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        setError(data.message || "Submission failed. Please try again.");
      }
    } catch (err) {
      console.error("Join GRC error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Network error. Please check your connection and try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCloseSuccess = () => {
    setIsSubmitted(false);
    setStep(1);
    setEmail("");
    setMobile("");
    setTitle("");
    setFirstName("");
    setLastName("");
    setInstitution("");
    setDiscipline("");
    setResearchInterests("");
    setCurrentResearch("");
    setOrcid("");
    setMembership("");
    setMembershipOther("");
    setNeeds([]);
    setNeedsOther("");
    setNeedsOtherChecked(false);
    setHeardAbout("");
    setCollaboration("");
    setOutreach("");
  };

  return (
    <div className="min-h-screen bg-linear-to-b from-purple-50 via-white to-blue-50 font-montserrat">
      <Header />

      {/* Hero Section */}
      <section className="relative py-16 lg:py-24 px-4 sm:px-6 lg:px-8 overflow-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -right-20 w-64 h-64 bg-yellow-200 rounded-full opacity-20 blur-3xl" />
          <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-purple-200 rounded-full opacity-20 blur-3xl" />
        </div>

        <div className="max-w-4xl mx-auto text-center relative z-10">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-linear-to-br from-[#95111c] to-[#7a0e16] rounded-full mb-6">
            <UserPlus className="w-10 h-10 text-white" />
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-[#95111c] mb-6">
            Join the Graduate Research Clinic
          </h1>

          <p className="text-xl lg:text-2xl text-gray-600 mb-8 leading-relaxed">
            Become part of a growing community of African graduate students,
            early career researchers, and academics building the future of
            scholarship.
          </p>

          <div className="flex flex-wrap justify-center gap-8 text-sm text-gray-600">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-green-500" />
              <span>Free to join</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-green-500" />
              <span>Your info stays private</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-green-500" />
              <span>Takes about 3 minutes</span>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl lg:text-4xl font-bold text-[#95111c] mb-4">
              Why Join?
            </h2>
            <p className="text-lg text-gray-600">
              Membership benefits designed for African scholars
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {benefits.map((benefit, idx) => (
              <div
                key={idx}
                className="bg-linear-to-br from-purple-50 to-blue-50 rounded-xl p-6 text-center shadow-lg hover:shadow-xl transition-all hover:scale-105"
              >
                <div className="inline-flex items-center justify-center w-16 h-16 bg-white rounded-full mb-4 shadow-md">
                  <benefit.icon className="w-8 h-8 text-[#95111c]" />
                </div>
                <h3 className="text-lg font-bold text-[#95111c] mb-2">
                  {benefit.title}
                </h3>
                <p className="text-gray-600 text-sm">{benefit.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Membership Form */}
      <section className="py-16 lg:py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto">
          <div className="bg-white rounded-2xl shadow-2xl p-8 lg:p-12 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-linear-to-br from-yellow-200 to-orange-200 rounded-full opacity-10 blur-3xl" />

            {!isSubmitted ? (
              <div className="relative z-10">
                <div className="text-center mb-8">
                  <h2 className="text-3xl font-bold text-[#95111c] mb-2">
                    GRC Membership Profile
                  </h2>
                  <p className="text-gray-600">
                    Help us map our members and understand your research and
                    development priorities
                  </p>
                </div>

                {/* Step Indicator */}
                <div className="mb-8">
                  <div className="flex items-center justify-between text-sm font-medium text-gray-600 mb-2">
                    <span className={step === 1 ? "text-[#95111c]" : ""}>
                      1. Bio-Data
                    </span>
                    <span className={step === 2 ? "text-[#95111c]" : ""}>
                      2. Partnerships
                    </span>
                  </div>
                  <div className="h-2 w-full bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-linear-to-r from-[#95111c] to-[#7a0e16] transition-all duration-300"
                      style={{ width: step === 1 ? "50%" : "100%" }}
                    />
                  </div>
                </div>

                {error && (
                  <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                    <p className="text-sm text-red-800">{error}</p>
                  </div>
                )}

                {step === 1 && (
                  <div>
                    <div className="grid sm:grid-cols-2 gap-4 mb-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Email <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="john.doe@example.com"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Mobile No. (WhatsApp){" "}
                          <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="tel"
                          value={mobile}
                          onChange={(e) => setMobile(e.target.value)}
                          placeholder="+234 800 000 0000"
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Title <span className="text-red-500">*</span>
                      </label>
                      <div className="flex flex-wrap gap-3">
                        {titleOptions.map((option) => (
                          <button
                            key={option}
                            type="button"
                            onClick={() => setTitle(option)}
                            className={`px-5 py-2 rounded-lg border-2 text-sm font-medium transition-all ${
                              title === option
                                ? "border-[#95111c] bg-[#95111c] text-white"
                                : "border-gray-200 hover:border-[#95111c] bg-white"
                            }`}
                          >
                            {option}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4 mb-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          First Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          placeholder="John"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Last Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          placeholder="Doe"
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Institutional Affiliation{" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={institution}
                        onChange={(e) => setInstitution(e.target.value)}
                        placeholder="e.g. University of Ibadan"
                        className={inputClass}
                      />
                    </div>

                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Discipline/Area of Specialisation{" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={discipline}
                        onChange={(e) => setDiscipline(e.target.value)}
                        className={inputClass}
                      />
                    </div>

                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Area(s) of Research/Professional Interest{" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={researchInterests}
                        onChange={(e) => setResearchInterests(e.target.value)}
                        className={inputClass}
                      />
                    </div>

                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Most current/ongoing Research{" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={currentResearch}
                        onChange={(e) => setCurrentResearch(e.target.value)}
                        className={inputClass}
                      />
                    </div>

                    <div className="mb-6">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        ORCID ID No (Optional)
                      </label>
                      <p className="text-xs text-gray-500 mb-2">
                        Don't have one? Sign up at{" "}
                        <a
                          href="https://orcid.org/"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#95111c] underline"
                        >
                          orcid.org
                        </a>
                      </p>
                      <input
                        type="text"
                        value={orcid}
                        onChange={(e) => setOrcid(e.target.value)}
                        placeholder="0000-0000-0000-0000"
                        className={inputClass}
                      />
                    </div>

                    <div className="mb-6">
                      <label className="block text-sm font-medium text-gray-700 mb-3">
                        Preferred Membership denotation{" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <div className="grid sm:grid-cols-2 gap-3">
                        {membershipOptions.map((option) => (
                          <button
                            key={option}
                            type="button"
                            onClick={() => setMembership(option)}
                            className={`flex items-center gap-3 p-3 rounded-lg border-2 text-left transition-all ${
                              membership === option
                                ? "border-[#95111c] bg-[#95111c] text-white"
                                : "border-gray-200 hover:border-[#95111c] bg-white"
                            }`}
                          >
                            <span className="text-sm font-medium">{option}</span>
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => setMembership("Other")}
                          className={`flex items-center gap-3 p-3 rounded-lg border-2 text-left transition-all ${
                            membership === "Other"
                              ? "border-[#95111c] bg-[#95111c] text-white"
                              : "border-gray-200 hover:border-[#95111c] bg-white"
                          }`}
                        >
                          <span className="text-sm font-medium">Other</span>
                        </button>
                      </div>
                      {membership === "Other" && (
                        <input
                          type="text"
                          value={membershipOther}
                          onChange={(e) => setMembershipOther(e.target.value)}
                          placeholder="Please specify"
                          className={`${inputClass} mt-3`}
                        />
                      )}
                    </div>

                    <div className="mb-8">
                      <label className="block text-sm font-medium text-gray-700 mb-3">
                        Research/Career Development Needs{" "}
                        <span className="text-red-500">*</span>{" "}
                        <span className="text-gray-500 font-normal">
                          (select all that apply)
                        </span>
                      </label>
                      <div className="grid gap-3">
                        {developmentNeeds.map((need) => (
                          <button
                            key={need}
                            type="button"
                            onClick={() => toggleNeed(need)}
                            className={`flex items-center gap-3 p-3 rounded-lg border-2 text-left transition-all ${
                              needs.includes(need)
                                ? "border-[#95111c] bg-[#95111c] text-white"
                                : "border-gray-200 hover:border-[#95111c] bg-white"
                            }`}
                          >
                            <span className="text-sm font-medium">{need}</span>
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => setNeedsOtherChecked((prev) => !prev)}
                          className={`flex items-center gap-3 p-3 rounded-lg border-2 text-left transition-all ${
                            needsOtherChecked
                              ? "border-[#95111c] bg-[#95111c] text-white"
                              : "border-gray-200 hover:border-[#95111c] bg-white"
                          }`}
                        >
                          <span className="text-sm font-medium">Other</span>
                        </button>
                      </div>
                      {needsOtherChecked && (
                        <input
                          type="text"
                          value={needsOther}
                          onChange={(e) => setNeedsOther(e.target.value)}
                          placeholder="Please specify"
                          className={`${inputClass} mt-3`}
                        />
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={handleNext}
                      className="w-full bg-linear-to-r from-[#95111c] to-[#7a0e16] hover:from-[#7a0e16] hover:to-[#95111c] text-white font-bold py-4 rounded-lg transition-all shadow-lg hover:shadow-xl"
                    >
                      <span className="flex items-center justify-center gap-2">
                        Next
                        <ArrowRight className="w-5 h-5" />
                      </span>
                    </button>
                  </div>
                )}

                {step === 2 && (
                  <div>
                    <div className="mb-6 px-4 py-3 rounded-lg bg-[#95111c] text-white font-semibold">
                      Partnerships
                    </div>

                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        How did you hear about the GRC?{" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={heardAbout}
                        onChange={(e) => setHeardAbout(e.target.value)}
                        disabled={isSubmitting}
                        className={inputClass}
                      />
                    </div>

                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Possible Area(s) of Collaboration with the GRC
                      </label>
                      <input
                        type="text"
                        value={collaboration}
                        onChange={(e) => setCollaboration(e.target.value)}
                        disabled={isSubmitting}
                        className={inputClass}
                      />
                    </div>

                    <div className="mb-8">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        What outreach programs for African graduate students
                        and/or researchers at your school/institution/country do
                        you want us to attend?{" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={outreach}
                        onChange={(e) => setOutreach(e.target.value)}
                        disabled={isSubmitting}
                        className={inputClass}
                      />
                    </div>

                    <div className="flex flex-col-reverse sm:flex-row gap-3">
                      <button
                        type="button"
                        onClick={handleBack}
                        disabled={isSubmitting}
                        className="sm:w-1/3 border-2 border-[#95111c] text-[#95111c] hover:bg-gray-50 font-bold py-4 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <span className="flex items-center justify-center gap-2">
                          <ArrowLeft className="w-5 h-5" />
                          Back
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={isSubmitting}
                        className="flex-1 bg-linear-to-r from-[#95111c] to-[#7a0e16] hover:from-[#7a0e16] hover:to-[#95111c] text-white font-bold py-4 rounded-lg transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isSubmitting ? (
                          <span className="flex items-center justify-center gap-2">
                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            Submitting...
                          </span>
                        ) : (
                          <span className="flex items-center justify-center gap-2">
                            Submit &amp; Join GRC
                            <ArrowRight className="w-5 h-5" />
                          </span>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                <p className="text-xs text-gray-500 text-center mt-6">
                  Your contact and information will only be used for purposes
                  related to the Graduate Research Clinic. Questions? Email{" "}
                  <a
                    href="mailto:graduateresearchclinic@gmail.com"
                    className="text-[#95111c] underline"
                  >
                    graduateresearchclinic@gmail.com
                  </a>
                  .
                </p>
              </div>
            ) : (
              <div className="text-center py-12 relative z-10">
                <button
                  onClick={handleCloseSuccess}
                  className="absolute top-0 right-0 p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-all"
                  aria-label="Close success message"
                >
                  <X className="w-6 h-6" />
                </button>

                <div className="inline-flex items-center justify-center w-20 h-20 bg-green-100 rounded-full mb-6">
                  <CheckCircle2 className="w-12 h-12 text-green-600" />
                </div>

                <h3 className="text-3xl font-bold text-[#95111c] mb-4">
                  Welcome to the GRC!
                </h3>
                <p className="text-lg text-gray-600 mb-2">
                  Thank you for joining, {firstName}!
                </p>
                <p className="text-gray-600 mb-8">
                  One last step: join our WhatsApp group to connect with other
                  members.
                </p>

                <a
                  href={WHATSAPP_GROUP_LINK}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white font-bold px-8 py-4 rounded-lg transition-all shadow-lg hover:shadow-xl"
                >
                  <MessageCircle className="w-5 h-5" />
                  Join the WhatsApp Group
                </a>

                <div className="mt-8">
                  <Sparkles className="w-12 h-12 text-yellow-500 mx-auto animate-pulse" />
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default JoinGRC;