export default function NFTGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="rounded-2xl dark:rounded-none border border-border overflow-hidden">
          <div className="aspect-square bg-accent-soft dark:bg-accent/[0.03] animate-pulse" />
          <div className="p-3 space-y-2">
            <div className="h-4 bg-accent-soft dark:bg-accent/[0.05] rounded animate-pulse w-3/4" />
            <div className="h-3 bg-accent-soft dark:bg-accent/[0.05] rounded animate-pulse w-1/2" />
            <div className="flex gap-1">
              <div className="h-4 w-12 bg-accent-soft dark:bg-accent/[0.03] rounded-full dark:rounded-none animate-pulse" />
              <div className="h-4 w-10 bg-accent-soft dark:bg-accent/[0.03] rounded-full dark:rounded-none animate-pulse" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
