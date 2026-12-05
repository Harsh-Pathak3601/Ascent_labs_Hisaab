import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Calculator,
  Check,
  PieChart,
  Receipt,
  Scale,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Logo } from '../../components/ui/Logo';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();

  const problems = [
    {
      num: '01',
      title: 'One person pays for everyone',
      desc: 'The designated friend covers the villa deposit, dinner tab, and cabs—then feels awkward chasing people weeks later.',
    },
    {
      num: '02',
      title: 'Nobody remembers who owes whom',
      desc: 'Receipts vanish into WhatsApp threads and half-remembered UPI screenshots pile up after every weekend.',
    },
    {
      num: '03',
      title: 'Splitting expenses becomes confusing',
      desc: 'Someone skipped drinks, two people shared a cab, and percentages never quite add up to the final bill.',
    },
    {
      num: '04',
      title: 'Settlements get delayed',
      desc: 'Without a clear, shared ledger, small balances linger for months and quietly strain good friendships.',
    },
  ];

  const features = [
    {
      icon: Users,
      title: 'Squad Management',
      desc: 'Dedicated spaces for every trip, apartment, and dinner table with invite codes and member roles.',
    },
    {
      icon: Receipt,
      title: 'Shared Expenses',
      desc: 'Attach receipts, categorize spending, and keep a transparent audit trail everyone can trust.',
    },
    {
      icon: Scale,
      title: 'Flexible Splitting',
      desc: 'Equal, exact amounts, percentages, or shares—validated live before you save.',
    },
    {
      icon: Calculator,
      title: 'Automatic Balance Calculations',
      desc: 'Real-time net positions update the moment a bill is logged or edited.',
    },
    {
      icon: ArrowUpRight,
      title: 'Debt Simplification',
      desc: 'Turns 12 tangled IOUs across 5 friends into 2 clean suggested settlements.',
    },
    {
      icon: ShieldCheck,
      title: 'Settlement Tracking',
      desc: 'Track pending, completed, and disputed payments with full settlement history.',
    },
  ];

  return (
    <div className="bg-[#F4EEE5] text-[#352A28]">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-[#352A28]/12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-14 sm:pt-12 sm:pb-24 lg:pt-16 lg:pb-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-center">
            {/* Left Editorial Column */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 }}
              className="lg:col-span-6 space-y-6 sm:space-y-7"
            >
              <h1 className="font-editorial text-4xl sm:text-6xl lg:text-[64px] leading-[1.05] font-semibold tracking-tight text-[#352A28]">
                Good Times Are Better When Money Is{' '}
                <span className="italic text-[#702C43]">Sorted.</span>
              </h1>

              <p className="text-base sm:text-lg text-[#352A28]/78 max-w-xl leading-relaxed">
                Track shared expenses, manage your squads and settle up without
                awkward conversations.
              </p>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 sm:gap-4 pt-1">
                <Button
                  size="lg"
                  onClick={() => navigate('/signup')}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  Create Your Squad
                </Button>
                <a
                  href="#features"
                  className="inline-flex items-center gap-2 px-5 py-3.5 text-sm font-medium border border-[#352A28]/25 text-[#352A28] hover:bg-[#E6D5BE]/50 hover:border-[#702C43] transition-colors rounded-sm"
                >
                  Explore Features
                </a>
              </div>

              {/* Small Animated Financial Detail */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.35, duration: 0.5 }}
                className="pt-6 border-t border-[#352A28]/12 flex flex-wrap items-center gap-8"
              >
                <div>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#352A28]/55">
                    Avg. Squad Settlement
                  </p>
                  <p className="font-editorial text-2xl font-semibold text-[#352A28] mt-0.5">
                    2.4 <span className="text-sm font-sans font-normal text-[#352A28]/70">transfers</span>
                  </p>
                </div>
                <div className="h-8 w-px bg-[#352A28]/15 hidden sm:block" />
                <div>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#352A28]/55">
                    Split Precision
                  </p>
                  <p className="font-ledger text-xl font-medium text-[#702C43] mt-0.5">
                    100.00%
                  </p>
                </div>
                <div className="h-8 w-px bg-[#352A28]/15 hidden sm:block" />
                <div>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#352A28]/55">
                    Awkward Follow-ups
                  </p>
                  <p className="font-editorial text-2xl font-semibold text-[#B8755A] mt-0.5">
                    Zero
                  </p>
                </div>
              </motion.div>
            </motion.div>

            {/* Right Editorial Hero Photo & Overlapping Receipt */}
            <div className="lg:col-span-6 relative">
              <div className="relative max-w-md mx-auto lg:ml-auto lg:mr-0">
                {/* Compact Diverse Friends Photograph */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.6 }}
                  className="relative h-64 sm:h-80 lg:h-[350px] bg-[#E6D5BE] border border-[#352A28]/20 overflow-hidden shadow-editorial group"
                >
                  <img
                    src="https://images.unsplash.com/photo-1539635278303-d4002c07eae3?auto=format&fit=crop&w=900&q=80"
                    alt="Diverse group of male and female friends traveling together"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#352A28]/65 via-transparent to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 text-[#F4EEE5]">
                    <p className="text-[10px] uppercase tracking-[0.2em] text-[#E6D5BE]">
                      Squad · Goa Monsoon
                    </p>
                    <p className="font-editorial text-lg sm:text-xl font-medium">
                      4 Friends · 12 Shared Bills
                    </p>
                  </div>
                </motion.div>

                {/* Overlapping Paper Ledger Receipt (inline on mobile, overlapping on sm+) */}
                <motion.div
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  whileHover={{ y: -4, boxShadow: '6px 6px 0px 0px #702C43' }}
                  transition={{ duration: 0.35 }}
                  className="mt-4 sm:mt-0 sm:absolute sm:-bottom-7 sm:-right-5 w-full sm:w-64 bg-[#F4EEE5] border border-[#352A28]/25 shadow-editorial p-4 transition-colors hover:border-[#702C43]"
                >
                  <div className="flex items-center justify-between border-b border-dashed border-[#352A28]/25 pb-2.5 mb-3">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.18em] text-[#702C43] font-semibold">
                        Hisaab Slip #048
                      </p>
                      <p className="font-editorial text-lg font-semibold text-[#352A28]">
                        Gunpowder Dinner
                      </p>
                    </div>
                    <span className="font-ledger text-sm font-semibold text-[#352A28]">
                      ₹7,600
                    </span>
                  </div>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between text-[#352A28]/80">
                      <span>Paid by Ananya</span>
                      <span className="font-ledger">4-way equal</span>
                    </div>
                    <div className="flex justify-between text-[#352A28]/70">
                      <span>Harsh · Kabir · Meera</span>
                      <span className="font-ledger text-[#702C43]">₹1,900 ea</span>
                    </div>
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-dashed border-[#352A28]/25 flex items-center justify-between">
                    <span className="text-[11px] uppercase tracking-wider text-[#B8755A] font-medium">
                      Auto-simplified
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#702C43]">
                      <Check className="w-3 h-3" /> Balanced
                    </span>
                  </div>
                </motion.div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* A. PROBLEM SECTION */}
      <section className="border-b border-[#352A28]/12 bg-[#E6D5BE]/35">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 mb-12">
            <div className="lg:col-span-5">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#702C43] font-semibold mb-2">
                Why Group Money Breaks
              </p>
              <h2 className="font-editorial text-4xl sm:text-5xl font-semibold leading-tight text-[#352A28]">
                Great memories shouldn’t end with spreadsheet math.
              </h2>
            </div>
            <div className="lg:col-span-7 flex items-end">
              <p className="text-base text-[#352A28]/75 max-w-xl leading-relaxed">
                Every friend group has the same quiet friction after a trip or dinner.
                HISAAB replaces scattered notes and awkward reminders with one calm,
                shared ledger.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {problems.map((p) => (
              <div
                key={p.num}
                className="group relative p-6 sm:p-7 border border-[#352A28]/18 bg-[#F4EEE5] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#702C43] hover:shadow-[6px_6px_0px_0px_#702C43]"
              >
                <div className="flex items-center justify-between">
                  <span className="font-ledger text-xs text-[#B8755A] font-semibold group-hover:text-[#702C43] transition-colors">
                    {p.num}
                  </span>
                  <span className="w-5 h-[1.5px] bg-[#352A28]/20 group-hover:w-8 group-hover:bg-[#702C43] transition-all duration-300" />
                </div>
                <h3 className="font-editorial text-2xl font-semibold text-[#352A28] mt-4 mb-2.5">
                  {p.title}
                </h3>
                <p className="text-sm text-[#352A28]/72 leading-relaxed">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* B. HOW HISAAB WORKS — Editorial Fanned Ledger Deck */}
      <section
        id="how-it-works"
        className="border-b border-[#352A28]/12 bg-[#F4EEE5] overflow-hidden"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#702C43] font-semibold mb-1.5">
                How HISAAB Works
              </p>
              <h2 className="font-editorial text-3xl sm:text-5xl font-semibold text-[#352A28] leading-tight">
                Four moves.{' '}
                <span className="italic text-[#702C43]">Zero</span> awkward chasing.
              </h2>
            </div>
            <div className="flex justify-center sm:justify-end">
              <Button size="sm" variant="outline" onClick={() => navigate('/signup')}>
                Start your first squad
              </Button>
            </div>
          </div>

          {/* Fanned Editorial Deck */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-0 lg:-mx-2 py-2">
            {[
              {
                num: '01',
                kicker: 'Assemble',
                title: 'Create your squad',
                desc: 'Drop one invite code in the group chat. No spreadsheets, no excuses.',
                stamp: 'HISAAB-X7K9',
                cardClass:
                  'bg-[#F4EEE5] text-[#352A28] border-[#352A28]/25 lg:-rotate-2 lg:translate-y-2',
                numClass: 'text-[#702C43]',
                stampClass: 'bg-[#E6D5BE] text-[#352A28]',
              },
              {
                num: '02',
                kicker: 'Log It',
                title: 'Drop the bills',
                desc: 'Equal, exact, % or shares—we do the math while you order dessert.',
                stamp: '₹36,000 ÷ 4',
                cardClass:
                  'bg-[#E6D5BE] text-[#352A28] border-[#352A28]/25 lg:rotate-1 lg:-translate-y-1',
                numClass: 'text-[#702C43]',
                stampClass: 'bg-[#F4EEE5] text-[#352A28]',
              },
              {
                num: '03',
                kicker: 'Simplify',
                title: 'Trim the chaos',
                desc: '12 messy IOUs collapse into 2 crisp transfers automatically.',
                stamp: '12 → 2 Transfers',
                cardClass:
                  'bg-[#702C43] text-[#F4EEE5] border-[#702C43] lg:-rotate-1 lg:translate-y-2',
                numClass: 'text-[#E6D5BE]',
                stampClass: 'bg-[#352A28] text-[#E6D5BE]',
              },
              {
                num: '04',
                kicker: 'Settle',
                title: 'Tap, pay, done',
                desc: 'Record UPI or bank transfers in one tap. Friendship preserved.',
                stamp: 'All Square ✓',
                cardClass:
                  'bg-[#352A28] text-[#F4EEE5] border-[#352A28] lg:rotate-2 lg:-translate-y-1',
                numClass: 'text-[#C58F91]',
                stampClass: 'bg-[#702C43] text-[#F4EEE5]',
              },
            ].map((card) => (
              <div
                key={card.num}
                className={`group relative z-10 hover:z-30 border p-6 flex flex-col justify-between min-h-[220px] shadow-editorial transition-all duration-300 ease-out hover:rotate-0 hover:-translate-y-3 hover:scale-[1.03] hover:shadow-[10px_10px_0px_0px_rgba(53,42,40,0.22)] ${card.cardClass}`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className={`font-editorial italic text-3xl font-semibold ${card.numClass}`}>
                      {card.num}
                    </span>
                    <span className="text-[10px] uppercase tracking-[0.2em] font-semibold opacity-75">
                      {card.kicker}
                    </span>
                  </div>
                  <h3 className="font-editorial text-2xl font-semibold leading-snug mb-2">
                    {card.title}
                  </h3>
                  <p className="text-xs leading-relaxed opacity-80">{card.desc}</p>
                </div>

                <div className="pt-5 mt-4 border-t border-current/15 flex items-center justify-between">
                  <span
                    className={`px-2.5 py-1 font-ledger text-[11px] font-semibold tracking-wide ${card.stampClass}`}
                  >
                    {card.stamp}
                  </span>
                  <ArrowUpRight className="w-4 h-4 opacity-50 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* C. FEATURE SHOWCASE — Complete 3x3 Editorial Grid (Zero Empty Space) */}
      <section id="features" className="border-b border-[#352A28]/12 bg-[#352A28] text-[#F4EEE5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="max-w-2xl mb-14">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#C58F91] font-semibold mb-2">
              The Ledger Toolkit
            </p>
            <h2 className="font-editorial text-4xl sm:text-5xl font-semibold leading-tight">
              Crafted for clarity, built for real-world friend math.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map((f, idx) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="group relative bg-[#352A28] border border-[#E6D5BE]/18 p-7 transition-all duration-300 hover:-translate-y-1 hover:bg-[#3F3230] hover:border-[#C58F91]/60 hover:shadow-[6px_6px_0px_0px_#702C43]"
                >
                  <div className="flex items-center justify-between mb-5">
                    <div className="w-10 h-10 border border-[#C58F91]/40 flex items-center justify-center text-[#C58F91] group-hover:bg-[#702C43] group-hover:text-[#F4EEE5] group-hover:border-[#702C43] transition-colors duration-300">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="font-ledger text-[11px] text-[#E6D5BE]/40 group-hover:text-[#C58F91] transition-colors">
                      0{idx + 1}
                    </span>
                  </div>
                  <h3 className="font-editorial text-2xl font-semibold text-[#F4EEE5] mb-2">
                    {f.title}
                  </h3>
                  <p className="text-sm text-[#E6D5BE]/75 leading-relaxed">{f.desc}</p>
                </div>
              );
            })}

            {/* 7th Feature: Spending Insights (spans 2 columns on desktop) */}
            <div className="md:col-span-2 bg-[#352A28] border border-[#E6D5BE]/18 p-7 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 transition-all duration-300 hover:-translate-y-1 hover:bg-[#3F3230] hover:border-[#C58F91]/60 hover:shadow-[6px_6px_0px_0px_#702C43] group">
              <div className="space-y-2.5 max-w-lg">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 border border-[#C58F91]/40 flex items-center justify-center text-[#C58F91] group-hover:bg-[#702C43] group-hover:text-[#F4EEE5] transition-colors">
                    <PieChart className="w-5 h-5" />
                  </div>
                  <span className="font-ledger text-[11px] text-[#E6D5BE]/50">07 · INSIGHTS</span>
                </div>
                <h3 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#F4EEE5]">
                  Spending Insights
                </h3>
                <p className="text-sm text-[#E6D5BE]/75 leading-relaxed">
                  Editorial breakdowns showing category totals, monthly velocity,
                  individual member contributions, and your personal share across every
                  squad.
                </p>
              </div>
              <div className="shrink-0 grid grid-cols-3 gap-2 border border-[#E6D5BE]/15 p-3 bg-[#2B2220]">
                <div className="h-14 w-6 bg-[#702C43]/85 self-end" />
                <div className="h-20 w-6 bg-[#B8755A]/85 self-end" />
                <div className="h-10 w-6 bg-[#C58F91]/85 self-end" />
              </div>
            </div>

            {/* 9th Grid Cell: Editorial CTA Tile to complete 3x3 & tablet 2-col */}
            <div
              onClick={() => navigate('/signup')}
              className="md:col-span-2 lg:col-span-1 bg-[#702C43] border border-[#C58F91]/30 p-7 flex flex-col justify-between cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:shadow-[6px_6px_0px_0px_#E6D5BE]"
            >
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#E6D5BE] font-semibold">
                  Open Ledger
                </p>
                <h3 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#F4EEE5] mt-2 leading-snug">
                  Ready to sort your next squad?
                </h3>
              </div>
              <div className="mt-6 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#F4EEE5]">
                <span>Create Your Squad</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* D. SOCIAL EXPERIENCE */}
      <section id="about" className="border-b border-[#352A28]/12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 relative">
              <div className="aspect-[16/11] bg-[#E6D5BE] border border-[#352A28]/20 overflow-hidden shadow-editorial group">
                <img
                  src="https://images.unsplash.com/photo-1543807535-eceef0bc6599?auto=format&fit=crop&w=1000&q=80"
                  alt="Friends collaborating and sharing a meal"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
              </div>
              <div className="mt-4 sm:mt-0 sm:absolute sm:-bottom-6 sm:left-6 bg-[#E6D5BE] border border-[#352A28]/25 px-5 py-4 shadow-[5px_5px_0px_0px_#352A28] max-w-xs">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#702C43] font-semibold">
                  Squad Feed · Live
                </p>
                <p className="text-sm font-medium text-[#352A28] mt-1">
                  “Zoya added Subko Craft Bakehouse — ₹2,400 split 3 ways.”
                </p>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-6">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#702C43] font-semibold">
                Social Collaboration
              </p>
              <h2 className="font-editorial text-4xl sm:text-5xl font-semibold leading-tight text-[#352A28]">
                A shared notebook your whole squad actually enjoys opening.
              </h2>
              <p className="text-base text-[#352A28]/78 leading-relaxed">
                Every squad gets its own editorial space—with cover photography,
                member roles, an instant invitation code, and a living activity
                stream of bills and settlements.
              </p>
              <ul className="space-y-3 text-sm text-[#352A28]/85">
                <li className="flex items-center gap-3">
                  <span className="w-5 h-5 bg-[#702C43] text-[#F4EEE5] flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </span>
                  <span>Invite friends with a single human-readable code</span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="w-5 h-5 bg-[#702C43] text-[#F4EEE5] flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </span>
                  <span>Transparent notes & receipt attachments on every entry</span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="w-5 h-5 bg-[#702C43] text-[#F4EEE5] flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </span>
                  <span>Settle up calmly without turning dinner into an audit</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* E. FINAL CTA */}
      <section className="bg-[#E6D5BE]/55 border-b border-[#352A28]/12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#702C43] font-semibold mb-3">
            Ready When You Are
          </p>
          <h2 className="font-editorial text-4xl sm:text-6xl font-semibold text-[#352A28] leading-[1.08] mb-8">
            Your next trip. Your next dinner. One sorted{' '}
            <span className="italic text-[#702C43]">Hisaab.</span>
          </h2>
          <div className="flex flex-wrap justify-center gap-4">
            <Button
              size="lg"
              onClick={() => navigate('/signup')}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Create Your Squad
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => navigate('/login')}
            >
              Sign In to Ledger
            </Button>
          </div>
        </div>
      </section>

      {/* F. FOOTER */}
      <footer className="bg-[#F4EEE5] py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-[#352A28]/12">
            <div className="md:col-span-5 space-y-3">
              <Logo />
              <p className="text-sm text-[#352A28]/70 max-w-sm leading-relaxed">
                Shared expense management for trips, roommates, and supper clubs.
                Built with warmth and precision.
              </p>
            </div>
            <div className="md:col-span-2 space-y-2.5 text-sm">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#702C43] font-semibold">
                Product
              </p>
              <a href="#how-it-works" className="block text-[#352A28]/75 hover:text-[#702C43]">
                How It Works
              </a>
              <a href="#features" className="block text-[#352A28]/75 hover:text-[#702C43]">
                Features
              </a>
              <Link to="/signup" className="block text-[#352A28]/75 hover:text-[#702C43]">
                Get Started
              </Link>
            </div>
            <div className="md:col-span-2 space-y-2.5 text-sm">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#702C43] font-semibold">
                Company
              </p>
              <a href="#about" className="block text-[#352A28]/75 hover:text-[#702C43]">
                About HISAAB
              </a>
              <Link to="/login" className="block text-[#352A28]/75 hover:text-[#702C43]">
                Privacy Policy
              </Link>
              <Link to="/login" className="block text-[#352A28]/75 hover:text-[#702C43]">
                Terms of Use
              </Link>
            </div>
            <div className="md:col-span-3 space-y-2.5 text-sm">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#702C43] font-semibold">
                Contact
              </p>
              <p className="text-[#352A28]/75">hello@hisaab.in</p>
              <p className="text-[#352A28]/60 text-xs">
                Support & Partnerships
              </p>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#352A28]/60">
            <span>© {new Date().getFullYear()} HISAAB. All rights reserved.</span>
            <span>INR (₹)</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
