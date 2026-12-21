-- ============================================================================
-- musicbyfelix — Migration 0004: Update Default Profile to Felix Manoj
-- Safe idempotent update for existing installations seeded prior to profile input.
-- ============================================================================

UPDATE public.artist_settings
SET
  artist_name = 'Felix Manoj',
  wordmark_text = 'musicbyfelix',
  tagline = 'Music. Crafted with emotion.',
  short_bio = 'Aspiring music producer with a strong musical foundation and 10+ years of keyboard experience. Completed a Master''s in Music Production from Mumbai Music Institute (MMI) in August 2026. Focused on Malayalam film music, Bollywood/Hindi pop, Indian contemporary, and cinematic production.',
  full_bio = E'Aspiring music producer with a strong musical foundation and 10+ years of keyboard experience. Completed a Master''s in Music Production from Mumbai Music Institute (MMI) in August 2026.\n\nMy primary focus is Malayalam music, with a strong interest in Bollywood/Hindi pop, Indian contemporary and film-style production. I work with Logic Pro, MIDI programming, arrangement, VSTs, sound selection and basic mixing/mastering, and I am eager to develop further in advanced production, sound programming, sound design and professional studio workflows.\n\nStrong familiarity with Christian and contemporary worship music, including keyboard-based accompaniment, chordal arrangements and ensemble-oriented settings.',
  musical_background = 'Keyboard / Piano — 10+ Years. Strong foundation in chords, melodies, accompaniment and song structures, with experience applying keyboard knowledge to arrangement and production.',
  production_philosophy = 'I believe music is more than sounds and arrangements. Every melody, instrument and musical detail contributes to the emotion of a composition. My approach is centred around thoughtful arrangements, expressive instrumentation and creating sounds that serve the music.',
  genres_influences = 'Malayalam Music · Malayalam Film Music · Bollywood / Hindi Pop · Indian Contemporary Music · Christian & Contemporary Worship · Cinematic / Film-style Production · Sound Programming · Sound Design',
  experience_summary = 'To gain practical experience through a music production internship and learn directly from experienced producers, composers, musicians and engineers. I am open to different musical styles and eager to contribute while developing advanced production, sound programming, recording, arrangement, mixing and studio skills.',
  contact_email = 'ivoryechobyfelix@gmail.com',
  location_label = 'Mumbai, Maharashtra',
  availability_label = 'Open to music production internships, collaborations & studio opportunities',
  seo_title = 'musicbyfelix — Felix Manoj | Aspiring Music Producer · Keyboardist · Programmer',
  seo_description = 'Portfolio of Felix Manoj (musicbyfelix) — aspiring music producer, keyboardist, and music programmer based in Mumbai, Maharashtra. MMI Master''s in Music Production (Aug 2026).',
  footer_text = 'Crafting sounds. Expressing emotions. Telling stories through music.',
  copyright_notice = '© 2026 musicbyfelix · Felix Manoj. All rights reserved.'
WHERE singleton_key = 'default';

UPDATE public.website_sections
SET
  title = 'Music. Crafted with emotion.',
  subtitle = 'ASPIRING MUSIC PRODUCER · KEYBOARDIST · MUSIC PROGRAMMER',
  body_markdown = 'Aspiring music producer with a strong musical foundation and 10+ years of keyboard experience. Completed a Master''s in Music Production from Mumbai Music Institute (MMI) in August 2026. Focused on Malayalam film music, Bollywood/Hindi pop, Indian contemporary, and cinematic production.',
  cta_label = 'Listen to Music',
  cta_href = '/music'
WHERE page_key = 'home' AND section_key = 'hero';

UPDATE public.website_sections
SET
  title = 'Emotion Over Everything.',
  subtitle = 'ARTISTIC DIRECTION',
  body_markdown = 'I believe music is more than sounds and arrangements. Every melody, instrument and musical detail contributes to the emotion of a composition. My approach blends Malayalam film music sensibility, piano-driven harmonies, Indian rhythms, and Western instrumentation.'
WHERE page_key = 'home' AND section_key = 'editorial_statement';

INSERT INTO public.social_links (platform, label, url, icon_name, is_visible, display_order)
SELECT
  'Google Drive Portfolio',
  'Google Drive Portfolio',
  'https://drive.google.com/file/d/1mFrV_uvjl08Q3stWQ6IYsv6-PCZdWf7T/view?usp=drive_link',
  'folder',
  TRUE,
  0
WHERE NOT EXISTS (
  SELECT 1 FROM public.social_links WHERE platform = 'Google Drive Portfolio'
);
