import {
  AboutVceezySection,
  CollectionV1Section,
  CollectionV2Section,
  HistorySection,
  LostTapesSection,
  LiftoffSection,
  AboutVcenteSection,
  TeamSection,
  CollaboratorsSection,
} from "./DesktopSections";

// ---------------------------------------------------------------------------
// Folder contents shown inside the Finder window when a folder is opened
// ---------------------------------------------------------------------------

export const FOLDER_TITLES: Record<string, string> = {
  "about-vceezy": "What is VCEEZY",
  history: "History",
  "collection-v1": "V1 Collection",
  "collection-v2": "V2 Collection",
  liftoff: "The Liftoff",
  "lost-tapes": "Lost Tapes",
  about: "VCENTE!",
  team: "Team",
};

export const FOLDER_CONTENT: Record<string, React.ReactNode> = {
  "about-vceezy": <AboutVceezySection />,
  history: <HistorySection />,
  "collection-v1": <CollectionV1Section />,
  "collection-v2": <CollectionV2Section />,
  liftoff: <LiftoffSection />,
  "lost-tapes": <LostTapesSection />,
  about: <AboutVcenteSection />,
  team: (
    <div className="space-y-12">
      <TeamSection />
      <CollaboratorsSection />
    </div>
  ),
};

// Remaps the site's design tokens for the dark Finder content area
export const FOLDER_CONTENT_THEME = {
  "--color-text-primary": "rgba(255,255,255,0.9)",
  "--color-text-secondary": "rgba(255,255,255,0.55)",
  "--color-text-muted": "rgba(255,255,255,0.3)",
  "--color-border": "rgba(255,255,255,0.08)",
  "--color-surface": "rgba(255,255,255,0.05)",
  "--color-accent": "rgba(255,255,255,0.9)",
  "--color-accent-soft": "rgba(255,255,255,0.06)",
  "--color-accent-contrast": "#1A1A1A",
  "--shadow-card": "0 1px 3px rgba(0,0,0,0.2)",
  "--shadow-hover": "0 4px 16px rgba(0,0,0,0.3)",
  color: "rgba(255,255,255,0.9)",
} as React.CSSProperties;
