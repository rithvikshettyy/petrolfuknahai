import PageHeader from './PageHeader';
import Calligraphy from './Calligraphy';

export default function AuthLayout({ className = '', children }) {
  return (
    <div className="auth-body">
      <PageHeader />
      <main className={('auth-layout ' + className).trim()}>
        <aside className="auth-art">
          <div>
            <p className="eyebrow light"><span className="tiny-line"></span> THE PFH COMMUNITY</p>
            <h2>YOUR PEOPLE.<br />YOUR PASSION.<br /><span>YOUR RIDE.</span></h2>
            <Calligraphy className="auth-calligraphy" label="Petrol Fukna Hai" />
            <p>Different bikes. The same feeling when the road opens up.</p>
          </div>
          <div className="auth-art-bottom">RIDE SAFE. RIDE TOGETHER.</div>
        </aside>
        <section className="auth-panel">
          <div className="auth-inner">{children}</div>
        </section>
      </main>
    </div>
  );
}
