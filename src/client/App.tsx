import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HashRouter, Routes, Route } from "react-router-dom";
import { AudioProvider } from "./contexts/AudioContext";
import { UserProvider } from "./contexts/UserContext";
import Home from "./pages/Home";
import Play from "./pages/Play";
import Victory from "./pages/Victory";
import Workshop from "./pages/Workshop";
import Leaderboard from "./pages/Leaderboard";
import Profile from "./pages/Profile";
import ShootingAnimation2D from "./pages/ShootingAnimation2D";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <UserProvider>
      <AudioProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <HashRouter>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/play" element={<Play />} />
              <Route path="/victory" element={<Victory />} />
              <Route path="/workshop" element={<Workshop />} />
              <Route path="/leaderboard" element={<Leaderboard />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/shooting-animation" element={<ShootingAnimation2D />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </HashRouter>
        </TooltipProvider>
      </AudioProvider>
    </UserProvider>
  </QueryClientProvider>
);

export default App;
