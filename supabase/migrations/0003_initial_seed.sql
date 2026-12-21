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
  'An emerging music producer and pianist with a passion for cinematic sound, expressive melodies and thoughtful arrangements. Exploring the intersection of Indian musical influences and Western musical expression through production, programming and sound.',
  E'I''m Felix Manoj, a music producer, programmer and pianist based in Mumbai, India.\n\nMy musical journey began with the piano, an instrument I''ve been playing for around a decade. What started as a passion for playing music gradually evolved into a deeper interest in music production, arrangement, sound design and the art of musical storytelling.\n\nHaving completed my Master''s in Music Production from Mumbai Music Institute (MMI), I''ve developed a foundation in music production and programming, working primarily with Logic Pro.\n\nMy musical interests span across contemporary Indian music, Western harmonies, cinematic arrangements and film scores. I am particularly drawn to Malayalam film music and the way composers use melodies, instrumentation and sound to bring stories and emotions to life.\n\nI aspire to grow within the Indian film music industry, collaborating with musicians and composers, learning through practical experience and continually developing my own musical identity.',
  'My musical foundation comes from approximately ten years of piano playing and an appreciation for Western music. Over time, I developed an interest in music production, exploring how different instruments, harmonies and rhythms can come together to create a musical experience.',
  'I believe music is more than sounds and arrangements. Every melody, instrument and musical detail contributes to the emotion of a composition. My approach is centred around thoughtful arrangements, expressive instrumentation and creating sounds that serve the music.',
  'Malayalam Film Music, Background Scores, Contemporary Indian Arrangements, Western Harmony, Piano-Driven Compositions, Sound Design',
  'Master''s in Music Production — Mumbai Music Institute (MMI). Currently building practical experience in film music production, MIDI programming, and arrangement while open to assisting composers, production houses, and collaborating artists.',
  '[]'::jsonb,
  '[]'::jsonb,
  'studio@musicbyfelix.example',
  'Mumbai, India',
  'Open to collaborations, production opportunities & industry experience',
  'musicbyfelix — Felix Manoj | Music Producer · Programmer · Pianist',
  'musicbyfelix is the portfolio of Felix Manoj — an emerging music producer, music programmer, and pianist based in Mumbai, India, focused on film music and Malayalam cinema.',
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
    'MUSIC PRODUCER · MUSIC PROGRAMMER · PIANIST',
    'An emerging music producer and pianist with a passion for cinematic sound, expressive melodies and thoughtful arrangements. Exploring the intersection of Indian musical influences and Western musical expression through production, programming and sound.',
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
  ('Instagram', 'Instagram', 'https://instagram.com', 'instagram', TRUE, 1),
  ('YouTube', 'YouTube', 'https://youtube.com', 'youtube', TRUE, 2),
  ('Spotify', 'Spotify', 'https://open.spotify.com', 'disc', TRUE, 3),
  ('SoundCloud', 'SoundCloud', 'https://soundcloud.com', 'audio-lines', TRUE, 4)
ON CONFLICT DO NOTHING;
