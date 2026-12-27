import { photoTypes, studentMediaExtension } from '@/utils/studentMedia';
import React, { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { User, Plus } from 'lucide-react';
import { supabase } from '@/services/supabase/client';
import { toast } from '@/components/ui/sonner';
import { mapSupabaseErrorToFriendly } from '@/utils/errorHandling';

interface StudentAvatarUploaderProps {
  url: string | null | undefined;
  onUploaded: (url: string) => void;
}

export default function StudentAvatarUploader({
  url,
  onUploaded,
}: StudentAvatarUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const inputFile = useRef<HTMLInputElement | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) {
      return;
    }
    const file = e.target.files[0];
    e.target.value = '';
    setUploading(true);
    try {
      const ext = await studentMediaExtension(file, 'avatar');
      const path = 'admin/' + crypto.randomUUID() + '.' + ext;
      const bucket = supabase.storage.from('student-avatars');
      const { error } = await bucket.upload(path, file, {
        cacheControl: '3600',
        upsert: false,
      });
      if (error) throw error;
      onUploaded(bucket.getPublicUrl(path).data.publicUrl);
    } catch (err: any) {
      const friendly = mapSupabaseErrorToFriendly(err);
      toast.error('Upload error: ' + (friendly?.message || err.message));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex gap-4 items-center">
      <div className="h-16 w-16 rounded-full bg-gray-100 flex items-center justify-center border">
        {url ? (
          <img
            src={url}
            alt="Avatar"
            className="h-full w-full object-cover rounded-full"
          />
        ) : (
          <User size={36} className="text-gray-400" />
        )}
      </div>
      <div>
        <Button
          type="button"
          onClick={() => inputFile.current?.click()}
          size="sm"
          variant="outline"
          disabled={uploading}
          className="rounded-full"
        >
          <Plus size={16} className="mr-1" />
          {uploading ? 'Uploading...' : url ? 'Change' : 'Upload'}
        </Button>
        <input
          type="file"
          accept={photoTypes}
          ref={inputFile}
          onChange={handleFileChange}
          className="hidden"
          disabled={uploading}
        />
      </div>
    </div>
  );
}
