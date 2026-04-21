import { LoginForm } from "@/components/LoginForm";
import { isGoogleOAuthConfigured } from "@/lib/auth";

/**
 * Keep this route as a Server Component shell + client LoginForm so global CSS
 * from the root layout always participates in the initial RSC payload (avoids
 * the “unstyled Times New Roman” flash when the page was 100% client-only).
 */
export default function LoginPage({
  searchParams
}: {
  searchParams: { registered?: string; login?: string };
}) {
  return (
    <main
      className="flex min-h-[100dvh] items-center justify-center bg-page px-4 py-8 sm:px-6"
      style={{
        paddingTop: "max(1.5rem, env(safe-area-inset-top))",
        paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))"
      }}
    >
      <LoginForm
        showGoogle={isGoogleOAuthConfigured()}
        registeredHint={searchParams?.registered === "1"}
        initialLoginId={typeof searchParams?.login === "string" ? searchParams.login : ""}
      />
    </main>
  );
}
