import { createExamAction } from "@/actions/exams";
import { CreateExamForm } from "@/components/create-exam-form";
import { requireUser } from "@/lib/auth";

export default async function NewExamPage() {
  await requireUser();

  return (
    <main className="mx-auto max-w-3xl space-y-6">
      <section>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Create exam workspace</h1>
        <p className="mt-2 text-slate-600">Define the goal first, then upload your actual lecture materials and generate practice from them.</p>
      </section>
      <CreateExamForm action={createExamAction} />
    </main>
  );
}
