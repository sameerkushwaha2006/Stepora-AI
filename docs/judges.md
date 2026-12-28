# Stepora AI • Demo notes

A student asks a friend how to apply for a scholarship. A screenshot shows the old page. A video shows the friend's answers. Stepora lets the student follow the path with their own answers, in their own language.

## Two-minute demonstration

1. **0–25 seconds** · On the local scholarship portal, record Apply → District → Preview using Kolkata. Show the saved steps. The district value stays out of the guide.
2. **25–50 seconds** · Reload, select Hindi and start the guide. Click Apply. Switch the layout to Duplicate and pick Howrah. Two Preview buttons appear. Point to the pause.
3. **50–75 seconds** · Choose Renamed. Read the proposed label, confirm it and click Review application. No application is submitted.
4. **75–105 seconds** · On the [cloud reader](https://stepora-guides.vercel.app/), create a sample link, open it in a second tab and search for জেলা. Revoke from the creator tab and refresh the reader.
5. **105–120 seconds** · Show the [checks](https://github.com/sameerkushwaha2006/Stepora-AI/pull/2/checks). Explain how the missing-button regression test clears District during a pause and expects guidance to return to District.

## Project description

Stepora AI turns a demonstrated browser task into an interactive guide. A Chrome extension highlights supported controls, waits for the learner and asks for help when labels change. Scholarship guides support English, Hindi and Bengali. Users can share approved steps through an expiring link. Local search matches a limited set of goals. The extension does not submit forms or record answers.

## Implementation

Codex helped build the TypeScript and React extension, inspect the saved step data, test changed layouts with Playwright and fix stale guidance after a selection was cleared. The hosted [interactive preview](https://stepora-ai-demo.vercel.app/) simulates playback. Use the unpacked extension for recording. The sandbox uses synthetic data and does not connect to a government portal.
