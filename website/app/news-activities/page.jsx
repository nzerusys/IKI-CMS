import PageHero from "@/components/PageHero";

const news = [
  { img: "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=900&q=80", tag: "Announcement", date: "12 March 2025", title: "BEFIT baseline evaluation enters final phase", desc: "Field teams wrap up data collection across partner districts." },
  { img: "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=900&q=80", tag: "Training", date: "28 February 2025", title: "Capacity building workshop for young researchers", desc: "A new cohort completes hands-on training in research methods." },
  { img: "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=900&q=80", tag: "Field Activity", date: "15 February 2025", title: "Nationwide field visit to all 28 districts", desc: "Coordinators and enumerators deployed across Malawi." },
  { img: "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=900&q=80", tag: "Workshop", date: "20 January 2025", title: "Stakeholder engagement in Lilongwe", desc: "Key partners discuss upcoming evaluation frameworks." },
];

export default function NewsActivitiesPage() {
  return (
    <>
      <PageHero
        badge="News & Activities"
        title="Latest updates, workshops & field work."
        subtitle="News, workshops, conferences, meetings, field activities, and training sessions."
      />

      <section className="section">
        <div className="container">
          <div className="row g-4">
            {news.map((n, i) => (
              <div key={n.title} className="col-md-6 col-lg-3 reveal" data-delay={i * 80}>
                <article className="news-card">
                  <div className="news-media" style={{ backgroundImage: `url('${n.img}')` }}>
                    <span className="news-tag">{n.tag}</span>
                  </div>
                  <div className="news-body">
                    <div className="news-date"><i className="bi bi-calendar3"></i> {n.date}</div>
                    <h5>{n.title}</h5>
                    <p>{n.desc}</p>
                  </div>
                </article>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}