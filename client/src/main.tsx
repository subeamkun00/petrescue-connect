import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import "./index.css";
import { initTheme } from "./store/ui";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import HomePage from "./pages/HomePage";
import PetsPage from "./pages/PetsPage";
import PetDetailPage from "./pages/PetDetailPage";
import LoginPage from "./pages/LoginPage";
import MyApplicationsPage from "./pages/MyApplicationsPage";
import FavoritesPage from "./pages/FavoritesPage";
import ShelterPetsPage from "./pages/ShelterPetsPage";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import AdminPetsPage from "./pages/AdminPetsPage";
import AdminUsersPage from "./pages/AdminUsersPage";
import ProfilePage from "./pages/ProfilePage";
import ApplicantProfilePage from "./pages/ApplicantProfilePage";

initTheme();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Navbar />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/pets" element={<PetsPage />} />
          <Route path="/pets/:id" element={<PetDetailPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/my-applications" element={<ProtectedRoute roles={["ADOPTER"]}><MyApplicationsPage /></ProtectedRoute>} />
          <Route path="/favorites" element={<ProtectedRoute roles={["ADOPTER"]}><FavoritesPage /></ProtectedRoute>} />
          <Route path="/shelter" element={<ProtectedRoute roles={["SHELTER"]}><ShelterPetsPage /></ProtectedRoute>} />
          <Route path="/shelter/applicants/:id" element={<ProtectedRoute roles={["SHELTER"]}><ApplicantProfilePage /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute roles={["ADMIN"]}><AdminDashboardPage /></ProtectedRoute>} />
          <Route path="/admin/pets" element={<ProtectedRoute roles={["ADMIN"]}><AdminPetsPage /></ProtectedRoute>} />
          <Route path="/admin/users" element={<ProtectedRoute roles={["ADMIN"]}><AdminUsersPage /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute roles={["ADMIN", "SHELTER", "ADOPTER"]}><ProfilePage /></ProtectedRoute>} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>
);