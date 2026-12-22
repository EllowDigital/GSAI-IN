import {
  ArticleImageUploader,
  type ArticleUploadProps,
} from './ArticleImageUploader';

export default function NewsImageUploader({
  imageUrl,
  ...props
}: ArticleUploadProps & { imageUrl: string | null }) {
  return (
    <ArticleImageUploader {...props} url={imageUrl} bucket="news-images" />
  );
}
