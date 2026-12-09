import React, { useState } from 'react';
import { ThumbsUp, ThumbsDown, CheckCircle2 } from 'lucide-react';

const FAQ_ITEMS = [
  {
    id: 'daftar',
    tag: 'akun',
    q: 'Apakah saya harus mendaftar untuk melapor?',
    a: 'Ya, kamu perlu masuk agar laporan bisa dilacak dan dilindungi dari spam.',
  },
  {
    id: 'anonim',
    tag: 'akun',
    q: 'Apakah laporan bisa dikirim secara anonim?',
    a: 'Bisa. Kamu memilih tampil dengan nama atau anonim saat mengirim laporan.',
  },
  {
    id: 'verifikasi',
    tag: 'validasi',
    q: 'Bagaimana laporan diverifikasi?',
    a: 'Laporan yang dikirim langsung dari sekitar lokasi akan segera tayang. Jika dikirim dari jauh, petugas akan meninjaunya lebih dulu.',
  },
  {
    id: 'jaki',
    tag: 'jaki',
    q: 'Apakah ini pengganti JakLapor atau JAKI?',
    a: 'Bukan. RukaJakarta melengkapi kanal resmi sebagai direktori dan referensi kondisi fasilitas.',
  },
];

const FAQ_TAGS = [
  { id: 'all', label: 'Semua Pertanyaan' },
  { id: 'akun', label: 'Akun & Privasi' },
  { id: 'validasi', label: 'Verifikasi Laporan' },
  { id: 'jaki', label: 'JAKI & Kanal Resmi' },
];

export const FaqSection = ({ onToast }) => {
  const [activeTag, setActiveTag] = useState('all');
  const [search, setSearch] = useState('');
  const [openIds, setOpenIds] = useState({});
  const [feedbackGiven, setFeedbackGiven] = useState({});

  const query = search.trim().toLowerCase();

  const visibleItems = FAQ_ITEMS.filter((item) => {
    const matchesTag = activeTag === 'all' || item.tag === activeTag;
    const matchesQuery =
      !query || item.q.toLowerCase().includes(query) || item.a.toLowerCase().includes(query);
    return matchesTag && matchesQuery;
  });

  const toggleItem = (id) => {
    setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleTagClick = (tag) => {
    setActiveTag(tag.id);
    onToast?.(`Menyaring topik FAQ: ${tag.label}`);
  };

  const handleFeedback = (id) => {
    setFeedbackGiven((prev) => ({ ...prev, [id]: true }));
    onToast?.('Umpan balik FAQ berhasil dicatat');
  };

  return (
    <section className="lp-pad" id="faq">
      <svg className="lp-dec" data-p="-0.3" style={{ left: '90%', top: '20%', width: '48px', height: '48px' }} aria-hidden="true"><use href="#lp-leaf" /></svg>
      <svg className="lp-dec" data-p="0.4" style={{ left: '5%', top: '60%', width: '36px', height: '36px' }} aria-hidden="true"><use href="#lp-pin" /></svg>
      <div className="lp-wrap" style={{ maxWidth: '800px' }}>
        <h2 className="lp-h2 lp-rv">Pertanyaan yang sering diajukan</h2>

        <div className="lp-filters" style={{ marginBottom: '14px' }}>
          {FAQ_TAGS.map((tag) => (
            <button
              key={tag.id}
              type="button"
              className={`lp-chip ${activeTag === tag.id ? 'on' : ''}`}
              onClick={() => handleTagClick(tag)}
            >
              {tag.label}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari pertanyaan..."
          aria-label="Cari pertanyaan FAQ"
          style={{
            width: '100%',
            padding: '12px 18px',
            borderRadius: '9999px',
            border: '1px solid var(--lp-border)',
            background: 'var(--lp-surface)',
            color: 'var(--lp-text)',
            fontSize: '15px',
            fontFamily: 'inherit',
            marginBottom: '8px',
          }}
        />

        {visibleItems.length === 0 ? (
          <p className="lp-lead">Tidak ada pertanyaan yang cocok.</p>
        ) : (
          visibleItems.map((item) => {
            const isOpen = !!openIds[item.id] || !!query || activeTag !== 'all';
            return (
              <div key={item.id} className="lp-faq-item">
                <button
                  type="button"
                  className="lp-faq-btn"
                  aria-expanded={isOpen}
                  onClick={() => toggleItem(item.id)}
                >
                  <span>{item.q}</span>
                  <span style={{ fontSize: '20px', color: 'var(--lp-teal)' }}>{isOpen ? '−' : '+'}</span>
                </button>

                {isOpen && (
                  <div className="lp-faq-body">
                    <p style={{ margin: '0 0 10px' }}>{item.a}</p>
                    <div
                      style={{
                        paddingTop: '8px',
                        borderTop: '1px solid var(--lp-border)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        fontSize: '12px',
                      }}
                    >
                      {feedbackGiven[item.id] ? (
                        <span style={{ color: 'var(--lp-teal)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          <CheckCircle2 size={14} /> Terima kasih atas tanggapanmu!
                        </span>
                      ) : (
                        <>
                          <span>Membantu?</span>
                          <button type="button" className="lp-mini-pill" onClick={() => handleFeedback(item.id)}>
                            <ThumbsUp size={12} /> Ya
                          </button>
                          <button type="button" className="lp-mini-pill" onClick={() => handleFeedback(item.id)}>
                            <ThumbsDown size={12} /> Belum
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};

export default FaqSection;
