export default function AdminIcon() {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- Payload admin graphic, outside next/image config
    <img
      className="us-admin-logo"
      src="/us-mark-black.svg"
      alt="U.S. Basketball"
      style={{ width: 28, height: "auto" }}
    />
  );
}
