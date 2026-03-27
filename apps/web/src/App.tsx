import { Routes, Route, Navigate } from "react-router-dom";
import { AppShell } from "./components/layout/AppShell";
import { Landing } from "./pages/Landing";
import { JobList } from "./pages/employer/JobList";
import { JobNew } from "./pages/employer/JobNew";
import { JobDetail } from "./pages/employer/JobDetail";
import { Pipeline } from "./pages/employer/Pipeline";
import { CandidateReview } from "./pages/employer/CandidateReview";
import { ApplyFlow } from "./pages/apply/ApplyFlow";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/apply/:jobId" element={<ApplyFlow />} />
      <Route path="/app" element={<AppShell />}>
        <Route index element={<Navigate to="jobs" replace />} />
        <Route path="jobs" element={<JobList />} />
        <Route path="jobs/new" element={<JobNew />} />
        <Route path="jobs/:id" element={<JobDetail />} />
        <Route path="pipeline" element={<Pipeline />} />
        <Route path="candidates/:id" element={<CandidateReview />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
