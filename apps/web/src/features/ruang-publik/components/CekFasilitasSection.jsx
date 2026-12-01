import React, { useState } from 'react';
import { Gamepad2, Lightbulb, Droplets, Armchair } from 'lucide-react';

const STATUS_CYCLE = [
  { key: 'ok', label: 'Baik' },
  { key: 'warn', label: 'Perlu Perhatian' },
  { key: 'bad', label: 'Rusak' },
];

const INITIAL_CARDS = [
  { id: 'play', Icon: Gamepad2, title: 'Arena bermain', desc: 'Ayunan, perosotan, dan permainan anak.', statusIdx: 0 },
  { id: 'light', Icon: Lightbulb, title: 'Penerangan jalan', desc: 'Lampu taman dan jalur pejalan kaki.', statusIdx: 1 },
  { id: 'toilet', Icon: Droplets, title: 'Sanitasi dan toilet', desc: 'Kebersihan dan ketersediaan air.', statusIdx: 0 },
  { id: 'bench', Icon: Armchair, title: 'Bangku taman', desc: 'Kenyamanan area duduk dan istirahat.', statusIdx: 2 },
];

export const CekFasilitasSection = () => {
  const [cards, setCards] = useState(INITIAL_CARDS);

  const cycleCard = (id) => {
    setCards((prev) =>
      prev.map((c) => (c.id === id ? { ...c, statusIdx: (c.statusIdx + 1) % STATUS_CYCLE.length } : c))
    );
  };

  return (
    <section className="lp-pad lp-band" id="fasilitas">
      <svg className="lp-dec" data-p="-0.35" style={{ left: '4%', top: '70%', width: '56px', height: '56px' }} aria-hidden="true"><use href="#lp-leaf" /></svg>
      <svg className="lp-dec" data-p="0.45" style={{ left: '94%', top: '12%', width: '36px', height: '36px' }} aria-hidden="true"><use href="#lp-pin" /></svg>
      <svg className="lp-dec" data-p="0.3" style={{ left: '70%', top: '86%', width: '34px', height: '34px' }} aria-hidden="true"><use href="#lp-leaf" /></svg>
      <div className="lp-giant" aria-hidden="true" style={{ top: '4%' }}>
        Ruang Terbuka
      </div>
      <div className="lp-wrap">
        <h2 className="lp-h2 lp-rv">Cek kondisi fasilitas sebelum berkunjung</h2>
        <p className="lp-lead">Klik kartu untuk mencoba mengubah status.</p>

        <div className="lp-cards lp-c4">
          {cards.map((c) => {
            const st = STATUS_CYCLE[c.statusIdx];
            const IconComp = c.Icon;
            return (
              <div
                key={c.id}
                className="lp-card lp-rv"
                role="button"
                tabIndex={0}
                onClick={() => cycleCard(c.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    cycleCard(c.id);
                  }
                }}
                style={{ cursor: 'pointer', userSelect: 'none' }}
              >
                <div className="lp-ico" aria-hidden="true">
                  <IconComp size={22} color="#0F766E" />
                </div>
                <h3>{c.title}</h3>
                <p>{c.desc}</p>
                <span className={`lp-badge ${st.key}`} style={{ marginTop: '14px' }}>
                  {st.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default CekFasilitasSection;
