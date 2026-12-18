# Beaulieu Gestion Locative — Implementation Plan

## Status
Planning complete; implementation intentionally not started.

This document is the reset point for implementation. Follow it to prevent scope drift.

## Product goal
Build a responsive French-language property-management marketing site for Beaulieu Gestion Locative, targeting landlords and passive investors in Laval, Montréal-Nord, and the Rive-Nord. The primary conversion is a free portfolio audit opened through one shared modal. Add an informational `/contact` page for Marc Beaulieu without an email-capture form.

## Approved decisions
- New project using the existing Next.js App Router runtime; do not downgrade to Next.js 14 if the project is already on a newer version.
- Use TypeScript, Tailwind CSS, shadcn/ui, Lucide React, Framer Motion, React Hook Form, and Zod.
- Prefer Geist through `next/font/google`.
- Use a dark navy-led design with amber as the sole accent/CTA color.
- Add restrained glass effects to selected cards and overlays.
- Use locally generated placeholder image assets so they can be replaced later.
- Build desktop, tablet, and mobile layouts, including an accessible hamburger menu.
- Add subtle fade-in-up scroll animation, smooth scrolling, navbar scroll transition, mobile-menu motion, and back-to-top behavior.
- Use at least three audit CTA placements throughout the landing page.
- Every landing-page CTA opens the same audit modal.
- The audit modal may collect first name, email, and unit count because it is explicitly part of the requested prototype.
- The `/contact` page has no contact form and no email-capture flow; it provides direct contact information and can link back to the shared audit modal.
- No global state-management library. Use local state plus a small shared modal context/hook.
- Keep files focused and generally below approximately 600 lines.
- Current metrics, testimonials, certifications, legal claims, and FAQ answers are prototype examples and require review before production.

## Open items to review before production
- Replace provisional phone, email, social URLs, legal links, metrics, testimonials, certifications, and guarantees with verified business information.
- Review Québec legal terminology and claims such as legal-risk guarantees, guaranteed payments, and response guarantees.
- Connect the audit form to a real backend, CRM, email notification, or database when production behavior is required.
- Add privacy consent, privacy policy, terms, retention, spam protection, and Law 25 handling before collecting real leads.
- Re-test all text/background combinations after the first visual implementation, especially muted text on glass surfaces and amber controls.

## Design tokens

### Color tokens
Use CSS custom properties and Tailwind semantic classes. Components must not contain direct hex values.

| Token | Value | Use |
|---|---|---|
| `--background` | `#0B1220` | Main dark page background |
| `--surface` | `#111C2E` | Solid cards and section surfaces |
| `--primary` | `#F4F7FB` | Primary text and high-contrast content |
| `--muted` | `#A8B3C3` | Secondary text and metadata |
| `--accent` | `#E8A020` | CTA buttons, highlights, active states |

Supporting treatments:
- Borders use primary at low opacity.
- Glass surfaces use the surface token with controlled transparency and backdrop blur.
- Do not add decorative colors beyond this compact system unless contrast testing requires a semantic state color.
- If semantic success/error states are required, use them sparingly for feedback and validate contrast.

### Typography
- Primary family: Geist Sans.
- Optional Geist Mono only for small statistical/technical labels if necessary.
- Hero heading: responsive `text-4xl` to `text-7xl`, bold, tight tracking.
- Section headings: responsive `text-3xl` to `text-5xl`, bold, tight tracking.
- Card headings: `text-lg` to `text-xl`, semibold.
- Body: `text-base`, relaxed leading.
- Supporting labels: `text-sm`.
- CTA: semibold, responsive from `text-sm` to `text-lg`.

### Spacing
- Section padding: `py-16`, `md:py-20`, `lg:py-24`.
- Container: `px-4`, `sm:px-6`, `lg:px-8`, `max-w-7xl`.
- Card padding: `p-5`, `md:p-6`, `lg:p-8`.
- Standard gaps: `gap-4`, `gap-6`, `lg:gap-8`.
- Hero gap: `gap-8`, `lg:gap-16`.

### Radius
- Buttons and inputs: `rounded-lg`.
- Cards and panels: `rounded-2xl`.
- Badges: `rounded-full`.
- Modal: `rounded-2xl`.

### Shadows and glass
- Default cards: `shadow-sm`.
- Elevated/recommended cards: `shadow-md` or `shadow-xl`.
- Modal: `shadow-xl`.
- Glass recipe: translucent semantic surface, low-opacity primary border, backdrop blur, and restrained shadow.
- Use glass selectively on hero overlays, feature cards, pricing emphasis, and selected social-proof surfaces.

### Motion
- Default reveal: fade-in-up on viewport entry.
- Duration: 500–700ms.
- Easing: smooth ease-out.
- Repeated items: 80–120ms stagger.
- Navbar: transparent-to-opaque transition after approximately 80px scroll.
- Mobile menu: height/opacity transition.
- Respect `prefers-reduced-motion`.

## Content and section order

1. Sticky navbar with logo, desktop anchors, audit CTA, and accessible mobile hamburger menu.
2. Hero with navy background, subtle diagonal texture, headline, service-area label, audit CTA, trust microcopy, generated local visual, and rating overlay.
3. Trust bar with four key statistics.
4. Problem/benefits comparison with pain points, outcomes, and audit CTA.
5. Three-step process section.
6. Six-card features section.
7. Pricing cards and responsive comparison table.
8. Social proof: impact statistics, case studies, testimonials, and trust badges.
9. FAQ with shadcn Tabs and Accordion.
10. Final navy CTA banner with shared audit modal trigger.
11. Footer with navigation, direct contact details, social links, legal placeholders, and back-to-top control.
12. `/contact` informational page with direct contact details and no email-capture form.

## Component architecture

- `components/site-shell.tsx`: layout; composes navbar, modal, and children.
- `components/navbar.tsx`: shared; scroll state, mobile menu, anchor navigation, audit trigger.
- `components/site-logo.tsx`: shared logo mark and text.
- `components/audit-modal.tsx`: shared Dialog wrapper and success state.
- `components/audit-form.tsx`: React Hook Form + Zod prototype form.
- `components/motion-section.tsx`: shared Framer Motion viewport reveal.
- `components/hero-visual.tsx`: generated local image and rating overlay.
- `components/pricing-card.tsx`: reusable plan card.
- `components/comparison-table.tsx`: responsive plan comparison.
- `components/impact-stats.tsx`: reusable statistics display.
- `components/case-study-card.tsx`: before/after/result presentation.
- `components/testimonial-card.tsx`: testimonial presentation.
- `components/trust-badges.tsx`: styled prototype certification badges.
- `components/footer.tsx`: footer, contact details, social links, back-to-top.
- `components/sections/hero-section.tsx`: hero content.
- `components/sections/trust-bar.tsx`: trust metrics.
- `components/sections/benefits-section.tsx`: pain/outcome comparison.
- `components/sections/process-section.tsx`: three-step process.
- `components/sections/features-section.tsx`: service features.
- `components/sections/pricing-section.tsx`: pricing and comparison.
- `components/sections/social-proof-section.tsx`: proof composition.
- `components/sections/faq-section.tsx`: tabs and accordion.
- `components/sections/final-cta-section.tsx`: final conversion banner.
- `lib/modal-context.tsx`: shared modal state.
- `lib/site-content.ts`: editable content arrays and navigation data.
- `lib/validation.ts`: audit form schema.

## Planned file tree

```text
/
├── app/
│   ├── contact/
│   │   └── page.tsx
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── ui/
│   │   ├── accordion.tsx
│   │   ├── button.tsx
│   │   ├── dialog.tsx
│   │   ├── input.tsx
│   │   ├── label.tsx
│   │   ├── select.tsx
│   │   └── tabs.tsx
│   ├── sections/
│   │   ├── benefits-section.tsx
│   │   ├── faq-section.tsx
│   │   ├── features-section.tsx
│   │   ├── final-cta-section.tsx
│   │   ├── hero-section.tsx
│   │   ├── process-section.tsx
│   │   ├── pricing-section.tsx
│   │   ├── social-proof-section.tsx
│   │   └── trust-bar.tsx
│   ├── audit-form.tsx
│   ├── audit-modal.tsx
│   ├── case-study-card.tsx
│   ├── comparison-table.tsx
│   ├── footer.tsx
│   ├── hero-visual.tsx
│   ├── impact-stats.tsx
│   ├── motion-section.tsx
│   ├── navbar.tsx
│   ├── pricing-card.tsx
│   ├── site-logo.tsx
│   ├── site-shell.tsx
│   ├── testimonial-card.tsx
│   └── trust-badges.tsx
├── lib/
│   ├── modal-context.tsx
│   ├── site-content.ts
│   ├── utils.ts
│   └── validation.ts
├── public/
│   └── images/
│       ├── hero-property.png
│       └── owner-portrait.png
└── implementation-plan.md
```

## Build order and dependencies

1. **Design tokens and document shell** — update global tokens, Geist, metadata, viewport, and semantic HTML.
2. **shadcn primitives** — add only the Dialog, Input, Label, Select, Tabs, and Accordion primitives required by the plan.
3. **Shared infrastructure** — build modal context, audit modal/form, motion wrapper, and shared CTA trigger.
4. **Layout** — build site shell, logo, navbar, scroll behavior, mobile menu, and anchor IDs.
5. **Landing sections** — build hero, trust bar, benefits, process, features, pricing, social proof, FAQ, final CTA, and footer in order.
6. **Contact route** — add the informational contact page using the shared navbar/footer and modal trigger, with no form.
7. **Assets and SEO** — generate local visuals, add metadata, structured local-business information where appropriate, and ensure French locale.
8. **Verification** — test desktop, tablet, mobile, contrast, menu behavior, smooth scrolling, back-to-top, modal validation/success, responsive pricing table, and reduced-motion behavior.

## CTA rules

- Use a shared `AuditTrigger` abstraction.
- All landing CTA buttons open the same `AuditModal`.
- Minimum placements: navbar, hero, and final CTA banner.
- Additional placements: benefits section, pricing cards, and FAQ contact prompt may reuse the same modal.
- Avoid competing conversion paths on the landing page.
- The contact page may show direct phone/email links but must not add an email-capture form.

## Implementation quality rules

- No inline styles.
- No arbitrary Tailwind values unless technically necessary.
- No direct component hex values.
- Use semantic HTML and accessible ARIA labels/states.
- Keep all editable copy in `lib/site-content.ts`.
- Use typed props and avoid implicit `any`.
- Use local image paths, never external image URLs.
- Add reduced-motion handling.
- Keep each component focused and under approximately 600 lines.
- Do not add a database or email integration until explicitly requested.

## Section completion checklist

For each section:

- Mobile responsive.
- Tablet responsive.
- Desktop responsive.
- Uses design tokens only.
- Uses Framer Motion scroll animation where applicable.
- CTA behavior matches the shared modal rule.
- Accessible labels and keyboard behavior included.
- No placeholder lorem ipsum.
- Content remains easy to replace through typed content data.

## Final quality checklist

- [ ] Shared audit modal is used by all landing-page CTAs.
- [ ] At least three audit CTA placements exist.
- [ ] No competing landing-page conversion objective exists.
- [ ] Contact page exists and has no email-capture form.
- [ ] Geist is configured and applied consistently.
- [ ] Dark theme and amber accent use semantic tokens.
- [ ] Glass effects are restrained and contrast-tested.
- [ ] Desktop, tablet, and mobile layouts are responsive.
- [ ] Accessible hamburger menu is implemented.
- [ ] Smooth scrolling and back-to-top behavior work.
- [ ] Navbar transitions on scroll.
- [ ] Framer Motion animations respect reduced motion.
- [ ] React Hook Form + Zod validation exists in the audit modal.
- [ ] Audit modal success state exists.
- [ ] All required shadcn primitives are imported from `@/components/ui`.
- [ ] Lucide icons are imported correctly.
- [ ] No direct component hex values or inline styles remain.
- [ ] Metadata and French locale are optimized.
- [ ] Generated local image assets replace visual placeholders.
- [ ] Prototype claims are clearly isolated for later review.
- [ ] TypeScript has no implicit `any` or missing props.
```
