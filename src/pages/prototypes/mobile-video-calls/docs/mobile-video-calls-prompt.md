# Mobile Video Calls — Prompt

Build a phone + tablet mobile Video Calls prototype (`mobile-video-calls`) in `mattermost-proto-playground`, referencing:

- Figma node `1270-54723` (Video-Calling)
- Figma node `1-7` (Calls — DM UX Improvements)
- Figma node `3455-23173` (Mobile CallCard post variants)

Carry over full webapp (`video-calls` on `main`: PR #84, PR #117, PR #133) functionality using Google Meet mobile app ergonomics for phone + tablet layouts, bottom sheets, minimized call bar / PiP, and a companion mobile UX spec doc.

## Key design directions

- **Feature parity** with desktop `video-calls`: 3 axes (Conversation / Phase / Surface), 4 server feature combos, Video / Audio / Phone modes, 2–10 participants, in-between video & connection states, recording, host controls, reactions, chat, participants, call info, call settings.
- **Cross-app PiP & persistent widget** (3-phase series): Phase 1 Answer Intent, Phase 2 Persistent In-app Widget, Phase 3 Cross-app PiP — extended from audio calls to cover both video and audio.
- **DM Calls UX reference**: grounds 1:1 DM phone-call ergonomics across audio and video.
- **Google Meet mobile app** as the reference for mobile ergonomics.
- **Phone (`393×852` portrait) + Tablet (`1024×768` landscape)** form factors with responsive layouts.
- **No guided walkthrough** (`guided-walkthrough` skill is out of scope).
