import { PublicSkeleton } from '@/components/public/PublicLoading';
import { publicDate } from '@/utils/publicDate';
import { SmartImage } from '@/components/ui/smart-image';
import { useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, Share2, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { publicBlog } from '@/hooks/usePublicContent';
import { useQuery } from '@tanstack/react-query';
import { ContentUnavailable } from '@/components/public/ContentUnavailable';
import { sharePage } from '@/utils/sharePage';
import Seo from '@/components/seo/Seo';

import InternalLinksBlock from '@/components/common/InternalLinksBlock';
import { generateArticleStructuredData } from '@/utils/seoUtils';
import { injectContextualInternalLinks } from '@/utils/internalLinking';
import { sanitizeHtmlForClient } from '@/utils/browserSanitizeHtml';

export default function BlogPost() {
  const { id } = useParams<{ id: string }>();
  const {
    data: post,
    isLoading: loading,
    isFetching,
    error,
    refetch,
  } = useQuery(publicBlog(id ?? ''));
  const rawContent = post?.content || '';

  const enrichedContent = useMemo(
    () => injectContextualInternalLinks(rawContent),
    [rawContent]
  );

  const sanitizedContent = useMemo(
    () =>
      sanitizeHtmlForClient(enrichedContent, {
        allowedTags: [
          'p',
          'br',
          'strong',
          'em',
          'u',
          'h1',
          'h2',
          'h3',
          'h4',
          'h5',
          'h6',
          'ul',
          'ol',
          'li',
          'a',
          'img',
          'blockquote',
          'pre',
          'code',
          'span',
          'div',
        ],
        allowedAttributes: {
          a: ['href', 'title', 'target', 'rel', 'class'],
          img: ['src', 'alt', 'title', 'class'],
          '*': ['class'],
        },
      }),
    [enrichedContent]
  );

  const getReadingTime = (content: string) => {
    const wordsPerMinute = 200;
    const words = content.replace(/<[^>]*>/g, '').split(/\s+/).length;
    const minutes = Math.ceil(words / wordsPerMinute);
    return `${minutes} min read`;
  };

  const handleShare = () =>
    sharePage(post?.title ?? '', post?.description ?? '');

  if (loading) return <PublicSkeleton label="post" layout="detail" />;
  if (!post)
    return (
      <ContentUnavailable
        title="Blog post"
        archive="/blogs"
        label="Blog"
        failed={!!error}
        pending={isFetching}
        onRetry={() => void refetch()}
      />
    );

  const articleStructuredData = generateArticleStructuredData(
    {
      id: post.id,
      title: post.title,
      description: post.description,
      content: post.content,
      published_at: post.published_at,
      image_url: post.image_url,
      author: post.created_by || 'Ghatak Sports Academy India',
    },
    'blog'
  );

  const blogWebPageStructuredData = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: post.title,
    description:
      post.description ||
      `Read ${post.title} from Ghatak Sports Academy India.`,
    url: `https://ghataksportsacademy.com/blog/${post.id}`,
    inLanguage: 'en-IN',
    isPartOf: {
      '@type': 'WebSite',
      name: 'Ghatak Sports Academy India™',
      url: 'https://ghataksportsacademy.com',
    },
    about: {
      '@type': 'Thing',
      name: 'Martial arts training and fitness',
    },
    primaryImageOfPage: post.image_url || undefined,
  };

  const blogSpeakableStructuredData = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: post.title,
    url: `https://ghataksportsacademy.com/blog/${post.id}`,
    speakable: {
      '@type': 'SpeakableSpecification',
      cssSelector: ['h1', 'article p:first-of-type'],
    },
  };

  const blogFaqStructuredData = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'Where can I find all martial arts programs?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'You can explore all available programs on the All Programs page at https://ghataksportsacademy.com/programs.',
        },
      },
      {
        '@type': 'Question',
        name: 'How can I contact Ghatak Sports Academy India?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Use the contact section on the homepage or call +91 63941 35988 for enquiries and trial classes.',
        },
      },
    ],
  };

  return (
    <>
      <Seo
        title={`${post.title} | Ghatak Sports Academy India™`}
        description={
          post.description ||
          `Read ${post.title} - Latest blog post from Ghatak Sports Academy India, your premier martial arts training institute.`
        }
        image={post.image_url || undefined}
        imageAlt={post.title}
        canonical={`/blog/${post.id}`}
        type="article"
        publishDate={post.published_at || undefined}
        modifiedDate={post.published_at || undefined}
        structuredData={[
          articleStructuredData,
          blogWebPageStructuredData,
          blogSpeakableStructuredData,
          blogFaqStructuredData,
        ]}
      />

      <div className="min-h-dvh bg-ink-deep relative overflow-hidden">
        <div className="public-page-container pt-5 sm:pt-8 pb-20 reading-page">
          <div className="max-w-7xl mx-auto">
            <Link className="intro-crumb hover:text-ember" to="/blogs">
              <ArrowLeft aria-hidden className="size-4" />
              Back to Blogs
            </Link>
            {/* Header */}
            <header className="mb-10">
              <h1 className="gs-title">{post.title}</h1>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-bone/70 mb-8 border-b border-bone/10 pb-8">
                {post.published_at && (
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-ember" />
                    <span className="text-sm font-medium">
                      {publicDate(post.published_at)}
                    </span>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-ember" />
                  <span className="text-sm font-medium">
                    {getReadingTime(post.content)}
                  </span>
                </div>

                {post.created_by && (
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-ember" />
                    <span className="text-sm font-medium">
                      by {post.created_by}
                    </span>
                  </div>
                )}

                <Button
                  onClick={handleShare}
                  variant="ghost"
                  size="sm"
                  className="ml-auto min-h-11 text-ember hover:text-ember hover:bg-ember/10"
                >
                  <Share2 className="h-4 w-4 mr-2" />
                  Share
                </Button>
              </div>

              {post.description && (
                <div className="gs-card p-5 sm:p-6">
                  <p className="text-bone/75 text-lg leading-relaxed italic">
                    "{post.description}"
                  </p>
                </div>
              )}
            </header>

            {/* Featured Image */}
            {post.image_url && (
              <div className="mb-12">
                <div className="aspect-video w-full overflow-hidden rounded-2xl  border border-bone/10">
                  <SmartImage
                    src={post.image_url}
                    alt={post.title}
                    imgClassName="object-cover"
                    loading="eager"
                    sizes="(min-width: 1000px) 900px, 94vw"
                    {...{ fetchpriority: 'high' }}
                  />
                </div>
              </div>
            )}

            {/* Content */}
            <article className="prose prose-lg max-w-none prose-invert prose-headings:text-bone prose-p:text-bone/75 prose-strong:text-bone prose-li:text-bone/75 prose-a:text-ember hover:prose-a:text-ember">
              <div
                className="leading-relaxed"
                dangerouslySetInnerHTML={{
                  __html: sanitizedContent,
                }}
              />
            </article>

            {/* Call to Action */}
            <InternalLinksBlock
              title="More from the academy"
              items={[
                {
                  to: '/blogs',
                  label: 'All Blog Articles',
                  description:
                    'Browse every martial arts and fitness article from our academy.',
                },
                {
                  to: '/programs',
                  label: 'Training Programs',
                  description:
                    'Explore Karate, Taekwondo, Boxing, MMA, and other programs.',
                },
                {
                  to: '/events',
                  label: 'Upcoming Events',
                  description:
                    'Check tournaments, workshops, and academy events.',
                },
                {
                  to: '/locations/lucknow',
                  label: 'Lucknow Academy Location',
                  description:
                    'See training location details, timings, and contact info.',
                },
              ]}
            />

            <div className="mt-16 p-8 bg-gradient-to-br from-ember/10 to-ember/10 rounded-3xl border border-bone/10 backdrop-blur-md relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-ember/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />

              <div className="relative z-10">
                <h3 className="text-2xl font-bold text-bone mb-3">
                  Ready to Start Your Martial Arts Journey?
                </h3>
                <p className="text-bone/60 mb-6 max-w-2xl">
                  Join Ghatak Sports Academy India and train with certified
                  professional coaches. Transform your life through discipline
                  and strength.
                </p>
                <Button
                  asChild
                  className="bg-ember text-ember-foreground border-0 hover:bg-ember-strong "
                  size="lg"
                >
                  <Link to="/contact">Contact Us Today</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
