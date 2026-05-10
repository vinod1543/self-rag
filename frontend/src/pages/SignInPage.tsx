import { SignIn, useAuth } from "@clerk/react";
import { Navigate, useLocation } from "react-router-dom";

const bypassAuth = import.meta.env.VITE_BYPASS_AUTH === "true";

export function SignInPage() {
  if (bypassAuth) {
    return (
      <section className="auth-page">
        <div className="page-card">
          <h2>Sign in</h2>
          <p>Authentication is bypassed in local screenshot mode.</p>
        </div>
      </section>
    );
  }

  const { isLoaded, isSignedIn } = useAuth();
  const location = useLocation();
  const redirectTo = (location.state as { redirectTo?: string } | null)?.redirectTo ?? "/app";

  if (isLoaded && isSignedIn) {
    return <Navigate to={redirectTo} replace />;
  }

  return (
    <section className="flex min-h-screen items-center justify-center bg-brand-cream/50 p-4">
      <SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" forceRedirectUrl={redirectTo} />
    </section>
  );
}
