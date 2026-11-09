import type { Metadata } from "next";
import Link from "next/link";
import { createProject } from "@/app/crm/actions/portfolio";
import { ProjectForm } from "@/components/crm/ProjectForm";
import { PageTitle } from "@/components/crm/ui";
import { requireUser } from "@/lib/server/auth/dal";

export const metadata: Metadata = { title: "New project" };

export default async function NewProjectPage() {
  await requireUser("portfolio:write");
  return (
    <div className="max-w-4xl space-y-6">
      <nav aria-label="Breadcrumb" className="text-sm text-cream-100/60">
        <Link href="/crm/portfolio" className="hover:text-white">
          Portfolio
        </Link>{" "}
        / New
      </nav>
      <PageTitle title="New project" description="New projects start as drafts. An admin publishes them once the details and media are approved." />
      <ProjectForm action={createProject} />
    </div>
  );
}
