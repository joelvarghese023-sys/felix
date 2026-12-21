-- ============================================================================
-- musicbyfelix — Migration 0004: Update Default Profile to Felix Manoj
-- Safe idempotent update for existing installations seeded prior to profile input.
-- ============================================================================

UPDATE public.artist_settings
SET
  artist_name = 'Felix Manoj',
  wordmark_text = 'musicbyfelix',
  tagline = 'Music. Crafted with emotion.',
  short_bio = 'An emerging music producer and pianist with a passion for cinematic sound, expressive melodies and thoughtful arrangements. Exploring the intersection of Indian musical influences and Western musical expression through production, programming and sound.',
  full_bio = E'I''m Felix Manoj, a music producer, programmer and pianist based in Mumbai, India.\n\nMy musical journey began with the piano, an instrument I''ve been playing for around a decade. What started as a passion for playing music gradually evolved into a deeper interest in music production, arrangement, sound design and the art of musical storytelling.\n\nHaving completed my Master''s in Music Production from Mumbai Music Institute (MMI), I''ve developed a foundation in music production and programming, working primarily with Logic Pro.\n\nMy musical interests span across contemporary Indian music, Western harmonies, cinematic arrangements and film scores. I am particularly drawn to Malayalam film music and the way composers use melodies, instrumentation and sound to bring stories and emotions to life.\n\nI aspire to grow within the Indian film music industry, collaborating with musicians and composers, learning through practical experience and continually developing my own musical identity.',
  musical_background = 'My musical foundation comes from approximately ten years of piano playing and an appreciation for Western music. Over time, I developed an interest in music production, exploring how different instruments, harmonies and rhythms can come together to create a musical experience.',
  production_philosophy = 'I believe music is more than sounds and arrangements. Every melody, instrument and musical detail contributes to the emotion of a composition. My approach is centred around thoughtful arrangements, expressive instrumentation and creating sounds that serve the music.',
  genres_influences = 'Malayalam Film Music, Background Scores, Contemporary Indian Arrangements, Western Harmony, Piano-Driven Compositions, Sound Design',
  experience_summary = 'Master''s in Music Production — Mumbai Music Institute (MMI). Currently building practical experience in film music production, MIDI programming, and arrangement while open to assisting composers, production houses, and collaborating artists.',
  location_label = 'Mumbai, India',
  availability_label = 'Open to collaborations, production opportunities & industry experience',
  seo_title = 'musicbyfelix — Felix Manoj | Music Producer · Programmer · Pianist',
  seo_description = 'musicbyfelix is the portfolio of Felix Manoj — an emerging music producer, music programmer, and pianist based in Mumbai, India, focused on film music and Malayalam cinema.',
  footer_text = 'Crafting sounds. Expressing emotions. Telling stories through music.',
  copyright_notice = '© 2026 musicbyfelix · Felix Manoj. All rights reserved.'
WHERE singleton_key = 'default';

UPDATE public.website_sections
SET
  title = 'Music. Crafted with emotion.',
  subtitle = 'MUSIC PRODUCER · MUSIC PROGRAMMER · PIANIST',
  body_markdown = 'An emerging music producer and pianist with a passion for cinematic sound, expressive melodies and thoughtful arrangements. Exploring the intersection of Indian musical influences and Western musical expression through production, programming and sound.',
  cta_label = 'Listen to Music',
  cta_href = '/music'
WHERE page_key = 'home' AND section_key = 'hero';

UPDATE public.website_sections
SET
  title = 'Emotion Over Everything.',
  subtitle = 'ARTISTIC DIRECTION',
  body_markdown = 'I believe music is more than sounds and arrangements. Every melody, instrument and musical detail contributes to the emotion of a composition. My approach blends Malayalam film music sensibility, piano-driven harmonies, Indian rhythms, and Western instrumentation.'
WHERE page_key = 'home' AND section_key = 'editorial_statement';
