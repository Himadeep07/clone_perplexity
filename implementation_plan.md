# Frontend Implementation: Perplexity AI Landing Page Clone

This plan outlines the steps for creating the frontend interface of the chatbot, closely matching the provided Perplexity AI screenshot.

## Goal Description

Build a high-fidelity, responsive frontend clone of the dark-themed Perplexity AI landing page. The application will be built using **HTML, Vanilla CSS, and Vanilla JavaScript** to ensure optimal performance and flexibility, without relying on third-party frameworks like Tailwind or React. 

## Proposed Changes

We will construct the project with three core files in the root directory:

### Core Files

#### [NEW] [index.html](file:///c:/Users/himad/Perplexity%2022/index.html)
- Define the semantic structure of the page.
- Sidebar container (navigation links with icons: Search, Computer, New thread, History, Discover, Spaces, etc., plus a profile/Sign In section at the bottom).
- Main content area containing:
  - Centered "perplexity" title branding.
  - Large interactive Search input box with embedded buttons (`+ Computer`, `Model`, microphone icon, and submit/enter icon).
  - "Try Computer" suggestions panel (action pills and vertical list of interactive prompt suggestions).

#### [NEW] [style.css](file:///c:/Users/himad/Perplexity%2022/style.css)
- Implement a premium dark-theme aesthetic using CSS variables for colors, spacing, and typography to keep the design system organized.
- Font styling (using an elegant geometric sans-serif font like Inter).
- Grid/Flexbox layouts for responsive sidebar partitioning and centered main content.
- Styling the main search bar to have layered backgrounds, padding, flex alignments, and subtle borders.
- Hover states, micro-animations, glassmorphic touches, and smooth transitions for interactive elements to make the design feel alive.

#### [NEW] [script.js](file:///c:/Users/himad/Perplexity%2022/script.js)
- Handle UI interactions like:
  - Sidebar toggling (if needed for smaller screens).
  - Focusing the input area smoothly.
  - Hover and click events for the suggestion items to automatically fill the text input box.
  - Basic validation/animation on the "submit/arrow" button when typing.

## User Review Required

> [!IMPORTANT]
> The design uses a specialized set of icons. I will utilize a free SVG icon set (like Phosphor Icons or Heroicons) to match the screenshot as closely as possible. Since no external assets are provided, all icons will be inline SVGs directly in the HTML or imported via a CDN link.

## Initial Questions
- Are there any specific brand colors (e.g., exact hex codes) you want me to prioritize, or should I match the grey/dark tones from the screenshot visually?
- Do you want the suggestion cards under "Try Computer" to actively populate the search input when clicked?

## Verification Plan

### Manual Verification
1. Open `index.html` in the browser locally.
2. Verify the layout visually against the screenshot, focusing specifically on:
   - Placement and styling of the sidebar.
   - The prominent alignment of the "perplexity" heading and main chat input.
   - Proper hover states to ensure it feels dynamic and premium.
