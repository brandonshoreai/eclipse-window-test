export default function Summary({ address, totalWindows, views }: { address: string; totalWindows: number; views: number }) {
  return (
    <div className="bg-white rounded-card shadow-md border border-gray-100 p-6 mt-10 text-center">
      <p className="text-sm text-gray-400 uppercase tracking-wide mb-1">Results for</p>
      <p className="font-semibold text-lg mb-4">{address}</p>
      <div className="flex justify-center gap-10">
        <div>
          <p className="text-4xl font-bold text-accent">{totalWindows}</p>
          <p className="text-sm text-gray-500 mt-1">Total Windows</p>
        </div>
        <div>
          <p className="text-4xl font-bold">{views}</p>
          <p className="text-sm text-gray-500 mt-1">Views Analyzed</p>
        </div>
      </div>
    </div>
  );
}
