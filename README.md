# learn-english

> [中文版](README.zh.md)

## Start here

**Main course: [English for Software Meetings: From Reading Subtitles to Giving Updates](dev-meeting-english/README.md)**

This course is for software engineers in China who attend English stand-ups and weekly meetings with subtitles. School grammar from primary to senior high is merged into 24 lessons by topic. Each topic is tagged by how often it appears in real meetings: must learn, common, recognize only, or not needed. Seven meeting scenarios, subtitle drills, and checkpoint tests support the grammar.

1. [Study plan: 16 weeks, 50 minutes a day](dev-meeting-english/00-study-plan.md)
2. [How to read meeting subtitles](dev-meeting-english/01-how-to-read-subtitles.md)
3. [Grammar index (G01–G24)](dev-meeting-english/grammar/README.md)
4. [Meeting scenarios (M01–M07)](dev-meeting-english/meetings/README.md)

## Sentence practice

Open `/practice/` from the learning directory. Type the English in chunks or as a full sentence, then rate your recall to schedule review. Each round prioritizes due items and adds up to ten new sentences. Progress is local until sign-in. Cross-device sync requires the shared Supabase configuration and the `docs_sentence_practice` section of [schema.sql](docs-site/supabase/schema.sql).

## References still in use

| Resource | Notes |
| --- | --- |
| [Meeting phrases](meeting-english-phrases.md) | Generated from meeting subtitles and kept in sync with the Meeting project |
| [Meeting frequent words](meeting-frequent-words.md) | Same source |
| [Complete meeting vocabulary](meeting-complete-vocabulary.md) | Every word that appeared in meetings |
| [Pronunciation basics](zero-to-work-english/01-发音入门/README.md) | Phonetic symbols, stress, and linking |
| [1000 frequent words](zero-to-work-english/99-词汇表/1000高频词.md) | General vocabulary |
| [Numbers, years, months, and weekdays](numbers-years-months-weekdays.md) | Reading numbers and dates |
| [Platform demo script](demo-platform.md) | Demo material |

## Archived material

For archived courses, material unique to those courses, and the lessons that replace them, see [Where the Old Materials Went](dev-meeting-english/README.md#where-the-old-materials-went).

## Document navigation

When you open a document link or switch documents, the left navigation expands the current section and centers the highlighted entry when there is enough room to scroll. The document content does not move. On mobile, open the navigation drawer to see the current entry.

## Supabase health check

1. Run [health-check.sql](docs-site/supabase/health-check.sql) in the running project's Supabase SQL Editor, even if you installed the previous version. The function echoes a random integer without reading or writing user data.
2. Verify that the GitHub Actions repository secrets `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` point to that project. Use the public client key, not an admin key.
3. Once the [workflow](.github/workflows/supabase-health.yml) is on the default branch, run **Supabase health check** manually for an immediate check. The date selects one pseudo-random UTC window (00:13, 04:27, 08:43, or 12:51); the other three triggers do not contact the database. GitHub may delay or skip scheduled runs. A request failure or challenge mismatch fails the check. Restore a paused project in the dashboard first.

Health checks do not guarantee that a free project stays active. GitHub may also disable scheduled workflows in public repositories after 60 days without repository activity.

## Document audio

The docs site shows an audio panel below every Markdown title. Generated recordings read each available Chinese prompt once, followed by the matching English example three times with the slow `en-US-MichelleNeural` voice.

Generate one document after installing `edge-tts` and FFmpeg:

```sh
npm --prefix docs-site run audio:document -- "path/to/lesson.zh.md"
```

Generate every eligible document incrementally:

```sh
npm --prefix docs-site run audio:all
```

Speech segments are cached in `docs-site/.audio-cache`, and finished MP3 files are written to `docs-site/public/audio/documents`.
