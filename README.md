# Enrico C. Orallo – Portfolio

A cinematic deep-sea portfolio for Enrico C. Orallo. Scroll through the projects, skills, experience, and education; the depth gauge, drifting marine life, mythic sea creatures, pointer-lit water, and content reveals respond to the dive.
The visual style pairs a calm underwater palette with crisp photography, readable typography, and a compact navigation menu on mobile.

## Run it in VS Code
1. Install **VS Code**, then open this folder (`File > Open Folder…`).
2. Install the **Live Server** extension (VS Code will suggest it).
3. Right-click `index.html` and choose **Open with Live Server**. It opens at `http://127.0.0.1:5500`.
   (You can also just double-click `index.html`; everything works without a server.)

## Files
- `index.html`: portfolio content and accessible section navigation.
- `css/styles.css`: ocean visual system, responsive layout, and reduced-motion styles.
- `js/config.js`: your email, LinkedIn, GitHub, and the feedback endpoint.
- `js/app.js`: scroll-driven depth lighting, project interactions, and feedback form.
- `assets/`: portfolio pictures and game preview images, including the hero profile photo and TESDA certificate.

## Try these
- Scroll to dive deeper; the depth gauge and ocean colors follow your position.
- Move your pointer underwater to reveal the surroundings with the light.
- Use the menu button on narrow screens to reach each section.
- Open project cards for more detail and tap a message bottle to read it.
- Open the White Space and CodesWill7 cards and choose **View visual preview** to see a game scene or title art.
- The ocean starts in deep teal and shifts toward midnight blue as you descend.
- Watch the light currents drift, guide the desktop light with your pointer, and reveal content as you explore.
- Look for the manta ray, jellyfish, leviathan, and kraken drifting behind the page.
- A new original deep-sea visitor glides across the background every five seconds.
- Submit feedback, then open `index.html?admin` to see locally saved feedback.

## Receive feedback from real visitors
Saved feedback stays in the visitor's own browser unless you connect an endpoint:
1. Create a free form at https://formspree.io and copy its URL.
2. Paste it into `feedbackEndpoint` in `js/config.js`.
Without an endpoint, visitors get a button that opens a pre-filled email to you.

## Publish it
Upload the folder to GitHub Pages, Netlify, or Vercel. No build step is needed.
