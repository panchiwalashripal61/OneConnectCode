---
version: alpha
name: IdeaProof
description: A bright, high-contrast startup system with bold editorial type, soft cards, and violet-accented calls to action.
colors:
  primary: "#0f172a"
  secondary: "#475569"
  tertiary: "#7c3aed"
  neutral: "#ffffff"
  surface: "#ffffff"
  on-surface: "#0f172a"
  error: "#ef4444"
  border: "#e1e7ef"
  muted-surface: "#f8fafc"
  accent-glow: "#c084fc"
  primary-contrast: "#ffffff"
typography:
  headline-display:
    fontFamily: Outfit
    fontSize: 96px
    fontWeight: 700
    lineHeight: 100.8px
    letterSpacing: -0.025em
  headline-lg:
    fontFamily: Outfit
    fontSize: 59px
    fontWeight: 600
    lineHeight: 71px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Outfit
    fontSize: 37px
    fontWeight: 600
    lineHeight: 44px
    letterSpacing: -0.012em
  headline-sm:
    fontFamily: Outfit
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.01em
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: 400
    lineHeight: 30px
    letterSpacing: -0.01em
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 400
    lineHeight: 23.8px
    letterSpacing: -0.012em
  body-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: -0.01em
  label-lg:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: -0.01em
  label-md:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: -0.01em
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.01em
  nav-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: -0.01em
rounded:
  none: 0px
  sm: 6px
  md: 12px
  lg: 16px
  xl: 20px
  full: 9999px
spacing:
  xs: 6px
  sm: 14px
  md: 24px
  lg: 36px
  xl: 128px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-contrast}"
    typography: "{typography.label-lg}"
    rounded: "{rounded.md}"
    padding: 10px 20px
    height: 46px
  button-secondary:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.primary}"
    typography: "{typography.label-lg}"
    rounded: "{rounded.md}"
    padding: 10px 20px
    height: 46px
  button-link:
    backgroundColor: transparent
    textColor: "{colors.tertiary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.none}"
    padding: 0px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    rounded: "{rounded.lg}"
    padding: 24px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.secondary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: 16px 20px
  chip:
    backgroundColor: "{colors.muted-surface}"
    textColor: "{colors.secondary}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
    padding: 6px 12px
---

# IdeaProof

## Overview
IdeaProof feels like a modern startup landing page aimed at founders, product teams, and anyone validating an idea quickly. The tone is confident, energetic, and conversion-driven, with a strong editorial headline paired with friendly utility messaging. The layout is spacious and airy, but the oversized type and glowing purple accents keep it visually punchy rather than quiet.

## Colors
- **Primary (#0f172a):** A deep navy ink used for the main logo, body copy, navigation text, and the strongest headline contrast. It gives the interface a serious, trustworthy backbone.
- **Secondary (#475569):** A muted slate used for supporting text, secondary navigation, and helper copy. It softens the system without losing readability.
- **Tertiary (#7c3aed):** A vivid violet accent used for the active navigation state, prominent CTA emphasis, and brand energy. This is the signature action color in the interface.
- **Neutral (#ffffff):** Clean white used for the page base, cards, and button text on dark fills. It keeps the composition bright and minimal.
- **Surface (#ffffff):** Card and control surfaces remain white, reinforcing a lightweight SaaS aesthetic.
- **Border (#e1e7ef):** A pale cool border used to separate light components without creating heavy visual noise.
- **Muted Surface (#f8fafc):** A soft off-white tone for subtle utility surfaces and chips, helping secondary elements recede.
- **Accent Glow (#c084fc):** Used as a diffuse purple glow around the input/CTA area to create depth and spotlight the primary conversion area.
- **Error (#ef4444):** Reserved for validation and destructive states; not prominent in the screenshot but needed for a complete system.

## Typography
The system pairs **Outfit** for display and heading use with **Inter** for all reading and UI copy. Outfit provides the bold, geometric personality seen in the hero headline, while Inter keeps navigation, buttons, and helper text crisp and highly legible.

- **Headline display / large headings:** Heavy, tightly tracked Outfit with strong negative letter spacing. These titles are oversized and assertive, meant to dominate the page and create a strong first impression.
- **Headline medium and small:** Still Outfit, but slightly less dramatic for section headings and supporting UI headlines. The hierarchy remains punchy and modern.
- **Body styles:** Inter at 14px is the baseline reading size, with a relaxed line height for short marketing paragraphs and microcopy. The tone is clear, approachable, and optimized for scanning.
- **Labels and navigation:** Inter at 13–14px with medium or semibold weight is used for buttons, nav items, and inline actions. Uppercase styling is not used; instead, clarity comes from weight and spacing.
- **Letter spacing:** Headings use tight negative tracking for a sleek editorial feel, while body copy stays close to neutral tracking for readability.

## Layout
The page uses a centered, fixed-max-width hero composition with generous whitespace around the main message. Content is stacked vertically and aligned to the center, which keeps the landing page focused on the conversion flow rather than dense information density.

Spacing follows a simple, roomy rhythm: 6px for fine adjustments, 14px and 24px for common UI gaps, 36px for section separation, and a very large 128px value for major vertical breathing room. Cards and action areas use ample internal padding so they feel premium and touch-friendly.

Navigation is horizontally distributed across the top with a clear brand block on the left, core links in the center, and account/primary action controls on the right. The result is a balanced SaaS landing structure with strong visual stability.

## Elevation & Depth
Depth is subtle but intentional. Instead of heavy shadows everywhere, the system relies on white-on-white surfaces, thin borders, and selective shadowing to guide attention.

The primary CTA cluster uses a soft purple glow to indicate focus and importance. Cards use a light border and layered shadow treatment to separate them from the background without looking bulky. Overall, the interface feels lightly elevated rather than materially heavy.

## Shapes
The shape language is soft and modern, with 12px radii on buttons and inputs and 16px radii on cards. This creates a friendly SaaS feel without drifting into overly playful softness.

Pills and status chips use full rounding for a clean, compact look. The system avoids sharp angles on interactive surfaces, which keeps the brand approachable and polished.

## Components
- **Primary button (`button-primary`):** Dark navy fill with white text, semibold Inter, 10px 20px padding, and a 46px height. This is the strongest CTA style and should be used for the main conversion action only. Keep the shadow present to preserve emphasis.
- **Secondary button (`button-secondary`):** White fill with navy text and a subtle border. Use for less prominent but still actionable controls, especially in the header or support actions.
- **Link button (`button-link`):** Violet text with no container chrome. Use for inline prompts and tertiary calls to action where weight should stay low.
- **Cards (`card`):** White surfaces with 16px rounding and 24px padding. Cards should feel airy and content-first, with minimal borders and restrained shadowing.
- **Inputs (`input`):** White, softly rounded fields with muted placeholder and helper text. Use generous horizontal padding and keep labels or icons lightweight so the input remains clean.
- **Chips (`chip`):** Small full-pill labels with muted backgrounds and secondary text. These should support status, metadata, or lightweight categorization.
- **Navigation items:** Use Inter at 14px with quiet contrast, reserving violet for active or hovered states. Active nav items should feel understated but clearly selected.
- **Hero CTA cluster:** The combined input-plus-button pattern is a signature component. Keep the input left-aligned and the action button visually dominant, with a subtle glow or elevated treatment around the whole group.
- **Avatars and social proof:** Circular avatar stacks and star ratings are compact, inline credibility devices. Keep them small, tightly spaced, and visually secondary to the headline.

## Do's and Don'ts
- Do keep headlines large, bold, and tightly tracked to preserve the editorial startup feel.
- Do use violet sparingly for key actions, active states, and spotlight moments.
- Do preserve the spacious vertical rhythm; let the layout breathe.
- Do prefer soft white cards with minimal borders and restrained depth.
- Don't introduce bright secondary accent colors that compete with the brand violet.
- Don't make buttons overly rounded or pill-shaped unless they are chips or badges.
- Don't clutter the hero area with too many CTAs or supporting details.
- Don't use heavy shadows or dense surfaces that would fight the light, airy background.