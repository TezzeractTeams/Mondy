import Spinner from "@/components/admin/Spinner";

export default function Loading() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center text-sm font-bold text-mondy-ink/60">
      <Spinner size={28} label="Loading…" />
    </div>
  );
}
