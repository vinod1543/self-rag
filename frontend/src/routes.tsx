import { createBrowserRouter, Navigate } from "react-router-dom";

import App from "./App";
import LandingPage from "./pages/LandingPage";
import DashboardPage from "./pages/DashboardPage";
import { RequireAuth } from "./lib/auth/RequireAuth";
import { BinListPage } from "./pages/BinListPage";
import { BinDetailPage } from "./pages/BinDetailPage";
import { ChatPage } from "./pages/ChatPage";
import { HistoryPage } from "./pages/HistoryPage";
import { SettingsPage } from "./pages/SettingsPage";
import { SharedSessionPage } from "./pages/SharedSessionPage";
import { SignInPage } from "./pages/SignInPage";
import { SignUpPage } from "./pages/SignUpPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <LandingPage />
  },
  {
    path: "/sign-in/*",
    element: <SignInPage />,
  },
  {
    path: "/sign-up/*",
    element: <SignUpPage />,
  },
  {
    path: "/shared/:token",
    element: <SharedSessionPage />,
  },
  {
    path: "/app",
    element: (
      <RequireAuth>
        <App />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      { path: "bins", element: <BinListPage /> },
      { path: "bins/:binId", element: <BinDetailPage /> },
      { path: "chat", element: <ChatPage /> },
      { path: "chat/:sessionId", element: <ChatPage /> },
      { path: "history", element: <HistoryPage /> },
      { path: "history/:sessionId", element: <HistoryPage /> },
      { path: "settings", element: <SettingsPage /> },
    ],
  },
]);
