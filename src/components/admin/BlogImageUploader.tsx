import {
  ArticleImageUploader,
  type ArticleUploadProps,
} from './ArticleImageUploader';

export default function BlogImageUploader(
  props: ArticleUploadProps & { url: string }
) {
  return <ArticleImageUploader {...props} bucket="blog-images" />;
}
