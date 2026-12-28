import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Calendar, Share2, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/services/supabase/client';
import { toast } from 'sonner';
import Seo from '@/components/seo/Seo';
import { motion } from 'framer-motion';
import InternalLinksBlock from '@/components/common/InternalLinksBlock';
import { generateArticleStructuredData } from '@/utils/seoUtils';
import { injectContextualInternalLinks } from '@/utils/internalLinking';
import { sanitizeHtmlForClient } from '@/utils/browserSanitizeHtml';
import { ACADEMY_CONTACT_EMAIL } from '@/config/contact';

interface NewsItem {
  id: string;
  title: string;
  short_description: string | null;
  date: string;
  image_url: string | null;
  status: string | null;
  created_by: string | null;
}

export default function NewsDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [news, setNews] = useState<NewsItem | null>(null);
  const [loading, setLoading] = useState(true);
  const rawNewsContent = news?.short_description || news?.title || '';

  const enrichedNewsContent = useMemo(
    () => injectContextualInternalLinks(rawNewsContent, 3),
    [rawNewsContent]
  );

  const sanitizedNewsContent = useMemo(
    () =>
      sanitizeHtmlForClient(enrichedNewsContent, {
        allowedTags: ['p', 'br', 'strong', 'em', 'a', 'span'],
        allowedAttributes: {
          a: ['href', 'title', 'target', 'rel', 'class'],
          '*': ['class'],
        },
      }),
    [enrichedNewsContent]
  );

  useEffect(() => {
    if (!id) return;

    const fetchNews = async () => {
      try {
        const { data, error } = await supabase
          .from('news')
          .select('*')
          .eq('id', id)
          .single();

        if (error) throw error;
        setNews(data);
      } catch (error) {
        console.error('Error fetching news:', error);
        toast.error('Failed to load news article');
        navigate('/');
      } finally {
        setLoading(false);
      }
    };

    fetchNews();
  }, [id, navigate]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const handleShare = async () => {
    if (navigator.share && news) {
      try {
        await navigator.share({
          title: news.title,
          text: news.short_description || '',
          url: window.location.href,
        });
      } catch (error) {
        copyToClipboard();
      }
    } else {
      copyToClipboard();
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success('Link copied to clipboard!');
  };

  if (loading) {
    return (
      <div className="min-h-dvh bg-ink-deep relative overflow-hidden">
        <div className="public-page-container pt-9 sm:pt-14 pb-20">
          <div className="max-w-7xl mx-auto">
            <div className="animate-pulse space-y-8">
              <div className="h-8 bg-bone/10 rounded w-3/4"></div>
              <div className="aspect-video bg-bone/10 rounded-2xl"></div>
              <div className="space-y-4">
                <div className="h-4 bg-bone/10 rounded w-full"></div>
                <div className="h-4 bg-bone/10 rounded w-full"></div>
                <div className="h-4 bg-bone/10 rounded w-2/3"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!news) {
    return (
      <div className="min-h-dvh bg-ink-deep flex items-center justify-center relative overflow-hidden">
        {/* Decorative Background */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-ember/20 rounded-full blur-[100px]" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-ember/20 rounded-full blur-[100px]" />
        </div>

        <div className="text-center relative z-10">
          <h1 className="text-3xl font-normal text-bone mb-4 font-display uppercase">
            News article not found
          </h1>
          <Button
            onClick={() => navigate('/')}
            variant="outline"
            className="border-bone/20 text-bone hover:bg-bone/10 hover:text-ember"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Go Back Home
          </Button>
        </div>
      </div>
    );
  }

  const newsStructuredData = generateArticleStructuredData(
    {
      id: news.id,
      title: news.title,
      description: news.short_description,
      content: news.short_description || news.title,
      published_at: news.date,
      image_url: news.image_url,
      author: news.created_by || 'Ghatak Sports Academy India',
    },
    'news'
  );

  const newsWebPageStructuredData = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: news.title,
    description:
      news.short_description ||
      `Read the latest update from Ghatak Sports Academy India: ${news.title}.`,
    url: `https://ghataksportsacademy.com/news/${news.id}`,
    inLanguage: 'en-IN',
    isPartOf: {
      '@type': 'WebSite',
      name: 'Ghatak Sports Academy India™',
      url: 'https://ghataksportsacademy.com',
    },
    about: {
      '@type': 'Thing',
      name: 'Martial arts academy news and updates',
    },
    primaryImageOfPage: news.image_url || undefined,
  };

  const newsSpeakableStructuredData = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: news.title,
    url: `https://ghataksportsacademy.com/news/${news.id}`,
    speakable: {
      '@type': 'SpeakableSpecification',
      cssSelector: ['h1', 'article p:first-of-type'],
    },
  };

  const newsFaqStructuredData = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'Where can I see upcoming academy events?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Visit https://ghataksportsacademy.com/events to view all upcoming events, workshops, and tournament announcements.',
        },
      },
      {
        '@type': 'Question',
        name: 'How do I start training at Ghatak Sports Academy India?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Go to the contact section on the homepage and request a trial class, or call +91 63941 35988 for direct support.',
        },
      },
    ],
  };

  return (
    <>
      <Seo
        title={`${news.title} | Ghatak Sports Academy India™`}
        description={
          news.short_description ||
          `Read the latest news: ${news.title} from Ghatak Sports Academy India, your premier martial arts training institute.`
        }
        canonical={`/news/${news.id}`}
        type="article"
        publishDate={news.date}
        modifiedDate={news.date}
        structuredData={[
          newsStructuredData,
          newsWebPageStructuredData,
          newsSpeakableStructuredData,
          newsFaqStructuredData,
        ]}
      />

      <div className="min-h-dvh bg-ink-deep relative overflow-hidden">
        {/* Decorative Background */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-ember/10 rounded-full blur-[100px]" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-ember/10 rounded-full blur-[100px]" />
        </div>

        <div className="public-page-container pt-9 sm:pt-14 pb-20 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="max-w-7xl mx-auto"
          >
            {/* Navigation */}
            <div className="mb-8">
              <Button
                onClick={() => navigate('/news')}
                variant="ghost"
                className="mb-4 text-bone/60 hover:text-ember hover:bg-bone/5"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to News
              </Button>
            </div>

            {/* Header */}
            <header className="mb-10">
              <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
                <h1 className="text-3xl md:text-5xl font-normal text-bone leading-tight font-display uppercase">
                  {news.title}
                </h1>
                {news.status && (
                  <Badge
                    variant={
                      news.status === 'published' ? 'default' : 'secondary'
                    }
                    className="bg-ember/10 text-ember border-ember/20 hover:bg-ember/20"
                  >
                    {news.status}
                  </Badge>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-6 text-bone/60 mb-8 border-b border-bone/10 pb-8">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-ember" />
                  <span className="text-sm font-medium text-bone">
                    {formatDate(news.date)}
                  </span>
                </div>

                {news.created_by && (
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-ember" />
                    <span className="text-sm font-medium text-bone">
                      by {news.created_by}
                    </span>
                  </div>
                )}

                <Button
                  onClick={handleShare}
                  variant="ghost"
                  size="sm"
                  className="ml-auto text-ember hover:text-ember hover:bg-ember/10"
                >
                  <Share2 className="h-4 w-4 mr-2" />
                  Share
                </Button>
              </div>

              {news.short_description && (
                <div className="p-6 bg-bone/5 rounded-2xl border border-bone/10 backdrop-blur-sm">
                  <p className="text-bone/75 text-lg leading-relaxed italic">
                    "{news.short_description}"
                  </p>
                </div>
              )}
            </header>

            {/* Featured Image */}
            {news.image_url && (
              <div className="mb-12">
                <div className="aspect-video w-full overflow-hidden rounded-2xl shadow-2xl shadow-none border border-bone/10">
                  <img
                    src={news.image_url}
                    alt={news.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            )}

            {/* Content */}
            <article className="mb-12">
              {/* Since the news table only has short_description, we'll expand on that */}
              <div className="prose prose-lg max-w-none prose-invert prose-p:text-bone/75 prose-headings:text-bone">
                <p
                  className="leading-relaxed text-lg"
                  dangerouslySetInnerHTML={{ __html: sanitizedNewsContent }}
                />

                <div className="mt-10 p-8 bg-gradient-to-br from-ember/10 to-ink-elevated/60 rounded-2xl border border-ink-line/50">
                  <h3 className="text-xl font-bold text-ember mb-4">
                    Stay Connected with Ghatak Sports Academy India
                  </h3>
                  <p className="text-bone/75 leading-relaxed">
                    Follow our latest news and announcements to stay updated
                    with all the exciting developments at Ghatak Sports Academy
                    India. From tournament results to new program launches, we
                    keep our community informed about everything happening in
                    our martial arts family.
                  </p>
                </div>
              </div>
            </article>

            {/* Related Information */}
            <div className="grid md:grid-cols-2 gap-6 mb-12">
              <div className="p-6 bg-bone/5 rounded-2xl border border-bone/10 hover:border-ember/30 transition-colors">
                <h3 className="text-lg font-bold text-bone mb-3">
                  About Our Programs
                </h3>
                <p className="text-bone/60 text-sm leading-relaxed mb-4">
                  Discover our comprehensive martial arts programs including
                  Karate, Taekwondo, Self-Defense, and Fitness training designed
                  for all age groups and skill levels.
                </p>
                <Button
                  onClick={() => navigate('/#programs')}
                  variant="outline"
                  size="sm"
                  className="bg-transparent border-bone/20 text-bone hover:bg-bone/10 hover:text-ember"
                >
                  View Programs
                </Button>
              </div>

              <div className="p-6 bg-bone/5 rounded-2xl border border-bone/10 hover:border-ember/30 transition-colors">
                <h3 className="text-lg font-bold text-bone mb-3">
                  Get in Touch
                </h3>
                <div className="space-y-3 text-sm text-bone/60 mb-4">
                  <p className="flex flex-col gap-1">
                    <strong className="text-bone">Phone:</strong>
                    <span className="hover:text-ember transition-colors">
                      +91 6394135988
                    </span>
                  </p>
                  <p className="flex flex-col gap-1">
                    <strong className="text-bone">Email:</strong>
                    <span className="hover:text-ember transition-colors">
                      {ACADEMY_CONTACT_EMAIL}
                    </span>
                  </p>
                  <p className="flex flex-col gap-1">
                    <strong className="text-bone">Location:</strong>
                    <span>
                      Badshah kheda, Takrohi Rd, Indira Nagar, Lucknow
                    </span>
                  </p>
                </div>
                <Button
                  onClick={() => navigate('/#contact')}
                  variant="outline"
                  size="sm"
                  className="bg-transparent border-bone/20 text-bone hover:bg-bone/10 hover:text-ember"
                >
                  Contact Us
                </Button>
              </div>
            </div>

            {/* Call to Action */}
            <InternalLinksBlock
              title="Related Internal Links"
              items={[
                {
                  to: '/news',
                  label: 'All News Updates',
                  description:
                    'Read all announcements and academy updates in one place.',
                },
                {
                  to: '/events',
                  label: 'Events and Tournaments',
                  description:
                    'Discover upcoming workshops, competitions, and special events.',
                },
                {
                  to: '/programs',
                  label: 'Programs and Disciplines',
                  description:
                    'Find the right martial arts and fitness program for your goal.',
                },
                {
                  to: '/blogs',
                  label: 'Martial Arts Blog',
                  description:
                    'Learn techniques, insights, and training tips from our coaches.',
                },
              ]}
            />

            <div className="p-8 bg-gradient-to-r from-ember/10 to-ember/10 rounded-3xl border border-bone/10 backdrop-blur-md relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-ember/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />

              <div className="relative z-10">
                <h3 className="text-2xl font-bold text-bone mb-2">
                  Join Our Martial Arts Community
                </h3>
                <p className="text-bone/60 mb-6 max-w-2xl">
                  Be part of Ghatak Sports Academy India and start your journey
                  in martial arts with professional guidance.
                </p>
                <div className="flex flex-col sm:flex-row gap-4">
                  <Button
                    onClick={() => navigate('/#contact')}
                    className="bg-ember text-bone border-0 hover:bg-ember-strong shadow-lg shadow-none"
                    size="lg"
                  >
                    Start Your Journey
                  </Button>
                  <Button
                    onClick={() => navigate('/#about')}
                    variant="outline"
                    className="bg-transparent border-bone/20 text-bone hover:bg-bone/10 hover:text-ember"
                    size="lg"
                  >
                    Learn More About Us
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </>
  );
}
