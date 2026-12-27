-- Public asset URLs continue to work. Keep personal file metadata out
-- of the public storage listing, including legacy gallery/students paths.
set local lock_timeout = '3s';
alter policy "Public read public buckets" on storage.objects using (
  bucket_id in ('events','blog-images','news-images')
  or (bucket_id = 'gallery' and name not like 'students/%')
  or (bucket_id in ('gallery','certificates','student-avatars','progress-media')
      and (select public.is_academy_admin()))
);
