import { useState } from "react";
import { AuthGate } from "./components/AuthGate";
import { AdminDashboard } from "./components/AdminDashboard";
import { getAuthToken } from "./lib/adminApi";

export function App() {
  const [authenticated, setAuthenticated] = useState<boolean>(() =>
    Boolean(getAuthToken())
  );

  if (!authenticated) {
    return <AuthGate onAuthenticated={() => setAuthenticated(true)} />;
  }

  return <AdminDashboard onLogout={() => setAuthenticated(false)} />;
}

export default App;