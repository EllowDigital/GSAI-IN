begin;
alter policy "Public read public buckets" on storage.objects using ((bucket_id = ANY (ARRAY['gallery'::text, 'events'::text, 'blog-images'::text, 'news-images'::text, 'certificates'::text, 'progress-media'::text, 'student-avatars'::text])));
commit;
