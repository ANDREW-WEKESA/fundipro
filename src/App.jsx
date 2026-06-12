import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import RequestAccount from './pages/RequestAccount';
import FundiDashboard from './pages/Fundi/Dashboard';
import AdminDashboard from './pages/Admin/Dashboard';
import Storefront from './pages/Storefront';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/request-account" element={<RequestAccount />} />
        <Route path="/dashboard" element={<FundiDashboard />} />
        <Route path="/fundi/dashboard" element={<FundiDashboard />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/store/:slug" element={<Storefront />} />
        <Route path="/" element={<Navigate to="/login" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
