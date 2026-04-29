"use server";

import { redirect } from "next/navigation";
import {
  signInUser,
  signOutUser,
  registerUser,
  getCurrentAuthUser,
} from "@/lib/supabase-auth";
import { signInSchema, signUpSchema } from "@/lib/validators";

export type AuthFormState = {
  error?: string;
};

/**
 * Sign in an existing user using Supabase Auth.
 */
export async function signInAction(
  _prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  try {
    const parsed = signInSchema.safeParse({
      email: formData.get("email"),
      password: formData.get("password"),
    });

    if (!parsed.success) {
      return { error: "Enter a valid email and password." };
    }

    await signInUser(parsed.data.email.toLowerCase(), parsed.data.password);
    redirect("/dashboard");
  } catch (error) {
    const message = error instanceof Error ? error.message : "Sign in failed";
    return { error: message };
  }
}

/**
 * Register a new user using Supabase Auth.
 */
export async function signUpAction(
  _prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  try {
    const parsed = signUpSchema.safeParse({
      name: formData.get("name"),
      email: formData.get("email"),
      password: formData.get("password"),
    });

    if (!parsed.success) {
      return {
        error: "Use a valid name, email, and password with at least 8 characters.",
      };
    }

    const email = parsed.data.email.toLowerCase();
    await registerUser(email, parsed.data.password, parsed.data.name);
    redirect("/dashboard");
  } catch (error) {
    const message = error instanceof Error ? error.message : "Sign up failed";
    return { error: message };
  }
}

/**
 * Sign out the current user.
 */
export async function signOutAction() {
  try {
    await signOutUser();
    redirect("/");
  } catch (error) {
    const message = error instanceof Error ? error.message : "Sign out failed";
    console.error("Sign out error:", message);
    redirect("/");
  }
}

/**
 * Redirect to dashboard if user is already signed in.
 */
export async function redirectIfSignedIn() {
  try {
    const user = await getCurrentAuthUser();
    if (user) {
      redirect("/dashboard");
    }
  } catch (error) {
    // No user signed in, continue normally
  }
}
