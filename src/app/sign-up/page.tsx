import { redirect } from "next/navigation";

import { signUpAction } from "@/actions/auth";
import { AuthForm } from "@/components/auth-form";
import { getCurrentUser } from "@/lib/auth";

export default async function SignUpPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return (
    <main className="mx-auto max-w-md space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Create your account</h1>
        <p className="mt-2 text-sm text-slate-600">Start with one exam and upload your real lecture material.</p>
      </div>
      <AuthForm mode="sign-up" action={signUpAction} />
    </main>
  );
}
