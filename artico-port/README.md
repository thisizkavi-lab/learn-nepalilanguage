# Artico vocabulary port
This uses the original Artico vocabulary React components and all 78 topic groups at source commit 0eefeb5fdcaadcdb4df4ae3dcdc99ba0b2823d36. The overlays adapt the visible language hierarchy and playback; vector artwork, motion, raster artwork and English recordings continue to use original concept keys. No unrelated Artico courses are copied into the deployed site.

The build maps the existing 4,210 Nepali records to Artico terms within each topic. It preserves source IDs and exposes unmatched original records as additional Nepali vocabulary. The remaining 101 unmatched concepts have explicit draft equivalents; validation rejects missing mappings. Ambiguous entries are not silently guessed. See the generated vocabulary-coverage.json for exact counts and missing terms. Country names, selected numerals, action terms and local calendar additions are editorial draft adaptations.

Nepali playback prefers pre-generated Google Cloud Gemini TTS MP3s from the approved audio cache. Missing clips continue to use eSpeak NG as a provisional fallback. Both are synthetic speech, not native-speaker recordings. English reference audio reuses Artico's actual MP3s. The teaching-language switch currently uses the English/Japanese support available in Artico; other language preferences explicitly fall back to English. Full multilingual glosses and native review remain separate content work.

The build stages the existing site, retains the original vocabulary page as vocabulary-archive.html, and redirects ordinary vocabulary links into the existing course at index.html#vocabulary. Saved-reading and legacy progress remain available. No original corpus files are overwritten. The branch workflow produces a preview artifact and deploys only on main after build validation; visual and linguistic QA are still required before production merge.

The course sidebar opens the Artico vocabulary inside its main reading area. A same-origin embedded frame isolates Artico CSS from the course, while the parent owns the URL, teaching-language choice, menu, and theme preference. Old Artico-port URLs redirect to the integrated course. Browser smoke checks verify navigation and representative country, number, and body lesson renders before publication.

Artwork modules are included synchronously in the Nepali vocabulary build to avoid blank per-topic lazy-load stages. Exact renderer lookup retains the original Artico raster fallback when a vector is absent. This increases the initial vocabulary JavaScript download (not the main course load); existing offscreen/reduced-motion animation behavior remains unchanged. Smoke tests check actual SVG geometry, dimensions, running motion and recall in the reported idiom topic, not just the artwork container. Nepali vocabulary text uses Rajdhani with a Devanagari fallback, and longer expressions use a smaller medium-weight type size.

The reading and writing pages use Yatra One for Devanagari content, including writing prompts, typed drafts and tracing worksheets. English UI typography is unchanged. The archived vocabulary also uses Rajdhani for Nepali terms.


## Generate Gemini Nepali pronunciation (local, opt-in)

The existing vocabulary controls play static MP3s; no Cloud credentials or paid API calls run in the website or ordinary GitHub deployments. The generator uses Google's Cloud Text-to-Speech API, model `gemini-2.5-flash-tts`, locale `ne-NP` (preview language), voice `Kore`, and a measured teaching prompt. See [Google's Gemini TTS documentation](https://cloud.google.com/text-to-speech/docs/gemini-tts). Verify natural Nepali pronunciation before generating the complete corpus.

1. Create/select a billing-enabled Google Cloud project and install the Google Cloud CLI and Node.js 22+. From a local terminal, run:

   ```sh
   export GOOGLE_CLOUD_PROJECT=YOUR_PROJECT_ID
   gcloud services enable texttospeech.googleapis.com --project="$GOOGLE_CLOUD_PROJECT"
   gcloud auth application-default login
   gcloud auth application-default set-quota-project "$GOOGLE_CLOUD_PROJECT"
   ```

   Your identity must be authorized to use the API and the quota project. Never commit credential files, tokens, or API keys.
2. After the first deployment containing this integration, run from the repository root:

   ```sh
   node artico-port/generate-gemini-audio.mjs --lesson 8 --limit 10
   node artico-port/generate-gemini-audio.mjs --lesson 8 --limit 10 --generate
   ```

   The first command previews the work without authenticating or spending money. The second makes up to ten paid synthesis requests for missing clips. Use `--manifest _site/vocab/nepali-audio-jobs.json` to use a locally built manifest instead of the published one. The generator checks manifest settings and filenames, writes each MP3 atomically, skips existing valid clips and stops on API failure. Resume by rerunning the same command. Inspect the files in `artico-port/gemini-audio/` and listen to them before approving.
3. Generate additional batches with `--limit 100 --generate` or select `--lesson N`. Only when you have reviewed pronunciation and budget, omit the lesson filter and use `--all --generate` to produce all remaining unique vocabulary clips. Each request is billable; Google's pricing and quotas may change. Commit only the approved MP3s in the cache directory and push. The build selects matching clips by a hash of the synthesis settings and spoken text; missing clips keep the old fallback. Unchanged cache files survive future deployments. The generated `vocab/vocabulary-coverage.json` reports Gemini versus fallback coverage.

Offline contract tests: `node --test artico-port/gemini-tts.test.mjs`. These do not validate live service access or pronunciation. Reading paragraph audio remains the separate browser speech feature.
