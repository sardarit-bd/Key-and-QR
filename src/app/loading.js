import MyInspireTagLoader from "@/components/loading/MyInspireTagLoader";

export default function Loading() {
  return (
    <div className="fixed inset-0 z-50 bg-[#0B0B0B] select-none">
      <MyInspireTagLoader fullScreen={true} />
    </div>
  );
}
