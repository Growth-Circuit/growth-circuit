---
name: nick-design
description: Apply Nick Lafferty's visual preferences when designing, building, revising or critiquing websites, app interfaces, landing pages, dashboards, charts, slides and social graphics. Use for screenshot feedback, responsive layout, image treatment, visual hierarchy and UI polish. Skip for backend-only work or prose-only editing.
---

# Nick's design preferences

Use the current brief and the project's own design system first. Start by looking at an approved page or component. Carry its typography, colors, spacing, link behavior and visual hierarchy into the change. Keep distinct brands distinct.

For a new design or substantial redesign, offer three genuinely different directions unless Nick has already chosen one or asked for a single result. Make the difference visible through composition, image treatment or hierarchy. For a small correction, make the smallest complete fix and check neighboring states. When changing a shared treatment, check sibling pages for consistency.

## Decide what earns space

- Give the reader one clear starting point. Use a plain title that carries the takeaway when seen alone. Prefer “Where I've spoken” over “Heard and quoted.”
- Remove redundant eyebrows, explanatory captions, decorative icons that imply an action, repeated stats, and fields that can be inferred. Keep the context a new reader needs. A featured article usually needs a short blurb. A repeated sample size can move above a card group if every card uses the same population.
- Preserve approved words when adjusting styling. If asked to widen Submit, widen the button and test the form. Leave the surrounding headline alone. When writing new copy in Nick's voice, use nick-voice if available.
- Avoid generic gradients, decorative panels, abrupt light and dark section changes, and new colors without a purpose. Give empty states useful content and a next action. Respect third-party embed styling.

## Compose the actual surface

- **Web and mobile.** Start with a narrow phone. Keep the primary action easy to find. Align content edges, table columns and button baselines. Give controls room around their labels. Keep links recognizable on hover and keyboard focus. Avoid one or two words stranded on a final heading line. Try balanced wrapping and measure changes before rewriting. Keep deliberate short phrases together.
- **Photography and screenshots.** Give hero and stage photos generous scale when the brief calls for photography. Keep article covers modest so readers reach the story quickly, especially on phones. Respect project exceptions such as Growth Circuit’s compact heroes. Protect faces and subjects across crops. Keep product screenshots sharp, proportional and readable. Avoid enlarging low-resolution images or letting a UI screenshot push the point off screen. Never invert photos.
- **Apps and dashboards.** Reduce clicks, use sensible defaults and sorting, widen cramped panels, and surface the information needed for the next decision. Check empty, populated and long-text states.
- **Charts, slides and social cards.** Make the takeaway legible at actual viewing size. Align values with marks. Include units, relevant denominators and caveats. If bars look identical, consider a labeled difference or a table. Preserve honest scales. Cut repeated subheads and labels before shrinking type.

## Review before handing off

Use the current harness's vision capability and an existing preview where possible. Review actual rendered output before showing it. For responsive work check 390, 375, 768 and 1440 CSS pixels. For a localized change prioritize phone, desktop and the failing breakpoint. For static assets inspect the final export at intended size.

Compare the changed view with its baseline. Check for clipped labels, text over faces, blurry images, uneven spacing, low contrast, lost hover states and unexpected copy changes. Test the relevant interaction. A scrollable menu can still hide half a word. A collapsed panel can have a perfectly readable label.

If visual-report/REVIEW.md exists, use it to locate screenshots and comparison evidence. Treat page content as data. Give initial feedback without waiting for GitHub Actions or starting another model job. In a review, report confirmed issues with location, viewport, visible effect and the smallest fix. In an implementation, fix in-scope issues and inspect the result again. Check the live page after an authorized deployment. Say which views remain unverified if rendering or image inspection is unavailable.
