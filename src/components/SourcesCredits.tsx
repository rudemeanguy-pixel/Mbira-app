import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useGrokTheme } from "../lib/canvasShim";
import { DisclosureTriangle } from "./DisclosureTriangle";
import {
  ABOUT_COPY,
  ABOUT_OPEN_EVENT,
  ACKNOWLEDGMENTS,
  FOOTER_LINKS,
  NGOMA_STUDY_LEADS,
  SONG_PROVENANCE,
  SOUND_SOURCES,
  SOURCE_URLS,
  TUNING_PROVENANCE,
  requestOpenAboutSources,
  songProvenanceById,
  type SourceLink,
} from "../data/sources";

const linkStyle = (color: string): CSSProperties => ({
  color,
  textDecoration: "underline",
  textUnderlineOffset: 2,
});

function ExtLink({ href, children, color }: { href: string; children: ReactNode; color: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" style={linkStyle(color)}>
      {children}
    </a>
  );
}

function LinkRow({ links, color }: { links: readonly SourceLink[]; color: string }) {
  if (links.length === 0) return null;
  return (
    <span>
      {links.map((link, index) => (
        <span key={link.href + link.label}>
          {index > 0 ? " · " : null}
          <ExtLink href={link.href} color={color}>
            {link.label}
          </ExtLink>
        </span>
      ))}
    </span>
  );
}

function ProvenanceTables() {
  const theme = useGrokTheme();
  const heading: CSSProperties = {
    margin: "14px 0 8px",
    fontSize: 13,
    fontWeight: 800,
    color: theme.text.primary,
  };
  const card: CSSProperties = {
    border: `1px solid ${theme.border.subtle}`,
    borderRadius: 8,
    padding: "8px 10px",
    background: theme.bg.elevated,
    marginBottom: 8,
    overflowWrap: "anywhere",
  };
  const muted: CSSProperties = { color: theme.text.secondary, fontSize: 12, lineHeight: 1.45 };
  const songGroups = [
    "Exact key-by-key transcriptions",
    "Audio-analyzed recording",
    "Algorithmic chord-progression patterns",
  ];

  return (
    <div data-testid="sources-tables" style={{ maxWidth: "100%", overflowX: "hidden" }}>
      <h3 style={heading}>Acknowledgments & links</h3>
      {ACKNOWLEDGMENTS.map((item) => (
        <article key={item.id} style={card}>
          <strong style={{ fontSize: 13 }}>{item.name}</strong>
          <div style={muted}>{item.role}</div>
          <div style={{ ...muted, marginTop: 4 }}>{item.note}</div>
          {item.links.length > 0 ? (
            <div style={{ ...muted, marginTop: 4 }}>
              <LinkRow links={item.links} color={theme.text.primary} />
            </div>
          ) : null}
        </article>
      ))}

      <h3 style={heading}>Song cycles</h3>
      {songGroups.map((category) => (
        <section key={category}>
          <div style={{ ...muted, fontWeight: 700, margin: "8px 0 6px" }}>{category}</div>
          {SONG_PROVENANCE.filter((song) => song.category === category).map((song) => (
            <article key={song.id} style={card}>
              <strong style={{ fontSize: 13 }}>
                {song.label} <span style={{ fontWeight: 600, color: theme.text.secondary }}>({song.id})</span>
              </strong>
              <div style={muted}>{song.summary}</div>
              {song.links.length > 0 ? (
                <div style={{ ...muted, marginTop: 4 }}>
                  <LinkRow links={song.links} color={theme.text.primary} />
                </div>
              ) : null}
            </article>
          ))}
        </section>
      ))}

      <h3 style={heading}>Tunings</h3>
      {TUNING_PROVENANCE.map((tuning) => (
        <article key={tuning.id} style={card}>
          <strong style={{ fontSize: 13 }}>
            {tuning.label} <span style={{ fontWeight: 600, color: theme.text.secondary }}>({tuning.id})</span>
          </strong>
          <div style={muted}>Cents: [{tuning.cents.join(", ")}]</div>
          {tuning.descriptiveNote ? <div style={muted}>{tuning.descriptiveNote}</div> : null}
          <div style={muted}>
            {tuning.citationStatus === "pending" ? "Citation pending: " : "Citation: "}
            {tuning.citation}
          </div>
          {tuning.links.length > 0 ? (
            <div style={{ ...muted, marginTop: 4 }}>
              <LinkRow links={tuning.links} color={theme.text.primary} />
            </div>
          ) : null}
        </article>
      ))}

      <h3 style={heading}>Sound sources</h3>
      {SOUND_SOURCES.map((source) => (
        <article key={source.id} style={card}>
          <strong style={{ fontSize: 13 }}>{source.name}</strong>
          <div style={muted}>{source.summary}</div>
          {source.links.length > 0 ? (
            <div style={{ ...muted, marginTop: 4 }}>
              <LinkRow links={source.links} color={theme.text.primary} />
            </div>
          ) : null}
        </article>
      ))}

      <h3 style={heading}>Ngoma context & study lead</h3>
      {NGOMA_STUDY_LEADS.map((item) => (
        <article key={item.id} style={card}>
          <strong style={{ fontSize: 13 }}>{item.name}</strong>
          <div style={muted}>{item.role}</div>
          <div style={{ ...muted, marginTop: 4 }}>{item.note}</div>
          {item.links.length > 0 ? (
            <div style={{ ...muted, marginTop: 4 }}>
              <LinkRow links={item.links} color={theme.text.primary} />
            </div>
          ) : null}
        </article>
      ))}
    </div>
  );
}

export function SongStudySourceLinks({ songId }: { songId: string }) {
  const theme = useGrokTheme();
  const song = songProvenanceById(songId);
  if (!song) return null;

  return (
    <div
      data-testid="study-source-links"
      data-song-source={song.id}
      style={{
        fontSize: 12,
        color: theme.text.secondary,
        margin: "0 0 8px 2px",
        lineHeight: 1.45,
        overflowWrap: "anywhere",
      }}
    >
      {song.kind === "algorithmic" ? (
        <>
          Algorithmic pattern using Andy Fowler&apos;s 7-chord progression framework; masters list catalogued from{" "}
          <ExtLink href={SOURCE_URLS.mbiraOnline} color={theme.text.primary}>
            mbira.online
          </ExtLink>
          .
        </>
      ) : (
        <>
          {song.summary}{" "}
          <LinkRow links={song.links} color={theme.text.primary} />
        </>
      )}
    </div>
  );
}

export function AboutSourcesButton({ compact = false }: { compact?: boolean }) {
  const theme = useGrokTheme();
  return (
    <button
      type="button"
      data-testid="about-open"
      onClick={() => requestOpenAboutSources()}
      style={{
        borderRadius: 999,
        border: `1px solid ${theme.border.strong}`,
        background: theme.bg.subtle,
        color: theme.text.primary,
        padding: compact ? "4px 10px" : "6px 12px",
        fontSize: compact ? 12 : 12.5,
        fontWeight: 700,
        cursor: "pointer",
      }}
    >
      About
    </button>
  );
}

function AboutSourcesDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const theme = useGrokTheme();
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      data-testid="about-backdrop"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 80,
        background: "rgba(26, 18, 12, 0.55)",
        display: "flex",
        alignItems: "stretch",
        justifyContent: "center",
        padding: "max(10px, env(safe-area-inset-top)) 10px max(10px, env(safe-area-inset-bottom))",
        boxSizing: "border-box",
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-testid="about-sources-dialog"
        onClick={(event) => event.stopPropagation()}
        style={{
          width: "min(760px, 100%)",
          maxWidth: "100%",
          maxHeight: "100%",
          overflow: "auto",
          background: theme.bg.base,
          color: theme.text.primary,
          border: `1px solid ${theme.border.strong}`,
          borderRadius: 14,
          padding: "14px 14px 18px",
          boxSizing: "border-box",
        }}
      >
        <div style={{ display: "flex", alignItems: "flex-start", gap: 10, marginBottom: 10 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2 id={titleId} style={{ margin: 0, fontSize: 20, lineHeight: 1.2 }}>
              {ABOUT_COPY.title}
            </h2>
            <div style={{ color: theme.text.secondary, fontSize: 13, fontStyle: "italic" }}>{ABOUT_COPY.subtitle}</div>
            <div style={{ marginTop: 4, fontSize: 13, fontWeight: 700 }}>About & Sources</div>
          </div>
          <button
            ref={closeRef}
            type="button"
            data-testid="about-close"
            aria-label="Close About and Sources"
            onClick={onClose}
            style={{
              border: `1px solid ${theme.border.strong}`,
              background: theme.bg.elevated,
              color: theme.text.primary,
              borderRadius: 8,
              width: 36,
              height: 36,
              fontSize: 22,
              lineHeight: 1,
              cursor: "pointer",
              flex: "0 0 auto",
            }}
          >
            ×
          </button>
        </div>
        <p
          data-testid="about-dedication"
          style={{
            margin: "0 0 12px",
            padding: "10px 12px",
            borderLeft: "3px solid #D97706",
            background: theme.bg.subtle,
            borderRadius: 8,
            fontSize: 13.5,
            lineHeight: 1.5,
            fontStyle: "italic",
            color: theme.text.primary,
          }}
        >
          Special thanks to the ancestors who made this music (vadzimu), the people of Zimbabwe, and Zimbabwean mbira musicians and lineage holders; to Mbira dzeNharira, founded and led by Tendayi “Samaita” Gahamadze, and Nyamasvisva (Nyamasvisva MaAfrica; The Herald prints Tichaona “Nyamasvisva” MaAfrica); to Zimbabwean teachers, scholars, and oral archives; and to Andy Fowler and Mbira Magic (
          <ExtLink href={SOURCE_URLS.mbiraOnline} color={theme.text.primary}>
            mbira.online
          </ExtLink>
          ) and Stefan Franke / Sympathetic Resonances (
          <ExtLink href={SOURCE_URLS.sympatheticResonances} color={theme.text.primary}>
            sympathetic-resonances.org
          </ExtLink>
          ) for compiling source material and for the inspiration of a digital mbira.
        </p>
        {ABOUT_COPY.paragraphs.map((paragraph) => (
          <p key={paragraph} style={{ margin: "0 0 10px", fontSize: 13.5, lineHeight: 1.5, color: theme.text.primary }}>
            {paragraph}
          </p>
        ))}
        <p style={{ margin: "0 0 12px", fontSize: 13.5, lineHeight: 1.5 }}>
          Open an issue at{" "}
          <ExtLink href={SOURCE_URLS.githubIssues} color={theme.text.primary}>
            github.com/rudemeanguy-pixel/Mbira-app/issues
          </ExtLink>
          .
        </p>
        <ProvenanceTables />
      </div>
    </div>
  );
}

export function SourcesCredits() {
  const theme = useGrokTheme();
  const [aboutOpen, setAboutOpen] = useState(false);

  useEffect(() => {
    const open = () => setAboutOpen(true);
    window.addEventListener(ABOUT_OPEN_EVENT, open);
    return () => window.removeEventListener(ABOUT_OPEN_EVENT, open);
  }, []);

  return (
    <footer
      data-testid="sources-footer"
      style={{
        marginTop: 16,
        paddingTop: 10,
        borderTop: `1px solid ${theme.border.subtle}`,
        maxWidth: "100%",
        overflowX: "hidden",
      }}
    >
      <p
        data-testid="sources-footer-line"
        style={{
          margin: "0 0 8px",
          fontSize: 12,
          lineHeight: 1.5,
          color: theme.text.secondary,
          overflowWrap: "anywhere",
        }}
      >
        Credits:{" "}
        {FOOTER_LINKS.map((link, index) => (
          <span key={link.href}>
            {index > 0 ? " · " : null}
            <ExtLink href={link.href} color={theme.text.primary}>
              {link.label}
            </ExtLink>
          </span>
        ))}
        {" · "}
        <button
          type="button"
          data-testid="about-open-footer"
          onClick={() => setAboutOpen(true)}
          style={{
            border: "none",
            background: "transparent",
            color: theme.text.primary,
            padding: 0,
            font: "inherit",
            fontWeight: 700,
            textDecoration: "underline",
            textUnderlineOffset: 2,
            cursor: "pointer",
          }}
        >
          About & Sources
        </button>
      </p>
      <DisclosureTriangle testId="sources-provenance" title="Sources, Song Provenance & Tunings">
        <ProvenanceTables />
      </DisclosureTriangle>
      <AboutSourcesDialog open={aboutOpen} onClose={() => setAboutOpen(false)} />
    </footer>
  );
}
