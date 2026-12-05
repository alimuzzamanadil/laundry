import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Clock3,
  PackageCheck,
  Shirt,
  Sparkles,
  Truck,
} from 'lucide-react';

const benefits = [
  {
    icon: Truck,
    title: 'Pickup that fits your day',
    description: 'Schedule a collection when it works for you, right from your account.',
  },
  {
    icon: Sparkles,
    title: 'Care for every load',
    description: 'Choose the laundry and garment care your clothes need.',
  },
  {
    icon: PackageCheck,
    title: 'Know where things stand',
    description: 'Follow your order from drop-off through its latest status.',
  },
];

const services = [
  {
    icon: Shirt,
    number: '01',
    title: 'Wash & fold',
    description: 'Everyday laundry, cleaned and folded so it is ready to put away.',
    tone: 'bg-[#eaf5f4] text-[#0369a1]',
  },
  {
    icon: Sparkles,
    number: '02',
    title: 'Dry cleaning',
    description: 'Thoughtful care for the pieces that need a little extra attention.',
    tone: 'bg-[#eef0fb] text-[#535ba1]',
  },
  {
    icon: Clock3,
    number: '03',
    title: 'Press & finish',
    description: 'A crisp finish for clothes you want to feel great wearing again.',
    tone: 'bg-[#fbf1e7] text-[#a55b2f]',
  },
];

const steps = [
  { number: '1', title: 'Book a pickup', description: 'Tell us what needs care and place your order online.' },
  { number: '2', title: 'We take care of it', description: 'Our team handles your items according to the services you chose.' },
  { number: '3', title: 'Track your order', description: 'Check your order status from your customer account.' },
];

export const HomePage = () => (
  <div className="space-y-16 pb-8 sm:space-y-20 lg:space-y-24">
    <section className="relative isolate overflow-hidden rounded-[2rem] bg-[#f2f8f7] px-6 py-10 sm:px-10 sm:py-14 lg:px-14 lg:py-16">
      <div className="pointer-events-none absolute -right-24 -top-28 -z-10 h-80 w-80 rounded-full bg-[#d8eeea] blur-2xl" />
      <div className="pointer-events-none absolute -bottom-36 left-1/3 -z-10 h-72 w-72 rounded-full bg-[#e4edf9] blur-3xl" />

      <div className="grid items-center gap-12 lg:grid-cols-[1.03fr_.97fr] lg:gap-8">
        <div className="max-w-xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#d5e9e5] bg-white/80 px-3.5 py-2 text-xs font-semibold tracking-wide text-[#0369a1] shadow-sm">
            <Sparkles size={15} aria-hidden="true" />
            LAUNDRY CARE, MADE SIMPLE
          </div>
          <h1 className="max-w-lg text-4xl font-bold leading-[1.08] tracking-tight text-slate-950 sm:text-5xl lg:text-[3.65rem]">
            A little less laundry. <span className="text-[#0369a1]">A lot more life.</span>
          </h1>
          <p className="mt-5 max-w-lg text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
            FoldDash makes laundry day easier with convenient pickup, thoughtful garment care, and order updates you can follow.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              to="/orders/new"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0369a1] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#0369a1]/15 transition hover:-translate-y-0.5 hover:bg-[#075985] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0369a1] focus-visible:ring-offset-2"
            >
              Schedule a pickup <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <Link
              to="/services"
              className="inline-flex min-h-12 items-center justify-center rounded-xl border border-slate-300 bg-white/70 px-5 py-3 text-sm font-semibold text-slate-800 transition hover:border-slate-400 hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2"
            >
              Explore services
            </Link>
          </div>
          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-500">
            <span className="inline-flex items-center gap-1.5"><Check size={14} className="text-[#0369a1]" aria-hidden="true" />Easy online ordering</span>
            <span className="inline-flex items-center gap-1.5"><Check size={14} className="text-[#0369a1]" aria-hidden="true" />Convenient pickup & delivery</span>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[31rem] px-2 py-4 sm:px-5 sm:py-6" role="img" aria-label="FoldDash laundry care illustration">
          <div className="absolute inset-8 rounded-full bg-white/70 blur-2xl" />
          <div className="absolute left-0 top-12 hidden rounded-2xl border border-white/80 bg-white/90 p-3.5 shadow-lg shadow-slate-900/5 sm:block">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#eaf5f4] text-[#0369a1]"><Truck size={19} aria-hidden="true" /></span>
              <span><span className="block text-xs font-semibold text-slate-800">At your convenience</span><span className="mt-0.5 block text-[11px] text-slate-500">Pickup made simple</span></span>
            </div>
          </div>
          <div className="absolute bottom-8 right-0 z-10 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-lg shadow-slate-900/10 sm:bottom-10">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#eff3ff] text-[#5965a8]"><PackageCheck size={19} aria-hidden="true" /></span>
              <span><span className="block text-xs font-semibold text-slate-800">Order updates</span><span className="mt-0.5 block text-[11px] text-slate-500">Follow every step</span></span>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-[1.75rem] border border-white/80 bg-gradient-to-br from-[#d9ece8] via-[#e9f1ef] to-[#dbe5f3] p-5 shadow-2xl shadow-[#244744]/10 sm:p-7">
            <div className="absolute -right-10 -top-12 h-44 w-44 rounded-full border border-white/50" />
            <div className="absolute -right-2 -top-4 h-32 w-32 rounded-full border border-white/50" />
            <div className="relative rounded-[1.35rem] bg-white p-4 shadow-xl shadow-slate-900/10 sm:p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold tracking-[0.2em] text-[#0369a1]">FOLDDASH</p>
                  <p className="mt-1 text-sm font-semibold text-slate-800">Care, from pickup to fresh</p>
                </div>
                <span className="grid h-10 w-10 place-items-center rounded-full bg-[#eaf5f4] text-[#0369a1]"><Sparkles size={19} aria-hidden="true" /></span>
              </div>

              <div className="relative mt-5 flex h-40 items-end justify-center overflow-hidden rounded-2xl bg-[#edf5f3] px-4 pb-4 sm:h-48">
                <div className="absolute left-1/2 top-5 h-28 w-28 -translate-x-1/2 rounded-full bg-white/75 sm:top-7 sm:h-32 sm:w-32" />
                <div className="relative flex items-end gap-2.5">
                  <div className="grid h-20 w-14 -rotate-6 place-items-center rounded-[1.2rem] border border-white bg-[#d5e8e3] text-[#477d74] shadow-md sm:h-28 sm:w-24"><Shirt size={36} strokeWidth={1.3} aria-hidden="true" /></div>
                  <div className="grid h-28 w-16 place-items-center rounded-[1.2rem] border border-white bg-[#f3e7d6] text-[#9f7655] shadow-lg sm:h-36 sm:w-28"><Shirt size={42} strokeWidth={1.3} aria-hidden="true" /></div>
                  <div className="grid h-16 w-12 rotate-6 place-items-center rounded-[1.2rem] border border-white bg-[#dce2f2] text-[#6672a7] shadow-md sm:h-24 sm:w-20"><Shirt size={30} strokeWidth={1.3} aria-hidden="true" /></div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 divide-x divide-slate-100 rounded-xl bg-slate-50 py-3 text-center">
                <div><span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-400">You</span><span className="mt-1 block text-xs font-semibold text-slate-700">Schedule</span></div>
                <div><span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-400">We</span><span className="mt-1 block text-xs font-semibold text-slate-700">Care</span></div>
                <div><span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-400">Together</span><span className="mt-1 block text-xs font-semibold text-slate-700">All set</span></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section aria-label="FoldDash benefits" className="grid gap-4 sm:grid-cols-3">
      {benefits.map(({ icon: Icon, title, description }) => (
        <article key={title} className="flex gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-900/[0.02] sm:p-6">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#eaf5f4] text-[#0369a1]"><Icon size={20} strokeWidth={1.8} aria-hidden="true" /></span>
          <div><h2 className="text-sm font-semibold text-slate-900">{title}</h2><p className="mt-1.5 text-sm leading-6 text-slate-500">{description}</p></div>
        </article>
      ))}
    </section>

    <section>
      <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold tracking-[0.18em] text-[#0369a1]">CARE THAT FITS YOUR LIFE</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">Your clothes, in good hands.</h2>
        </div>
        <Link to="/services" className="inline-flex items-center gap-2 self-start text-sm font-semibold text-[#0369a1] transition hover:gap-3 sm:self-auto">
          View all services <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {services.map(({ icon: Icon, number, title, description, tone }) => (
          <Link key={title} to="/services" className="group rounded-2xl border border-slate-200 bg-white p-6 transition duration-200 hover:-translate-y-1 hover:border-slate-300 hover:shadow-xl hover:shadow-slate-900/[0.06] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0369a1] focus-visible:ring-offset-2 sm:p-7">
            <div className="flex items-start justify-between">
              <span className={`grid h-12 w-12 place-items-center rounded-2xl ${tone}`}><Icon size={22} strokeWidth={1.8} aria-hidden="true" /></span>
              <span className="text-xs font-semibold tracking-widest text-slate-300">{number}</span>
            </div>
            <h3 className="mt-8 text-lg font-semibold text-slate-900">{title}</h3>
            <p className="mt-2 min-h-[3rem] text-sm leading-6 text-slate-500">{description}</p>
            <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#0369a1]">Explore care <ArrowRight size={15} className="transition group-hover:translate-x-1" aria-hidden="true" /></span>
          </Link>
        ))}
      </div>
    </section>

    <section className="grid overflow-hidden rounded-[2rem] bg-[#102f32] text-white lg:grid-cols-[.9fr_1.1fr]">
      <div className="relative flex min-h-64 flex-col justify-center overflow-hidden p-7 sm:p-10 lg:p-12">
        <div className="absolute -left-20 -top-28 h-64 w-64 rounded-full border border-white/10" />
        <div className="absolute -left-4 -top-12 h-48 w-48 rounded-full border border-white/10" />
        <div className="relative">
          <p className="text-xs font-bold tracking-[0.18em] text-[#a3ded1]">THREE SIMPLE STEPS</p>
          <h2 className="mt-3 max-w-sm text-3xl font-bold leading-tight tracking-tight sm:text-4xl">A smoother routine starts here.</h2>
          <p className="mt-4 max-w-sm text-sm leading-6 text-slate-300">Spend less time managing laundry and more time on whatever comes next.</p>
        </div>
      </div>
      <div className="grid gap-0 bg-white p-6 text-slate-900 sm:p-8 lg:p-10">
        {steps.map((step, index) => (
          <div key={step.number} className={`flex gap-4 py-5 ${index < steps.length - 1 ? 'border-b border-slate-100' : ''}`}>
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#eaf5f4] text-sm font-bold text-[#0369a1]">{step.number}</span>
            <div><h3 className="text-sm font-semibold text-slate-900">{step.title}</h3><p className="mt-1.5 text-sm leading-6 text-slate-500">{step.description}</p></div>
          </div>
        ))}
      </div>
    </section>

    <section className="flex flex-col items-start justify-between gap-6 rounded-[1.75rem] border border-[#dcece8] bg-[#f0f7f5] p-7 sm:flex-row sm:items-center sm:p-10">
      <div className="max-w-2xl">
        <p className="text-xs font-bold tracking-[0.18em] text-[#0369a1]">READY WHEN YOU ARE</p>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Make room for a fresher routine.</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">Choose the care you need and arrange your first pickup online.</p>
      </div>
      <Link to="/orders/new" className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0369a1] px-5 py-3 text-sm font-semibold text-white shadow-md shadow-[#0369a1]/15 transition hover:bg-[#075985] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0369a1] focus-visible:ring-offset-2">
        Get started <ArrowRight size={17} aria-hidden="true" />
      </Link>
    </section>
  </div>
);
