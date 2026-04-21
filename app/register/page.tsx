import { RegisterForm } from "@/components/RegisterForm";
import { isGoogleOAuthConfigured } from "@/lib/auth";

export default function RegisterPage() {
  return (
    <main
      className="flex min-h-[100dvh] items-center justify-center bg-page px-4 py-8 sm:px-6"
      style={{
        paddingTop: "max(1.5rem, env(safe-area-inset-top))",
        paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))"
      }}
    >
      <RegisterForm showGoogle={isGoogleOAuthConfigured()} />
    </main>
  );
}
