import React, { useEffect, useState } from 'react';
import { Check, Info } from 'lucide-react';
import { PLANS } from '../lib/catalog';
import { updatePageMeta } from '../lib/router';
import { AppLink, Breadcrumbs } from '../components/Layout';
import { useApp } from '../components/AppContext';

export function PricingPage() {
  const { capabilities, user } = useApp();
  const [currency, setCurrency] = useState<'USD' | 'INR'>('USD');

  useEffect(() => {
    updatePageMeta(
      'Pricing — ShipCheck',
      'Compare Free and proposed Pro allowances in USD and INR. No hidden charges; checkout stays disabled until live billing is approved.'
    );
  }, []);

  const rows = [
    { label: 'Active projects', free: '1 project (manual)', pro: '5 projects' },
    { label: 'Repository analyses', free: 'Up to 5 analyses', pro: 'Up to 100 / month' },
    { label: 'Full report downloads', free: 'Up to 2 downloads', pro: 'Up to 100 / month' },
    { label: 'GitHub Actions sync', free: 'Manual & public preview', pro: 'Connected SHA-matched sync' },
    { label: 'AI explanations (redacted)', free: 'Up to 5 / month', pro: '50 / month' },
    { label: 'Reading & exporting at limit', free: 'Always available', pro: 'Always available' },
  ];

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-12">
      <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Pricing' }]} />

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#101128] dark:text-[#FAF9F5]">
            Plans and usage limits
          </h1>
          <p className="mt-3 text-base text-[#46485E] dark:text-[#B6B9D1]">
            One transparent configuration drives both this page and in-app allowances. You can always read and export existing reviews even after reaching a limit.
          </p>
        </div>

        {/* Interactive Currency Segmented Control */}
        <div
          role="group"
          aria-label="Display currency"
          className="inline-flex p-1 rounded-lg bg-[#F2F1EB] dark:bg-[#181B36] border border-[#DCDAD0] dark:border-[#262947] self-start"
        >
          {(['USD', 'INR'] as const).map((cur) => (
            <button
              key={cur}
              type="button"
              onClick={() => setCurrency(cur)}
              aria-pressed={currency === cur}
              className={`h-9 px-4 rounded-md text-sm font-semibold transition-colors ${
                currency === cur
                  ? 'bg-[#FFFFFF] dark:bg-[#12142B] text-[#101128] dark:text-[#FAF9F5]'
                  : 'text-[#46485E] dark:text-[#B6B9D1] hover:text-[#101128] dark:hover:text-[#FAF9F5]'
              }`}
            >
              {cur}
            </button>
          ))}
        </div>
      </div>

      {!capabilities.billingConfigured && (
        <div className="mt-8 p-4 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] flex items-start gap-3 text-sm text-[#46485E] dark:text-[#B6B9D1]">
          <Info className="w-4 h-4 text-[#3545E8] dark:text-[#8B96FF] shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            <strong className="text-[#101128] dark:text-[#FAF9F5]">Illustrative pricing:</strong> Pro rates shown below are proposed pilot pricing. Paid checkout is intentionally disabled until live payment products and webhook verification are configured. No card is required.
          </p>
        </div>
      )}

      {/* Plan Cards */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
        {PLANS.map((plan) => {
          const price = currency === 'USD' ? `$${plan.priceUsdMonthly}` : `₹${plan.priceInrMonthly}`;
          return (
            <div
              key={plan.id}
              className={`rounded-xl border p-6 sm:p-8 flex flex-col justify-between bg-[#FFFFFF] dark:bg-[#12142B] ${
                plan.id === 'pro'
                  ? 'border-[#3545E8] dark:border-[#5262FF]'
                  : 'border-[#DCDAD0] dark:border-[#262947]'
              }`}
            >
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-2xl font-bold text-[#101128] dark:text-[#FAF9F5]">{plan.name}</h2>
                  {plan.isProposed && (
                    <span className="text-xs font-medium text-[#3545E8] dark:text-[#8B96FF]">Proposed</span>
                  )}
                </div>
                <p className="mt-1 text-sm text-[#46485E] dark:text-[#B6B9D1]">{plan.audience}</p>
                <div className="mt-6 flex items-baseline gap-1.5">
                  <span className="font-display text-5xl font-bold tabular-nums text-[#101128] dark:text-[#FAF9F5]">
                    {price}
                  </span>
                  <span className="text-sm text-[#46485E] dark:text-[#B6B9D1]">/ month</span>
                </div>
                {currency === 'INR' && plan.priceInrMonthly > 0 && (
                  <p className="mt-1 text-xs text-[#46485E] dark:text-[#B6B9D1]">
                    Approximate illustrative INR equivalent of ${plan.priceUsdMonthly} USD.
                  </p>
                )}

                <ul className="mt-7 space-y-3 text-sm text-[#101128] dark:text-[#FAF9F5]">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#3545E8] dark:text-[#8B96FF] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8">
                {plan.id === 'free' ? (
                  <AppLink
                    href={user ? '/projects' : '/auth?next=/welcome'}
                    className="h-11 px-5 rounded-lg bg-[#3545E8] hover:bg-[#2836C9] text-[#FAF9F5] text-sm font-semibold inline-flex items-center justify-center w-full"
                  >
                    {user ? 'Open workspace' : 'Start with Free'}
                  </AppLink>
                ) : (
                  <button
                    type="button"
                    disabled
                    aria-describedby="pro-checkout-note"
                    className="h-11 px-5 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#F2F1EB] dark:bg-[#181B36] text-[#46485E] dark:text-[#B6B9D1] text-sm font-semibold w-full cursor-not-allowed"
                  >
                    Checkout disabled (illustrative plan)
                  </button>
                )}
                {plan.id === 'free' ? (
                  <p className="mt-2 text-xs text-[#46485E] dark:text-[#B6B9D1]">
                    No credit card required · Existing reports always stay readable.
                  </p>
                ) : (
                  <p id="pro-checkout-note" className="mt-2 text-xs text-[#46485E] dark:text-[#B6B9D1]">
                    Interested in pilot access? <AppLink href="/contact" className="text-[#3545E8] dark:text-[#8B96FF] hover:underline">Contact us</AppLink> to request a workspace override.
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Aligned Comparison Table */}
      <div className="mt-14 hidden sm:block">
        <h2 className="font-display text-2xl font-bold text-[#101128] dark:text-[#FAF9F5] mb-5">
          Allowance breakdown
        </h2>
        <div className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#DCDAD0] dark:border-[#262947] bg-[#F2F1EB] dark:bg-[#181B36]">
                <th className="py-3.5 px-5 font-semibold text-[#101128] dark:text-[#FAF9F5]">Allowance</th>
                <th className="py-3.5 px-5 font-semibold text-[#101128] dark:text-[#FAF9F5]">Free</th>
                <th className="py-3.5 px-5 font-semibold text-[#101128] dark:text-[#FAF9F5]">Pro (proposed)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCDAD0] dark:divide-[#262947]">
              {rows.map((r) => (
                <tr key={r.label}>
                  <td className="py-3.5 px-5 font-medium text-[#101128] dark:text-[#FAF9F5]">{r.label}</td>
                  <td className="py-3.5 px-5 tabular-nums text-[#46485E] dark:text-[#B6B9D1]">{r.free}</td>
                  <td className="py-3.5 px-5 tabular-nums text-[#101128] dark:text-[#FAF9F5]">{r.pro}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
