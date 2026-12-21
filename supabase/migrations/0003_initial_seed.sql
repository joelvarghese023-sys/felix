-- ============================================================================
-- musicbyfelix — Migration 0003: Felix Manoj Initial Seed Data
-- Authentic positioning as Music Producer, Music Programmer & Pianist
-- focused on film music and Malayalam cinema.
-- ============================================================================

INSERT INTO public.artist_settings (
  singleton_key,
  artist_name,
  wordmark_text,
  tagline,
  short_bio,
  full_bio,
  musical_background,
  production_philosophy,
  genres_influences,
  experience_summary,
  achievements,
  studio_photos,
  contact_email,
  location_label,
  availability_label,
  seo_title,
  seo_description,
  footer_text,
  copyright_notice
)
VALUES (
  'default',
  'Felix Manoj',
  'musicbyfelix',
  'Music. Crafted with emotion.',
  'Aspiring music producer with a strong musical foundation and 10+ years of keyboard experience. Completed a Master''s in Music Production from Mumbai Music Institute (MMI) in August 2026. Focused on Malayalam film music, Bollywood/Hindi pop, Indian contemporary, and cinematic production.',
  E'Aspiring music producer with a strong musical foundation and 10+ years of keyboard experience. Completed a Master''s in Music Production from Mumbai Music Institute (MMI) in August 2026.\n\nMy primary focus is Malayalam music, with a strong interest in Bollywood/Hindi pop, Indian contemporary and film-style production. I work with Logic Pro, MIDI programming, arrangement, VSTs, sound selection and basic mixing/mastering, and I am eager to develop further in advanced production, sound programming, sound design and professional studio workflows.\n\nStrong familiarity with Christian and contemporary worship music, including keyboard-based accompaniment, chordal arrangements and ensemble-oriented settings.',
  'Keyboard / Piano — 10+ Years. Strong foundation in chords, melodies, accompaniment and song structures, with experience applying keyboard knowledge to arrangement and production.',
  'I believe music is more than sounds and arrangements. Every melody, instrument and musical detail contributes to the emotion of a composition. My approach is centred around thoughtful arrangements, expressive instrumentation and creating sounds that serve the music.',
  'Malayalam Music · Malayalam Film Music · Bollywood / Hindi Pop · Indian Contemporary Music · Christian & Contemporary Worship · Cinematic / Film-style Production · Sound Programming · Sound Design',
  'To gain practical experience through a music production internship and learn directly from experienced producers, composers, musicians and engineers. I am open to different musical styles and eager to contribute while developing advanced production, sound programming, recording, arrangement, mixing and studio skills.',
  '[]'::jsonb,
  '[]'::jsonb,
  'ivoryechobyfelix@gmail.com',
  'Mumbai, Maharashtra',
  'Open to music production internships, collaborations & studio opportunities',
  'musicbyfelix — Felix Manoj | Aspiring Music Producer · Keyboardist · Programmer',
  'Portfolio of Felix Manoj (musicbyfelix) — aspiring music producer, keyboardist, and music programmer based in Mumbai, Maharashtra. MMI Master''s in Music Production (Aug 2026).',
  'Crafting sounds. Expressing emotions. Telling stories through music.',
  '© 2026 musicbyfelix · Felix Manoj. All rights reserved.'
)
ON CONFLICT (singleton_key) DO NOTHING;

INSERT INTO public.genres (name, slug, description)
VALUES
  ('Malayalam Film Music', 'malayalam-film-music', 'Contemporary Malayalam cinema arrangements, covers, and melodic studies.'),
  ('Background Score', 'background-score', 'Cinematic cues and atmospheric storytelling for film and visual media.'),
  ('Piano Instrumental', 'piano-instrumental', 'Piano-driven harmonies, motifs, and expressive solo arrangements.'),
  ('Contemporary Indian', 'contemporary-indian', 'South Indian melodic influences blended with Western harmony and rhythm.'),
  ('Sound Design', 'sound-design', 'Bespoke virtual instrument layering, MIDI programming, and sonic texture.'),
  ('Western Harmony', 'western-harmony', 'Classical and contemporary Western chordal foundations and voicings.')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.services (
  slug,
  title,
  category,
  short_summary,
  description,
  deliverables,
  price_label,
  show_price,
  turnaround_estimate,
  is_featured,
  is_visible,
  display_order
)
VALUES
  (
    'film-music-production',
    'Film Music Production',
    'Film Music',
    'Cinematic arrangements, musical storytelling and background scores.',
    'Collaborative production and arrangement support shaped around story, mood, and emotional clarity — blending Indian melodic sensibility with Western harmonic depth.',
    ARRAY['Cinematic arrangement drafts', 'Layered instrumentation & orchestration', 'Logic Pro 12 project & stem delivery', 'Iterative director/composer revisions'],
    'Custom Project Quote',
    FALSE,
    'Project dependent',
    TRUE,
    TRUE,
    1
  ),
  (
    'music-programming',
    'Music Programming',
    'Programming',
    'MIDI programming, virtual instruments, rhythms and arrangements.',
    'Detailed MIDI mockups, expressive virtual instrument performances, Indian and contemporary rhythm programming, and structured arrangement preparation in Logic Pro 12.',
    ARRAY['Expressive MIDI & virtual instrument tracks', 'Rhythm & percussion programming', 'Tempo-mapped Logic Pro stems', 'Ready-to-record arrangement beds'],
    'Custom Project Quote',
    FALSE,
    '3–7 business days',
    TRUE,
    TRUE,
    2
  ),
  (
    'piano-and-keys',
    'Piano',
    'Keys & Harmony',
    'Piano performance, harmonies, melodies and musical expression.',
    'Rooted in approximately 10 years of piano playing and Western musical foundations — expressive keyboard parts, chord voicings, and piano-led sketching for songs and scores.',
    ARRAY['Clean MIDI & stereo audio piano takes', 'Harmonic re-harmonization & voicings', 'Melodic sketches & motif exploration'],
    'Custom Project Quote',
    FALSE,
    '2–5 business days',
    TRUE,
    TRUE,
    3
  ),
  (
    'audio-production',
    'Audio Production',
    'Production Workflow',
    'Recording, editing, mixing and production workflows.',
    'Clean DAW session organization, vocal and instrument recording preparation, editing, balancing, and collaborative production workflows built in Logic Pro 12 with Waves and stock plugins.',
    ARRAY['Organized Logic Pro session & edits', 'Clean vocal/instrument comping', 'Balanced rough & final mix passes', 'Organized stereo & stem exports'],
    'Custom Project Quote',
    FALSE,
    '5–10 business days',
    TRUE,
    TRUE,
    4
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.website_sections (
  page_key,
  section_key,
  title,
  subtitle,
  body_markdown,
  cta_label,
  cta_href,
  display_order
)
VALUES
  (
    'home',
    'hero',
    'Music. Crafted with emotion.',
    'ASPIRING MUSIC PRODUCER · KEYBOARDIST · MUSIC PROGRAMMER',
    'Aspiring music producer with a strong musical foundation and 10+ years of keyboard experience. Completed a Master''s in Music Production from Mumbai Music Institute (MMI) in August 2026. Focused on Malayalam film music, Bollywood/Hindi pop, Indian contemporary, and cinematic production.',
    'Listen to Music',
    '/music',
    1
  ),
  (
    'home',
    'editorial_statement',
    'Emotion Over Everything.',
    'ARTISTIC DIRECTION',
    'I believe music is more than sounds and arrangements. Every melody, instrument and musical detail contributes to the emotion of a composition. My approach blends Malayalam film music sensibility, piano-driven harmonies, Indian rhythms, and Western instrumentation.',
    'About Felix',
    '/about',
    2
  ),
  (
    'home',
    'booking_cta',
    'Let''s craft something meaningful.',
    'COLLABORATIONS & OPPORTUNITIES',
    'Open to collaborating with music directors, composers, production houses, and independent artists across film music, programming, piano performance, and arrangements.',
    'Get in Touch',
    '/contact',
    3
  )
ON CONFLICT (page_key, section_key) DO NOTHING;

INSERT INTO public.social_links (platform, label, url, icon_name, is_visible, display_order)
VALUES
  ('Google Drive Portfolio', 'Google Drive Portfolio', 'https://drive.google.com/file/d/1mFrV_uvjl08Q3stWQ6IYsv6-PCZdWf7T/view?usp=drive_link', 'folder', TRUE, 1),
  ('Instagram', 'Instagram', 'https://instagram.com', 'instagram', TRUE, 2),
  ('YouTube', 'YouTube', 'https://youtube.com', 'youtube', TRUE, 3),
  ('Spotify', 'Spotify', 'https://open.spotify.com', 'disc', TRUE, 4)
ON CONFLICT DO NOTHING;
