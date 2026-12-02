<template>
  <v-app>
    <v-main>
      <div class="page-shell">
        <v-container class="workspace" max-width="1120">
          <header class="app-header">
            <div class="brand-mark" aria-hidden="true">ふ</div>
            <div>
              <p class="eyebrow">JAPANESE WRITING TOOL</p>
              <h1>Furigana Studio</h1>
              <p class="subtitle">Write naturally. Add readings in brackets.</p>
            </div>
          </header>

          <div class="editor-grid">
            <section class="editor-panel" aria-labelledby="input-heading">
              <div class="section-heading">
                <div>
                  <p class="eyebrow">01 / YOUR TEXT</p>
                  <h2 id="input-heading">Write a phrase</h2>
                </div>
                <v-btn variant="text" size="small" @click="loadExample">
                  Try an example
                </v-btn>
              </div>

              <v-textarea
                v-model="sourceText"
                aria-label="Japanese text with furigana readings in brackets"
                class="source-input"
                variant="outlined"
                rows="8"
                auto-grow
                no-resize
                hide-details
                placeholder="私[わたし]は日本語[にほんご]を勉強[べんきょう]しています。"
              />

              <div class="input-footer">
                <span>{{ sourceText.length }} characters</span>
                <span>Put a reading in [brackets] after kanji</span>
              </div>

              <div class="syntax-note">
                <p class="eyebrow">THE PATTERN</p>
                <div class="syntax-examples">
                  <span><code>山[やま]</code> one kanji</span>
                  <span><code>日本[にほん]</code> a kanji group</span>
                </div>
                <p>Each reading attaches to the kanji immediately before it.</p>
              </div>
            </section>

            <section class="preview-panel" aria-labelledby="preview-heading">
              <div class="section-heading">
                <div>
                  <p class="eyebrow">02 / LIVE RESULT</p>
                  <h2 id="preview-heading">Furigana preview</h2>
                </div>
                <v-btn
                  variant="tonal"
                  size="small"
                  :disabled="!sourceText"
                  @click="copyHtml"
                >
                  Copy HTML
                </v-btn>
              </div>

              <div class="preview-paper" aria-live="polite">
                <p v-if="parsedSegments.length" class="rendered-text">
                  <!-- Plain text stays unchanged; annotated segments become ruby. -->
                  <template v-for="(segment, index) in parsedSegments" :key="index">
                    <ruby v-if="segment.reading">
                      {{ segment.text }}<rt>{{ segment.reading }}</rt>
                    </ruby>
                    <span v-else>{{ segment.text }}</span>
                  </template>
                </p>
                <p v-else class="empty-preview">
                  Your sentence will appear here as you type.
                </p>
              </div>

              <div class="result-meta">
                <span>{{ furiganaCount }} reading{{ furiganaCount === 1 ? '' : 's' }}</span>
                <span>{{ kanjiCount }} kanji covered</span>
              </div>
              <p v-if="copyStatus" class="copy-status" role="status">{{ copyStatus }}</p>

              <details class="html-details">
                <summary>View ruby HTML</summary>
                <pre><code>{{ htmlOutput || 'The generated ruby markup will show here.' }}</code></pre>
              </details>
            </section>
          </div>

          <footer class="app-footer">
            <span>Square brackets become ruby readings.</span>
            <span>山[やま] → <ruby>山<rt>やま</rt></ruby></span>
          </footer>
        </v-container>
      </div>
    </v-main>
  </v-app>
</template>

<script>
import { computed, ref } from 'vue'

// Capture a contiguous kanji run followed by its non-empty bracketed reading.
const KANJI_READING_PATTERN = /([\u3400-\u4DBF\u4E00-\u9FFF々〆ヶ]+)\[([^\]]+)\]/g

function parseFurigana(source) {
  const segments = []
  let cursor = 0
  let match

  // Global regexes remember their last position, so each parse starts from the beginning.
  KANJI_READING_PATTERN.lastIndex = 0
  while ((match = KANJI_READING_PATTERN.exec(source)) !== null) {
    // Keep unannotated text between matches, such as kana and punctuation.
    if (match.index > cursor) {
      segments.push({ text: source.slice(cursor, match.index) })
    }

    segments.push({ text: match[1], reading: match[2] })
    cursor = KANJI_READING_PATTERN.lastIndex
  }

  if (cursor < source.length) {
    segments.push({ text: source.slice(cursor) })
  }

  return segments
}

// Escape user text before placing it in the copyable HTML string.
function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export default {
  name: 'App',
  setup() {
    const sourceText = ref('')
    const copyStatus = ref('')
    // Computed values update automatically as the textarea's reactive value changes.
    const parsedSegments = computed(() => parseFurigana(sourceText.value))
    const furiganaCount = computed(
      () => parsedSegments.value.filter((segment) => segment.reading).length
    )
    const kanjiCount = computed(() =>
      parsedSegments.value.reduce(
        (total, segment) => total + (segment.reading ? segment.text.length : 0),
        0
      )
    )
    // Build markup for copying; the live preview itself uses Vue's safe text bindings.
    const htmlOutput = computed(() =>
      parsedSegments.value
        .map((segment) => {
          const text = escapeHtml(segment.text)
          return segment.reading
            ? `<ruby>${text}<rt>${escapeHtml(segment.reading)}</rt></ruby>`
            : text
        })
        .join('')
    )

    function loadExample() {
      sourceText.value = '私[わたし]は今日[きょう]、日本語[にほんご]を勉強[べんきょう]しています。'
      copyStatus.value = ''
    }

    async function copyHtml() {
      if (!navigator.clipboard || !navigator.clipboard.writeText) {
        copyStatus.value = 'Clipboard access is unavailable. Select the HTML below to copy it.'
        return
      }

      try {
        await navigator.clipboard.writeText(htmlOutput.value)
        copyStatus.value = 'Ruby HTML copied.'
      } catch (error) {
        copyStatus.value = 'Could not copy automatically. Select the HTML below to copy it.'
      }
    }

    return {
      sourceText,
      copyStatus,
      parsedSegments,
      furiganaCount,
      kanjiCount,
      htmlOutput,
      loadExample,
      copyHtml
    }
  }
}
</script>

<style>
:root {
  font-family: 'DM Sans', 'Noto Serif JP', sans-serif;
  color: #23332f;
  background: #f5f7f3;
  font-synthesis: none;
  text-rendering: optimizeLegibility;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-width: 320px;
}

.page-shell {
  min-height: 100vh;
  background:
    radial-gradient(ellipse at 12% 0%, rgba(216, 233, 220, 0.62), transparent 34rem),
    #f5f7f3;
}

.workspace {
  padding-top: 64px;
  padding-bottom: 32px;
}

.app-header {
  display: flex;
  align-items: center;
  gap: 18px;
  margin-bottom: 42px;
}

.brand-mark {
  display: grid;
  width: 58px;
  height: 58px;
  flex: 0 0 58px;
  place-items: center;
  border-radius: 18px;
  background: #dcebe1;
  color: #26765c;
  font-family: 'Noto Serif JP', serif;
  font-size: 30px;
}

.eyebrow {
  margin: 0 0 7px;
  color: #6f8379;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.14em;
}

.app-header h1,
.section-heading h2 {
  margin: 0;
  color: #20342d;
  font-weight: 600;
  letter-spacing: -0.035em;
}

.app-header h1 {
  font-size: 28px;
  line-height: 1.2;
}

.subtitle {
  margin: 6px 0 0;
  color: #728078;
  font-size: 14px;
}

.editor-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 20px;
}

.editor-panel,
.preview-panel {
  min-width: 0;
  padding: 26px;
  border: 1px solid #e6ebe5;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.88);
  box-shadow: 0 12px 40px rgba(42, 69, 53, 0.045);
}

.section-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 20px;
}

.section-heading h2 {
  font-size: 18px;
}

.source-input {
  font-family: 'Noto Serif JP', serif;
}

.source-input textarea {
  min-height: 182px;
  font-size: 17px;
  line-height: 1.9;
}

.source-input .v-field {
  border-radius: 12px;
}

.input-footer {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-top: 9px;
  color: #859189;
  font-size: 11px;
}

.syntax-note {
  margin-top: 26px;
  padding: 16px;
  border-radius: 12px;
  background: #f5f8f4;
}

.syntax-examples {
  display: flex;
  flex-wrap: wrap;
  gap: 9px 18px;
  color: #566a60;
  font-size: 12px;
}

.syntax-examples code {
  margin-right: 4px;
  color: #257557;
  font-family: 'Noto Serif JP', serif;
  font-size: 15px;
}

.syntax-note > p:last-child {
  margin: 11px 0 0;
  color: #829087;
  font-size: 11px;
}

.preview-paper {
  display: flex;
  min-height: 245px;
  align-items: center;
  padding: 24px;
  border: 1px solid #e8eee8;
  border-radius: 13px;
  background-color: #fbfcfa;
  background-image: radial-gradient(#e7ece6 0.7px, transparent 0.7px);
  background-size: 14px 14px;
}

.rendered-text,
.empty-preview {
  width: 100%;
  margin: 0;
  color: #233d32;
  font-family: 'Noto Serif JP', serif;
  font-size: 27px;
  line-height: 2.4;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

ruby {
  ruby-position: over;
}

rt {
  color: #398267;
  font-family: 'Noto Serif JP', serif;
  font-size: 0.48em;
  letter-spacing: 0.04em;
}

.empty-preview {
  color: #a4afa8;
  font-size: 15px;
}

.result-meta {
  display: flex;
  gap: 18px;
  margin-top: 13px;
  color: #829087;
  font-size: 11px;
}

.copy-status {
  margin: 10px 0 0;
  color: #26765c;
  font-size: 12px;
}

.html-details {
  margin-top: 22px;
  color: #65756c;
  font-size: 12px;
}

.html-details summary {
  cursor: pointer;
  font-weight: 600;
}

.html-details pre {
  max-height: 150px;
  overflow: auto;
  margin: 12px 0 0;
  padding: 13px;
  border-radius: 9px;
  background: #f3f6f2;
  color: #385448;
  font-size: 11px;
  line-height: 1.6;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.app-footer {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 21px 3px 0;
  color: #849087;
  font-size: 11px;
}

.app-footer ruby {
  color: #4a6558;
  font-family: 'Noto Serif JP', serif;
  font-size: 14px;
}

@media (max-width: 760px) {
  .workspace {
    padding: 36px 16px 24px;
  }

  .app-header {
    margin-bottom: 28px;
  }

  .editor-grid {
    grid-template-columns: 1fr;
  }

  .editor-panel,
  .preview-panel {
    padding: 20px;
  }

  .app-footer {
    flex-direction: column;
  }
}
</style>
