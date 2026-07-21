import { Routes, Route, useLocation } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.jsx";
import { ToastProvider } from "./context/ToastContext.jsx";
import Header from "./components/Header.jsx";
import Chatbot from "./components/Chatbot.jsx";
import { RequireAuth, RequireAdmin } from "./components/RouteGuards.jsx";

import Catalog from "./pages/Catalog.jsx";
import BookDetail from "./pages/BookDetail.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import MyLoans from "./pages/MyLoans.jsx";
import Reservations from "./pages/Reservations.jsx";
import Recommendations from "./pages/Recommendations.jsx";
import Admin from "./pages/Admin.jsx";

export default function App() {
  const location = useLocation();
  return (
    <AuthProvider>
      <ToastProvider>
        <Header />
        <main className="container" style={{ maxWidth: 1100, margin: "0 auto", padding: "24px 20px 60px" }}>
          <div key={location.pathname} className="page-turn-enter">
            <Routes location={location}>
            <Route path="/" element={<Catalog />} />
            <Route path="/livres/:id" element={<BookDetail />} />
            <Route path="/login" element={<Login />} />
            <Route path="/inscription" element={<Register />} />
            <Route
              path="/mes-emprunts"
              element={
                <RequireAuth>
                  <MyLoans />
                </RequireAuth>
              }
            />
            <Route
              path="/reservations"
              element={
                <RequireAuth>
                  <Reservations />
                </RequireAuth>
              }
            />
            <Route
              path="/recommandations"
              element={
                <RequireAuth>
                  <Recommendations />
                </RequireAuth>
              }
            />
            <Route
              path="/admin"
              element={
                <RequireAdmin>
                  <Admin />
                </RequireAdmin>
              }
            />
            <Route path="*" element={<p>Page introuvable.</p>} />
            </Routes>
          </div>
        </main>
        <Chatbot />
      </ToastProvider>
    </AuthProvider>
  );
}
