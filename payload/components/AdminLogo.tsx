// Logos are black on transparent, so flip them in Payload's dark theme.
export default function AdminLogo() {
  return (
    <>
      <style>{`html[data-theme="dark"] .us-admin-logo{filter:invert(1)}`}</style>
      {/* eslint-disable-next-line @next/next/no-img-element -- Payload admin graphic, outside next/image config */}
      <img
        className="us-admin-logo"
        src="/us-logo-black.svg"
        alt="U.S. Basketball"
        style={{ width: "100%", maxWidth: 220, height: "auto" }}
      />
    </>
  );
}
