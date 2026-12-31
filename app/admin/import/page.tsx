import { Panel } from "@/components/admin/ui";
import { ImportForm } from "./ImportForm";

export default function ImportPage() {
  return (
    <div className="grid gap-4">
      <Panel title="Export">
        <p className="mb-2 text-[13px] text-foam/85">
          Download every prompt (with answers and near-misses) and every study question as one JSON file. It&apos;s also
          the format the importer reads, so it doubles as a backup.
        </p>
        <a
          href="/api/admin/export"
          className="inline-block border border-lumen/70 bg-lumen/10 px-3 py-1.5 text-[12.5px] font-medium text-lumen hover:bg-lumen/20"
        >
          Download export (.json)
        </a>
      </Panel>
      <Panel title="Import">
        <p className="mb-3 border-l-2 border-lumen/60 pl-3 text-[12.5px] text-foam/85">
          Questions from PDFs: put the PDFs in <code>imports/pdfs/</code> and ask Claude Code to make questions from them
          (the <code>pdf-questions</code> skill). Then upload the file it writes in <code>imports/out/</code> here.
        </p>
        <ImportForm />
      </Panel>
    </div>
  );
}
