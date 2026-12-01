import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Award, Mic2, PenLine, ListChecks } from 'lucide-react';
import { FadeIn, SectionHeading } from '../ui/primitives';

/* ------------------------------------------------------------------ */
/* The UPSC journey — three exam stages, each linked to its books      */
/* ------------------------------------------------------------------ */

const STAGES = [
  {
    icon: ListChecks, stage: 'Stage 1', title: 'Preliminary Examination', kicker: 'The first gateway',
    body: 'A screening test of general studies, current affairs and aptitude. Success here comes from clear concepts, daily newspaper reading and steady practice with mock tests.',
    link: '/shop?category=indian-polity', cta: 'Start with Indian Polity',
  },
  {
    icon: PenLine, stage: 'Stage 2', title: 'Main Examination', kicker: 'Depth and analysis',
    body: 'Descriptive papers that reward depth of understanding, analytical thinking and well-structured answers across General Studies, Essay and your optional subject.',
    link: '/shop?category=governance', cta: 'Governance in India',
  },
  {
    icon: Mic2, stage: 'Stage 3', title: 'Personality Test', kicker: 'The final step',
    body: 'An interview that looks at communication, judgement, leadership and awareness of social issues — a test of suitability for public service, not knowledge alone.',
    link: '/shop?category=indian-society', cta: 'Indian Society',
  },
];

export function UpscJourney() {
  return (
    <section className="section py-24 lg:py-32" aria-label="The UPSC journey">
      <SectionHeading
        eyebrow="The UPSC journey"
        title="From aspirant to civil servant"
        sub="The Civil Services Examination has three stages. Here is what each one tests — and the books that prepare you for it."
        align="center"
      />
      <div className="relative grid gap-5 lg:grid-cols-3">
        <div aria-hidden className="absolute left-[16%] right-[16%] top-[52px] hidden h-px bg-gradient-to-r from-gold/0 via-gold/50 to-gold/0 lg:block" />
        {STAGES.map((s, i) => (
          <FadeIn key={s.title} delay={i * 0.12}>
            <div className="group relative flex h-full flex-col rounded-[28px] border border-white/[0.07] bg-white/[0.025] p-8 transition-colors duration-500 hover:border-gold/30">
              <motion.span whileHover={{ rotate: -6, scale: 1.06 }} className="relative z-10 mb-6 grid h-14 w-14 place-items-center rounded-2xl border border-gold/30 bg-night text-gold">
                <s.icon size={24} strokeWidth={1.6} />
              </motion.span>
              <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold">{s.stage} · {s.kicker}</p>
              <h3 className="mt-2 font-display text-[28px] leading-tight text-ivory">{s.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-mist">{s.body}</p>
              <Link to={s.link} className="mt-auto inline-flex items-center gap-2 pt-6 text-sm font-semibold text-gold-soft">
                {s.cta} <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </FadeIn>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Awards & recognition + academy numbers                              */
/* ------------------------------------------------------------------ */

const AWARDS = [
  ['2016', 'Felicitated by the Chief Minister of Andhra Pradesh after a student secured AIR 167'],
  ['2023', 'Education & Youth Empowerment Award, presented by the Governor of Telangana'],
  ['2023', 'Felicitated by the Chief Minister of Andhra Pradesh at the Ugadi Puraskar'],
  ['2024', 'Felicitated by the Chief Minister of Telangana at the Sripada Rao Award Ceremony'],
  ['—', "Felicitated by the Governor of Himachal Pradesh at Raj Bhavan on Women's Day"],
  ['2021', 'Academy rankers felicitated by the Finance Minister of Telangana'],
];

const NUMBERS = [
  ['20+', 'Years of UPSC coaching'],
  ['150+', 'Rankers trained'],
  ['10,000+', 'Students mentored'],
  ['5 lakh+', 'Lives impacted'],
];

export function Awards() {
  return (
    <section className="relative overflow-hidden py-24 lg:py-32" aria-label="Awards and recognition">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-burgundy/[0.1] to-transparent" />
      <div className="section relative">
        <div className="mb-14 grid grid-cols-2 gap-px overflow-hidden rounded-[28px] border border-white/[0.07] bg-white/[0.07] lg:grid-cols-4">
          {NUMBERS.map(([n, l], i) => (
            <FadeIn key={l} delay={i * 0.08} className="bg-ink/90 px-6 py-8 text-center">
              <p className="font-display text-4xl text-gradient-gold sm:text-5xl">{n}</p>
              <p className="mt-2 text-xs uppercase tracking-[0.18em] text-mist">{l}</p>
            </FadeIn>
          ))}
        </div>
        <SectionHeading eyebrow="Our awards" title="Recognised for shaping civil servants" sub="Honours received by CSB IAS Academy and its students from leaders across the Telugu states and beyond." />
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {AWARDS.map(([year, text], i) => (
            <FadeIn key={text} delay={(i % 3) * 0.08}>
              <li className="flex h-full gap-4 rounded-3xl border border-white/[0.07] bg-white/[0.025] p-6">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gold/10 text-gold"><Award size={20} strokeWidth={1.6} /></span>
                <div>
                  <p className="text-xs font-semibold tracking-[0.2em] text-gold">{year}</p>
                  <p className="mt-1 text-sm leading-relaxed text-ivory/90">{text}</p>
                </div>
              </li>
            </FadeIn>
          ))}
        </ol>
        <p className="mt-8 text-sm text-mist">See the full list at <a href="https://csbias.com" target="_blank" rel="noreferrer" className="text-gold underline">csbias.com</a>.</p>
      </div>
    </section>
  );
}
