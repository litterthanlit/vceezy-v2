"use client";

import TrackList from "@/components/player/TrackList";
import NowPlaying from "@/components/player/NowPlaying";
import MetadataPanel from "@/components/player/MetadataPanel";

export default function PlayerPage() {
  return (
    <div className="flex min-h-dvh pt-16 dark:pt-12 px-6 sm:px-8 dark:px-0">
      <aside className="hidden lg:block w-[260px] dark:w-[240px] border-r border-border overflow-y-auto">
        <TrackList />
      </aside>
      <main className="flex-1 flex flex-col">
        <div className="lg:hidden border-b border-border overflow-x-auto">
          <TrackList layout="horizontal" />
        </div>
        <NowPlaying />
      </main>
      <aside className="hidden lg:block w-[240px] dark:w-[220px] border-l border-border overflow-y-auto">
        <MetadataPanel />
      </aside>
    </div>
  );
}
