-- ============================================================================
-- musicbyfelix — Migration 0003: Initial Editorial & Configuration Seed
-- Note: Uses clearly labelled placeholders until genuine artist content is added.
-- Does NOT fabricate real collaborations, achievements, or client names.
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
  'Felix',
  'musicbyfelix',
  'Sound. Crafted with intention.',
  '[Placeholder Biography] Multi-genre music producer, arranger, and mixing engineer crafting cinematic textures, tactile rhythm, and spacious modern records.',
  '[Placeholder Full Biography] Edit this section in the Administrator Dashboard under Website Content to share your personal journey, studio evolution, and musical vision.',
  '[Placeholder Musical Background] Detail formal training, early instruments, and formative musical scenes from the Admin Dashboard.',
  '[Placeholder Production Philosophy] Every frequency, silence, and transient serves emotional clarity. Replace this copy with your studio ethos in /admin/content.',
  'Cinematic Electronic, Alternative R&B, Ambient Score, Modern Pop, Acoustic Fusion',
  '[Placeholder Experience] Update years active, studio capabilities, and selected highlights in /admin/content.',
  '[]'::jsonb,
  '[]'::jsonb,
  'studio@musicbyfelix.example',
  'Remote Worldwide / Studio Sessions',
  'Open for select production, mixing & scoring enquiries',
  'musicbyfelix — Sound. Crafted with intention.',
  'Explore original releases, curated playlists, production credits, and studio mixing services by musicbyfelix.',
  'Sound. Crafted with intention.',
  '© 2026 musicbyfelix. All rights reserved.'
)
ON CONFLICT (singleton_key) DO NOTHING;

INSERT INTO public.genres (name, slug, description)
VALUES
  ('Cinematic Electronic', 'cinematic-electronic', 'Atmospheric synthesis, textured percussion, and expansive soundscapes.'),
  ('Alternative R&B', 'alternative-rnb', 'Warm harmonic progressions, deep sub-bass, and intimate vocal staging.'),
  ('Ambient Score', 'ambient-score', 'Meditative acoustic and modular textures composed for picture and reflection.'),
  ('Modern Pop', 'modern-pop', 'Precision-crafted song architecture with contemporary punch and clarity.'),
  ('Instrumental', 'instrumental', 'Narrative-driven instrumental arrangements and sonic studies.'),
  ('Sound Design', 'sound-design', 'Bespoke foley, hybrid synthesis, and spatial audio design.')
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
    'music-production',
    'Full Music Production',
    'Music Production',
    'End-to-end record production from initial demo or voice memo to a release-ready master.',
    'Comprehensive sonic architecture including arrangement, sound selection, instrumentation, vocal production, and final mix coordination tailored to your artistic voice.',
    ARRAY['Custom instrumental & arrangement', 'Stem & multitrack organization', 'Revision rounds included', 'Mix & master ready delivery'],
    'Custom Project Quote',
    FALSE,
    '2–4 weeks per single',
    TRUE,
    TRUE,
    1
  ),
  (
    'mixing-and-mastering',
    'Mixing & Mastering',
    'Mixing & Mastering',
    'Translating raw multitracks into balanced, dynamic, streaming-ready records.',
    'Precision surgical EQ, tactile analog-style saturation, spatial depth, vocal clarity, and platform-calibrated mastering.',
    ARRAY['Stereo mixed & mastered WAV (24-bit)', 'Instrumental & acapella passes', 'TV/Performance mix', 'Streaming loudness check'],
    'Custom Project Quote',
    FALSE,
    '5–7 business days',
    TRUE,
    TRUE,
    2
  ),
  (
    'arrangement-and-instrumentation',
    'Arrangement & Instrumentation',
    'Arrangement',
    'Elevating songwriting with lush harmonic layering, rhythm programming, and dynamic pacing.',
    'Focused arrangement restructuring, string/synth layering, and rhythmic refinement to give core melodies emotional weight.',
    ARRAY['Annotated arrangement pass', 'Tracked stems', 'MIDI & tempo maps'],
    'Custom Project Quote',
    FALSE,
    '1–2 weeks',
    TRUE,
    TRUE,
    3
  ),
  (
    'background-scoring-sound-design',
    'Background Scoring & Sound Design',
    'Background Scoring',
    'Bespoke original scores and sonic identity for film, trailers, games, and brand films.',
    'Frame-accurate composition, custom foley, hybrid orchestration, and stem deliverables structured for seamless post-production.',
    ARRAY['Timecode-locked stereo & 5.1/stem mixes', 'Custom sonic motifs', 'Alt-length cutdowns'],
    'Custom Project Quote',
    FALSE,
    'Project dependent',
    TRUE,
    TRUE,
    4
  ),
  (
    'recording-and-vocal-production',
    'Recording & Vocal Production',
    'Recording',
    'Clean signal chains, comping, tuning transparency, and expressive vocal layering.',
    'Session guidance and surgical vocal editing designed to preserve human nuance while achieving commercial polish.',
    ARRAY['Comping & timing alignment', 'Clean dry & wet vocal stems', 'Harmony & ad-lib layering'],
    'Custom Project Quote',
    FALSE,
    '3–5 business days',
    FALSE,
    TRUE,
    5
  ),
  (
    'custom-collaboration',
    'Custom Production & Collaborations',
    'Collaboration Enquiries',
    'Co-writing, artist development, and long-form EP/album creative direction.',
    'Multi-track creative partnerships for emerging and established artists building cohesive sonic eras.',
    ARRAY['Cohesive sonic direction', 'Multi-track production slate', 'Dedicated studio sprints'],
    'Custom Project Quote',
    FALSE,
    'Custom timeline',
    FALSE,
    TRUE,
    6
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
    'Sound. Crafted with intention.',
    'MUSIC PRODUCER · COMPOSER · MIX ENGINEER',
    '[Placeholder Hero Copy] Independent sonic architecture, original releases, and bespoke studio production crafted in obsidian precision.',
    'Explore Catalogue',
    '/music',
    1
  ),
  (
    'home',
    'editorial_statement',
    'Every transient carries an intention.',
    'THE STUDIO PHILOSOPHY',
    '[Placeholder Statement] Built as an uncluttered listening house — stream unreleased studies, finished releases, and raw before-and-after mix translations directly at studio clarity.',
    'About Felix',
    '/about',
    2
  ),
  (
    'home',
    'booking_cta',
    'Let''s craft something enduring.',
    'STUDIO ENQUIRIES',
    'Commission custom production, mixing & mastering, or original background scoring for your next release or visual project.',
    'Book Studio Session',
    '/contact',
    3
  )
ON CONFLICT (page_key, section_key) DO NOTHING;

INSERT INTO public.social_links (platform, label, url, icon_name, is_visible, display_order)
VALUES
  ('Instagram', 'Instagram (Placeholder)', 'https://instagram.com', 'instagram', TRUE, 1),
  ('YouTube', 'YouTube (Placeholder)', 'https://youtube.com', 'youtube', TRUE, 2),
  ('Spotify', 'Spotify (Placeholder)', 'https://open.spotify.com', 'disc', TRUE, 3),
  ('SoundCloud', 'SoundCloud (Placeholder)', 'https://soundcloud.com', 'audio-lines', TRUE, 4)
ON CONFLICT DO NOTHING;
