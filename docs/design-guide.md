# Pamoni design guide

Short rules for the Pamoni website, share images and social graphics. Read this before changing a page or making a graphic.

## Brand basics

- The name is **Pamoni**. Only the P is capitalised.
- Say **Organizer**, never Coordinator. Say **Verified**.
- Light theme only. No dark mode.
- Photos are real: Organizers' own photos, Sam's market photos, or real stock from Unsplash, Pexels or Nappy. Never AI-generated pictures.

## Colour

| Name | Hex | Use |
|---|---|---|
| Deep Pine | #0B3B2E | Brand colour, headings on cream, pine buttons, footer |
| Night Pine | #06241C | Headings, dark Organizer tools card |
| Leaf | #14664A | Links, WhatsApp buttons, focus outline |
| Sunburst Gold | #F2B632 | Main action buttons only (Browse, Join) |
| Light Gold | #F8CF63 | Small highlights on dark backgrounds |
| Warm Cream | #FBF7EE | Page background |
| Sand | #F1EADB | Soft panels, chips, icon circles |
| Charcoal | #1B211E | Body text |
| Slate | #5E6761 | Secondary text, hints, dates |
| Success | #166B3A | Confirmed, price down from last week |
| Clay Red | #B23A24 | Errors, price up from last week |

- Gold is for the one main action in a view. Do not use it for decoration.
- Text must reach 4.5:1 contrast against its background. Slate on cream passes; lighter greys do not.
- No coloured edge stripes on cards, no gradients used as decoration, no glow.

## Type

- Headings and buttons: **Plus Jakarta Sans** (700 or 800).
- Body, labels, forms: **Inter**.
- Scale: H1 36 to 60px, H2 28 to 40px, H3 17px, body 16px, secondary 14 to 15px, small labels 13px. Nothing below 13px.
- Body line height 1.5 to 1.6. Keep paragraphs under about 65 characters wide.
- Numbers use tabular figures so prices line up.

## Spacing and layout

- Spacing steps: 4, 8, 12, 16, 20, 24, 32, 48, 64px.
- Page side padding: 20px on phones, 32px on desktop. Content width up to 1184px; text pages up to 880px.
- One heading per section. Do not stack an eyebrow, a heading, a sentence, a button and a helper line before the content.
- One main action per card. Do not repeat the same button twice on one screen.
- Design for a 390px phone first, then check 320px and desktop 1366px.

## Buttons and links

- Buttons: 44px minimum height (48px for main actions), 10 to 12px corner radius, 700 weight.
- Primary: gold with Night Pine text. Secondary: pine with cream text. Quiet: outline with pine text.
- WhatsApp actions: Leaf background, white text, WhatsApp icon.
- Text links: Leaf, underlined, underline offset 3px.
- Every button and link needs a visible keyboard focus outline: 3px Leaf, 2px offset.

## Cards

- White or cream surface, 1px line in rgba(11,59,46,.09), radius 16 to 20px, soft shadow only.
- Cards hold real content only. No sample, placeholder or dummy items.
- Directory cards show the Organizer's area and city (for example Lokogoma, Abuja).

## Tap targets

- Every tap target is at least 44 by 44px, with at least 8px between neighbouring targets.
- When a link or icon looks small, keep the visible size and grow the tap area with an invisible pseudo-element. Never make the visible row, link or line height taller just to pass the rule.

## Forms

- Every field has a visible label. Placeholders are examples only.
- Errors sit under the field they belong to, in Clay Red, and focus moves to the first field with a problem.
- While sending, the button says "Sending..." and is disabled. Success and failure messages are shown in place, and failure always offers WhatsApp instead.

## Copy

- Short sentences, everyday words.
- No em or en dashes, no middle dots, no spaced slashes between words, no decorative dashes.
- No filler words such as serious, real, clear or working.
- No claims about things that are not true yet. Prices show only real reported data, or an honest empty state.
- Links shown to people have no trailing slash (usepamoni.com/rewagold).

## Never

- AI-generated images, AI-looking decoration, pill clutter, coloured edge stripes.
- Dark mode.
- The OPay account number anywhere on the site.
- The word "fintech" in public copy.
