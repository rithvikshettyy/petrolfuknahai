import PageHeader from './PageHeader';

export default function LegalPage({ eyebrow, title, updated, children }) {
  return (
    <div className="profile-body">
      <PageHeader />
      <main className="legal-main">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="legal-updated">Last updated: {updated}</p>
        <div className="legal-body">{children}</div>
      </main>
    </div>
  );
}
