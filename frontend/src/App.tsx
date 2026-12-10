import { Link, Route, Switch, useLocation } from "wouter";
import Home from "./pages/Home";
import ToolBox from "./pages/tool-box";
import Hub from "./pages/hub";
import Voices from "./pages/voice";
import LearningHub from "./pages/learning-hub";
import PartnerPortal from "./pages/partner-portal";
import FindSupport from "./pages/find-support";
import AboutPage from "./pages/about";
import Newsletter from "./components/ui/newsletter";
import ScrollToTop from "./components/ScrollToTop";
import DonationCallback from "./pages/DonationCallback";
import JoinGRC from "./components/ui/joinGRC";
import Membership from "./components/ui/membership";
import Careers from "./pages/careers";
import { initGA, trackPageView } from "./utils/analytics";
import { useEffect } from "react";

function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 font-montserrat">
      <h1 className="text-3xl font-bold text-[#95111c]">Page not found</h1>
      <p className="text-gray-600">That page doesn't exist or has moved.</p>
      <Link href="/" className="text-[#95111c] underline">
        Back to home
      </Link>
    </div>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/home" component={Home} />
      <Route path="/about" component={AboutPage} />
      <Route path="/newsletter" component={Newsletter} />
      <Route path="/knowledge-hub" component={Hub} />
      <Route path="/toolbox" component={ToolBox} />
      <Route path="/find-support" component={FindSupport} />
      <Route path="/voices" component={Voices} />
      <Route path="/learning-hub" component={LearningHub} />
      <Route path="/partner-portal" component={PartnerPortal} />
      <Route path="/donation/callback" component={DonationCallback} />
      <Route path="/careers" component={Careers} />
      <Route path="/join-grc" component={JoinGRC} />
      <Route path="/membership" component={Membership} />
      {/* Catch-all: keep this last so unknown URLs never render a blank page */}
      <Route component={NotFound} />
    </Switch>
  );
}

export default function App() {
  const [location] = useLocation();

  // Initialize GA on app mount
  useEffect(() => {
    initGA();
  }, []);

  // Track page views on route change
  useEffect(() => {
    trackPageView(location);
  }, [location]);

  return (
    <>
      <ScrollToTop />
      <Router />
    </>
  );
}