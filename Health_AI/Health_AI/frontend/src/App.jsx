import { Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Layout from './components/Layout';
import Landing from './pages/Landing';
import Auth from './pages/Auth';
import SymptomChat from './pages/SymptomChat';
import Results from './pages/Results';
import HospitalFinder from './pages/HospitalFinder';
import DietPlan from './pages/DietPlan';
import Dashboard from './pages/Dashboard';

export default function App() {
  return (
    <AuthProvider>
      <Layout>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/chat" element={<SymptomChat />} />
          <Route path="/results" element={<Results />} />
          <Route path="/hospitals" element={<HospitalFinder />} />
          <Route path="/diet" element={<DietPlan />} />
          <Route path="/dashboard" element={<Dashboard />} />
        </Routes>
      </Layout>
    </AuthProvider>
  );
}
