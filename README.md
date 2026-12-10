# WAVE — Project Presentation
Static, responsive, 12-slide HTML presentation by ZAEROX / X10 THINK. No npm install, build command, API, external assets, or network connection required for local use.

## View locally
Extract the ZIP and open index.html in Chrome or Edge. Arrow keys or Space navigate; F toggles fullscreen; O opens slide overview; Home/End jump to the beginning/end. Mobile supports swipes and buttons.

## Deploy on Vercel
1. Extract the ZIP. Create a GitHub repository and upload the contents of WAVE_Presentation (index.html must be at the repository root).
2. Open Vercel, Add New > Project, and import that repository.
3. Use Other as the framework preset, no build command, and the root directory as output (leave default if static files are detected). Deploy.
4. Later, push edits to the same repository to redeploy.
Alternative: with Node.js installed, open a terminal in the extracted folder and run `npx vercel --prod`, following the prompts.

## Edit later
- slides.js: slide titles, copy, team names, mockups and diagrams.
- styles.css: layout, colors, animations and responsive rules.
- app.js: slide controls, keyboard, fullscreen and touch navigation.
- assets/wave.svg: illustrative wave mark; replace with official logo if available.
- index.html: page metadata and presentation shell.

## Notes
The on-screen phone mockups and visual mark are illustrative, not screenshots or the verified official logo. Connection capacities are project design limits. Feature descriptions are project scope, not proof of validated functionality. Architecture is conceptual, and actual integration status is not asserted. Review before formal assessment. Browser testing may vary; reduced motion and print styles included.
