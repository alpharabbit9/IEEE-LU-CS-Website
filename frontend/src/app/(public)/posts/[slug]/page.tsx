import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LoadProblem } from '@/components/shared/load-problem';
import { PostDetail } from '@/features/posts/components/public/post-detail';
import { pageMetadata } from '@/lib/seo/metadata';
import { JsonLd } from '@/lib/seo/json-ld';
import { articleJsonLd } from '@/lib/seo/schema';
import { getPost } from '@/features/posts/public-posts';

type Props = PageProps<'/posts/[slug]'>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPost((await params).slug);
  if (typeof post === 'string') return { title: 'Post' };
  return pageMetadata({
    path: `/posts/${post.slug}`,
    image: `/og/posts/${post.slug}`,
    type: 'article',
    title: post.title,
    description: post.excerpt,
  });
}

/** POST-02..04. */
export default async function PostPage({ params }: Props) {
  const post = await getPost((await params).slug);
  if (post === 'missing') notFound();
  if (post === 'unavailable') {
    return (
      <LoadProblem>
        This post could not be loaded. Please try again in a moment.
      </LoadProblem>
    );
  }
  return (
    <>
      <JsonLd data={articleJsonLd(post)} />
      <PostDetail post={post} />
    </>
  );
}
