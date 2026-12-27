import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LoadProblem } from '@/components/shared/load-problem';
import { MemberProfile } from '@/features/members/components/public/member-profile';
import { getPostsOf } from '@/features/posts/public-posts';
import { getProjectsOf } from '@/features/projects/public-projects';
import { getPublicationsOf } from '@/features/publications/public-publications';
import { pageMetadata } from '@/lib/seo/metadata';
import { JsonLd } from '@/lib/seo/json-ld';
import { personJsonLd } from '@/lib/seo/schema';
import { getPublicMember } from '@/features/members/public-members';

type Props = PageProps<'/members/[slug]'>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const member = await getPublicMember((await params).slug);
  if (typeof member === 'string') {
    return { title: 'Member' };
  }
  const role =
    member.membershipStatus === 'ALUMNI' ? 'an alumni member' : 'a member';
  return pageMetadata({
    path: `/members/${member.slug}`,
    image: `/og/members/${member.slug}`,
    type: 'profile',
    title: member.fullName,
    description: `${member.fullName} is ${role} of the IEEE Computer Society Leading University Student Branch Chapter.`,
  });
}

/** MEM-04..06, MEM-14, ALU-02. */
export default async function MemberPage({ params }: Props) {
  const { slug } = await params;
  const [member, posts, projects, publications] = await Promise.all([
    getPublicMember(slug),
    getPostsOf(slug),
    getProjectsOf(slug),
    getPublicationsOf(slug),
  ]);
  if (member === 'missing') notFound();
  if (member === 'unavailable') {
    return (
      <LoadProblem>
        This profile could not be loaded. Please try again in a moment.
      </LoadProblem>
    );
  }
  return (
    <>
      <JsonLd data={personJsonLd(member)} />
      <MemberProfile
        member={member}
        posts={posts?.items}
        projects={projects?.items}
        publications={publications?.items}
      />
    </>
  );
}
