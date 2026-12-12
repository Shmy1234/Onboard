# Evidence replay

The replay is an optional introduction on Ask. It shows why a recorded answer can cite multiple files and lets the reader open those lines in the same inspector used for their own questions. The supported and abstention examples remain available side by side as shortcuts to the ordinary Ask flow.

| Beat | Source shown in the UI | Static frame | Playing transition |
| --- | --- | --- | --- |
| Question | Recorded fixture result | The supported fixture question sits above the trail. The first of three stages is marked current. | Play holds this frame for 1,000 ms. |
| Excerpts | Recorded fixture result | Each distinct cited record gets one branch, an exact path and line number, and the lines from its exported excerpt. | The left branches draw over 380 ms. The excerpt beat stays on screen for 2,400 ms. |
| Answer | Recorded fixture result | The paths have converged, and the exported statements appear in their recorded order. | The right paths draw over 380 ms. Playback stops at the answer after the 400 ms closing beat. |

`python -m onboard export-web` writes `reference_answers`, `brief.evidence` and `excerpts` into the fixture JSON consumed by the web app. Onboard selects the first supported question citing more than one path when available. The bundled `sample_repo` scene uses “Where is the source code?” from `tests/fixtures/qa_gold.json`. The paths explain citation relationships. Their position and timing carry no retrieval score or performance unit.

- Play starts on request. Pause holds the last complete data state. Step advances one frame immediately, and Reset returns to the question. Transport buttons work with keyboard and touch. Focusing a source citation pauses playback so it remains available to inspect.
- Playback stops when the diagram leaves the viewport, the document becomes hidden, the view unmounts, or the motion preference changes. The reader can resume explicitly. With reduced motion, Step and Reset move between static frames.
- A small inline SVG draws connectors using `stroke-dashoffset` and `cubic-bezier(0.23, 1, 0.32, 1)`. One timeout is active during playback. The labels, source lines and statements are HTML. A status region announces the current beat, and an underlined step label remains legible in forced colors.
- Ordinary searches, navigation and citation inspection need immediate feedback. The replay uses no streaming text, soundtrack, frame loop or external asset.
