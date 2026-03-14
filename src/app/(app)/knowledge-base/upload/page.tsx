import { SourceUploadForm } from "@/components/app/source-upload-form";

export default function UploadSourcePage() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-4xl font-semibold text-slate-950">Upload source</h1>
        <p className="mt-2 text-slate-600">Create a new support source and send it into the processing pipeline.</p>
      </div>
      <SourceUploadForm />
    </div>
  );
}
