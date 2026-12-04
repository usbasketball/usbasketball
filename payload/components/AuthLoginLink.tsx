export default function AuthLoginLink() {
  return (
    <div style={{ textAlign: "center", marginTop: "1.5rem" }}>
      <h1 style={{ margin: 0 }}>U.S. Basketball Admin</h1>
      <p style={{ margin: "0.75rem 0 1.5rem" }}>
        Sign in to edit the website content, such as the training schedule, ALV
        documents and task schedule.
      </p>
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Auth0 route handled by auth0.middleware(), intentionally a plain <a> */}
      <a
        href="/auth/login?returnTo=/admin"
        className="btn btn--style-primary btn--size-large"
        style={{ display: "inline-flex", margin: 0, textDecoration: "none" }}
      >
        <span className="btn__content">
          <span className="btn__label">Log in</span>
        </span>
      </a>
      <p style={{ marginTop: "1.5rem", fontSize: "0.875rem", opacity: 0.7 }}>
        Access requires a verified account with editing (write:cms) rights. Ask
        a board member if you need access.
      </p>
    </div>
  );
}
